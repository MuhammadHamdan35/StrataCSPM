from __future__ import annotations

import json
from typing import Any

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from app.config import settings
from app.remediation import generate_remediation

ALL_USERS_URI = "http://acs.amazonaws.com/groups/global/AllUsers"
AUTH_USERS_URI = "http://acs.amazonaws.com/groups/global/AuthenticatedUsers"


def _boto_client(service: str, endpoint_url: str | None = None, region: str | None = None) -> Any:
    return boto3.client(
        service,
        endpoint_url=endpoint_url or settings.AWS_ENDPOINT_URL,
        region_name=region or settings.AWS_REGION,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        config=Config(retries={"max_attempts": 2, "mode": "standard"}, connect_timeout=3, read_timeout=5),
    )


def _as_list(val: Any) -> list[str]:
    if isinstance(val, str):
        return [val]
    if isinstance(val, list):
        return [str(v) for v in val]
    return []


def collect_live_aws_snapshot(
    endpoint_url: str | None = None,
    region: str | None = None,
) -> dict[str, Any]:
    s3 = _boto_client("s3", endpoint_url, region)
    iam = _boto_client("iam", endpoint_url, region)
    ec2 = _boto_client("ec2", endpoint_url, region)
    kms = _boto_client("kms", endpoint_url, region)
    cloudtrail = _boto_client("cloudtrail", endpoint_url, region)

    account_id = "123456789012"
    try:
        sts = _boto_client("sts", endpoint_url, region)
        account_id = sts.get_caller_identity().get("Account", account_id)
    except Exception:
        pass

    # S3 Buckets
    s3_buckets: list[dict[str, Any]] = []
    for b in s3.list_buckets().get("Buckets", []):
        name = b["Name"]
        encryption = ""
        try:
            enc_resp = s3.get_bucket_encryption(Bucket=name)
            rules = enc_resp.get("ServerSideEncryptionConfiguration", {}).get("Rules", [])
            if rules:
                encryption = rules[0].get("ApplyServerSideEncryptionByDefault", {}).get(
                    "SSEAlgorithm", ""
                )
        except ClientError:
            encryption = ""

        pab = {
            "block_public_acls": False,
            "ignore_public_acls": False,
            "block_public_policy": False,
            "restrict_public_buckets": False,
        }
        pab_present = False
        try:
            pab_resp = s3.get_public_access_block(Bucket=name)
            cfg = pab_resp.get("PublicAccessBlockConfiguration", {})
            pab = {
                "block_public_acls": bool(cfg.get("BlockPublicAcls", False)),
                "ignore_public_acls": bool(cfg.get("IgnorePublicAcls", False)),
                "block_public_policy": bool(cfg.get("BlockPublicPolicy", False)),
                "restrict_public_buckets": bool(cfg.get("RestrictPublicBuckets", False)),
            }
            pab_present = True
        except ClientError:
            pab_present = False

        public_acl = False
        try:
            acl_resp = s3.get_bucket_acl(Bucket=name)
            for grant in acl_resp.get("Grants", []):
                grantee = grant.get("Grantee", {})
                if grantee.get("URI") in (ALL_USERS_URI, AUTH_USERS_URI):
                    public_acl = True
        except ClientError:
            pass

        public_policy = False
        bucket_policy_doc: dict[str, Any] | None = None
        try:
            pol_resp = s3.get_bucket_policy(Bucket=name)
            bucket_policy_doc = json.loads(pol_resp.get("Policy", "{}"))
            for stmt in bucket_policy_doc.get("Statement", []):
                if stmt.get("Effect") == "Allow":
                    principal = stmt.get("Principal")
                    if principal == "*" or (
                        isinstance(principal, dict) and principal.get("AWS") == "*"
                    ):
                        public_policy = True
        except ClientError:
            pass

        versioning = "Disabled"
        try:
            ver_resp = s3.get_bucket_versioning(Bucket=name)
            versioning = ver_resp.get("Status", "Disabled")
        except ClientError:
            pass

        s3_buckets.append(
            {
                "name": name,
                "arn": f"arn:aws:s3:::{name}",
                "encryption": encryption,
                "versioning": versioning,
                "public_access_block_present": pab_present,
                "public_access_block": pab,
                "public_acl": public_acl,
                "public_policy": public_policy,
                "bucket_policy": bucket_policy_doc,
            }
        )

    # IAM Users
    iam_users: list[dict[str, Any]] = []
    for u in iam.list_users().get("Users", []):
        uname = u["UserName"]
        inline_policies: list[dict[str, Any]] = []
        for pname in iam.list_user_policies(UserName=uname).get("PolicyNames", []):
            pdoc = iam.get_user_policy(UserName=uname, PolicyName=pname).get("PolicyDocument", {})
            inline_policies.append({"name": pname, "document": pdoc})
        iam_users.append(
            {
                "name": uname,
                "arn": u.get("Arn", f"arn:aws:iam::{account_id}:user/{uname}"),
                "inline_policies": inline_policies,
            }
        )

    # IAM Roles
    iam_roles: list[dict[str, Any]] = []
    for r in iam.list_roles().get("Roles", []):
        rname = r["RoleName"]
        inline_policies = []
        for pname in iam.list_role_policies(RoleName=rname).get("PolicyNames", []):
            pdoc = iam.get_role_policy(RoleName=rname, PolicyName=pname).get("PolicyDocument", {})
            inline_policies.append({"name": pname, "document": pdoc})
        iam_roles.append(
            {
                "name": rname,
                "arn": r.get("Arn", f"arn:aws:iam::{account_id}:role/{rname}"),
                "assume_role_policy": r.get("AssumeRolePolicyDocument", {}),
                "inline_policies": inline_policies,
                "is_admin_target": rname == "stratacspm-admin-role",
            }
        )

    # EC2 Security Groups
    aws_region = region or settings.AWS_REGION
    security_groups: list[dict[str, Any]] = []
    for sg in ec2.describe_security_groups().get("SecurityGroups", []):
        ingress_list: list[dict[str, Any]] = []
        for perm in sg.get("IpPermissions", []):
            cidrs = [ip["CidrIp"] for ip in perm.get("IpRanges", []) if "CidrIp" in ip]
            cidrs += [ip["CidrIpv6"] for ip in perm.get("Ipv6Ranges", []) if "CidrIpv6" in ip]
            ingress_list.append(
                {
                    "protocol": str(perm.get("IpProtocol", "-1")),
                    "from_port": int(perm.get("FromPort", 0)),
                    "to_port": int(perm.get("ToPort", 65535)),
                    "cidr_blocks": cidrs,
                }
            )
        sg_id = sg["GroupId"]
        security_groups.append(
            {
                "group_id": sg_id,
                "name": sg.get("GroupName", sg_id),
                "arn": f"arn:aws:ec2:{aws_region}:{account_id}:security-group/{sg_id}",
                "ingress": ingress_list,
            }
        )

    # EBS Default Encryption
    ebs_enabled = False
    try:
        ebs_resp = ec2.get_ebs_encryption_by_default()
        ebs_enabled = bool(ebs_resp.get("EbsEncryptionByDefault", False))
    except ClientError:
        ebs_enabled = False

    # KMS Keys
    alias_by_key: dict[str, str] = {}
    for a in kms.list_aliases().get("Aliases", []):
        if a.get("TargetKeyId") and not a["AliasName"].startswith("alias/aws/"):
            alias_by_key[a["TargetKeyId"]] = a["AliasName"]

    kms_keys: list[dict[str, Any]] = []
    for k in kms.list_keys().get("Keys", []):
        key_id = k["KeyId"]
        if key_id not in alias_by_key:
            continue
        rotation_enabled = False
        try:
            rot = kms.get_key_rotation_status(KeyId=key_id)
            rotation_enabled = bool(rot.get("KeyRotationEnabled", False))
        except ClientError:
            rotation_enabled = False
        kms_keys.append(
            {
                "key_id": key_id,
                "alias": alias_by_key[key_id],
                "arn": k.get("KeyArn", f"arn:aws:kms:{aws_region}:{account_id}:key/{key_id}"),
                "key_rotation_enabled": rotation_enabled,
            }
        )

    # CloudTrail Trails
    cloudtrail_trails: list[dict[str, Any]] = []
    for t in cloudtrail.describe_trails().get("trailList", []):
        tname = t["Name"]
        is_logging = False
        try:
            st = cloudtrail.get_trail_status(Name=tname)
            is_logging = bool(st.get("IsLogging", False))
        except ClientError:
            is_logging = False
        cloudtrail_trails.append(
            {
                "name": tname,
                "arn": t.get("TrailARN", f"arn:aws:cloudtrail:{aws_region}:{account_id}:trail/{tname}"),
                "s3_bucket_name": t.get("S3BucketName", ""),
                "is_multi_region": bool(t.get("IsMultiRegionTrail", False)),
                "is_logging": is_logging,
            }
        )

    return {
        "account_id": account_id,
        "region": aws_region,
        "s3_buckets": s3_buckets,
        "iam_users": iam_users,
        "iam_roles": iam_roles,
        "security_groups": security_groups,
        "kms_keys": kms_keys,
        "cloudtrail_trails": cloudtrail_trails,
        "ebs_encryption": {"default_encryption_enabled": ebs_enabled},
    }


def evaluate_live_cspm_findings(snapshot: dict[str, Any]) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    region = snapshot["region"]
    account_id = snapshot["account_id"]

    # 1. S3 Public Access & Encryption
    for b in snapshot["s3_buckets"]:
        name = b["name"]
        arn = b["arn"]
        pab = b["public_access_block"]
        if not all(pab.values()) or b["public_acl"] or b["public_policy"]:
            rem = generate_remediation("s3_public_access", resource_id=name)
            live_flags = f"PAB={pab}, public_acl={b['public_acl']}, public_policy={b['public_policy']}"
            findings.append(
                {
                    "source": "LIVE_CSPM",
                    "rule_id": "s3_public_access",
                    "title": "S3 bucket publicly exposed or Public Access Block disabled",
                    "severity": "CRITICAL",
                    "cis_control": "CIS 2.1.4",
                    "nist_control": "AC-3",
                    "service": "s3",
                    "resource_id": name,
                    "resource_arn": arn,
                    "message": (
                        f"S3 bucket '{name}' allows public exposure "
                        f"(public_acl={b['public_acl']}, public_policy={b['public_policy']}, "
                        f"pab_all_enabled={all(pab.values())})."
                    ),
                    "expected_value": "All 4 PAB flags true, public_acl=false, public_policy=false",
                    "live_value": live_flags,
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )
        if b["encryption"] not in ("AES256", "aws:kms"):
            rem = generate_remediation("s3_encryption", resource_id=name)
            findings.append(
                {
                    "source": "LIVE_CSPM",
                    "rule_id": "s3_encryption",
                    "title": "S3 bucket default encryption missing",
                    "severity": "HIGH",
                    "cis_control": "CIS 2.1.1",
                    "nist_control": "SC-28",
                    "service": "s3",
                    "resource_id": name,
                    "resource_arn": arn,
                    "message": f"S3 bucket '{name}' has no default SSE-S3 or SSE-KMS encryption configured.",
                    "expected_value": "AES256 or aws:kms",
                    "live_value": b["encryption"] or "NONE",
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

    # 2. IAM Wildcard Admin & PassRole Escalation (non-admin-target roles)
    escalation_actions = {
        "iam:PassRole",
        "iam:PutRolePolicy",
        "iam:CreatePolicyVersion",
        "iam:AttachRolePolicy",
    }
    for r in snapshot["iam_roles"]:
        if r.get("is_admin_target"):
            continue
        rname = r["name"]
        for pol in r["inline_policies"]:
            pname = pol["name"]
            stmts = pol["document"].get("Statement", [])
            if isinstance(stmts, dict):
                stmts = [stmts]
            for stmt in stmts:
                if stmt.get("Effect") != "Allow":
                    continue
                actions = _as_list(stmt.get("Action"))
                resources = _as_list(stmt.get("Resource"))
                if any(a in ("*", "*:*") for a in actions) and any(res == "*" for res in resources):
                    rem = generate_remediation("iam_wildcard_admin", resource_id=f"{rname}/{pname}", extra=pname)
                    findings.append(
                        {
                            "source": "LIVE_CSPM",
                            "rule_id": "iam_wildcard_admin",
                            "title": "IAM inline policy grants wildcard admin privileges",
                            "severity": "CRITICAL",
                            "cis_control": "CIS 1.16",
                            "nist_control": "AC-6",
                            "service": "iam",
                            "resource_id": f"{rname}/{pname}",
                            "resource_arn": r["arn"],
                            "message": f"IAM role '{rname}' inline policy '{pname}' grants Allow * on Resource *.",
                            "expected_value": "Scoped least-privilege actions and resources",
                            "live_value": f"Action={actions}, Resource={resources}",
                            "remediation_hcl": rem["hcl"],
                            "remediation_cli": rem["cli"],
                        }
                    )
                matched_esc = sorted(set(actions) & escalation_actions)
                if "iam:PassRole" in matched_esc or len(matched_esc) >= 2:
                    rem = generate_remediation("iam_priv_escalation_passrole", resource_id=f"{rname}/{pname}", extra=pname)
                    findings.append(
                        {
                            "source": "LIVE_CSPM",
                            "rule_id": "iam_priv_escalation_passrole",
                            "title": "IAM policy enables privilege escalation via PassRole",
                            "severity": "CRITICAL",
                            "cis_control": "CIS 1.16",
                            "nist_control": "AC-6(1)",
                            "service": "iam",
                            "resource_id": f"{rname}/{pname}",
                            "resource_arn": r["arn"],
                            "message": f"IAM role '{rname}' inline policy '{pname}' grants escalation permissions: {', '.join(matched_esc)}.",
                            "expected_value": "No iam:PassRole or policy mutation permissions",
                            "live_value": f"Action={matched_esc}",
                            "remediation_hcl": rem["hcl"],
                            "remediation_cli": rem["cli"],
                        }
                    )

    # 3. EC2 Security Groups Open SSH / RDP
    for sg in snapshot["security_groups"]:
        for rule in sg["ingress"]:
            for cidr in rule["cidr_blocks"]:
                if cidr not in ("0.0.0.0/0", "::/0"):
                    continue
                for port in (22, 3389):
                    if rule["from_port"] <= port <= rule["to_port"]:
                        rem = generate_remediation("sg_open_ssh_rdp", resource_id=sg["group_id"])
                        findings.append(
                            {
                                "source": "LIVE_CSPM",
                                "rule_id": "sg_open_ssh_rdp",
                                "title": f"Security group exposes TCP port {port} to {cidr}",
                                "severity": "CRITICAL",
                                "cis_control": "CIS 5.2",
                                "nist_control": "SC-7",
                                "service": "ec2",
                                "resource_id": sg["group_id"],
                                "resource_arn": sg["arn"],
                                "message": f"Security group '{sg['name']}' ({sg['group_id']}) allows ingress on TCP port {port} from {cidr}.",
                                "expected_value": "Restricted CIDR (10.0.0.0/8 on TCP 443)",
                                "live_value": f"tcp:{port} from {cidr}",
                                "remediation_hcl": rem["hcl"],
                                "remediation_cli": rem["cli"],
                            }
                        )

    # 4. KMS Key Rotation
    for key in snapshot["kms_keys"]:
        if not key["key_rotation_enabled"]:
            rem = generate_remediation("kms_key_rotation", resource_id=key["alias"])
            findings.append(
                {
                    "source": "LIVE_CSPM",
                    "rule_id": "kms_key_rotation",
                    "title": "KMS customer managed key rotation disabled",
                    "severity": "MEDIUM",
                    "cis_control": "CIS 3.6",
                    "nist_control": "SC-12",
                    "service": "kms",
                    "resource_id": key["alias"],
                    "resource_arn": key["arn"],
                    "message": f"KMS key '{key['alias']}' does not have automatic rotation enabled.",
                    "expected_value": "key_rotation_enabled=true",
                    "live_value": "key_rotation_enabled=false",
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

    # 5. CloudTrail Logging
    for t in snapshot["cloudtrail_trails"]:
        if not t["is_logging"]:
            rem = generate_remediation("cloudtrail_logging_enabled", resource_id=t["name"])
            findings.append(
                {
                    "source": "LIVE_CSPM",
                    "rule_id": "cloudtrail_logging_enabled",
                    "title": "CloudTrail logging is disabled",
                    "severity": "HIGH",
                    "cis_control": "CIS 3.1",
                    "nist_control": "AU-2",
                    "service": "cloudtrail",
                    "resource_id": t["name"],
                    "resource_arn": t["arn"],
                    "message": f"CloudTrail trail '{t['name']}' has stopped recording API audit events.",
                    "expected_value": "is_logging=true",
                    "live_value": "is_logging=false",
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

    # 6. EBS Default Encryption
    if not snapshot["ebs_encryption"]["default_encryption_enabled"]:
        rem = generate_remediation("ebs_default_encryption", resource_id="ebs-default-encryption")
        findings.append(
            {
                "source": "LIVE_CSPM",
                "rule_id": "ebs_default_encryption",
                "title": "EBS default encryption is disabled",
                "severity": "HIGH",
                "cis_control": "CIS 2.2.1",
                "nist_control": "SC-28",
                "service": "ec2",
                "resource_id": "ebs-default-encryption",
                "resource_arn": f"arn:aws:ec2:{region}:{account_id}:ebs-encryption-default",
                "message": "Account default EBS volume encryption is disabled.",
                "expected_value": "default_encryption_enabled=true",
                "live_value": "default_encryption_enabled=false",
                "remediation_hcl": rem["hcl"],
                "remediation_cli": rem["cli"],
            }
        )

    return findings
