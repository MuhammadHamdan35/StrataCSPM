from __future__ import annotations

import json
import sys
import urllib.request
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import settings
from app.database import configure_database, get_db
from app.models import DriftRecord, Finding, IamAttackPath, Scan
from app.sarif import build_sarif
from app.scanners.aws_cspm import collect_live_aws_snapshot, evaluate_live_cspm_findings
from app.scanners.drift_engine import detect_drift
from app.scanners.iam_graph import analyze_iam_attack_paths
from app.scanners.opa_runner import (
    evaluate_opa_input,
    get_opa_version,
    list_loaded_policies,
    run_opa_tf_scan,
)
from app.schemas import (
    ComplianceSummaryOut,
    ControlComplianceOut,
    DriftOut,
    FindingOut,
    HealthResponse,
    IamAttackPathOut,
    LabActionResponse,
    PolicyRuleOut,
    ScanSummaryOut,
)

# Make cloud-lab importable for seed_live_cloud / simulate_drift
CLOUD_LAB_STR = str(settings.CLOUD_LAB_DIR)
if CLOUD_LAB_STR not in sys.path:
    sys.path.insert(0, CLOUD_LAB_STR)

import seed_live_cloud as lab_seeder
import simulate_drift as lab_drifter

configure_database(settings.DB_PATH)

app = FastAPI(
    title="StrataCSPM API",
    version="1.0.0",
    description="Local-first CSPM, Policy-as-Code (OPA/Rego), IAM Attack-Path Graph, and Live Drift Detection",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


CIS_CONTROL_CATALOG = [
    ("CIS 1.16", "AC-6", "IAM policies do not grant full '*:*' administrative privileges", "CRITICAL"),
    ("CIS 2.1.1", "SC-28", "S3 buckets enforce default server-side encryption", "HIGH"),
    ("CIS 2.1.4", "AC-3", "S3 bucket Public Access Block is enabled and no public ACL/policy", "CRITICAL"),
    ("CIS 2.2.1", "SC-28", "EBS default volume encryption is enabled", "HIGH"),
    ("CIS 3.1", "AU-2", "CloudTrail logging is actively enabled across regions", "HIGH"),
    ("CIS 3.6", "SC-12", "KMS customer managed key rotation is enabled", "MEDIUM"),
    ("CIS 5.2", "SC-7", "Security groups restrict TCP 22 (SSH) and 3389 (RDP) from 0.0.0.0/0", "CRITICAL"),
]


def _check_moto_reachable(endpoint_url: str) -> bool:
    try:
        req = urllib.request.Request(f"{endpoint_url.rstrip('/')}/moto-api/data.json", method="GET")
        with urllib.request.urlopen(req, timeout=3) as resp:
            return 200 <= resp.status < 300
    except Exception:
        return False


def _compute_posture_score(findings: list[dict[str, Any]], drifts: list[dict[str, Any]], iam_paths: list[dict[str, Any]]) -> float:
    penalty = 0.0
    for f in findings:
        if f["source"] == "OPA_VULNERABLE":
            continue
        sev = f["severity"].upper()
        if sev == "CRITICAL":
            penalty += 15.0
        elif sev == "HIGH":
            penalty += 10.0
        elif sev == "MEDIUM":
            penalty += 5.0
        else:
            penalty += 2.0
    penalty += len(drifts) * 5.0
    penalty += len(iam_paths) * 10.0
    return max(0.0, round(100.0 - penalty, 1))


@app.get("/api/health", response_model=HealthResponse)
def health(db: Session = Depends(get_db)) -> HealthResponse:
    sqlite_ok = False
    try:
        db.execute(text("SELECT 1"))
        sqlite_ok = True
    except Exception:
        sqlite_ok = False

    opa_ok, opa_version = get_opa_version(settings.OPA_BIN)
    moto_ok = _check_moto_reachable(settings.AWS_ENDPOINT_URL)

    overall = "ok" if (sqlite_ok and opa_ok and moto_ok) else "degraded"
    return HealthResponse(
        status=overall,
        sqlite_ok=sqlite_ok,
        sqlite_path=str(settings.DB_PATH),
        opa_ok=opa_ok,
        opa_version=opa_version,
        opa_bin=settings.OPA_BIN,
        moto_ok=moto_ok,
        aws_endpoint_url=settings.AWS_ENDPOINT_URL,
    )


@app.post("/api/lab/reset-seed", response_model=LabActionResponse)
def reset_and_seed() -> LabActionResponse:
    try:
        result = lab_seeder.seed_live_cloud(
            endpoint_url=settings.AWS_ENDPOINT_URL,
            region=settings.AWS_REGION,
            reset=True,
        )
        return LabActionResponse(
            status=result["status"],
            endpoint_url=result["endpoint_url"],
            region=result["region"],
            details=result,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to seed Moto AWS lab: {exc}") from exc


@app.post("/api/lab/simulate-drift", response_model=LabActionResponse)
def inject_drift() -> LabActionResponse:
    try:
        result = lab_drifter.simulate_drift(
            endpoint_url=settings.AWS_ENDPOINT_URL,
            region=settings.AWS_REGION,
        )
        return LabActionResponse(
            status=result["status"],
            endpoint_url=result["endpoint_url"],
            region=result["region"],
            details=result,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to inject drift: {exc}") from exc


@app.post("/api/scans/run", response_model=ScanSummaryOut)
def run_full_scan(
    include_vulnerable_tf: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> Scan:
    # 1. Live Moto AWS snapshot
    try:
        snapshot = collect_live_aws_snapshot(settings.AWS_ENDPOINT_URL, settings.AWS_REGION)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to inspect live AWS endpoint: {exc}") from exc

    # 2. Live CSPM findings (direct boto3 posture evaluation)
    live_findings = evaluate_live_cspm_findings(snapshot)

    # 3. OPA Policy-as-Code evaluation against live snapshot + hardened Terraform baseline
    opa_live_findings = evaluate_opa_input(snapshot, source_label="OPA_LIVE")
    opa_tf_findings = run_opa_tf_scan(settings.HARDENED_TF, source_label="OPA_HARDENED")
    opa_vuln_findings: list[dict[str, Any]] = []
    if include_vulnerable_tf and settings.VULNERABLE_TF.exists():
        opa_vuln_findings = run_opa_tf_scan(settings.VULNERABLE_TF, source_label="OPA_VULNERABLE")

    # Combine unique findings: keep LIVE_CSPM + OPA_HARDENED + (optional) OPA_VULNERABLE, plus any OPA_LIVE not already covered
    live_keys = {(f["rule_id"], f["resource_id"]) for f in live_findings}
    all_findings = list(live_findings)
    for of in opa_live_findings:
        if (of["rule_id"], of["resource_id"]) not in live_keys:
            all_findings.append(of)
    all_findings.extend(opa_tf_findings)
    all_findings.extend(opa_vuln_findings)

    # 4. IAM Attack-Path Graph Analysis (NetworkX)
    iam_paths = analyze_iam_attack_paths(snapshot)

    # 5. Live Drift Detection vs hardened baseline JSON
    drifts = detect_drift(snapshot, settings.BASELINE_JSON)

    # Counts & Posture Score
    crit = sum(1 for f in all_findings if f["severity"] == "CRITICAL")
    high = sum(1 for f in all_findings if f["severity"] == "HIGH")
    med = sum(1 for f in all_findings if f["severity"] == "MEDIUM")
    low = sum(1 for f in all_findings if f["severity"] == "LOW")
    score = _compute_posture_score(all_findings, drifts, iam_paths)

    scan = Scan(
        target_endpoint=settings.AWS_ENDPOINT_URL,
        region=settings.AWS_REGION,
        status="COMPLETED",
        posture_score=score,
        total_findings=len(all_findings),
        critical_count=crit,
        high_count=high,
        medium_count=med,
        low_count=low,
        drift_count=len(drifts),
        iam_path_count=len(iam_paths),
        opa_finding_count=sum(1 for f in all_findings if f["source"].startswith("OPA_")),
        live_finding_count=len(live_findings),
    )
    db.add(scan)
    db.flush()

    for f in all_findings:
        db.add(Finding(scan_id=scan.id, **f))

    for d in drifts:
        db.add(DriftRecord(scan_id=scan.id, **d))

    for p in iam_paths:
        db.add(
            IamAttackPath(
                scan_id=scan.id,
                title=p["title"],
                severity=p["severity"],
                source_principal=p["source_principal"],
                target_principal=p["target_principal"],
                blast_radius=p["blast_radius"],
                cis_control=p["cis_control"],
                nist_control=p["nist_control"],
                nodes_json=json.dumps(p["nodes"]),
                edges_json=json.dumps(p["edges"]),
                steps_json=json.dumps(p["steps"]),
                remediation_hcl=p["remediation_hcl"],
                remediation_cli=p["remediation_cli"],
            )
        )

    db.commit()
    db.refresh(scan)
    return scan


@app.get("/api/scans", response_model=list[ScanSummaryOut])
def list_scans(db: Session = Depends(get_db)) -> list[Scan]:
    return db.query(Scan).order_by(Scan.id.desc()).all()


@app.get("/api/scans/{scan_id}", response_model=ScanSummaryOut)
def get_scan(scan_id: int, db: Session = Depends(get_db)) -> Scan:
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail=f"Scan {scan_id} not found")
    return scan


@app.get("/api/scans/{scan_id}/findings", response_model=list[FindingOut])
def get_scan_findings(scan_id: int, db: Session = Depends(get_db)) -> list[Finding]:
    if not db.query(Scan.id).filter(Scan.id == scan_id).first():
        raise HTTPException(status_code=404, detail=f"Scan {scan_id} not found")
    return db.query(Finding).filter(Finding.scan_id == scan_id).order_by(Finding.id.asc()).all()


@app.get("/api/scans/{scan_id}/drift", response_model=list[DriftOut])
def get_scan_drift(scan_id: int, db: Session = Depends(get_db)) -> list[DriftRecord]:
    if not db.query(Scan.id).filter(Scan.id == scan_id).first():
        raise HTTPException(status_code=404, detail=f"Scan {scan_id} not found")
    return db.query(DriftRecord).filter(DriftRecord.scan_id == scan_id).order_by(DriftRecord.id.asc()).all()


@app.get("/api/scans/{scan_id}/iam-paths", response_model=list[IamAttackPathOut])
def get_scan_iam_paths(scan_id: int, db: Session = Depends(get_db)) -> list[IamAttackPathOut]:
    if not db.query(Scan.id).filter(Scan.id == scan_id).first():
        raise HTTPException(status_code=404, detail=f"Scan {scan_id} not found")
    rows = (
        db.query(IamAttackPath)
        .filter(IamAttackPath.scan_id == scan_id)
        .order_by(IamAttackPath.id.asc())
        .all()
    )
    out: list[IamAttackPathOut] = []
    for r in rows:
        out.append(
            IamAttackPathOut(
                id=r.id,
                scan_id=r.scan_id,
                title=r.title,
                severity=r.severity,
                source_principal=r.source_principal,
                target_principal=r.target_principal,
                blast_radius=r.blast_radius,
                cis_control=r.cis_control,
                nist_control=r.nist_control,
                nodes=json.loads(r.nodes_json),
                edges=json.loads(r.edges_json),
                steps=json.loads(r.steps_json),
                remediation_hcl=r.remediation_hcl,
                remediation_cli=r.remediation_cli,
            )
        )
    return out


@app.get("/api/scans/{scan_id}/compliance", response_model=ComplianceSummaryOut)
def get_scan_compliance(scan_id: int, db: Session = Depends(get_db)) -> ComplianceSummaryOut:
    if not db.query(Scan.id).filter(Scan.id == scan_id).first():
        raise HTTPException(status_code=404, detail=f"Scan {scan_id} not found")
    findings = db.query(Finding).filter(Finding.scan_id == scan_id).all()
    controls: list[ControlComplianceOut] = []
    passed = 0
    failed = 0
    for cis_id, nist_id, title, default_sev in CIS_CONTROL_CATALOG:
        count = sum(1 for f in findings if f.cis_control == cis_id and f.source != "OPA_VULNERABLE")
        status = "FAIL" if count > 0 else "PASS"
        if status == "PASS":
            passed += 1
        else:
            failed += 1
        controls.append(
            ControlComplianceOut(
                control_id=f"{cis_id} / {nist_id}",
                framework="CIS AWS v3.0 / NIST 800-53",
                title=title,
                status=status,
                finding_count=count,
                severity=default_sev,
            )
        )
    total = len(controls)
    pct = round((passed / total) * 100.0, 1) if total else 100.0
    return ComplianceSummaryOut(
        scan_id=scan_id,
        total_controls=total,
        passed_controls=passed,
        failed_controls=failed,
        compliance_percent=pct,
        controls=controls,
    )


@app.get("/api/scans/{scan_id}/sarif")
def get_scan_sarif(scan_id: int, db: Session = Depends(get_db)) -> dict[str, Any]:
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail=f"Scan {scan_id} not found")
    findings = db.query(Finding).filter(Finding.scan_id == scan_id).order_by(Finding.id.asc()).all()
    return build_sarif(scan, findings)


@app.get("/api/policies", response_model=list[PolicyRuleOut])
def get_policies() -> list[PolicyRuleOut]:
    return [PolicyRuleOut(**p) for p in list_loaded_policies(settings.POLICIES_DIR)]
