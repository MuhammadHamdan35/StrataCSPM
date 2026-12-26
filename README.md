# StrataCSPM

StrataCSPM is a local-first Cloud Security Posture Management (CSPM), Policy-as-Code (OPA/Rego v1), IAM Privilege Escalation, and Live Configuration Drift platform designed to run strictly on Windows Drive D with zero cloud spend, zero Docker/Kubernetes dependencies, and zero mock data.

## Console Interface

All screenshots below are rendered from a live post-drift scan against Moto AWS (`http://127.0.0.1:5050`) and FastAPI (`http://127.0.0.1:8000`).

### Overview
Posture KPI strip, thin severity breakdown bar, active escalation alert, and canonical Cloud Resources table rolling up inline IAM policies under their parent role and normalizing EC2 Security Group IDs.

![StrataCSPM Overview](docs/screenshots/overview.png)

### Findings & Remediation Blade
Filterable findings table mapped to CIS AWS v3.0 / NIST 800-53 controls and exposure tags, paired with the slide-over inspection blade displaying the deterministic Terraform HCL diff and AWS CLI mitigation command.

![StrataCSPM Findings and Remediation Inspector](docs/screenshots/findings-inspector.png)

### Configuration Drift
Attribute-level drift comparison between `cloud-lab/baseline/hardened_aws.json` and live AWS API state across EC2 Security Groups, S3, IAM, and CloudTrail.

![StrataCSPM Configuration Drift](docs/screenshots/configuration-drift.png)

### IAM Attack Paths
Directed NetworkX privilege escalation graph showing reachable chains from non-admin IAM principals to full account administrative access, with step-by-step details and remediation output.

![StrataCSPM IAM Attack Paths](docs/screenshots/iam-attack-paths.png)

## Architecture

| Module | Stack | Purpose |
| --- | --- | --- |
| Live AWS Cloud Lab | Moto Server (`moto[server]`) + Boto3 | Emulates IAM, S3, EC2 Security Groups, EBS encryption defaults, KMS, and CloudTrail on `http://127.0.0.1:5050`. Swaps to real AWS via `AWS_ENDPOINT_URL`. |
| Policy-as-Code Engine | Open Policy Agent (Rego v1) | Evaluates Terraform HCL and live AWS JSON snapshots against 8 rules mapped to CIS AWS v3.0 and NIST 800-53 controls. |
| IAM Attack-Path Analyzer | Python + NetworkX | Builds a directed graph of live IAM users, roles, trust policies, and inline policies to detect escalation chains (`sts:AssumeRole`, `iam:PassRole`, `iam:PutRolePolicy`, wildcard `*:*`). |
| Live Drift Detector | FastAPI + Boto3 + SQLite | Diffs `cloud-lab/baseline/hardened_aws.json` against live AWS state and generates deterministic Terraform HCL patch diffs and AWS CLI mitigations. |
| Security Console | React + TypeScript + Vite + Tailwind + TanStack Table | Clean Light/Dark enterprise CSPM console with sortable findings/drift tables, slide-over inspection blade, IAM graph, and SARIF 2.1.0 export. |

## Directory Structure

- `cloud-lab/baseline/` — Hardened AWS JSON baseline (`hardened_aws.json`) and Terraform HCL (`hardened_aws.tf`).
- `cloud-lab/vulnerable/` — Intentionally misconfigured Terraform HCL (`vulnerable_aws.tf`) covering all 8 CIS/NIST policies.
- `cloud-lab/seed_live_cloud.py` — Idempotent Moto AWS reset and baseline provisioner.
- `cloud-lab/simulate_drift.py` — Injects 4 real out-of-band drifts (SSH 0.0.0.0/0, S3 public exposure, IAM wildcard + PassRole escalation, CloudTrail stop).
- `policies/` — 8 Rego v1 security rules plus `policies_test.rego` unit tests.
- `backend/` — FastAPI app, SQLAlchemy SQLite persistence, scanners, SARIF 2.1.0 exporter, and Pytest suite.
- `frontend/` — Enterprise React/TypeScript CSPM console.
- `docs/screenshots/` — Captured live console screenshots.
- `data/` — Local SQLite database (`stratacspm.db`, gitignored).
- `scripts/run_local.ps1` / `run_local.bat` — One-command launcher for Moto (5050), FastAPI (8000), and Vite (5173).
- `scripts/e2e_verify.py` — Full end-to-end verification, frontend build check, and static UI audit.

## Prerequisites (Drive D Only)

- Python virtual environment: `D:\cloudsec\.venv`
- Pip cache: `D:\DevCache\pip`
- npm cache: `D:\DevCache\npm`
- OPA binary: `D:\DevTools\bin\opa.exe`
- Portable Node.js v22 LTS: `D:\DevTools\node`

## Running Locally

```powershell
.\scripts\run_local.ps1
```

Or double-click `D:\cloudsec\run_local.bat`. Open `http://127.0.0.1:5173` in a browser.

Demo workflow in the console:
1. Click **Reset Baseline** to seed the hardened Moto AWS environment.
2. Click **Run Scan** to confirm zero drift and a 100.0% compliance score.
3. Click **Simulate Drift** to inject the 4 live out-of-band mutations.
4. Click **Run Scan** to detect all 4 drifts, 5 deduplicated findings, and 2 IAM privilege escalation paths.
5. Select any row to open the slide-over inspection blade for Expected vs. Live state, Terraform HCL patch diff, and AWS CLI mitigation.
6. Click **Export SARIF** to download a SARIF 2.1.0 report.

## Switching to a Real AWS Account

Unset `AWS_ENDPOINT_URL` (or point it to the target AWS endpoint), export standard read-only AWS credentials, and set `AWS_DEFAULT_REGION`. The backend scanner (`backend/app/config.py`) reads:

- `AWS_ENDPOINT_URL` (default `http://127.0.0.1:5050`)
- `AWS_DEFAULT_REGION` (default `us-east-1`)
- `OPA_BIN` (default `D:\DevTools\bin\opa.exe`)
- `DB_PATH` (default `D:\cloudsec\data\stratacspm.db`)

## Verification Commands

```powershell
# 1. OPA Rego v1 unit tests
D:\DevTools\bin\opa.exe test policies\ -v

# 2. Backend Pytest suite (spins up isolated Moto server on port 5055)
D:\cloudsec\.venv\Scripts\pytest.exe backend\tests -v

# 3. Full E2E verification, TypeScript check, Vite build, and static UI audit
D:\cloudsec\.venv\Scripts\python.exe scripts\e2e_verify.py
```
