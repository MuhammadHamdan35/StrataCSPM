import { useState } from "react";
import { Check, Copy, Terminal, X } from "lucide-react";
import type { DrawerItem } from "../types";
import { ServiceChip, SeverityBadge } from "./SeverityBadge";
import { CodeDiffView } from "./VisualCharts";

interface InspectionDrawerProps {
  item: DrawerItem | null;
  onClose: () => void;
}

export function InspectionDrawer({ item, onClose }: InspectionDrawerProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!item) return null;

  const isFinding = item.kind === "finding";
  const d = item.data;
  const title = isFinding ? item.data.title : `Drift detected: ${item.data.attribute}`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/25 dark:bg-black/55"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-3 right-3 z-40 w-[calc(100%-24px)] max-w-[560px] rounded-[12px] bg-[#FFFFFF] dark:bg-[#141417] shadow-[0_0_0_1px_rgba(0,0,0,0.10),0_24px_64px_rgba(0,0,0,0.20)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_24px_64px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <SeverityBadge severity={d.severity} />
            <ServiceChip service={d.service} />
            <span className="font-mono text-[11.5px] text-[#666666] dark:text-[#A1A1AA] truncate">
              {d.rule_id}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-7 w-7 flex items-center justify-center rounded-[6px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#1C1C21] text-[#666666] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#FAFAFA] transition-colors"
            aria-label="Close inspector"
          >
            <X size={14} strokeWidth={1.6} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div>
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#0066FF] dark:text-[#3B82F6] mb-1">
              {isFinding ? `Finding · ${item.data.source}` : "Live Drift Record"}
            </div>
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111111] dark:text-[#FAFAFA] leading-snug">
              {title}
            </h2>
            {isFinding && (
              <p className="mt-1.5 text-[12.5px] text-[#666666] dark:text-[#A1A1AA] leading-relaxed">
                {item.data.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 rounded-[8px] border border-black/[0.08] dark:border-white/[0.10] divide-x divide-y divide-black/[0.06] dark:divide-white/[0.08] bg-[#FAFAFA] dark:bg-[#0F0F11]">
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[#71717A]">
                Resource ID
              </div>
              <div className="font-mono text-[12px] font-medium text-[#111111] dark:text-[#FAFAFA] mt-0.5 truncate">
                {d.resource_id}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[#71717A]">
                Framework Controls
              </div>
              <div className="font-mono text-[12px] font-medium text-[#111111] dark:text-[#FAFAFA] mt-0.5">
                {d.cis_control} · {d.nist_control}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#71717A]">
              Resource ARN
            </div>
            <div className="font-mono text-[11.5px] px-3 py-2 rounded-[7px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#0F0F11] text-[#111111] dark:text-[#FAFAFA] break-all">
              {d.resource_arn}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#71717A]">
              Expected vs. Live State
            </div>
            <div className="grid grid-cols-1 gap-2">
              <div className="px-3.5 py-2.5 rounded-[7px] border border-[#ABEFC6] dark:border-[#085D3A] bg-[#ECFDF3] dark:bg-[#0C261B]">
                <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#067647] dark:text-[#47CD89] mb-0.5">
                  Expected Baseline
                </div>
                <div className="font-mono text-[11.5px] text-[#111111] dark:text-[#FAFAFA] break-all">
                  {d.expected_value}
                </div>
              </div>
              <div className="px-3.5 py-2.5 rounded-[7px] border border-[#FDA29B] dark:border-[#912018] bg-[#FEF3F2] dark:bg-[#2A1215]">
                <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#B42318] dark:text-[#F97066] mb-0.5">
                  Live AWS Value
                </div>
                <div className="font-mono text-[11.5px] text-[#111111] dark:text-[#FAFAFA] break-all">
                  {d.live_value}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                Terraform HCL Patch Diff
              </span>
              <button
                type="button"
                onClick={() => void copyText("hcl", d.remediation_hcl)}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-[6px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F4F4F5] dark:bg-[#1C1C21] text-[#111111] dark:text-[#FAFAFA] hover:border-[#0066FF]"
              >
                {copiedKey === "hcl" ? (
                  <Check size={12} className="text-[#18A058]" />
                ) : (
                  <Copy size={12} strokeWidth={1.5} />
                )}
                {copiedKey === "hcl" ? "Copied" : "Copy HCL"}
              </button>
            </div>
            <CodeDiffView content={d.remediation_hcl} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                <Terminal size={12} strokeWidth={1.6} />
                AWS CLI Mitigation
              </span>
              <button
                type="button"
                onClick={() => void copyText("cli", d.remediation_cli)}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-[6px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F4F4F5] dark:bg-[#1C1C21] text-[#111111] dark:text-[#FAFAFA] hover:border-[#0066FF]"
              >
                {copiedKey === "cli" ? (
                  <Check size={12} className="text-[#18A058]" />
                ) : (
                  <Copy size={12} strokeWidth={1.5} />
                )}
                {copiedKey === "cli" ? "Copied" : "Copy CLI"}
              </button>
            </div>
            <pre className="p-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#0D0D10] font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap break-all text-[#111111] dark:text-[#E4E4E7]">
              {d.remediation_cli}
            </pre>
          </div>
        </div>
      </div>
    </>
  );
}
