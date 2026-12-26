import { Database, KeyRound, Lock, ScrollText, Server, Shield } from "lucide-react";
import type { Severity } from "../types";

export const SEVERITY_STYLES: Record<
  Severity,
  { tag: string; darkTag: string; color: string }
> = {
  CRITICAL: {
    tag: "text-[#B91C1C] border-[#B91C1C]/35 bg-[#F9E7E5]",
    darkTag: "dark:text-[#F87171] dark:border-[#F87171]/35 dark:bg-[#2C141A]",
    color: "#DC2626",
  },
  HIGH: {
    tag: "text-[#C2410C] border-[#C2410C]/35 bg-[#FAECDF]",
    darkTag: "dark:text-[#FB923C] dark:border-[#FB923C]/35 dark:bg-[#2C1B12]",
    color: "#EA580C",
  },
  MEDIUM: {
    tag: "text-[#B45309] border-[#B45309]/35 bg-[#F9F1DB]",
    darkTag: "dark:text-[#FBBF24] dark:border-[#FBBF24]/35 dark:bg-[#292211]",
    color: "#D97706",
  },
  LOW: {
    tag: "text-[#57534E] border-[#C8C2B6] bg-[#EAE6DE]",
    darkTag: "dark:text-[#94A3B8] dark:border-[#334155] dark:bg-[#1B2436]",
    color: "#78716C",
  },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const s = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.LOW;
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.05em] px-1.5 py-0.5 border rounded-[4px] leading-tight whitespace-nowrap ${s.tag} ${s.darkTag}`}
    >
      <span
        className="w-1.5 h-1.5 rounded-[1px] shrink-0"
        style={{ backgroundColor: s.color }}
      />
      {severity}
    </span>
  );
}

export function StatusTag({ status }: { status: "PASS" | "FAIL" }) {
  const isPass = status === "PASS";
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.05em] px-1.5 py-0.5 border rounded-[4px] leading-tight whitespace-nowrap ${
        isPass
          ? "text-[#15803D] border-[#15803D]/30 bg-[#E3F1E8] dark:text-[#34D399] dark:border-[#34D399]/35 dark:bg-[#0D2820]"
          : "text-[#B91C1C] border-[#B91C1C]/35 bg-[#F9E7E5] dark:text-[#F87171] dark:border-[#F87171]/35 dark:bg-[#2C141A]"
      }`}
    >
      <span
        className="w-1.5 h-1.5 rounded-[1px] shrink-0"
        style={{ backgroundColor: isPass ? "#15803D" : "#DC2626" }}
      />
      {isPass ? "PASS" : "FAIL"}
    </span>
  );
}

const SERVICE_META: Record<string, { label: string; icon: typeof Shield }> = {
  s3: { label: "S3", icon: Database },
  iam: { label: "IAM", icon: KeyRound },
  ec2: { label: "EC2", icon: Server },
  kms: { label: "KMS", icon: Lock },
  cloudtrail: { label: "CloudTrail", icon: ScrollText },
};

export function ServiceChip({ service }: { service: string }) {
  const key = service.toLowerCase();
  const meta = SERVICE_META[key] ?? { label: service.toUpperCase(), icon: Shield };
  const Icon = meta.icon;
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium px-2 py-0.5 rounded-[4px] bg-[#E8E4DC] dark:bg-[#1B2538] text-[#1A1D24] dark:text-[#F1F5F9] border border-[#D2CCC0] dark:border-[#2A3954] whitespace-nowrap">
      <Icon size={12} strokeWidth={1.6} className="text-[#0F766E] dark:text-[#14B8A6]" />
      {meta.label}
    </span>
  );
}
