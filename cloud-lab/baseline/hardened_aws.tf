terraform {
  required_version = ">= 1.5.0"
}

provider "aws" {
  region = "us-east-1"
}

resource "aws_s3_bucket" "prod_data" {
  bucket = "stratacspm-prod-data-bucket"
}

resource "aws_s3_bucket_versioning" "prod_data" {
  bucket = aws_s3_bucket.prod_data.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "prod_data" {
  bucket = aws_s3_bucket.prod_data.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "prod_data" {
  bucket                  = aws_s3_bucket.prod_data.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket" "audit_logs" {
  bucket = "stratacspm-audit-logs-bucket"
}

resource "aws_s3_bucket_versioning" "audit_logs" {
  bucket = aws_s3_bucket.audit_logs.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "audit_logs" {
  bucket = aws_s3_bucket.audit_logs.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "audit_logs" {
  bucket                  = aws_s3_bucket.audit_logs.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_iam_role" "dev_role" {
  name = "stratacspm-dev-role"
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

resource "aws_iam_role_policy" "dev_readonly" {
  name = "prod-data-readonly"
  role = aws_iam_role.dev_role.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = ["s3:GetObject", "s3:ListBucket"]
        Resource = [
          "arn:aws:s3:::stratacspm-prod-data-bucket",
          "arn:aws:s3:::stratacspm-prod-data-bucket/*"
        ]
      }
    ]
  })
}

resource "aws_security_group" "prod_app_sg" {
  name        = "stratacspm-prod-app-sg"
  description = "Production application security group (restricted internal ingress)"

  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/8"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_kms_key" "prod_cmk" {
  description         = "StrataCSPM production CMK"
  enable_key_rotation = true
}

resource "aws_kms_alias" "prod_cmk" {
  name          = "alias/stratacspm-prod-cmk"
  target_key_id = aws_kms_key.prod_cmk.key_id
}

resource "aws_cloudtrail" "org_trail" {
  name                  = "stratacspm-org-trail"
  s3_bucket_name        = aws_s3_bucket.audit_logs.id
  is_multi_region_trail = true
  enable_logging        = true
}

resource "aws_ebs_encryption_by_default" "enabled" {
  enabled = true
}
