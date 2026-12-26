import { Database, KeyRound, Lock, ScrollText, Server, Shield } from "lucide-react";
import type { Severity } from "../types";

export const SEVERITY_STYLES: Record<
  Severity,
  { tag: string; darkTag: string; color: string; bgBar: string }
> = {
  CRITICAL: {
    tag: "text-[#B42318] border-[#FDA29B] bg-[#FEF3F2]",
    darkTag: "dark:text-[#F97066] dark:border-[#912018] dark:bg-[#2A1215]",
    color: "#E5484D",
    bgBar: "bg-[#E5484D]",
  },
  HIGH: {
    tag: "text-[#B54708] border-[#FEC84B] bg-[#FFFAEB]",
    darkTag: "dark:text-[#FDB022] dark:border-[#93370D] dark:bg-[#2A1A0D]",
    color: "#F76808",
    bgBar: "bg-[#F76808]",
  },
  MEDIUM: {
    tag: "text-[#854D0E] border-[#FDE047] bg-[#FEFCE8]",
    darkTag: "dark:text-[#FACC15] dark:border-[#713F12] dark:bg-[#25200D]",
    color: "#E5A000",
    bgBar: "bg-[#E5A000]",
  },
  LOW: {
    tag: "text-[#52525B] border-[#E4E4E7] bg-[#F4F4F5]",
    darkTag: "dark:text-[#A1A1AA] dark:border-[#3F3F46] dark:bg-[#1C1C21]",
    color: "#71717A",
    bgBar: "bg-[#71717A]",
  },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const s = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.LOW;
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] px-1.5 py-0.5 border rounded-[5px] leading-tight whitespace-nowrap ${s.tag} ${s.darkTag}`}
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
      className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] px-1.5 py-0.5 border rounded-[5px] leading-tight whitespace-nowrap ${
        isPass
          ? "text-[#067647] border-[#ABEFC6] bg-[#ECFDF3] dark:text-[#47CD89] dark:border-[#085D3A] dark:bg-[#0C261B]"
          : "text-[#B42318] border-[#FDA29B] bg-[#FEF3F2] dark:text-[#F97066] dark:border-[#912018] dark:bg-[#2A1215]"
      }`}
    >
      <span
        className="w-1.5 h-1.5 rounded-[1px] shrink-0"
        style={{ backgroundColor: isPass ? "#18A058" : "#E5484D" }}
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
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium px-2 py-0.5 rounded-[5px] bg-[#F4F4F5] dark:bg-[#1C1C21] text-[#111111] dark:text-[#FAFAFA] border border-black/[0.06] dark:border-white/[0.08] whitespace-nowrap">
      <Icon size={12} strokeWidth={1.6} className="text-[#666666] dark:text-[#A1A1AA]" />
      {meta.label}
    </span>
  );
}
