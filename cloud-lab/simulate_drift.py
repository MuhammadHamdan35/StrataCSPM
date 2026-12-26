from __future__ import annotations

import json
import os
from typing import Any

import boto3
from botocore.config import Config

DEFAULT_ENDPOINT = "http://127.0.0.1:5050"
DEFAULT_REGION = "us-east-1"


def _client(service: str, endpoint_url: str, region: str) -> Any:
    return boto3.client(
        service,
        endpoint_url=endpoint_url,
        region_name=region,
        aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID", "testing"),
        aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY", "testing"),
        config=Config(retries={"max_attempts": 3, "mode": "standard"}),
    )


def simulate_drift(
    endpoint_url: str | None = None,
    region: str | None = None,
) -> dict[str, Any]:
    endpoint = endpoint_url or os.getenv("AWS_ENDPOINT_URL", DEFAULT_ENDPOINT)
    aws_region = region or os.getenv("AWS_DEFAULT_REGION", DEFAULT_REGION)

    ec2 = _client("ec2", endpoint, aws_region)
    s3 = _client("s3", endpoint, aws_region)
    iam = _client("iam", endpoint, aws_region)
    cloudtrail = _client("cloudtrail", endpoint, aws_region)

    injected: list[dict[str, str]] = []

    # Drift 1: Open TCP port 22 (SSH) to 0.0.0.0/0 on production EC2 Security Group
    sgs = ec2.describe_security_groups(
        Filters=[{"Name": "group-name", "Values": ["stratacspm-prod-app-sg"]}]
    ).get("SecurityGroups", [])
    if not sgs:
        raise RuntimeError("Security group stratacspm-prod-app-sg not found. Run seed_live_cloud.py first.")
    sg_id = sgs[0]["GroupId"]
    try:
        ec2.authorize_security_group_ingress(
            GroupId=sg_id,
            IpPermissions=[
                {
                    "IpProtocol": "tcp",
                    "FromPort": 22,
                    "ToPort": 22,
                    "IpRanges": [{"CidrIp": "0.0.0.0/0", "Description": "Out-of-band SSH drift"}],
                }
            ],
        )
    except Exception as exc:
        if "InvalidPermission.Duplicate" not in str(exc):
            raise
    injected.append(
        {
            "drift_type": "sg_open_ssh",
            "service": "ec2",
            "resource": sg_id,
            "detail": "Opened TCP port 22 ingress to 0.0.0.0/0 on stratacspm-prod-app-sg",
        }
    )

    # Drift 2: Delete Public Access Block and attach public-read ACL + policy to S3 bucket
    bucket_name = "stratacspm-prod-data-bucket"
    try:
        s3.delete_public_access_block(Bucket=bucket_name)
    except Exception:
        pass
    try:
        s3.put_bucket_acl(Bucket=bucket_name, ACL="public-read")
    except Exception:
        pass
    public_policy = {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Sid": "OutOfBandPublicRead",
                "Effect": "Allow",
                "Principal": "*",
                "Action": "s3:GetObject",
                "Resource": f"arn:aws:s3:::{bucket_name}/*",
            }
        ],
    }
    s3.put_bucket_policy(Bucket=bucket_name, Policy=json.dumps(public_policy))
    injected.append(
        {
            "drift_type": "s3_public_exposure",
            "service": "s3",
            "resource": bucket_name,
            "detail": "Deleted Public Access Block and attached public-read ACL and wildcard bucket policy",
        }
    )

    # Drift 3: Attach wildcard (*:*) inline policy + iam:PassRole escalation path to dev role
    role_name = "stratacspm-dev-role"
    wildcard_doc = {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Sid": "OutOfBandAdminAccess",
                "Effect": "Allow",
                "Action": ["*"],
                "Resource": ["*"],
            }
        ],
    }
    iam.put_role_policy(
        RoleName=role_name,
        PolicyName="AdministratorAccessInlineDrift",
        PolicyDocument=json.dumps(wildcard_doc),
    )
    passrole_doc = {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Sid": "OutOfBandPassRoleEscalation",
                "Effect": "Allow",
                "Action": ["iam:PassRole", "iam:PutRolePolicy", "sts:AssumeRole"],
                "Resource": [
                    "arn:aws:iam::123456789012:role/stratacspm-ci-role",
                    "arn:aws:iam::123456789012:role/stratacspm-admin-role",
                ],
            }
        ],
    }
    iam.put_role_policy(
        RoleName=role_name,
        PolicyName="PassRoleEscalationDrift",
        PolicyDocument=json.dumps(passrole_doc),
    )
    injected.append(
        {
            "drift_type": "iam_priv_escalation",
            "service": "iam",
            "resource": role_name,
            "detail": "Attached wildcard (*:*) inline policy and iam:PassRole/iam:PutRolePolicy escalation policy",
        }
    )

    # Drift 4: Stop CloudTrail logging on primary trail
    trail_name = "stratacspm-org-trail"
    cloudtrail.stop_logging(Name=trail_name)
    injected.append(
        {
            "drift_type": "cloudtrail_logging_disabled",
            "service": "cloudtrail",
            "resource": trail_name,
            "detail": "Stopped CloudTrail logging on stratacspm-org-trail",
        }
    )

    return {
        "status": "drift_injected",
        "endpoint_url": endpoint,
        "region": aws_region,
        "drift_count": len(injected),
        "injected": injected,
    }


if __name__ == "__main__":
    result = simulate_drift()
    print(json.dumps(result, indent=2))
