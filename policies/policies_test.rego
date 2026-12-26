package stratacspm.policies_test

import rego.v1

import data.stratacspm.policies

has_rule(findings, id) if {
	some f in findings
	f.rule_id == id
}

# 1. s3_public_access
test_s3_public_access_pass if {
	res := policies.deny with input as {
		"s3_buckets": [{
			"name": "safe-bucket",
			"encryption": "AES256",
			"public_access_block": {
				"block_public_acls": true,
				"ignore_public_acls": true,
				"block_public_policy": true,
				"restrict_public_buckets": true,
			},
			"public_acl": false,
			"public_policy": false,
		}],
	}
	not has_rule(res, "s3_public_access")
}

test_s3_public_access_fail_pab if {
	res := policies.deny with input as {
		"s3_buckets": [{
			"name": "open-bucket",
			"encryption": "AES256",
			"public_access_block": {
				"block_public_acls": false,
				"ignore_public_acls": true,
				"block_public_policy": true,
				"restrict_public_buckets": true,
			},
			"public_acl": false,
			"public_policy": false,
		}],
	}
	has_rule(res, "s3_public_access")
}

test_s3_public_access_fail_acl_policy if {
	res := policies.deny with input as {
		"s3_buckets": [{
			"name": "public-policy-bucket",
			"encryption": "AES256",
			"public_access_block": {
				"block_public_acls": true,
				"ignore_public_acls": true,
				"block_public_policy": true,
				"restrict_public_buckets": true,
			},
			"public_acl": true,
			"public_policy": true,
		}],
	}
	has_rule(res, "s3_public_access")
}

# 2. s3_encryption
test_s3_encryption_pass if {
	res := policies.deny with input as {
		"s3_buckets": [{
			"name": "enc-bucket",
			"encryption": "aws:kms",
			"public_access_block": {
				"block_public_acls": true,
				"ignore_public_acls": true,
				"block_public_policy": true,
				"restrict_public_buckets": true,
			},
		}],
	}
	not has_rule(res, "s3_encryption")
}

test_s3_encryption_fail if {
	res := policies.deny with input as {
		"s3_buckets": [{
			"name": "plain-bucket",
			"encryption": "",
			"public_access_block": {
				"block_public_acls": true,
				"ignore_public_acls": true,
				"block_public_policy": true,
				"restrict_public_buckets": true,
			},
		}],
	}
	has_rule(res, "s3_encryption")
}

# 3. iam_wildcard_admin
test_iam_wildcard_admin_pass if {
	res := policies.deny with input as {
		"iam_roles": [{
			"name": "dev-role",
			"inline_policies": [{
				"name": "readonly",
				"document": {
					"Statement": [{
						"Effect": "Allow",
						"Action": ["s3:GetObject"],
						"Resource": ["arn:aws:s3:::safe-bucket/*"],
					}],
				},
			}],
		}],
	}
	not has_rule(res, "iam_wildcard_admin")
}

test_iam_wildcard_admin_fail if {
	res := policies.deny with input as {
		"iam_roles": [{
			"name": "dev-role",
			"inline_policies": [{
				"name": "admin-drift",
				"document": {
					"Statement": [{
						"Effect": "Allow",
						"Action": ["*"],
						"Resource": ["*"],
					}],
				},
			}],
		}],
	}
	has_rule(res, "iam_wildcard_admin")
}

# 4. iam_priv_escalation_passrole
test_iam_passrole_pass if {
	res := policies.deny with input as {
		"iam_roles": [{
			"name": "app-role",
			"inline_policies": [{
				"name": "logs-only",
				"document": {
					"Statement": [{
						"Effect": "Allow",
						"Action": ["logs:PutLogEvents"],
						"Resource": ["arn:aws:logs:us-east-1:123456789012:log-group:/app/*"],
					}],
				},
			}],
		}],
	}
	not has_rule(res, "iam_priv_escalation_passrole")
}

test_iam_passrole_fail if {
	res := policies.deny with input as {
		"iam_roles": [{
			"name": "dev-role",
			"inline_policies": [{
				"name": "esc-policy",
				"document": {
					"Statement": [{
						"Effect": "Allow",
						"Action": ["iam:PassRole", "iam:PutRolePolicy"],
						"Resource": ["*"],
					}],
				},
			}],
		}],
	}
	has_rule(res, "iam_priv_escalation_passrole")
}

# 5. sg_open_ssh_rdp
test_sg_open_ssh_rdp_pass if {
	res := policies.deny with input as {
		"security_groups": [{
			"name": "app-sg",
			"ingress": [{
				"protocol": "tcp",
				"from_port": 443,
				"to_port": 443,
				"cidr_blocks": ["10.0.0.0/8"],
			}],
		}],
	}
	not has_rule(res, "sg_open_ssh_rdp")
}

test_sg_open_ssh_fail if {
	res := policies.deny with input as {
		"security_groups": [{
			"name": "ssh-sg",
			"ingress": [{
				"protocol": "tcp",
				"from_port": 22,
				"to_port": 22,
				"cidr_blocks": ["0.0.0.0/0"],
			}],
		}],
	}
	has_rule(res, "sg_open_ssh_rdp")
}

test_sg_open_rdp_fail if {
	res := policies.deny with input as {
		"security_groups": [{
			"name": "rdp-sg",
			"ingress": [{
				"protocol": "tcp",
				"from_port": 3389,
				"to_port": 3389,
				"cidr_blocks": ["0.0.0.0/0"],
			}],
		}],
	}
	has_rule(res, "sg_open_ssh_rdp")
}

# 6. kms_key_rotation
test_kms_key_rotation_pass if {
	res := policies.deny with input as {
		"kms_keys": [{"alias": "alias/prod-cmk", "key_rotation_enabled": true}],
	}
	not has_rule(res, "kms_key_rotation")
}

test_kms_key_rotation_fail if {
	res := policies.deny with input as {
		"kms_keys": [{"alias": "alias/static-cmk", "key_rotation_enabled": false}],
	}
	has_rule(res, "kms_key_rotation")
}

# 7. cloudtrail_logging_enabled
test_cloudtrail_logging_pass if {
	res := policies.deny with input as {
		"cloudtrail_trails": [{"name": "org-trail", "is_logging": true}],
	}
	not has_rule(res, "cloudtrail_logging_enabled")
}

test_cloudtrail_logging_fail if {
	res := policies.deny with input as {
		"cloudtrail_trails": [{"name": "org-trail", "is_logging": false}],
	}
	has_rule(res, "cloudtrail_logging_enabled")
}

# 8. ebs_default_encryption
test_ebs_default_encryption_pass if {
	res := policies.deny with input as {
		"ebs_encryption": {"default_encryption_enabled": true},
	}
	not has_rule(res, "ebs_default_encryption")
}

test_ebs_default_encryption_fail if {
	res := policies.deny with input as {
		"ebs_encryption": {"default_encryption_enabled": false},
	}
	has_rule(res, "ebs_default_encryption")
}
