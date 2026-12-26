from __future__ import annotations

from typing import TypedDict


class RemediationPatch(TypedDict):
    hcl: str
    cli: str


def generate_remediation(rule_id: str, resource_id: str = "", extra: str = "") -> RemediationPatch:
    target = resource_id or "target-resource"

    if rule_id == "sg_open_ssh_rdp":
        sg = resource_id or "sg-prod-app"
        return {
            "hcl": (
                f"--- a/cloud-lab/baseline/hardened_aws.tf\n"
                f"+++ b/cloud-lab/baseline/hardened_aws.tf\n"
                f"@@ resource \"aws_security_group\" \"prod_app_sg\" @@\n"
                f"   ingress {{\n"
                f"-    from_port   = 22\n"
                f"-    to_port     = 22\n"
                f"-    protocol    = \"tcp\"\n"
                f"-    cidr_blocks = [\"0.0.0.0/0\"]\n"
                f"+    from_port   = 443\n"
                f"+    to_port     = 443\n"
                f"+    protocol    = \"tcp\"\n"
                f"+    cidr_blocks = [\"10.0.0.0/8\"]\n"
                f"   }}"
            ),
            "cli": (
                f"aws ec2 revoke-security-group-ingress --group-id {sg} "
                f"--protocol tcp --port 22 --cidr 0.0.0.0/0"
            ),
        }

    if rule_id == "s3_public_access":
        bucket = resource_id or "stratacspm-prod-data-bucket"
        return {
            "hcl": (
                f"--- a/cloud-lab/baseline/hardened_aws.tf\n"
                f"+++ b/cloud-lab/baseline/hardened_aws.tf\n"
                f"@@ resource \"aws_s3_bucket_public_access_block\" \"{bucket}\" @@\n"
                f"   bucket                  = \"{bucket}\"\n"
                f"-  block_public_acls       = false\n"
                f"-  block_public_policy     = false\n"
                f"-  ignore_public_acls      = false\n"
                f"-  restrict_public_buckets = false\n"
                f"+  block_public_acls       = true\n"
                f"+  block_public_policy     = true\n"
                f"+  ignore_public_acls      = true\n"
                f"+  restrict_public_buckets = true"
            ),
            "cli": (
                f"aws s3api put-public-access-block --bucket {bucket} "
                f"--public-access-block-configuration "
                f"BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true "
                f"&& aws s3api delete-bucket-policy --bucket {bucket} "
                f"&& aws s3api put-bucket-acl --bucket {bucket} --acl private"
            ),
        }

    if rule_id == "s3_encryption":
        bucket = resource_id or "stratacspm-prod-data-bucket"
        return {
            "hcl": (
                f"--- a/cloud-lab/baseline/hardened_aws.tf\n"
                f"+++ b/cloud-lab/baseline/hardened_aws.tf\n"
                f"+resource \"aws_s3_bucket_server_side_encryption_configuration\" \"enc\" {{\n"
                f"+  bucket = \"{bucket}\"\n"
                f"+  rule {{\n"
                f"+    apply_server_side_encryption_by_default {{\n"
                f"+      sse_algorithm = \"AES256\"\n"
                f"+    }}\n"
                f"+  }}\n"
                f"+}}"
            ),
            "cli": (
                f"aws s3api put-bucket-encryption --bucket {bucket} "
                f"--server-side-encryption-configuration "
                f"'{{\"Rules\":[{{\"ApplyServerSideEncryptionByDefault\":{{\"SSEAlgorithm\":\"AES256\"}}}}]}}'"
            ),
        }

    if rule_id == "iam_wildcard_admin":
        role = target.split("/")[0]
        policy = target.split("/")[1] if "/" in target else (extra or "AdministratorAccessInlineDrift")
        return {
            "hcl": (
                f"--- a/cloud-lab/baseline/hardened_aws.tf\n"
                f"+++ b/cloud-lab/baseline/hardened_aws.tf\n"
                f"@@ resource \"aws_iam_role_policy\" \"{policy}\" @@\n"
                f"   Effect = \"Allow\"\n"
                f"-  Action   = [\"*\"]\n"
                f"-  Resource = [\"*\"]\n"
                f"+  Action   = [\"s3:GetObject\", \"s3:ListBucket\"]\n"
                f"+  Resource = [\"arn:aws:s3:::stratacspm-prod-data-bucket/*\"]"
            ),
            "cli": f"aws iam delete-role-policy --role-name {role} --policy-name {policy}",
        }

    if rule_id == "iam_priv_escalation_passrole":
        role = target.split("/")[0]
        policy = target.split("/")[1] if "/" in target else (extra or "PassRoleEscalationDrift")
        return {
            "hcl": (
                f"--- a/cloud-lab/baseline/hardened_aws.tf\n"
                f"+++ b/cloud-lab/baseline/hardened_aws.tf\n"
                f"@@ resource \"aws_iam_role_policy\" \"{policy}\" @@\n"
                f"   Effect = \"Allow\"\n"
                f"-  Action   = [\"iam:PassRole\", \"iam:PutRolePolicy\", \"sts:AssumeRole\"]\n"
                f"-  Resource = [\"arn:aws:iam::123456789012:role/stratacspm-admin-role\"]\n"
                f"+  Action   = [\"s3:GetObject\"]\n"
                f"+  Resource = [\"arn:aws:s3:::stratacspm-prod-data-bucket/releases/*\"]"
            ),
            "cli": f"aws iam delete-role-policy --role-name {role} --policy-name {policy}",
        }

    if rule_id == "kms_key_rotation":
        key = resource_id or "alias/stratacspm-prod-cmk"
        return {
            "hcl": (
                f"--- a/cloud-lab/baseline/hardened_aws.tf\n"
                f"+++ b/cloud-lab/baseline/hardened_aws.tf\n"
                f"@@ resource \"aws_kms_key\" \"prod_cmk\" @@\n"
                f"-  enable_key_rotation = false\n"
                f"+  enable_key_rotation = true"
            ),
            "cli": f"aws kms enable-key-rotation --key-id {key}",
        }

    if rule_id == "cloudtrail_logging_enabled":
        trail = resource_id or "stratacspm-org-trail"
        return {
            "hcl": (
                f"--- a/cloud-lab/baseline/hardened_aws.tf\n"
                f"+++ b/cloud-lab/baseline/hardened_aws.tf\n"
                f"@@ resource \"aws_cloudtrail\" \"org_trail\" @@\n"
                f"   name                  = \"{trail}\"\n"
                f"-  enable_logging        = false\n"
                f"+  enable_logging        = true"
            ),
            "cli": f"aws cloudtrail start-logging --name {trail}",
        }

    if rule_id == "ebs_default_encryption":
        return {
            "hcl": (
                "--- a/cloud-lab/baseline/hardened_aws.tf\n"
                "+++ b/cloud-lab/baseline/hardened_aws.tf\n"
                "@@ resource \"aws_ebs_encryption_by_default\" \"enabled\" @@\n"
                "-  enabled = false\n"
                "+  enabled = true"
            ),
            "cli": "aws ec2 enable-ebs-encryption-by-default",
        }

    return {
        "hcl": f"# Review resource configuration for {target} against CIS AWS v3.0 baseline.",
        "cli": f"# Inspect resource {target} via AWS CLI",
    }
