import { Database, KeyRound, Lock, ScrollText, Server, Shield } from "lucide-react";
import type { Severity } from "../types";

export const CVSS_SCORE: Record<Severity, number> = {
  CRITICAL: 9.5,
  HIGH: 7.8,
  MEDIUM: 5.3,
  LOW: 3.1,
};

export const SEVERITY_COLORS: Record<
  Severity,
  { hex: string; softBg: string; border: string; text: string; darkBg: string; darkText: string }
> = {
  CRITICAL: {
    hex: "#91243E",
    softBg: "#FDF2F4",
    border: "#91243E",
    text: "#91243E",
    darkBg: "#31131C",
    darkText: "#F87171",
  },
  HIGH: {
    hex: "#DD6B20",
    softBg: "#FFF7ED",
    border: "#DD6B20",
    text: "#B45309",
    darkBg: "#2E1A0E",
    darkText: "#FDBA74",
  },
  MEDIUM: {
    hex: "#D4A017",
    softBg: "#FEFCE8",
    border: "#D4A017",
    text: "#854D0E",
    darkBg: "#2C240F",
    darkText: "#FDE047",
  },
  LOW: {
    hex: "#0972D3",
    softBg: "#EFF6FF",
    border: "#0972D3",
    text: "#0972D3",
    darkBg: "#12243A",
    darkText: "#7CC4FA",
  },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const c = SEVERITY_COLORS[severity] ?? SEVERITY_COLORS.LOW;
  return (
    <span
      className="inline-flex items-center font-mono text-[10px] font-semibold uppercase tracking-[0.04em] px-1.5 py-0.5 rounded-[2px] text-[#FFFFFF] leading-none whitespace-nowrap"
      style={{ backgroundColor: c.hex }}
    >
      {severity}
    </span>
  );
}

export function CvssMeter({ severity }: { severity: Severity }) {
  const score = CVSS_SCORE[severity] ?? 3.1;
  const c = SEVERITY_COLORS[severity] ?? SEVERITY_COLORS.LOW;
  const pct = (score / 10) * 100;
  return (
    <div className="inline-flex items-center gap-2 whitespace-nowrap min-w-[118px]">
      <span
        className="font-mono text-[11px] font-semibold tabular-nums w-7 text-right"
        style={{ color: c.hex }}
      >
        {score.toFixed(1)}
      </span>
      <div className="w-16 h-3 bg-[#E9ECEF] dark:bg-[#263142] border border-[#CFD6DE] dark:border-[#334155] rounded-[2px] overflow-hidden relative">
        <div
          className="h-full transition-all duration-200"
          style={{ width: `${pct}%`, backgroundColor: c.hex }}
        />
      </div>
      <span className="font-mono text-[10px] uppercase text-[#545B64] dark:text-[#9AA5B4]">
        {severity.slice(0, 4)}
      </span>
    </div>
  );
}

export function NessusSeverityBar({
  critical,
  high,
  medium,
  low,
  clean = 0,
  onClickSeverity,
  compact = false,
}: {
  critical: number;
  high: number;
  medium: number;
  low: number;
  clean?: number;
  onClickSeverity?: (sev: Severity) => void;
  compact?: boolean;
}) {
  const items: Array<{ key: Severity | "PASS"; count: number; color: string; label: string }> = [
    { key: "CRITICAL", count: critical, color: "#91243E", label: "Critical" },
    { key: "HIGH", count: high, color: "#DD6B20", label: "High" },
    { key: "MEDIUM", count: medium, color: "#D4A017", label: "Medium" },
    { key: "LOW", count: low, color: "#0972D3", label: "Low" },
  ];
  const totalIssues = critical + high + medium + low;
  if (totalIssues === 0 && clean > 0) {
    items.push({ key: "PASS", count: clean, color: "#1E8E3E", label: "Pass" });
  }
  const sum = items.reduce((acc, i) => acc + i.count, 0);

  if (sum === 0) {
    return (
      <div
        className={`${
          compact ? "h-4" : "h-5"
        } w-full bg-[#1E8E3E] rounded-[2px] flex items-center justify-center font-mono text-[10px] font-semibold text-[#FFFFFF]`}
      >
        CLEAN
      </div>
    );
  }

  return (
    <div
      className={`${
        compact ? "h-4" : "h-5"
      } w-full flex rounded-[2px] overflow-hidden border border-black/10 dark:border-white/10`}
    >
      {items.map((item) => {
        if (item.count === 0) return null;
        const pct = (item.count / sum) * 100;
        const clickable = onClickSeverity && item.key !== "PASS";
        return (
          <button
            key={item.key}
            type="button"
            disabled={!clickable}
            onClick={(e) => {
              if (clickable && item.key !== "PASS") {
                e.stopPropagation();
                onClickSeverity(item.key);
              }
            }}
            title={`${item.label}: ${item.count}`}
            style={{ width: `${Math.max(pct, 10)}%`, backgroundColor: item.color }}
            className={`h-full flex items-center justify-center font-mono text-[10px] font-semibold text-[#FFFFFF] tabular-nums leading-none border-r border-white/25 last:border-r-0 ${
              clickable ? "hover:opacity-85 cursor-pointer" : "cursor-default"
            }`}
          >
            {item.count}
          </button>
        );
      })}
    </div>
  );
}

export function StatusTag({ status }: { status: "PASS" | "FAIL" }) {
  const isPass = status === "PASS";
  return (
    <span
      className={`inline-flex items-center font-mono text-[10px] font-semibold uppercase tracking-[0.04em] px-1.5 py-0.5 rounded-[2px] border leading-none whitespace-nowrap ${
        isPass
          ? "text-[#1E8E3E] border-[#1E8E3E]/40 bg-[#ECFDF3] dark:text-[#4ADE80] dark:border-[#4ADE80]/35 dark:bg-[#0D2818]"
          : "text-[#91243E] border-[#91243E]/40 bg-[#FDF2F4] dark:text-[#F87171] dark:border-[#F87171]/35 dark:bg-[#31131C]"
      }`}
    >
      {isPass ? "PASSED" : "FAILED"}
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
    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium px-1.5 py-0.5 rounded-[2px] bg-[#F4F6F8] dark:bg-[#1D2633] text-[#16191F] dark:text-[#EEF2F6] border border-[#CFD6DE] dark:border-[#2B3647] whitespace-nowrap">
      <Icon size={11} strokeWidth={1.6} className="text-[#545B64] dark:text-[#9AA5B4]" />
      {meta.label}
    </span>
  );
}
