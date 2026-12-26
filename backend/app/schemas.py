from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    status: str
    sqlite_ok: bool
    sqlite_path: str
    opa_ok: bool
    opa_version: str
    opa_bin: str
    moto_ok: bool
    aws_endpoint_url: str


class LabActionResponse(BaseModel):
    status: str
    endpoint_url: str
    region: str
    details: dict[str, Any]


class FindingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    scan_id: int
    source: str
    rule_id: str
    title: str
    severity: str
    cis_control: str
    nist_control: str
    service: str
    resource_id: str
    resource_arn: str
    message: str
    expected_value: str
    live_value: str
    remediation_hcl: str
    remediation_cli: str


class DriftOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    scan_id: int
    rule_id: str
    service: str
    resource_id: str
    resource_arn: str
    attribute: str
    expected_value: str
    live_value: str
    severity: str
    cis_control: str
    nist_control: str
    remediation_hcl: str
    remediation_cli: str


class IamPathStep(BaseModel):
    principal: str
    permission: str
    target: str
    detail: str


class IamAttackPathOut(BaseModel):
    id: int
    scan_id: int
    title: str
    severity: str
    source_principal: str
    target_principal: str
    blast_radius: str
    cis_control: str
    nist_control: str
    nodes: list[dict[str, Any]]
    edges: list[dict[str, Any]]
    steps: list[IamPathStep]
    remediation_hcl: str
    remediation_cli: str


class ScanSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    target_endpoint: str
    region: str
    status: str
    posture_score: float
    total_findings: int
    critical_count: int
    high_count: int
    medium_count: int
    low_count: int
    drift_count: int
    iam_path_count: int
    opa_finding_count: int
    live_finding_count: int


class ControlComplianceOut(BaseModel):
    control_id: str
    framework: str
    title: str
    status: str  # PASS | FAIL
    finding_count: int
    severity: str


class ComplianceSummaryOut(BaseModel):
    scan_id: int
    total_controls: int
    passed_controls: int
    failed_controls: int
    compliance_percent: float
    controls: list[ControlComplianceOut]


class PolicyRuleOut(BaseModel):
    rule_id: str
    filename: str
    title: str
    severity: str
    cis_control: str
    nist_control: str
    service: str
    source_rego: str
