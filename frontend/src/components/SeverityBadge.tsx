import type { Severity } from "../types";

export const SEVERITY_STYLES: Record<
  Severity,
  { tag: string; darkTag: string; barColor: string }
> = {
  CRITICAL: {
    tag: "text-[#D70015] border-[#D70015]/20 bg-[#FFF0F0]",
    darkTag: "dark:text-[#FF453A] dark:border-[#FF453A]/30 dark:bg-[#3A1618]",
    barColor: "bg-[#D70015] dark:bg-[#FF453A]",
  },
  HIGH: {
    tag: "text-[#C93400] border-[#C93400]/20 bg-[#FFF5EB]",
    darkTag: "dark:text-[#FF9F0A] dark:border-[#FF9F0A]/30 dark:bg-[#3A2612]",
    barColor: "bg-[#C93400] dark:bg-[#FF9F0A]",
  },
  MEDIUM: {
    tag: "text-[#9A6700] border-[#9A6700]/20 bg-[#FFFBE6]",
    darkTag: "dark:text-[#FFD60A] dark:border-[#FFD60A]/30 dark:bg-[#332B10]",
    barColor: "bg-[#B27B00] dark:bg-[#FFD60A]",
  },
  LOW: {
    tag: "text-[#6E6E73] border-black/[0.10] bg-[#F2F2F7]",
    darkTag: "dark:text-[#98989D] dark:border-white/[0.12] dark:bg-[#2C2C2E]",
    barColor: "bg-[#8E8E93] dark:bg-[#636366]",
  },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const s = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.LOW;
  return (
    <span
      className={`inline-flex items-center font-sans text-[10.5px] font-semibold tracking-[0.01em] px-2 py-0.5 border rounded-[6px] leading-tight ${s.tag} ${s.darkTag}`}
    >
      {severity.charAt(0) + severity.slice(1).toLowerCase()}
    </span>
  );
}

export function StatusTag({ status }: { status: "PASS" | "FAIL" }) {
  const cls =
    status === "PASS"
      ? "text-[#1D8348] border-[#1D8348]/20 bg-[#EDF8F1] dark:text-[#30D158] dark:border-[#30D158]/30 dark:bg-[#13321D]"
      : "text-[#D70015] border-[#D70015]/20 bg-[#FFF0F0] dark:text-[#FF453A] dark:border-[#FF453A]/30 dark:bg-[#3A1618]";
  return (
    <span
      className={`inline-flex items-center font-sans text-[10.5px] font-semibold tracking-[0.01em] px-2 py-0.5 border rounded-[6px] leading-tight ${cls}`}
    >
      {status === "PASS" ? "Pass" : "Fail"}
    </span>
  );
}
