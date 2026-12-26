package stratacspm.policies

import rego.v1

deny contains finding if {
	some bucket in input.s3_buckets
	pab := object.get(bucket, "public_access_block", {})
	not all_pab_enabled(pab)
	finding := {
		"rule_id": "s3_public_access",
		"title": "S3 bucket public access block disabled",
		"severity": "CRITICAL",
		"cis_control": "CIS 2.1.4",
		"nist_control": "AC-3",
		"service": "s3",
		"resource": bucket.name,
		"message": sprintf("S3 bucket '%s' does not have all four Public Access Block settings enabled.", [bucket.name]),
	}
}

deny contains finding if {
	some bucket in input.s3_buckets
	object.get(bucket, "public_acl", false) == true
	finding := {
		"rule_id": "s3_public_access",
		"title": "S3 bucket has public ACL",
		"severity": "CRITICAL",
		"cis_control": "CIS 2.1.4",
		"nist_control": "AC-3",
		"service": "s3",
		"resource": bucket.name,
		"message": sprintf("S3 bucket '%s' allows public access via a permissive ACL.", [bucket.name]),
	}
}

deny contains finding if {
	some bucket in input.s3_buckets
	object.get(bucket, "public_policy", false) == true
	finding := {
		"rule_id": "s3_public_access",
		"title": "S3 bucket has public bucket policy",
		"severity": "CRITICAL",
		"cis_control": "CIS 2.1.4",
		"nist_control": "AC-3",
		"service": "s3",
		"resource": bucket.name,
		"message": sprintf("S3 bucket '%s' exposes objects via a wildcard Principal bucket policy.", [bucket.name]),
	}
}

all_pab_enabled(pab) if {
	object.get(pab, "block_public_acls", false) == true
	object.get(pab, "ignore_public_acls", false) == true
	object.get(pab, "block_public_policy", false) == true
	object.get(pab, "restrict_public_buckets", false) == true
}
