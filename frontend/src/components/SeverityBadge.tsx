import { Database, KeyRound, Lock, ScrollText, Server, Shield } from "lucide-react";
import type { Severity } from "../types";

export const SEVERITY_META: Record<
  Severity,
  { text: string; darkText: string; bar: string }
> = {
  CRITICAL: {
    text: "text-[#B91C1C]",
    darkText: "dark:text-[#F87171]",
    bar: "#B91C1C",
  },
  HIGH: {
    text: "text-[#C2410C]",
    darkText: "dark:text-[#FB923C]",
    bar: "#C2410C",
  },
  MEDIUM: {
    text: "text-[#A16207]",
    darkText: "dark:text-[#FACC15]",
    bar: "#A16207",
  },
  LOW: {
    text: "text-[#4B5563]",
    darkText: "dark:text-[#9CA3AF]",
    bar: "#6B7280",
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
      className={`inline-flex items-center font-mono text-[10.5px] font-medium uppercase tracking-[0.04em] px-2 py-0.5 rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] leading-tight whitespace-nowrap ${m.text} ${m.darkText}`}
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
    <span className="inline-flex items-center font-mono text-[10px] font-medium uppercase tracking-[0.03em] px-1.5 py-0.5 rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] text-[#374151] dark:text-[#D1D5DB] leading-tight whitespace-nowrap">
      {label}
    </span>
  );
}

export function StatusTag({ status }: { status: "PASS" | "FAIL" }) {
  const isPass = status === "PASS";
  return (
    <span
      className={`inline-flex items-center font-mono text-[10.5px] font-medium uppercase tracking-[0.04em] px-2 py-0.5 rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] leading-tight whitespace-nowrap ${
        isPass
          ? "text-[#15803D] dark:text-[#4ADE80]"
          : "text-[#B91C1C] dark:text-[#F87171]"
      }`}
      style={{
        borderLeftWidth: "2px",
        borderLeftColor: isPass ? "#15803D" : "#B91C1C",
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
  onClickSeverity,
}: {
  critical: number;
  high: number;
  medium: number;
  low: number;
  onClickSeverity?: (sev: Severity) => void;
}) {
  const segments: Array<{ key: Severity; count: number; color: string }> = [
    { key: "CRITICAL", count: critical, color: "#B91C1C" },
    { key: "HIGH", count: high, color: "#C2410C" },
    { key: "MEDIUM", count: medium, color: "#A16207" },
    { key: "LOW", count: low, color: "#6B7280" },
  ];
  const total = critical + high + medium + low;

  if (total === 0) {
    return (
      <div className="flex items-center gap-2 min-w-[140px]">
        <div className="flex-1 h-[6px] rounded-[2px] bg-[#E5E7EB] dark:bg-[#2A2E37] overflow-hidden">
          <div className="h-full w-full bg-[#15803D]" />
        </div>
        <span className="font-mono text-[10.5px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums w-5 text-right">
          0
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 min-w-[140px]">
      <div className="flex-1 h-[6px] rounded-[2px] bg-[#E5E7EB] dark:bg-[#2A2E37] overflow-hidden flex">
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
              className={`h-full border-r border-white/40 dark:border-[#16181D] last:border-r-0 ${
                onClickSeverity ? "cursor-pointer hover:opacity-80" : "cursor-default"
              }`}
            />
          );
        })}
      </div>
      <span className="font-mono text-[10.5px] text-[#111827] dark:text-[#F3F4F6] tabular-nums w-5 text-right">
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
    <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#374151] dark:text-[#D1D5DB] whitespace-nowrap">
      <Icon size={14} strokeWidth={1.5} className="text-[#6B7280] dark:text-[#9CA3AF]" />
      {meta.label}
    </span>
  );
}
