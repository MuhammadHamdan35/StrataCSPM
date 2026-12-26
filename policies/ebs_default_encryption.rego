package stratacspm.policies

import rego.v1

deny contains finding if {
	ebs := input.ebs_encryption
	object.get(ebs, "default_encryption_enabled", false) != true
	finding := {
		"rule_id": "ebs_default_encryption",
		"title": "EBS default encryption is disabled",
		"severity": "HIGH",
		"cis_control": "CIS 2.2.1",
		"nist_control": "SC-28",
		"service": "ec2",
		"resource": "ebs-default-encryption",
		"message": "EC2 account default EBS volume encryption is disabled in this region.",
	}
}
