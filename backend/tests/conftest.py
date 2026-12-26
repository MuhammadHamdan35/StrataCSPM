from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
ROOT_DIR = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

TEST_PORT = 5055
TEST_ENDPOINT = f"http://127.0.0.1:{TEST_PORT}"


def _wait_for_moto(url: str, timeout: float = 20.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"{url}/moto-api/data.json", timeout=2) as resp:
                if 200 <= resp.status < 300:
                    return True
        except Exception:
            time.sleep(0.3)
    return False


@pytest.fixture(scope="session")
def moto_server_url():
    proc = subprocess.Popen(
        [sys.executable, "-m", "moto.server", "-H", "127.0.0.1", "-p", str(TEST_PORT)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        assert _wait_for_moto(TEST_ENDPOINT), f"Moto server failed to start on {TEST_ENDPOINT}"
        yield TEST_ENDPOINT
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


@pytest.fixture(scope="session")
def test_client(moto_server_url: str):
    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = Path(tmpdir) / "test_stratacspm.db"
        os.environ["AWS_ENDPOINT_URL"] = moto_server_url
        os.environ["AWS_DEFAULT_REGION"] = "us-east-1"
        os.environ["DB_PATH"] = str(db_path)

        from app.config import settings
        from app.database import configure_database

        settings.AWS_ENDPOINT_URL = moto_server_url
        settings.DB_PATH = db_path
        configure_database(db_path)

        from fastapi.testclient import TestClient
        from app.main import app

        with TestClient(app) as client:
            yield client

        from app import database

        if database._engine is not None:
            database._engine.dispose()
