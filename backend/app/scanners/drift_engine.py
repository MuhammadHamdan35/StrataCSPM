from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from app.config import settings
from app.remediation import generate_remediation


def _load_baseline(path: Path | None = None) -> dict[str, Any]:
    target = path or settings.BASELINE_JSON
    with target.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _as_list(val: Any) -> list[str]:
    if isinstance(val, str):
        return [val]
    if isinstance(val, list):
        return [str(v) for v in val]
    return []


def _norm_ingress_set(rules: list[dict[str, Any]]) -> set[tuple[str, int, int, str]]:
    out: set[tuple[str, int, int, str]] = set()
    for r in rules:
        proto = str(r.get("protocol", "tcp"))
        fp = int(r.get("from_port", 0))
        tp = int(r.get("to_port", 0))
        for cidr in r.get("cidr_blocks", []):
            out.add((proto, fp, tp, cidr))
    return out


def detect_drift(
    live_snapshot: dict[str, Any],
    baseline_path: Path | None = None,
) -> list[dict[str, Any]]:
    baseline = _load_baseline(baseline_path)
    drifts: list[dict[str, Any]] = []

    live_s3 = {b["name"]: b for b in live_snapshot.get("s3_buckets", [])}
    live_roles = {r["name"]: r for r in live_snapshot.get("iam_roles", [])}
    live_sgs = {sg["name"]: sg for sg in live_snapshot.get("security_groups", [])}
    live_kms = {k["alias"]: k for k in live_snapshot.get("kms_keys", [])}
    live_trails = {t["name"]: t for t in live_snapshot.get("cloudtrail_trails", [])}

    # 1. Security Groups ingress drift
    for exp_sg in baseline.get("security_groups", []):
        name = exp_sg["name"]
        live_sg = live_sgs.get(name)
        if not live_sg:
            continue
        exp_set = _norm_ingress_set(exp_sg.get("ingress", []))
        live_set = _norm_ingress_set(live_sg.get("ingress", []))
        extra = sorted(live_set - exp_set)
        for proto, fp, tp, cidr in extra:
            rem = generate_remediation("sg_open_ssh_rdp", resource_id=live_sg["group_id"])
            drifts.append(
                {
                    "rule_id": "sg_open_ssh_rdp",
                    "service": "ec2",
                    "resource_id": live_sg["group_id"],
                    "resource_arn": live_sg["arn"],
                    "attribute": f"ingress[{proto}:{fp}-{tp}]",
                    "expected_value": "tcp:443-443 from 10.0.0.0/8",
                    "live_value": f"{proto}:{fp}-{tp} from {cidr}",
                    "severity": "CRITICAL" if cidr in ("0.0.0.0/0", "::/0") and fp in (22, 3389) else "HIGH",
                    "cis_control": "CIS 5.2",
                    "nist_control": "SC-7",
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

    # 2. S3 Public Access Block / ACL / Policy / Encryption drift
    for exp_b in baseline.get("s3_buckets", []):
        name = exp_b["name"]
        live_b = live_s3.get(name)
        if not live_b:
            continue
        exp_pab = exp_b["public_access_block"]
        live_pab = live_b["public_access_block"]
        pab_drifted = exp_pab != live_pab or not live_b.get("public_access_block_present", False)
        acl_drifted = exp_b.get("public_acl", False) != live_b.get("public_acl", False)
        pol_drifted = exp_b.get("public_policy", False) != live_b.get("public_policy", False)

        if pab_drifted or acl_drifted or pol_drifted:
            rem = generate_remediation("s3_public_access", resource_id=name)
            drifts.append(
                {
                    "rule_id": "s3_public_access",
                    "service": "s3",
                    "resource_id": name,
                    "resource_arn": live_b["arn"],
                    "attribute": "public_access_block / acl / policy",
                    "expected_value": "all_pab=true, public_acl=false, public_policy=false",
                    "live_value": (
                        f"all_pab={all(live_pab.values())}, "
                        f"public_acl={live_b['public_acl']}, "
                        f"public_policy={live_b['public_policy']}"
                    ),
                    "severity": "CRITICAL",
                    "cis_control": "CIS 2.1.4",
                    "nist_control": "AC-3",
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

        if exp_b.get("encryption") != live_b.get("encryption"):
            rem = generate_remediation("s3_encryption", resource_id=name)
            drifts.append(
                {
                    "rule_id": "s3_encryption",
                    "service": "s3",
                    "resource_id": name,
                    "resource_arn": live_b["arn"],
                    "attribute": "server_side_encryption",
                    "expected_value": str(exp_b.get("encryption")),
                    "live_value": str(live_b.get("encryption") or "NONE"),
                    "severity": "HIGH",
                    "cis_control": "CIS 2.1.1",
                    "nist_control": "SC-28",
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

    # 3. IAM Role inline policy drift
    for exp_r in baseline.get("iam_roles", []):
        rname = exp_r["name"]
        live_r = live_roles.get(rname)
        if not live_r:
            continue
        exp_pol_names = {p["name"] for p in exp_r.get("inline_policies", [])}
        extra_pols = [p for p in live_r.get("inline_policies", []) if p["name"] not in exp_pol_names]
        if extra_pols:
            extra_names = [p["name"] for p in extra_pols]
            has_passrole = False
            for p in extra_pols:
                stmts = p.get("document", {}).get("Statement", [])
                if isinstance(stmts, dict):
                    stmts = [stmts]
                for s in stmts:
                    if "iam:PassRole" in _as_list(s.get("Action")):
                        has_passrole = True
            rule_id = "iam_priv_escalation_passrole" if has_passrole else "iam_wildcard_admin"
            rem = generate_remediation(rule_id, resource_id=f"{rname}/{extra_names[0]}", extra=extra_names[0])
            drifts.append(
                {
                    "rule_id": rule_id,
                    "service": "iam",
                    "resource_id": rname,
                    "resource_arn": live_r["arn"],
                    "attribute": "inline_policies",
                    "expected_value": json.dumps(sorted(exp_pol_names)),
                    "live_value": json.dumps(sorted(exp_pol_names | set(extra_names))),
                    "severity": "CRITICAL",
                    "cis_control": "CIS 1.16",
                    "nist_control": "AC-6(1)" if has_passrole else "AC-6",
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

    # 4. CloudTrail logging state drift
    for exp_t in baseline.get("cloudtrail_trails", []):
        tname = exp_t["name"]
        live_t = live_trails.get(tname)
        if not live_t:
            continue
        if bool(exp_t.get("is_logging", True)) != bool(live_t.get("is_logging", False)):
            rem = generate_remediation("cloudtrail_logging_enabled", resource_id=tname)
            drifts.append(
                {
                    "rule_id": "cloudtrail_logging_enabled",
                    "service": "cloudtrail",
                    "resource_id": tname,
                    "resource_arn": live_t["arn"],
                    "attribute": "is_logging",
                    "expected_value": str(exp_t.get("is_logging", True)).lower(),
                    "live_value": str(live_t.get("is_logging", False)).lower(),
                    "severity": "HIGH",
                    "cis_control": "CIS 3.1",
                    "nist_control": "AU-2",
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

    # 5. KMS Key Rotation drift
    for exp_k in baseline.get("kms_keys", []):
        alias = exp_k["alias"]
        live_k = live_kms.get(alias)
        if not live_k:
            continue
        if bool(exp_k.get("key_rotation_enabled", True)) != bool(live_k.get("key_rotation_enabled", False)):
            rem = generate_remediation("kms_key_rotation", resource_id=alias)
            drifts.append(
                {
                    "rule_id": "kms_key_rotation",
                    "service": "kms",
                    "resource_id": alias,
                    "resource_arn": live_k["arn"],
                    "attribute": "key_rotation_enabled",
                    "expected_value": str(exp_k.get("key_rotation_enabled", True)).lower(),
                    "live_value": str(live_k.get("key_rotation_enabled", False)).lower(),
                    "severity": "MEDIUM",
                    "cis_control": "CIS 3.6",
                    "nist_control": "SC-12",
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

    # 6. EBS Default Encryption drift
    exp_ebs = bool(baseline.get("ebs_encryption", {}).get("default_encryption_enabled", True))
    live_ebs = bool(live_snapshot.get("ebs_encryption", {}).get("default_encryption_enabled", False))
    if exp_ebs != live_ebs:
        rem = generate_remediation("ebs_default_encryption", resource_id="ebs-default-encryption")
        drifts.append(
            {
                "rule_id": "ebs_default_encryption",
                "service": "ec2",
                "resource_id": "ebs-default-encryption",
                "resource_arn": f"arn:aws:ec2:{live_snapshot['region']}:{live_snapshot['account_id']}:ebs-encryption-default",
                "attribute": "default_encryption_enabled",
                "expected_value": str(exp_ebs).lower(),
                "live_value": str(live_ebs).lower(),
                "severity": "HIGH",
                "cis_control": "CIS 2.2.1",
                "nist_control": "SC-28",
                "remediation_hcl": rem["hcl"],
                "remediation_cli": rem["cli"],
            }
        )

    return drifts
