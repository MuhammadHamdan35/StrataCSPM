from __future__ import annotations

import os
import shutil
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings:
    AWS_ENDPOINT_URL: str = os.getenv("AWS_ENDPOINT_URL", "http://127.0.0.1:5050")
    AWS_REGION: str = os.getenv("AWS_DEFAULT_REGION", "us-east-1")
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID", "testing")
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY", "testing")
    OPA_BIN: str = os.getenv("OPA_BIN") or shutil.which("opa") or "opa"
    DB_PATH: Path = Path(
        os.getenv("STRATACSPM_DB_PATH")
        or os.getenv("DB_PATH")
        or str(BASE_DIR / "data" / "stratacspm.db")
    )
    POLICIES_DIR: Path = Path(os.getenv("POLICIES_DIR", str(BASE_DIR / "policies")))
    CLOUD_LAB_DIR: Path = Path(os.getenv("CLOUD_LAB_DIR", str(BASE_DIR / "cloud-lab")))
    BASELINE_JSON: Path = CLOUD_LAB_DIR / "baseline" / "hardened_aws.json"
    HARDENED_TF: Path = CLOUD_LAB_DIR / "baseline" / "hardened_aws.tf"
    VULNERABLE_TF: Path = CLOUD_LAB_DIR / "vulnerable" / "vulnerable_aws.tf"
    CORS_ORIGINS: list[str] = [
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ]


settings = Settings()
