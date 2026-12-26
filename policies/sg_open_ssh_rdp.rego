package stratacspm.policies

import rego.v1

restricted_ports := {22, 3389}

deny contains finding if {
	some sg in input.security_groups
	some rule in object.get(sg, "ingress", [])
	some cidr in object.get(rule, "cidr_blocks", [])
	cidr in {"0.0.0.0/0", "::/0"}
	some port in restricted_ports
	port >= rule.from_port
	port <= rule.to_port
	finding := {
		"rule_id": "sg_open_ssh_rdp",
		"title": "Security group exposes SSH or RDP to the internet",
		"severity": "CRITICAL",
		"cis_control": "CIS 5.2",
		"nist_control": "SC-7",
		"service": "ec2",
		"resource": sg.name,
		"message": sprintf("Security group '%s' allows ingress on TCP port %d from %s.", [sg.name, port, cidr]),
	}
}
