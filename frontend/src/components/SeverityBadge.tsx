import { Database, KeyRound, Lock, ScrollText, Server, Shield } from "lucide-react";
import type { Severity } from "../types";

export const SEVERITY_META: Record<
  Severity,
  { text: string; darkText: string; bar: string }
> = {
  CRITICAL: {
    text: "text-[#D70015]",
    darkText: "dark:text-[#FF453A]",
    bar: "#D70015",
  },
  HIGH: {
    text: "text-[#C93400]",
    darkText: "dark:text-[#FF9F0A]",
    bar: "#C93400",
  },
  MEDIUM: {
    text: "text-[#9A6700]",
    darkText: "dark:text-[#FFD60A]",
    bar: "#9A6700",
  },
  LOW: {
    text: "text-[#6E6E73]",
    darkText: "dark:text-[#A1A1A6]",
    bar: "#86868B",
  },
};

export function getExposureTag(ruleId: string, isDrift = false): string {
  switch (ruleId) {
    case "sg_open_ssh_rdp":
      return "INTERNET-EXPOSED";
    case "s3_public_access":
      return "PUBLIC-EXPOSURE";
    case "iam_wildcard_admin":
    case "iam_priv_escalation_passrole":
      return "PRIV-ESCALATION";
    case "s3_encryption":
    case "ebs_default_encryption":
    case "kms_key_rotation":
      return "DATA-UNENCRYPTED";
    case "cloudtrail_logging_enabled":
      return "LOGGING-DISABLED";
    default:
      return isDrift ? "CONFIG-DRIFT" : "POLICY-VIOLATION";
  }
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const m = SEVERITY_META[severity] ?? SEVERITY_META.LOW;
  return (
    <span
      className={`inline-flex items-center font-mono text-[10px] font-medium uppercase tracking-[0.04em] px-2 py-[3px] rounded-[5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#242426] leading-none whitespace-nowrap ${m.text} ${m.darkText}`}
      style={{ borderLeftWidth: "2px", borderLeftColor: m.bar }}
    >
      {severity}
    </span>
  );
}

export function ExposureTag({
  ruleId,
  isDrift = false,
}: {
  ruleId: string;
  isDrift?: boolean;
}) {
  const label = getExposureTag(ruleId, isDrift);
  return (
    <span className="inline-flex items-center font-mono text-[10px] font-medium uppercase tracking-[0.03em] px-1.5 py-[3px] rounded-[5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F2F2F5] dark:bg-[#242426] text-[#1D1D1F] dark:text-[#F5F5F7] leading-none whitespace-nowrap">
      {label}
    </span>
  );
}

export function StatusTag({ status }: { status: "PASS" | "FAIL" }) {
  const isPass = status === "PASS";
  return (
    <span
      className={`inline-flex items-center font-mono text-[10px] font-medium uppercase tracking-[0.04em] px-2 py-[3px] rounded-[5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#242426] leading-none whitespace-nowrap ${
        isPass
          ? "text-[#248A3D] dark:text-[#30D158]"
          : "text-[#D70015] dark:text-[#FF453A]"
      }`}
      style={{
        borderLeftWidth: "2px",
        borderLeftColor: isPass ? "#248A3D" : "#D70015",
      }}
    >
      {isPass ? "PASS" : "FAIL"}
    </span>
  );
}

export function ResourceSeverityBar({
  critical,
  high,
  medium,
  low,
  driftCount = 0,
  onClickSeverity,
}: {
  critical: number;
  high: number;
  medium: number;
  low: number;
  driftCount?: number;
  onClickSeverity?: (sev: Severity) => void;
}) {
  const segments: Array<{ key: Severity; count: number; color: string }> = [
    { key: "CRITICAL", count: critical, color: "#D70015" },
    { key: "HIGH", count: high, color: "#C93400" },
    { key: "MEDIUM", count: medium, color: "#9A6700" },
    { key: "LOW", count: low, color: "#86868B" },
  ];
  const total = critical + high + medium + low;

  if (total === 0) {
    if (driftCount === 0) {
      return (
        <span className="font-mono text-[11px] text-[#86868B] dark:text-[#A1A1A6]">
          PASS
        </span>
      );
    }
    return (
      <span className="font-mono text-[11px] text-[#86868B] dark:text-[#A1A1A6] tabular-nums">
        0
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2.5 min-w-[140px]">
      <div className="flex-1 h-[6px] rounded-[3px] bg-[#ECECEF] dark:bg-[#2C2C2E] overflow-hidden flex">
        {segments.map((seg) => {
          if (seg.count === 0) return null;
          const pct = (seg.count / total) * 100;
          return (
            <button
              key={seg.key}
              type="button"
              disabled={!onClickSeverity}
              onClick={(e) => {
                if (onClickSeverity) {
                  e.stopPropagation();
                  onClickSeverity(seg.key);
                }
              }}
              title={`${seg.key}: ${seg.count}`}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              className={`h-full border-r border-white/50 dark:border-[#1C1C1E] last:border-r-0 transition-opacity duration-150 ${
                onClickSeverity ? "cursor-pointer hover:opacity-80" : "cursor-default"
              }`}
            />
          );
        })}
      </div>
      <span className="font-mono text-[11px] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums w-5 text-right">
        {total}
      </span>
    </div>
  );
}

const SERVICE_META: Record<string, { label: string; icon: typeof Shield }> = {
  s3: { label: "S3", icon: Database },
  iam: { label: "IAM", icon: KeyRound },
  ec2: { label: "EC2", icon: Server },
  kms: { label: "KMS", icon: Lock },
  cloudtrail: { label: "CloudTrail", icon: ScrollText },
};

export function ServiceLabel({ service }: { service: string }) {
  const key = service.toLowerCase();
  const meta = SERVICE_META[key] ?? { label: service.toUpperCase(), icon: Shield };
  const Icon = meta.icon;
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-nowrap">
      <Icon size={13.5} strokeWidth={1.5} className="text-[#6E6E73] dark:text-[#A1A1A6]" />
      {meta.label}
    </span>
  );
}
