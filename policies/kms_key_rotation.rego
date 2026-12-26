package stratacspm.policies

import rego.v1

deny contains finding if {
	some key in input.kms_keys
	object.get(key, "key_rotation_enabled", false) != true
	key_ref := object.get(key, "alias", object.get(key, "key_id", "unknown-kms-key"))
	finding := {
		"rule_id": "kms_key_rotation",
		"title": "KMS customer managed key rotation disabled",
		"severity": "MEDIUM",
		"cis_control": "CIS 3.6",
		"nist_control": "SC-12",
		"service": "kms",
		"resource": key_ref,
		"message": sprintf("KMS key '%s' does not have automatic annual key rotation enabled.", [key_ref]),
	}
}
