from __future__ import annotations

from pathlib import Path

from app.config import settings
from app.remediation import generate_remediation
from app.scanners.opa_runner import run_opa_tf_scan


def test_health_endpoint(test_client):
    resp = test_client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["sqlite_ok"] is True
    assert data["opa_ok"] is True
    assert data["moto_ok"] is True


def test_policies_endpoint_loads_eight_rules(test_client):
    resp = test_client.get("/api/policies")
    assert resp.status_code == 200
    rules = resp.json()
    assert len(rules) == 8
    rule_ids = {r["rule_id"] for r in rules}
    assert rule_ids == {
        "s3_public_access",
        "s3_encryption",
        "iam_wildcard_admin",
        "iam_priv_escalation_passrole",
        "sg_open_ssh_rdp",
        "kms_key_rotation",
        "cloudtrail_logging_enabled",
        "ebs_default_encryption",
    }
    for r in rules:
        assert "import rego.v1" in r["source_rego"]


def test_opa_hardened_and_vulnerable_tf():
    hardened_findings = run_opa_tf_scan(settings.HARDENED_TF, source_label="OPA_HARDENED")
    assert len(hardened_findings) == 0

    vuln_findings = run_opa_tf_scan(settings.VULNERABLE_TF, source_label="OPA_VULNERABLE")
    vuln_rules = {f["rule_id"] for f in vuln_findings}
    assert vuln_rules == {
        "s3_public_access",
        "s3_encryption",
        "iam_wildcard_admin",
        "iam_priv_escalation_passrole",
        "sg_open_ssh_rdp",
        "kms_key_rotation",
        "cloudtrail_logging_enabled",
        "ebs_default_encryption",
    }


def test_deterministic_remediation_diffs():
    for rule_id in (
        "sg_open_ssh_rdp",
        "s3_public_access",
        "s3_encryption",
        "iam_wildcard_admin",
        "iam_priv_escalation_passrole",
        "kms_key_rotation",
        "cloudtrail_logging_enabled",
        "ebs_default_encryption",
    ):
        patch = generate_remediation(rule_id, resource_id="test-res")
        assert patch["hcl"]
        assert ("-" in patch["hcl"] or "+" in patch["hcl"])
        assert patch["cli"].startswith("aws ")


def test_clean_baseline_scan_zero_drift_and_paths(test_client):
    seed_resp = test_client.post("/api/lab/reset-seed")
    assert seed_resp.status_code == 200
    assert seed_resp.json()["status"] == "seeded"

    scan_resp = test_client.post("/api/scans/run")
    assert scan_resp.status_code == 200
    scan = scan_resp.json()
    scan_id = scan["id"]

    assert scan["drift_count"] == 0
    assert scan["iam_path_count"] == 0
    assert scan["total_findings"] == 0
    assert scan["posture_score"] == 100.0

    comp_resp = test_client.get(f"/api/scans/{scan_id}/compliance")
    assert comp_resp.status_code == 200
    comp = comp_resp.json()
    assert comp["compliance_percent"] == 100.0
    assert comp["failed_controls"] == 0


def test_drift_simulation_and_post_drift_detection(test_client):
    # Ensure baseline is seeded
    assert test_client.post("/api/lab/reset-seed").status_code == 200

    drift_resp = test_client.post("/api/lab/simulate-drift")
    assert drift_resp.status_code == 200
    assert drift_resp.json()["details"]["drift_count"] == 4

    scan_resp = test_client.post("/api/scans/run")
    assert scan_resp.status_code == 200
    scan = scan_resp.json()
    scan_id = scan["id"]

    assert scan["drift_count"] >= 4
    assert scan["iam_path_count"] >= 1
    assert scan["total_findings"] >= 4
    assert scan["posture_score"] < 100.0

    drifts = test_client.get(f"/api/scans/{scan_id}/drift").json()
    drift_services = {d["service"] for d in drifts}
    assert {"ec2", "s3", "iam", "cloudtrail"}.issubset(drift_services)

    findings = test_client.get(f"/api/scans/{scan_id}/findings").json()
    finding_rules = {f["rule_id"] for f in findings}
    assert {
        "sg_open_ssh_rdp",
        "s3_public_access",
        "iam_wildcard_admin",
        "iam_priv_escalation_passrole",
        "cloudtrail_logging_enabled",
    }.issubset(finding_rules)
    assert all(f["remediation_hcl"] and f["remediation_cli"] for f in findings)

    # EC2 Security Group normalized to canonical name across CSPM, OPA, and Drift
    sg_findings = [f for f in findings if f["rule_id"] == "sg_open_ssh_rdp"]
    assert len(sg_findings) == 1
    assert sg_findings[0]["resource_id"] == "stratacspm-prod-app-sg"
    assert sg_findings[0]["resource_arn"].startswith("arn:aws:ec2:")
    assert "--group-id sg-" in sg_findings[0]["remediation_cli"]

    ec2_drifts = [d for d in drifts if d["service"] == "ec2"]
    assert len(ec2_drifts) == 1
    assert ec2_drifts[0]["resource_id"] == "stratacspm-prod-app-sg"

    # IAM inline policy findings retain specific policy name while sharing parent role ARN
    iam_findings = [f for f in findings if f["service"] == "iam"]
    assert len(iam_findings) >= 2
    assert all(f["resource_id"].startswith("stratacspm-dev-role/") for f in iam_findings)
    assert all(
        f["resource_arn"] == "arn:aws:iam::123456789012:role/stratacspm-dev-role"
        for f in iam_findings
    )

    paths = test_client.get(f"/api/scans/{scan_id}/iam-paths").json()
    assert len(paths) >= 1
    assert any(p["source_principal"] == "stratacspm-dev-user" for p in paths)
    assert all(len(p["steps"]) >= 1 for p in paths)

    sarif_resp = test_client.get(f"/api/scans/{scan_id}/sarif")
    assert sarif_resp.status_code == 200
    sarif = sarif_resp.json()
    assert sarif["version"] == "2.1.0"
    assert len(sarif["runs"]) == 1
    assert sarif["runs"][0]["tool"]["driver"]["name"] == "StrataCSPM"
    assert len(sarif["runs"][0]["results"]) == len(findings)

    comp = test_client.get(f"/api/scans/{scan_id}/compliance").json()
    assert comp["failed_controls"] >= 4

    scans_list = test_client.get("/api/scans").json()
    assert len(scans_list) >= 2
    assert test_client.get(f"/api/scans/{scan_id}").status_code == 200
