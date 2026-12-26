package stratacspm.policies

import rego.v1

deny contains finding if {
	some role in input.iam_roles
	object.get(role, "is_admin_target", false) != true
	some policy in object.get(role, "inline_policies", [])
	some stmt in object.get(policy.document, "Statement", [])
	stmt.Effect == "Allow"
	has_wildcard(stmt.Action)
	has_wildcard(stmt.Resource)
	finding := {
		"rule_id": "iam_wildcard_admin",
		"title": "IAM inline policy grants wildcard admin privileges",
		"severity": "CRITICAL",
		"cis_control": "CIS 1.16",
		"nist_control": "AC-6",
		"service": "iam",
		"resource": sprintf("%s/%s", [role.name, policy.name]),
		"message": sprintf("IAM role '%s' policy '%s' grants Allow Action '*' on Resource '*'.", [role.name, policy.name]),
	}
}

has_wildcard(val) if {
	is_string(val)
	val in {"*", "*:*"}
}

has_wildcard(val) if {
	is_array(val)
	some item in val
	item in {"*", "*:*"}
}
