package stratacspm.policies

import rego.v1

escalation_actions := {
	"iam:PassRole",
	"iam:PutRolePolicy",
	"iam:CreatePolicyVersion",
	"iam:AttachRolePolicy",
}

deny contains finding if {
	some role in input.iam_roles
	object.get(role, "is_admin_target", false) != true
	some policy in object.get(role, "inline_policies", [])
	some stmt in object.get(policy.document, "Statement", [])
	stmt.Effect == "Allow"
	stmt_allows_passrole(stmt.Action)
	finding := {
		"rule_id": "iam_priv_escalation_passrole",
		"title": "IAM policy enables privilege escalation via PassRole",
		"severity": "CRITICAL",
		"cis_control": "CIS 1.16",
		"nist_control": "AC-6(1)",
		"service": "iam",
		"resource": sprintf("%s/%s", [role.name, policy.name]),
		"message": sprintf("IAM role '%s' policy '%s' grants iam:PassRole privilege escalation permissions.", [role.name, policy.name]),
	}
}

stmt_allows_passrole(actions) if {
	is_string(actions)
	actions == "iam:PassRole"
}

stmt_allows_passrole(actions) if {
	is_array(actions)
	some a in actions
	a == "iam:PassRole"
}

stmt_allows_passrole(actions) if {
	is_array(actions)
	some a in actions
	a in escalation_actions
	some b in actions
	b in escalation_actions
	a != b
}
