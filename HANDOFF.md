# StrataCSPM Handoff

## Environment (Drive D Only)
- Workspace Root: `D:\cloudsec`
- Python Venv: `D:\cloudsec\.venv\Scripts\python.exe` (Python 3.14.7)
- Pip Cache: `D:\DevCache\pip`
- npm Cache: `D:\DevCache\npm`
- OPA Binary: `D:\DevTools\bin\opa.exe` (OPA 1.23.3, Rego v1)
- Portable Node.js: `D:\DevTools\node` (Node v22.24.0, npm 10.9.9)
- SQLite DB: `D:\cloudsec\data\stratacspm.db`

## Phase 1 — Cloud Lab, OPA Policies & Moto Seeder
- `cloud-lab/baseline/hardened_aws.json`: Canonical hardened baseline (2 S3 buckets, 1 IAM user, 3 IAM roles, 1 EC2 SG, 1 KMS CMK, 1 CloudTrail trail, EBS default encryption enabled).
- `cloud-lab/baseline/hardened_aws.tf`: Compliant Terraform HCL (0 OPA violations).
- `cloud-lab/vulnerable/vulnerable_aws.tf`: Intentionally misconfigured Terraform HCL triggering all 8 OPA rules.
- `cloud-lab/seed_live_cloud.py`: Idempotent Moto AWS reset (`POST /moto-api/reset`) and boto3 provisioner.
- `cloud-lab/simulate_drift.py`: Injects 4 real out-of-band drifts (`sg_open_ssh`, `s3_public_exposure`, `iam_priv_escalation`, `cloudtrail_logging_disabled`).
- `policies/`: 8 Rego v1 rules (`s3_public_access`, `s3_encryption`, `iam_wildcard_admin`, `iam_priv_escalation_passrole`, `sg_open_ssh_rdp`, `kms_key_rotation`, `cloudtrail_logging_enabled`, `ebs_default_encryption`) + `policies_test.rego` (18/18 passing).

## Phase 2 — FastAPI CSPM Engine & Pytest Suite
- `backend/app/config.py`: Reads `AWS_ENDPOINT_URL`, `AWS_DEFAULT_REGION`, `OPA_BIN`, `DB_PATH`.
- `backend/app/scanners/opa_runner.py`: HCL2 parser (with quote stripping for `python-hcl2` 8.3.0) + live `opa.exe eval`.
- `backend/app/scanners/aws_cspm.py`: Live boto3 snapshot collector & CSPM evaluator.
- `backend/app/scanners/iam_graph.py`: NetworkX directed IAM graph & privilege escalation chain detector.
- `backend/app/scanners/drift_engine.py`: Attribute-level diff against `hardened_aws.json`.
- `backend/app/remediation.py`: Deterministic Terraform HCL unified diffs + AWS CLI mitigations.
- `backend/app/sarif.py`: SARIF 2.1.0 exporter.
- `backend/app/main.py`: FastAPI REST endpoints:
  - `GET /api/health`
  - `POST /api/lab/reset-seed`
  - `POST /api/lab/simulate-drift`
  - `POST /api/scans/run`
  - `GET /api/scans`, `GET /api/scans/{id}`
  - `GET /api/scans/{id}/findings`, `/drift`, `/iam-paths`, `/compliance`, `/sarif`
  - `GET /api/policies`
- Pytest Suite: `backend/tests/test_cspm_api.py` (6/6 passing against live isolated Moto server on port 5055).

## Phase 3 — Enterprise Console, Scripts, E2E Audit & Docs
- `frontend/`: React 19 + TypeScript + Vite + Tailwind CSS + TanStack Table v8 + Lucide icons.
- Strict Light Mode default + Slate Dark toggle; zero `rounded-full`, `animate-pulse`, `animate-ping`, `bg-gradient-`, `backdrop-blur`, or emojis.
- `scripts/run_local.ps1`: Single-command launcher for Moto (5050), FastAPI (8000), and Vite (5173).
- `scripts/e2e_verify.py`: End-to-end Moto + FastAPI + SQLite + SARIF 2.1.0 + `tsc --noEmit` + `vite build` + static UI audit.
- `README.md`: Architecture, Drive D setup, real AWS switching instructions, and verification commands.
