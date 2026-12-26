from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Scan(Base):
    __tablename__ = "scans"

    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    target_endpoint = Column(String(255), nullable=False)
    region = Column(String(64), nullable=False, default="us-east-1")
    status = Column(String(32), nullable=False, default="COMPLETED")
    posture_score = Column(Float, nullable=False, default=100.0)
    total_findings = Column(Integer, nullable=False, default=0)
    critical_count = Column(Integer, nullable=False, default=0)
    high_count = Column(Integer, nullable=False, default=0)
    medium_count = Column(Integer, nullable=False, default=0)
    low_count = Column(Integer, nullable=False, default=0)
    drift_count = Column(Integer, nullable=False, default=0)
    iam_path_count = Column(Integer, nullable=False, default=0)
    opa_finding_count = Column(Integer, nullable=False, default=0)
    live_finding_count = Column(Integer, nullable=False, default=0)

    findings = relationship("Finding", back_populates="scan", cascade="all, delete-orphan")
    drifts = relationship("DriftRecord", back_populates="scan", cascade="all, delete-orphan")
    iam_paths = relationship("IamAttackPath", back_populates="scan", cascade="all, delete-orphan")


class Finding(Base):
    __tablename__ = "findings"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(Integer, ForeignKey("scans.id", ondelete="CASCADE"), nullable=False, index=True)
    source = Column(String(32), nullable=False)  # LIVE_CSPM | OPA_HARDENED | OPA_VULNERABLE
    rule_id = Column(String(128), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    severity = Column(String(16), nullable=False, index=True)
    cis_control = Column(String(64), nullable=False)
    nist_control = Column(String(64), nullable=False)
    service = Column(String(64), nullable=False)
    resource_id = Column(String(255), nullable=False)
    resource_arn = Column(String(512), nullable=False)
    message = Column(Text, nullable=False)
    expected_value = Column(Text, nullable=False, default="")
    live_value = Column(Text, nullable=False, default="")
    remediation_hcl = Column(Text, nullable=False, default="")
    remediation_cli = Column(Text, nullable=False, default="")

    scan = relationship("Scan", back_populates="findings")


class DriftRecord(Base):
    __tablename__ = "drift_records"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(Integer, ForeignKey("scans.id", ondelete="CASCADE"), nullable=False, index=True)
    rule_id = Column(String(128), nullable=False)
    service = Column(String(64), nullable=False)
    resource_id = Column(String(255), nullable=False)
    resource_arn = Column(String(512), nullable=False)
    attribute = Column(String(128), nullable=False)
    expected_value = Column(Text, nullable=False)
    live_value = Column(Text, nullable=False)
    severity = Column(String(16), nullable=False)
    cis_control = Column(String(64), nullable=False)
    nist_control = Column(String(64), nullable=False)
    remediation_hcl = Column(Text, nullable=False, default="")
    remediation_cli = Column(Text, nullable=False, default="")

    scan = relationship("Scan", back_populates="drifts")


class IamAttackPath(Base):
    __tablename__ = "iam_attack_paths"

    id = Column(Integer, primary_key=True, index=True)
    scan_id = Column(Integer, ForeignKey("scans.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    severity = Column(String(16), nullable=False)
    source_principal = Column(String(255), nullable=False)
    target_principal = Column(String(255), nullable=False)
    blast_radius = Column(String(255), nullable=False)
    cis_control = Column(String(64), nullable=False)
    nist_control = Column(String(64), nullable=False)
    nodes_json = Column(Text, nullable=False)
    edges_json = Column(Text, nullable=False)
    steps_json = Column(Text, nullable=False)
    remediation_hcl = Column(Text, nullable=False, default="")
    remediation_cli = Column(Text, nullable=False, default="")

    scan = relationship("Scan", back_populates="iam_paths")
