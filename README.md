# StrataCSPM

StrataCSPM is a local-first, OS-agnostic Cloud Security Posture Management (CSPM), Policy-as-Code (OPA/Rego v1), IAM Privilege Escalation, and Live Configuration Drift platform with zero cloud spend and zero mock data.

## Console Interface

All screenshots below are rendered from a live post-drift scan against Moto AWS and the FastAPI CSPM backend.

### Overview
Posture KPI strip, segmented severity breakdown bar, escalation callout, and canonical Cloud Resources table rolling up inline IAM policies under their parent role and normalizing EC2 Security Group IDs.

![StrataCSPM Overview](docs/screenshots/overview.png)

### Findings & Remediation Inspector
Filterable findings table mapped to CIS AWS v3.0 / NIST 800-53 controls and exposure tags, paired with the slide-over inspection sheet displaying the deterministic Terraform HCL diff and AWS CLI mitigation command.

![StrataCSPM Findings and Remediation Inspector](docs/screenshots/findings-inspector.png)

### Configuration Drift
Attribute-level drift comparison between `cloud-lab/baseline/hardened_aws.json` and live AWS API state across EC2 Security Groups, S3, IAM, and CloudTrail.

![StrataCSPM Configuration Drift](docs/screenshots/configuration-drift.png)

### IAM Attack Paths
Interactive React Flow + Dagre privilege escalation graph highlighting reachable chains from non-admin IAM principals to full account administrative access, with choke-point emphasis, node inspector, and remediation diffs.

![StrataCSPM IAM Attack Paths](docs/screenshots/iam-attack-paths.png)

## Quick Start

### Option 1: Docker Compose

```bash
docker compose up --build
```

Services:
- Console UI (Nginx reverse-proxying `/api/`): `http://127.0.0.1:5173`
- FastAPI CSPM API: `http://127.0.0.1:8000`
- Moto AWS API: `http://127.0.0.1:5050`

### Option 2: Local Python + Node Setup (Linux, macOS, Windows)

Prerequisites:
- Python 3.11+
- Node.js 20+
- Open Policy Agent (`opa`) binary available on `PATH` (or set `OPA_BIN`)

```bash
# 1. Python environment
python -m venv .venv
# Linux/macOS:
source .venv/bin/activate
# Windows PowerShell:
# .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 2. Frontend dependencies
cd frontend && npm ci && cd ..

# 3. Start services in three terminals
python -m moto.server -H 127.0.0.1 -p 5050
cd backend && uvicorn app.main:app --host 127.0.0.1 --port 8000
cd frontend && npm run dev
```

On Windows, you can also run `.\scripts\run_local.ps1` or double-click `run_local.bat` once `opa` and `npm` are on `PATH`.

Open `http://127.0.0.1:5173`, then run: **Reset Baseline** -> **Run Scan** -> **Simulate Drift** -> **Run Scan**.

## Kubernetes Deployment

Security-hardened manifests live under `k8s/` (non-root `securityContext`, dropped capabilities, resource requests/limits, readiness/liveness probes, PVC-backed SQLite, and default-deny pod-to-pod `NetworkPolicy` rules).

Build the local images and apply the manifests:

```bash
docker build -t stratacspm/backend:latest -f backend/Dockerfile .
docker build -t stratacspm/frontend:latest ./frontend
kubectl apply -f k8s/
kubectl -n stratacspm port-forward svc/frontend 5173:80
```

## Architecture

| Module | Stack | Purpose |
| --- | --- | --- |
| Live AWS Cloud Lab | Moto Server (`moto[server]`) + Boto3 | Emulates IAM, S3, EC2 Security Groups, EBS encryption defaults, KMS, and CloudTrail on `http://127.0.0.1:5050`. Swaps to real AWS via `AWS_ENDPOINT_URL`. |
| Policy-as-Code Engine | Open Policy Agent (Rego v1) | Evaluates Terraform HCL and live AWS JSON snapshots against 8 rules mapped to CIS AWS v3.0 and NIST 800-53 controls. |
| IAM Attack-Path Analyzer | Python + NetworkX | Builds a directed graph of live IAM users, roles, trust policies, and inline policies to detect escalation chains (`sts:AssumeRole`, `iam:PassRole`, `iam:PutRolePolicy`, wildcard `*:*`). |
| Live Drift Detector | FastAPI + Boto3 + SQLite | Diffs `cloud-lab/baseline/hardened_aws.json` against live AWS state and generates deterministic Terraform HCL patch diffs and AWS CLI mitigations. |
| Security Console | React + TypeScript + Vite + Tailwind + TanStack Table + React Flow | Clean Light/Dark CSPM console with sortable findings/drift tables, slide-over inspection sheet, Dagre-laid-out attack-path graph, and SARIF 2.1.0 export. |

## Configuration Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `AWS_ENDPOINT_URL` | `http://127.0.0.1:5050` | Target AWS API endpoint (unset or set to AWS endpoint for live AWS accounts). |
| `AWS_DEFAULT_REGION` | `us-east-1` | Target AWS region. |
| `OPA_BIN` | Auto-resolved via `PATH` | Path to the `opa` CLI binary. |
| `STRATACSPM_DB_PATH` | `<repo>/data/stratacspm.db` | Path to the SQLite database file. |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000` | Frontend API base URL (set to `""` when served behind Nginx reverse proxy). |

## Verification Commands

```bash
# 1. OPA Rego v1 unit tests
opa test policies/ -v

# 2. Backend Pytest suite (spins up isolated Moto server on port 5055)
pytest backend/tests -v

# 3. Full E2E verification, TypeScript check, Vite build, and static UI audit
python scripts/e2e_verify.py
```
