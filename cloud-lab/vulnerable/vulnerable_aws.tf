terraform {
  required_version = ">= 1.5.0"
}

provider "aws" {
  region = "us-east-1"
}

# Violation: CIS 2.1.4 (S3 public access block disabled + public-read ACL) and CIS 2.1.1 (no encryption)
resource "aws_s3_bucket" "exposed_data" {
  bucket = "stratacspm-exposed-data-bucket"
  acl    = "public-read"
}

resource "aws_s3_bucket_public_access_block" "exposed_data" {
  bucket                  = aws_s3_bucket.exposed_data.id
  block_public_acls       = false
  block_public_policy     = false
  ignore_public_acls      = false
  restrict_public_buckets = false
}

# Violation: CIS 1.16 (wildcard admin inline policy)
resource "aws_iam_role" "overprivileged_role" {
  name = "stratacspm-overprivileged-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect    = "Allow"
        Principal = { AWS = "arn:aws:iam::123456789012:user/stratacspm-dev-user" }
        Action    = "sts:AssumeRole"
      }
    ]
  })
}

resource "aws_iam_role_policy" "wildcard_admin" {
  name = "wildcard-admin-policy"
  role = aws_iam_role.overprivileged_role.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["*"]
        Resource = ["*"]
      }
    ]
  })
}

# Violation: NIST AC-6(1) (iam:PassRole + privilege escalation)
resource "aws_iam_role_policy" "passrole_escalation" {
  name = "passrole-escalation-policy"
  role = aws_iam_role.overprivileged_role.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["iam:PassRole", "iam:PutRolePolicy"]
        Resource = ["*"]
      }
    ]
  })
}

# Violation: CIS 5.2 (TCP 22 SSH and TCP 3389 RDP open to 0.0.0.0/0)
resource "aws_security_group" "open_admin_sg" {
  name        = "stratacspm-open-admin-sg"
  description = "Insecure security group exposing SSH and RDP"

  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    from_port   = 3389
    to_port     = 3389
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Violation: CIS 3.6 (KMS automatic rotation disabled)
resource "aws_kms_key" "static_key" {
  description         = "Insecure KMS key without rotation"
  enable_key_rotation = false
}

# Violation: CIS 3.1 (CloudTrail logging disabled)
resource "aws_cloudtrail" "disabled_trail" {
  name                  = "stratacspm-disabled-trail"
  s3_bucket_name        = aws_s3_bucket.exposed_data.id
  is_multi_region_trail = false
  enable_logging        = false
}

# Violation: CIS 2.2.1 (EBS default encryption disabled)
resource "aws_ebs_encryption_by_default" "disabled" {
  enabled = false
}
