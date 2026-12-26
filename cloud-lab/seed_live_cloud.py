from __future__ import annotations

import json
import os
import urllib.request
from pathlib import Path
from typing import Any

import boto3
from botocore.config import Config

DEFAULT_ENDPOINT = "http://127.0.0.1:5050"
DEFAULT_REGION = "us-east-1"
BASELINE_PATH = Path(__file__).resolve().parent / "baseline" / "hardened_aws.json"


def load_baseline(path: Path = BASELINE_PATH) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _client(service: str, endpoint_url: str, region: str) -> Any:
    return boto3.client(
        service,
        endpoint_url=endpoint_url,
        region_name=region,
        aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID", "testing"),
        aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY", "testing"),
        config=Config(retries={"max_attempts": 3, "mode": "standard"}),
    )


def _reset_moto(endpoint_url: str) -> bool:
    if not endpoint_url or "127.0.0.1" not in endpoint_url and "localhost" not in endpoint_url:
        return False
    req = urllib.request.Request(f"{endpoint_url.rstrip('/')}/moto-api/reset", method="POST")
    with urllib.request.urlopen(req, timeout=10) as resp:
        return 200 <= resp.status < 300


def seed_live_cloud(
    endpoint_url: str | None = None,
    region: str | None = None,
    reset: bool = True,
) -> dict[str, Any]:
    endpoint = endpoint_url or os.getenv("AWS_ENDPOINT_URL", DEFAULT_ENDPOINT)
    aws_region = region or os.getenv("AWS_DEFAULT_REGION", DEFAULT_REGION)
    baseline = load_baseline()

    moto_reset_done = False
    if reset:
        moto_reset_done = _reset_moto(endpoint)

    s3 = _client("s3", endpoint, aws_region)
    iam = _client("iam", endpoint, aws_region)
    ec2 = _client("ec2", endpoint, aws_region)
    kms = _client("kms", endpoint, aws_region)
    cloudtrail = _client("cloudtrail", endpoint, aws_region)

    created: dict[str, list[str]] = {
        "s3_buckets": [],
        "iam_users": [],
        "iam_roles": [],
        "security_groups": [],
        "kms_keys": [],
        "cloudtrail_trails": [],
    }

    # 1. S3 Buckets
    for bucket_cfg in baseline["s3_buckets"]:
        name = bucket_cfg["name"]
        try:
            s3.create_bucket(Bucket=name)
        except s3.exceptions.BucketAlreadyOwnedByYou:
            pass
        except s3.exceptions.BucketAlreadyExists:
            pass

        s3.put_bucket_encryption(
            Bucket=name,
            ServerSideEncryptionConfiguration={
                "Rules": [
                    {
                        "ApplyServerSideEncryptionByDefault": {
                            "SSEAlgorithm": bucket_cfg["encryption"]
                        }
                    }
                ]
            },
        )
        s3.put_bucket_versioning(
            Bucket=name,
            VersioningConfiguration={"Status": bucket_cfg["versioning"]},
        )
        pab = bucket_cfg["public_access_block"]
        s3.put_public_access_block(
            Bucket=name,
            PublicAccessBlockConfiguration={
                "BlockPublicAcls": pab["block_public_acls"],
                "IgnorePublicAcls": pab["ignore_public_acls"],
                "BlockPublicPolicy": pab["block_public_policy"],
                "RestrictPublicBuckets": pab["restrict_public_buckets"],
            },
        )
        created["s3_buckets"].append(name)

    # 2. IAM Users
    for user_cfg in baseline["iam_users"]:
        user_name = user_cfg["name"]
        try:
            iam.create_user(UserName=user_name)
        except iam.exceptions.EntityAlreadyExistsException:
            pass
        for pol in user_cfg.get("inline_policies", []):
            iam.put_user_policy(
                UserName=user_name,
                PolicyName=pol["name"],
                PolicyDocument=json.dumps(pol["document"]),
            )
        created["iam_users"].append(user_name)

    # 3. IAM Roles
    for role_cfg in baseline["iam_roles"]:
        role_name = role_cfg["name"]
        try:
            iam.create_role(
                RoleName=role_name,
                AssumeRolePolicyDocument=json.dumps(role_cfg["assume_role_policy"]),
            )
        except iam.exceptions.EntityAlreadyExistsException:
            iam.update_assume_role_policy(
                RoleName=role_name,
                PolicyDocument=json.dumps(role_cfg["assume_role_policy"]),
            )
        for pol in role_cfg.get("inline_policies", []):
            iam.put_role_policy(
                RoleName=role_name,
                PolicyName=pol["name"],
                PolicyDocument=json.dumps(pol["document"]),
            )
        created["iam_roles"].append(role_name)

    # 4. EC2 Security Groups
    vpcs = ec2.describe_vpcs().get("Vpcs", [])
    vpc_id = vpcs[0]["VpcId"] if vpcs else ec2.create_vpc(CidrBlock="10.0.0.0/16")["Vpc"]["VpcId"]

    for sg_cfg in baseline["security_groups"]:
        sg_name = sg_cfg["name"]
        existing = ec2.describe_security_groups(
            Filters=[{"Name": "group-name", "Values": [sg_name]}]
        ).get("SecurityGroups", [])
        if existing:
            sg_id = existing[0]["GroupId"]
        else:
            sg_id = ec2.create_security_group(
                GroupName=sg_name,
                Description=sg_cfg["description"],
                VpcId=vpc_id,
            )["GroupId"]

        for rule in sg_cfg.get("ingress", []):
            ip_permissions = [
                {
                    "IpProtocol": rule["protocol"],
                    "FromPort": rule["from_port"],
                    "ToPort": rule["to_port"],
                    "IpRanges": [{"CidrIp": cidr} for cidr in rule["cidr_blocks"]],
                }
            ]
            try:
                ec2.authorize_security_group_ingress(GroupId=sg_id, IpPermissions=ip_permissions)
            except Exception as exc:
                if "InvalidPermission.Duplicate" not in str(exc):
                    raise
        created["security_groups"].append(f"{sg_name} ({sg_id})")

    # 5. EBS Default Encryption
    if baseline.get("ebs_encryption", {}).get("default_encryption_enabled", True):
        ec2.enable_ebs_encryption_by_default()
    else:
        ec2.disable_ebs_encryption_by_default()

    # 6. KMS Keys
    for kms_cfg in baseline["kms_keys"]:
        alias = kms_cfg["alias"]
        aliases = kms.list_aliases().get("Aliases", [])
        match = next((a for a in aliases if a.get("AliasName") == alias), None)
        if match and match.get("TargetKeyId"):
            key_id = match["TargetKeyId"]
        else:
            key = kms.create_key(Description=kms_cfg["description"])
            key_id = key["KeyMetadata"]["KeyId"]
            kms.create_alias(AliasName=alias, TargetKeyId=key_id)
        if kms_cfg.get("key_rotation_enabled", True):
            kms.enable_key_rotation(KeyId=key_id)
        created["kms_keys"].append(f"{alias} ({key_id})")

    # 7. CloudTrail
    for trail_cfg in baseline["cloudtrail_trails"]:
        trail_name = trail_cfg["name"]
        existing_trails = cloudtrail.describe_trails(trailNameList=[trail_name]).get(
            "trailList", []
        )
        if not existing_trails:
            cloudtrail.create_trail(
                Name=trail_name,
                S3BucketName=trail_cfg["s3_bucket_name"],
                IsMultiRegionTrail=trail_cfg.get("is_multi_region", True),
            )
        if trail_cfg.get("is_logging", True):
            cloudtrail.start_logging(Name=trail_name)
        else:
            cloudtrail.stop_logging(Name=trail_name)
        created["cloudtrail_trails"].append(trail_name)

    return {
        "status": "seeded",
        "endpoint_url": endpoint,
        "region": aws_region,
        "moto_reset": moto_reset_done,
        "ebs_default_encryption": baseline.get("ebs_encryption", {}).get(
            "default_encryption_enabled", True
        ),
        "created": created,
    }


if __name__ == "__main__":
    result = seed_live_cloud()
    print(json.dumps(result, indent=2))
