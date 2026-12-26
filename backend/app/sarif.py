from __future__ import annotations

from typing import Any

from app.models import Finding, Scan


def _severity_to_level(severity: str) -> str:
    sev = severity.upper()
    if sev in ("CRITICAL", "HIGH"):
        return "error"
    if sev == "MEDIUM":
        return "warning"
    return "note"


def _severity_to_score(severity: str) -> str:
    mapping = {
        "CRITICAL": "9.5",
        "HIGH": "7.8",
        "MEDIUM": "5.3",
        "LOW": "3.1",
    }
    return mapping.get(severity.upper(), "5.0")


def build_sarif(scan: Scan, findings: list[Finding]) -> dict[str, Any]:
    rules_by_id: dict[str, dict[str, Any]] = {}
    results: list[dict[str, Any]] = []

    for f in findings:
        if f.rule_id not in rules_by_id:
            rules_by_id[f.rule_id] = {
                "id": f.rule_id,
                "name": f.title,
                "shortDescription": {"text": f.title},
                "fullDescription": {"text": f.message},
                "defaultConfiguration": {"level": _severity_to_level(f.severity)},
                "properties": {
                    "security-severity": _severity_to_score(f.severity),
                    "severity": f.severity,
                    "cis_control": f.cis_control,
                    "nist_control": f.nist_control,
                    "service": f.service,
                    "tags": ["security", "cloud", f.cis_control, f.nist_control],
                },
            }

        results.append(
            {
                "ruleId": f.rule_id,
                "level": _severity_to_level(f.severity),
                "message": {"text": f.message},
                "locations": [
                    {
                        "physicalLocation": {
                            "artifactLocation": {
                                "uri": f.resource_arn or f.resource_id,
                            },
                            "region": {
                                "startLine": 1,
                                "snippet": {"text": f.live_value or f.resource_id},
                            },
                        },
                        "logicalLocations": [
                            {
                                "name": f.resource_id,
                                "fullyQualifiedName": f.resource_arn,
                                "kind": f.service,
                            }
                        ],
                    }
                ],
                "properties": {
                    "source": f.source,
                    "severity": f.severity,
                    "cis_control": f.cis_control,
                    "nist_control": f.nist_control,
                    "expected_value": f.expected_value,
                    "live_value": f.live_value,
                    "remediation_cli": f.remediation_cli,
                },
                "fixes": (
                    [{"description": {"text": f.remediation_hcl}}]
                    if f.remediation_hcl
                    else []
                ),
            }
        )

    return {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [
            {
                "tool": {
                    "driver": {
                        "name": "StrataCSPM",
                        "version": "1.0.0",
                        "informationUri": "https://github.com/MuhammadHamdan35/StrataCSPM",
                        "rules": list(rules_by_id.values()),
                    }
                },
                "invocations": [
                    {
                        "executionSuccessful": True,
                        "properties": {
                            "scan_id": scan.id,
                            "target_endpoint": scan.target_endpoint,
                            "region": scan.region,
                            "posture_score": scan.posture_score,
                        },
                    }
                ],
                "results": results,
            }
        ],
    }
