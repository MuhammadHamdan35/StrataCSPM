from __future__ import annotations

import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"
FRONTEND_SRC = FRONTEND_DIR / "src"
DB_PATH = Path(os.getenv("STRATACSPM_DB_PATH") or str(ROOT_DIR / "data" / "stratacspm.db"))
PYTHON_BIN = sys.executable
NPM_BIN = shutil.which("npm") or shutil.which("npm.cmd") or "npm"
OPA_BIN = os.getenv("OPA_BIN") or shutil.which("opa") or "opa"
MOTO_URL = "http://127.0.0.1:5050"
API_URL = "http://127.0.0.1:8000"

BANNED_PATTERNS = [
    ("rounded-full", re.compile(r"rounded-full")),
    ("animate-pulse", re.compile(r"animate-pulse")),
    ("animate-ping", re.compile(r"animate-ping")),
    ("bg-gradient-", re.compile(r"bg-gradient-")),
    ("backdrop-blur", re.compile(r"backdrop-blur")),
    ("CVSS", re.compile(r"CVSS", re.IGNORECASE)),
    ("Nessus", re.compile(r"Nessus", re.IGNORECASE)),
    ("Greenbone", re.compile(r"Greenbone", re.IGNORECASE)),
    ("OpenVAS", re.compile(r"OpenVAS", re.IGNORECASE)),
    ("Vulnerabilities", re.compile(r"Vulnerabilities", re.IGNORECASE)),
]

EMOJI_PATTERN = re.compile(
    "["
    "\U0001F300-\U0001F5FF"
    "\U0001F600-\U0001F64F"
    "\U0001F680-\U0001F6FF"
    "\U0001F700-\U0001F77F"
    "\U0001F780-\U0001F7FF"
    "\U0001F800-\U0001F8FF"
    "\U0001F900-\U0001F9FF"
    "\U0001FA00-\U0001FA6F"
    "\U0001FA70-\U0001FAFF"
    "\u2600-\u26FF"
    "\u2700-\u27BF"
    "]+"
)


def _wait_http(url: str, timeout: float = 25.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if 200 <= resp.status < 300:
                    return
        except Exception:
            time.sleep(0.3)
    raise TimeoutError(f"Timed out waiting for {url}")


def _http_json(method: str, url: str) -> dict | list:
    req = urllib.request.Request(url, method=method, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        assert 200 <= resp.status < 300, f"{method} {url} -> HTTP {resp.status}"
        return json.loads(resp.read().decode("utf-8"))


def static_ui_audit() -> None:
    print("[E2E] Running static UI audit on frontend/src/ ...")
    violations: list[str] = []
    for path in sorted(FRONTEND_SRC.rglob("*")):
        if not path.is_file() or path.suffix not in {".ts", ".tsx", ".css", ".html"}:
            continue
        text = path.read_text(encoding="utf-8")
        # Allow importing third-party library stylesheets (e.g. @xyflow/react/dist/style.css)
        sanitized = "\n".join(
            line for line in text.splitlines() if "@xyflow/react/dist/style.css" not in line
        )
        for label, regex in BANNED_PATTERNS:
            if regex.search(sanitized):
                violations.append(f"{path.relative_to(ROOT_DIR)}: banned pattern '{label}'")
        if EMOJI_PATTERN.search(sanitized):
            violations.append(f"{path.relative_to(ROOT_DIR)}: contains emoji unicode character")
    if violations:
        raise AssertionError("Static UI audit failed:\n" + "\n".join(violations))
    print("[E2E] Static UI audit PASS (0 violations).")


def frontend_build_check() -> None:
    print("[E2E] Running TypeScript typecheck and Vite production build ...")
    env = os.environ.copy()
    tsc = subprocess.run([NPM_BIN, "run", "typecheck"], cwd=FRONTEND_DIR, env=env, capture_output=True, text=True)
    if tsc.returncode != 0:
        raise AssertionError(f"tsc --noEmit failed:\n{tsc.stdout}\n{tsc.stderr}")

    build = subprocess.run([NPM_BIN, "run", "build"], cwd=FRONTEND_DIR, env=env, capture_output=True, text=True)
    if build.returncode != 0:
        raise AssertionError(f"npm run build failed:\n{build.stdout}\n{build.stderr}")
    print("[E2E] Frontend typecheck and production build PASS.")


def live_stack_verify() -> None:
    print("[E2E] Starting live Moto (5050) and FastAPI (8000) ...")
    env = os.environ.copy()
    env["AWS_ENDPOINT_URL"] = MOTO_URL
    env["AWS_DEFAULT_REGION"] = "us-east-1"
    env["AWS_ACCESS_KEY_ID"] = "testing"
    env["AWS_SECRET_ACCESS_KEY"] = "testing"
    env["OPA_BIN"] = OPA_BIN
    env["STRATACSPM_DB_PATH"] = str(DB_PATH)

    moto = subprocess.Popen(
        [PYTHON_BIN, "-m", "moto.server", "-H", "127.0.0.1", "-p", "5050"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        env=env,
    )
    api = subprocess.Popen(
        [PYTHON_BIN, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
        cwd=BACKEND_DIR,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        env=env,
    )

    try:
        _wait_http(f"{MOTO_URL}/moto-api/data.json")
        _wait_http(f"{API_URL}/api/health")

        health = _http_json("GET", f"{API_URL}/api/health")
        assert health["status"] == "ok", f"Unhealthy API: {health}"

        # Clean baseline cycle
        seed = _http_json("POST", f"{API_URL}/api/lab/reset-seed")
        assert seed["status"] == "seeded"
        clean_scan = _http_json("POST", f"{API_URL}/api/scans/run")
        assert clean_scan["drift_count"] == 0, f"Expected 0 drift on clean baseline, got {clean_scan}"
        assert clean_scan["iam_path_count"] == 0, f"Expected 0 IAM paths on clean baseline, got {clean_scan}"
        print(f"[E2E] Clean baseline scan #{clean_scan['id']} PASS (0 drift, 0 IAM paths, score={clean_scan['posture_score']}%).")

        # Drift injection + scan cycle
        drift_res = _http_json("POST", f"{API_URL}/api/lab/simulate-drift")
        assert drift_res["details"]["drift_count"] == 4
        post_scan = _http_json("POST", f"{API_URL}/api/scans/run")
        scan_id = post_scan["id"]
        assert post_scan["drift_count"] >= 4, f"Expected >=4 drifts, got {post_scan}"
        assert post_scan["iam_path_count"] >= 1, f"Expected >=1 IAM attack path, got {post_scan}"
        print(
            f"[E2E] Post-drift scan #{scan_id} PASS "
            f"({post_scan['drift_count']} drifts, {post_scan['iam_path_count']} IAM paths, "
            f"{post_scan['total_findings']} findings, score={post_scan['posture_score']}%)."
        )

        # Verify SQLite persistence
        assert DB_PATH.exists(), f"SQLite DB missing at {DB_PATH}"
        conn = sqlite3.connect(DB_PATH)
        try:
            drift_rows = conn.execute("SELECT COUNT(*) FROM drift_records WHERE scan_id = ?", (scan_id,)).fetchone()[0]
            path_rows = conn.execute("SELECT COUNT(*) FROM iam_attack_paths WHERE scan_id = ?", (scan_id,)).fetchone()[0]
            assert drift_rows >= 4, f"SQLite drift_records mismatch: {drift_rows}"
            assert path_rows >= 1, f"SQLite iam_attack_paths mismatch: {path_rows}"
        finally:
            conn.close()
        print(f"[E2E] SQLite persistence PASS ({drift_rows} drifts, {path_rows} IAM paths persisted).")

        # Validate SARIF 2.1.0 export
        sarif = _http_json("GET", f"{API_URL}/api/scans/{scan_id}/sarif")
        assert sarif["version"] == "2.1.0"
        assert "$schema" in sarif and "runs" in sarif and len(sarif["runs"]) == 1
        assert len(sarif["runs"][0]["results"]) == post_scan["total_findings"]
        print(f"[E2E] SARIF 2.1.0 export PASS ({len(sarif['runs'][0]['results'])} results).")
    finally:
        for proc in (api, moto):
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
        print("[E2E] Stopped temporary Moto and FastAPI processes.")


def main() -> int:
    live_stack_verify()
    frontend_build_check()
    static_ui_audit()
    print("[E2E] ALL CHECKS PASSED.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
