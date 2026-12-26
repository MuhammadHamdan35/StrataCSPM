from __future__ import annotations

import json
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import hcl2

from app.config import settings
from app.remediation import generate_remediation


def _unquote(val: Any) -> Any:
    if isinstance(val, str):
        s = val.strip()
        if len(s) >= 2 and s[0] == '"' and s[-1] == '"':
            return s[1:-1]
        return s
    if isinstance(val, list):
        return [_unquote(v) for v in val]
    if isinstance(val, dict):
        return {_unquote(k): _unquote(v) for k, v in val.items()}
    return val


def _parse_jsonencode(val: Any) -> Any:
    if isinstance(val, dict):
        return val
    if not isinstance(val, str):
        return val
    s = val.strip()
    if s.startswith("${") and s.endswith("}"):
        s = s[2:-1].strip()
    try:
        return json.loads(s)
    except Exception:
        return val


def _unwrap_tf_ref(val: Any, bucket_map: dict[str, str], role_map: dict[str, str]) -> str:
    if not isinstance(val, str):
        return str(val)
    s = _unquote(val)
    if s.startswith("${") and s.endswith("}"):
        s = s[2:-1].strip()
    if s.startswith("aws_s3_bucket.") and s.endswith(".id"):
        key = s.split(".")[1]
        return bucket_map.get(key, key)
    if s.startswith("aws_iam_role.") and s.endswith(".id"):
        key = s.split(".")[1]
        return role_map.get(key, key)
    return s


def _eval_tf_policy_doc(raw: Any) -> dict[str, Any]:
    if isinstance(raw, dict):
        return _unquote(raw)
    if not isinstance(raw, str):
        return {}
    text = raw.strip()
    if text.startswith("${") and text.endswith("}"):
        text = text[2:-1].strip()
    if text.startswith("jsonencode(") and text.endswith(")"):
        inner = text[len("jsonencode(") : -1].strip()
        try:
            loaded = hcl2.loads(f"doc = {inner}")
            doc = _unquote(loaded.get("doc", {}))
            if isinstance(doc, dict):
                return doc
        except Exception:
            pass
    try:
        return json.loads(text)
    except Exception:
        return {}


def parse_terraform_to_opa_input(tf_path: Path) -> dict[str, Any]:
    with tf_path.open("r", encoding="utf-8") as fh:
        parsed = _unquote(hcl2.load(fh))

    resources = parsed.get("resource", [])
    bucket_map: dict[str, dict[str, Any]] = {}
    bucket_id_map: dict[str, str] = {}
    role_map: dict[str, dict[str, Any]] = {}
    role_id_map: dict[str, str] = {}
    security_groups: list[dict[str, Any]] = []
    kms_keys: list[dict[str, Any]] = []
    cloudtrail_trails: list[dict[str, Any]] = []
    ebs_encryption: dict[str, Any] = {"default_encryption_enabled": True}

    # First pass: collect primary resources
    for entry in resources:
        if not isinstance(entry, dict):
            continue
        for res_type, res_dict in entry.items():
            if not isinstance(res_dict, dict):
                continue
            for logical_name, attrs in res_dict.items():
                if not isinstance(attrs, dict):
                    continue
                if res_type == "aws_s3_bucket":
                    bname = attrs.get("bucket", logical_name)
                    acl = attrs.get("acl", "private")
                    bucket_id_map[logical_name] = bname
                    bucket_map[bname] = {
                        "name": bname,
                        "encryption": "",
                        "versioning": "Disabled",
                        "public_access_block": {
                            "block_public_acls": True,
                            "ignore_public_acls": True,
                            "block_public_policy": True,
                            "restrict_public_buckets": True,
                        },
                        "public_acl": acl in ("public-read", "public-read-write"),
                        "public_policy": False,
                    }
                elif res_type == "aws_iam_role":
                    rname = attrs.get("name", logical_name)
                    role_id_map[logical_name] = rname
                    role_map[rname] = {
                        "name": rname,
                        "inline_policies": [],
                    }
                elif res_type == "aws_security_group":
                    ingress_rules: list[dict[str, Any]] = []
                    for ing in attrs.get("ingress", []):
                        if isinstance(ing, dict):
                            ingress_rules.append(
                                {
                                    "protocol": str(ing.get("protocol", "tcp")),
                                    "from_port": int(ing.get("from_port", 0)),
                                    "to_port": int(ing.get("to_port", 0)),
                                    "cidr_blocks": list(ing.get("cidr_blocks", [])),
                                }
                            )
                    security_groups.append(
                        {
                            "name": attrs.get("name", logical_name),
                            "ingress": ingress_rules,
                        }
                    )
                elif res_type == "aws_kms_key":
                    kms_keys.append(
                        {
                            "alias": attrs.get("description", logical_name),
                            "key_id": logical_name,
                            "key_rotation_enabled": bool(attrs.get("enable_key_rotation", False)),
                        }
                    )
                elif res_type == "aws_cloudtrail":
                    cloudtrail_trails.append(
                        {
                            "name": attrs.get("name", logical_name),
                            "is_multi_region": bool(attrs.get("is_multi_region_trail", False)),
                            "is_logging": bool(attrs.get("enable_logging", True)),
                        }
                    )
                elif res_type == "aws_ebs_encryption_by_default":
                    ebs_encryption = {
                        "default_encryption_enabled": bool(attrs.get("enabled", False))
                    }

    # Second pass: attach sub-resources
    for entry in resources:
        if not isinstance(entry, dict):
            continue
        for res_type, res_dict in entry.items():
            if not isinstance(res_dict, dict):
                continue
            for logical_name, attrs in res_dict.items():
                if not isinstance(attrs, dict):
                    continue
                if res_type == "aws_s3_bucket_public_access_block":
                    bname = _unwrap_tf_ref(attrs.get("bucket", ""), bucket_id_map, role_id_map)
                    if bname in bucket_map:
                        bucket_map[bname]["public_access_block"] = {
                            "block_public_acls": bool(attrs.get("block_public_acls", False)),
                            "ignore_public_acls": bool(attrs.get("ignore_public_acls", False)),
                            "block_public_policy": bool(attrs.get("block_public_policy", False)),
                            "restrict_public_buckets": bool(attrs.get("restrict_public_buckets", False)),
                        }
                elif res_type == "aws_s3_bucket_server_side_encryption_configuration":
                    bname = _unwrap_tf_ref(attrs.get("bucket", ""), bucket_id_map, role_id_map)
                    if bname in bucket_map:
                        rules = attrs.get("rule", [])
                        if rules and isinstance(rules[0], dict):
                            defaults = rules[0].get("apply_server_side_encryption_by_default", [])
                            if isinstance(defaults, dict):
                                defaults = [defaults]
                            if defaults and isinstance(defaults[0], dict):
                                bucket_map[bname]["encryption"] = defaults[0].get("sse_algorithm", "")
                elif res_type == "aws_s3_bucket_versioning":
                    bname = _unwrap_tf_ref(attrs.get("bucket", ""), bucket_id_map, role_id_map)
                    if bname in bucket_map:
                        vconf = attrs.get("versioning_configuration", [])
                        if isinstance(vconf, dict):
                            vconf = [vconf]
                        if vconf and isinstance(vconf[0], dict):
                            bucket_map[bname]["versioning"] = vconf[0].get("status", "Disabled")
                elif res_type == "aws_iam_role_policy":
                    rname = _unwrap_tf_ref(attrs.get("role", ""), bucket_id_map, role_id_map)
                    if rname in role_map:
                        doc = _eval_tf_policy_doc(attrs.get("policy", {}))
                        role_map[rname]["inline_policies"].append(
                            {
                                "name": attrs.get("name", logical_name),
                                "document": doc,
                            }
                        )

    return {
        "s3_buckets": list(bucket_map.values()),
        "iam_roles": list(role_map.values()),
        "security_groups": security_groups,
        "kms_keys": kms_keys,
        "cloudtrail_trails": cloudtrail_trails,
        "ebs_encryption": ebs_encryption,
    }


def evaluate_opa_input(
    opa_input: dict[str, Any],
    source_label: str = "OPA_SCAN",
    opa_bin: str | None = None,
    policies_dir: Path | None = None,
) -> list[dict[str, Any]]:
    binary = opa_bin or settings.OPA_BIN
    pol_dir = policies_dir or settings.POLICIES_DIR

    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False, encoding="utf-8") as tmp:
        json.dump(opa_input, tmp)
        tmp_path = Path(tmp.name)

    try:
        cmd = [
            binary,
            "eval",
            "--format",
            "json",
            "--data",
            str(pol_dir),
            "--input",
            str(tmp_path),
            "data.stratacspm.policies.deny",
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, check=False, timeout=30)
        if proc.returncode != 0:
            raise RuntimeError(f"OPA evaluation failed: {proc.stderr or proc.stdout}")
        payload = json.loads(proc.stdout)
    finally:
        tmp_path.unlink(missing_ok=True)

    raw_findings: list[dict[str, Any]] = []
    results = payload.get("result", [])
    if results and results[0].get("expressions"):
        value = results[0]["expressions"][0].get("value", [])
        if isinstance(value, list):
            raw_findings = value

    structured: list[dict[str, Any]] = []
    for rf in raw_findings:
        rule_id = rf.get("rule_id", "unknown_rule")
        resource = rf.get("resource", "unknown")
        rem = generate_remediation(rule_id, resource_id=resource)
        structured.append(
            {
                "source": source_label,
                "rule_id": rule_id,
                "title": rf.get("title", rule_id),
                "severity": rf.get("severity", "MEDIUM"),
                "cis_control": rf.get("cis_control", "N/A"),
                "nist_control": rf.get("nist_control", "N/A"),
                "service": rf.get("service", "aws"),
                "resource_id": resource,
                "resource_arn": f"tf://{source_label.lower()}/{rf.get('service', 'aws')}/{resource}",
                "message": rf.get("message", ""),
                "expected_value": "compliant with CIS AWS v3.0",
                "live_value": rf.get("message", "non-compliant"),
                "remediation_hcl": rem["hcl"],
                "remediation_cli": rem["cli"],
            }
        )

    return structured


def run_opa_tf_scan(
    tf_path: Path,
    source_label: str = "OPA_TF",
    opa_bin: str | None = None,
    policies_dir: Path | None = None,
) -> list[dict[str, Any]]:
    opa_input = parse_terraform_to_opa_input(tf_path)
    return evaluate_opa_input(
        opa_input,
        source_label=source_label,
        opa_bin=opa_bin,
        policies_dir=policies_dir,
    )


def get_opa_version(opa_bin: str | None = None) -> tuple[bool, str]:
    binary = opa_bin or settings.OPA_BIN
    try:
        proc = subprocess.run([binary, "version"], capture_output=True, text=True, timeout=10)
        if proc.returncode == 0:
            first_line = proc.stdout.strip().splitlines()[0] if proc.stdout.strip() else "ok"
            return True, first_line
        return False, proc.stderr.strip() or "non-zero exit"
    except Exception as exc:
        return False, str(exc)


def list_loaded_policies(policies_dir: Path | None = None) -> list[dict[str, str]]:
    pol_dir = policies_dir or settings.POLICIES_DIR
    metadata = {
        "s3_public_access": ("S3 Public Access Block Enforcement", "CRITICAL", "CIS 2.1.4", "AC-3", "s3"),
        "s3_encryption": ("S3 Default Server-Side Encryption", "HIGH", "CIS 2.1.1", "SC-28", "s3"),
        "iam_wildcard_admin": ("IAM Wildcard Administrator Policy", "CRITICAL", "CIS 1.16", "AC-6", "iam"),
        "iam_priv_escalation_passrole": ("IAM PassRole Privilege Escalation", "CRITICAL", "CIS 1.16", "AC-6(1)", "iam"),
        "sg_open_ssh_rdp": ("EC2 Security Group Open SSH/RDP", "CRITICAL", "CIS 5.2", "SC-7", "ec2"),
        "kms_key_rotation": ("KMS Customer Managed Key Rotation", "MEDIUM", "CIS 3.6", "SC-12", "kms"),
        "cloudtrail_logging_enabled": ("CloudTrail Active Logging Check", "HIGH", "CIS 3.1", "AU-2", "cloudtrail"),
        "ebs_default_encryption": ("EBS Default Volume Encryption", "HIGH", "CIS 2.2.1", "SC-28", "ec2"),
    }
    rules: list[dict[str, str]] = []
    for path in sorted(pol_dir.glob("*.rego")):
        if path.name.endswith("_test.rego"):
            continue
        rule_id = path.stem
        title, severity, cis, nist, service = metadata.get(
            rule_id, (rule_id, "MEDIUM", "CIS", "NIST", "aws")
        )
        rules.append(
            {
                "rule_id": rule_id,
                "filename": path.name,
                "title": title,
                "severity": severity,
                "cis_control": cis,
                "nist_control": nist,
                "service": service,
                "source_rego": path.read_text(encoding="utf-8"),
            }
        )
    return rules
