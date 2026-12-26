package stratacspm.policies

import rego.v1

deny contains finding if {
	some bucket in input.s3_buckets
	enc := object.get(bucket, "encryption", "")
	not enc in {"AES256", "aws:kms"}
	finding := {
		"rule_id": "s3_encryption",
		"title": "S3 bucket default encryption missing",
		"severity": "HIGH",
		"cis_control": "CIS 2.1.1",
		"nist_control": "SC-28",
		"service": "s3",
		"resource": bucket.name,
		"message": sprintf("S3 bucket '%s' does not enforce SSE-S3 (AES256) or SSE-KMS (aws:kms) default encryption.", [bucket.name]),
	}
}
