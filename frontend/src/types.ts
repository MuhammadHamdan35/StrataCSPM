export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface HealthResponse {
  status: string;
  sqlite_ok: boolean;
  sqlite_path: string;
  opa_ok: boolean;
  opa_version: string;
  opa_bin: string;
  moto_ok: boolean;
  aws_endpoint_url: string;
}

export interface ScanSummary {
  id: number;
  created_at: string;
  target_endpoint: string;
  region: string;
  status: string;
  posture_score: number;
  total_findings: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  drift_count: number;
  iam_path_count: number;
  opa_finding_count: number;
  live_finding_count: number;
}

export interface FindingRecord {
  id: number;
  scan_id: number;
  source: string;
  rule_id: string;
  title: string;
  severity: Severity;
  cis_control: string;
  nist_control: string;
  service: string;
  resource_id: string;
  resource_arn: string;
  message: string;
  expected_value: string;
  live_value: string;
  remediation_hcl: string;
  remediation_cli: string;
}

export interface DriftRecord {
  id: number;
  scan_id: number;
  rule_id: string;
  service: string;
  resource_id: string;
  resource_arn: string;
  attribute: string;
  expected_value: string;
  live_value: string;
  severity: Severity;
  cis_control: string;
  nist_control: string;
  remediation_hcl: string;
  remediation_cli: string;
}

export interface IamPathStep {
  principal: string;
  permission: string;
  target: string;
  detail: string;
}

export interface IamAttackPath {
  id: number;
  scan_id: number;
  title: string;
  severity: Severity;
  source_principal: string;
  target_principal: string;
  blast_radius: string;
  cis_control: string;
  nist_control: string;
  nodes: Array<{ id: string; label: string; kind: string }>;
  edges: Array<{ source: string; target: string; permission: string; detail: string }>;
  steps: IamPathStep[];
  remediation_hcl: string;
  remediation_cli: string;
}

export interface ControlCompliance {
  control_id: string;
  framework: string;
  title: string;
  status: "PASS" | "FAIL";
  finding_count: number;
  severity: Severity;
}

export interface ComplianceSummary {
  scan_id: number;
  total_controls: number;
  passed_controls: number;
  failed_controls: number;
  compliance_percent: number;
  controls: ControlCompliance[];
}

export interface PolicyRule {
  rule_id: string;
  filename: string;
  title: string;
  severity: Severity;
  cis_control: string;
  nist_control: string;
  service: string;
  source_rego: string;
}

export type DrawerItem =
  | { kind: "finding"; data: FindingRecord }
  | { kind: "drift"; data: DriftRecord };

export type ViewId =
  | "overview"
  | "findings"
  | "drift"
  | "iam"
  | "policies"
  | "history";
