FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    OPA_BIN=/usr/local/bin/opa \
    STRATACSPM_DB_PATH=/app/data/stratacspm.db

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl ca-certificates \
    && curl -fsSL "https://openpolicyagent.org/downloads/latest/opa_linux_amd64_static" -o /usr/local/bin/opa \
    && chmod 0755 /usr/local/bin/opa \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY backend /app/backend
COPY policies /app/policies
COPY cloud-lab /app/cloud-lab

RUN useradd --create-home --uid 10001 --shell /usr/sbin/nologin stratacspm \
    && mkdir -p /app/data \
    && chown -R stratacspm:stratacspm /app

USER stratacspm

WORKDIR /app/backend

EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -fsS http://127.0.0.1:8000/api/health || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
