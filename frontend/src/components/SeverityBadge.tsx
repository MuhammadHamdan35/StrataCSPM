import type { Severity } from "../types";

export const SEVERITY_STYLES: Record<Severity, { tag: string; bar: string; darkTag: string }> = {
  CRITICAL: {
    tag: "text-[#991B1B] border-[#FCA5A5] bg-[#FFFFFF]",
    darkTag: "dark:text-[#FCA5A5] dark:border-[#991B1B] dark:bg-[#111827]",
    bar: "border-l-[3px] border-l-[#991B1B]",
  },
  HIGH: {
    tag: "text-[#9A3412] border-[#FDBA74] bg-[#FFFFFF]",
    darkTag: "dark:text-[#FDBA74] dark:border-[#9A3412] dark:bg-[#111827]",
    bar: "border-l-[3px] border-l-[#9A3412]",
  },
  MEDIUM: {
    tag: "text-[#854D0E] border-[#FDE047] bg-[#FFFFFF]",
    darkTag: "dark:text-[#FDE047] dark:border-[#854D0E] dark:bg-[#111827]",
    bar: "border-l-[3px] border-l-[#854D0E]",
  },
  LOW: {
    tag: "text-[#334155] border-[#CBD5E1] bg-[#FFFFFF]",
    darkTag: "dark:text-[#CBD5E1] dark:border-[#475569] dark:bg-[#111827]",
    bar: "border-l-[3px] border-l-[#334155]",
  },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const s = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.LOW;
  return (
    <span
      className={`inline-block font-mono text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 border rounded-[2px] leading-none ${s.tag} ${s.darkTag}`}
    >
      {severity}
    </span>
  );
}

export function StatusTag({ status }: { status: "PASS" | "FAIL" }) {
  const cls =
    status === "PASS"
      ? "text-[#166534] border-[#86EFAC] bg-[#FFFFFF] dark:text-[#86EFAC] dark:border-[#166534] dark:bg-[#111827]"
      : "text-[#991B1B] border-[#FCA5A5] bg-[#FFFFFF] dark:text-[#FCA5A5] dark:border-[#991B1B] dark:bg-[#111827]";
  return (
    <span
      className={`inline-block font-mono text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 border rounded-[2px] leading-none ${cls}`}
    >
      {status}
    </span>
  );
}
