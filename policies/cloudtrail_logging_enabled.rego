package stratacspm.policies

import rego.v1

deny contains finding if {
	some trail in input.cloudtrail_trails
	object.get(trail, "is_logging", false) != true
	finding := {
		"rule_id": "cloudtrail_logging_enabled",
		"title": "CloudTrail logging is disabled",
		"severity": "HIGH",
		"cis_control": "CIS 3.1",
		"nist_control": "AU-2",
		"service": "cloudtrail",
		"resource": trail.name,
		"message": sprintf("CloudTrail trail '%s' is not actively recording audit events.", [trail.name]),
	}
}
