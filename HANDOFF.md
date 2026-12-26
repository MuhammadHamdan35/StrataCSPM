# StrataCSPM Handoff

## Portable Runtime
- OS-agnostic configuration in `backend/app/config.py`:
  - `STRATACSPM_DB_PATH` (default `<repo>/data/stratacspm.db`; also honors legacy `DB_PATH`)
  - `OPA_BIN` (auto-resolved via `shutil.which("opa")`)
  - `AWS_ENDPOINT_URL` (default `http://127.0.0.1:5050`)
  - `AWS_DEFAULT_REGION` (default `us-east-1`)
- Deployment modes:
  - Docker Compose (`docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`)
  - Kubernetes (`k8s/namespace.yaml`, `moto.yaml`, `backend.yaml`, `frontend.yaml`, `networkpolicy.yaml`)
  - Local Python + Node (`scripts/run_local.ps1` / `run_local.bat` or direct `uvicorn` + `vite`)

## Architecture Summary
- `cloud-lab/baseline/hardened_aws.json` and `hardened_aws.tf`: Hardened AWS baseline (S3, IAM, EC2 SG, KMS, CloudTrail, EBS default encryption).
- `cloud-lab/vulnerable/vulnerable_aws.tf`: Intentionally misconfigured Terraform HCL covering all 8 OPA rules.
- `cloud-lab/seed_live_cloud.py`: Idempotent Moto reset and boto3 baseline seeder (supports `localhost`, `127.0.0.1`, and container DNS such as `http://moto:5050`).
- `cloud-lab/simulate_drift.py`: Injects 4 out-of-band drifts (`sg_open_ssh`, `s3_public_exposure`, `iam_priv_escalation`, `cloudtrail_logging_disabled`).
- `policies/`: 8 Rego v1 rules mapped to CIS AWS v3.0 & NIST 800-53 plus `policies_test.rego` (18/18 passing).
- `backend/`: FastAPI app, SQLAlchemy SQLite persistence, OPA HCL2 runner, live CSPM scanner, NetworkX IAM attack-path graph analyzer, drift engine, deterministic remediation diffs, SARIF 2.1.0 exporter, and Pytest suite (`backend/tests/test_cspm_api.py`).
- `frontend/`: React + TypeScript + Vite + Tailwind CSS + TanStack Table + `@xyflow/react` + `@dagrejs/dagre` Apple HIG / macOS Instruments style CSPM console.
- `scripts/e2e_verify.py`: End-to-end Moto + FastAPI + SQLite + SARIF 2.1.0 + `tsc --noEmit` + `vite build` + static UI audit.
