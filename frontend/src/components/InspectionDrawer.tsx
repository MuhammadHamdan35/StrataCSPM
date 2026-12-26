import { useState } from "react";
import { Check, Copy, Terminal, X } from "lucide-react";
import type { DrawerItem } from "../types";
import { ServiceChip, SeverityBadge } from "./SeverityBadge";
import { CodeDiffView } from "./VisualCharts";

export function InspectorPanel({
  item,
  onClose,
  inline = false,
}: {
  item: DrawerItem | null;
  onClose?: () => void;
  inline?: boolean;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!item) {
    return (
      <div className="stone-card p-8 text-center flex flex-col items-center justify-center min-h-[280px]">
        <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
          No Item Selected
        </div>
        <p className="text-[12.5px] text-[#57534E] dark:text-[#94A3B8] mt-1.5 max-w-xs">
          Select any row in the table to inspect its ARN, baseline diff, Terraform HCL patch, and AWS CLI mitigation.
        </p>
      </div>
    );
  }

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
    <div
      className={
        inline
          ? "stone-card flex flex-col overflow-hidden"
          : "flex flex-col h-full bg-[#F7F5F0] dark:bg-[#121A2A] overflow-hidden"
      }
    >
      <div className="px-4 py-3 border-b border-[#D6D0C4] dark:border-[#22304A] bg-[#E8E4DC]/70 dark:bg-[#0F1624] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <SeverityBadge severity={d.severity} />
          <ServiceChip service={d.service} />
          <span className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8] truncate">
            {d.rule_id}
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="h-7 w-7 flex items-center justify-center rounded-[5px] border border-[#C8C2B6] dark:border-[#22304A] bg-[#F7F5F0] dark:bg-[#121A2A] text-[#57534E] dark:text-[#94A3B8] hover:text-[#1A1D24] dark:hover:text-[#F1F5F9]"
            aria-label="Close inspector"
          >
            <X size={14} strokeWidth={1.6} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.07em] text-[#0F766E] dark:text-[#14B8A6] mb-1">
            {isFinding ? `Finding · ${item.data.source}` : "Out-of-Band Drift"}
          </div>
          <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#1A1D24] dark:text-[#F1F5F9] leading-snug">
            {title}
          </h3>
          {isFinding && (
            <p className="mt-1 text-[12.5px] text-[#57534E] dark:text-[#94A3B8] leading-relaxed">
              {item.data.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 rounded-[6px] border border-[#D6D0C4] dark:border-[#22304A] divide-x divide-[#D6D0C4] dark:divide-[#22304A] bg-[#EDEAE4]/60 dark:bg-[#0F1624]">
          <div className="px-3 py-2">
            <div className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
              Resource
            </div>
            <div className="font-mono text-[11.5px] font-medium text-[#1A1D24] dark:text-[#F1F5F9] mt-0.5 truncate">
              {d.resource_id}
            </div>
          </div>
          <div className="px-3 py-2">
            <div className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
              Controls
            </div>
            <div className="font-mono text-[11.5px] font-medium text-[#1A1D24] dark:text-[#F1F5F9] mt-0.5">
              {d.cis_control} · {d.nist_control}
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
            Resource ARN
          </div>
          <div className="font-mono text-[11px] px-2.5 py-2 rounded-[6px] border border-[#D6D0C4] dark:border-[#22304A] bg-[#EDEAE4]/80 dark:bg-[#0F1624] text-[#1A1D24] dark:text-[#F1F5F9] break-all">
            {d.resource_arn}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
            Baseline vs. Live State
          </div>
          <div className="px-3 py-2 rounded-[6px] border border-[#15803D]/30 bg-[#E3F1E8] dark:border-[#34D399]/30 dark:bg-[#0D2820]">
            <div className="font-mono text-[9.5px] font-semibold uppercase text-[#15803D] dark:text-[#34D399]">
              Expected
            </div>
            <div className="font-mono text-[11px] text-[#1A1D24] dark:text-[#F1F5F9] break-all mt-0.5">
              {d.expected_value}
            </div>
          </div>
          <div className="px-3 py-2 rounded-[6px] border border-[#B91C1C]/30 bg-[#F9E7E5] dark:border-[#F87171]/30 dark:bg-[#2C141A]">
            <div className="font-mono text-[9.5px] font-semibold uppercase text-[#B91C1C] dark:text-[#F87171]">
              Live AWS
            </div>
            <div className="font-mono text-[11px] text-[#1A1D24] dark:text-[#F1F5F9] break-all mt-0.5">
              {d.live_value}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
              Terraform HCL Remediation Diff
            </span>
            <button
              type="button"
              onClick={() => void copyText("hcl", d.remediation_hcl)}
              className="inline-flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-0.5 rounded-[4px] border border-[#C8C2B6] dark:border-[#22304A] bg-[#EDEAE4] dark:bg-[#1B2538] text-[#1A1D24] dark:text-[#F1F5F9] hover:border-[#0F766E] dark:hover:border-[#14B8A6]"
            >
              {copiedKey === "hcl" ? <Check size={11} className="text-[#15803D] dark:text-[#34D399]" /> : <Copy size={11} />}
              {copiedKey === "hcl" ? "Copied" : "Copy"}
            </button>
          </div>
          <CodeDiffView content={d.remediation_hcl} />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
              <Terminal size={11} strokeWidth={1.6} />
              AWS CLI Mitigation
            </span>
            <button
              type="button"
              onClick={() => void copyText("cli", d.remediation_cli)}
              className="inline-flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-0.5 rounded-[4px] border border-[#C8C2B6] dark:border-[#22304A] bg-[#EDEAE4] dark:bg-[#1B2538] text-[#1A1D24] dark:text-[#F1F5F9] hover:border-[#0F766E] dark:hover:border-[#14B8A6]"
            >
              {copiedKey === "cli" ? <Check size={11} className="text-[#15803D] dark:text-[#34D399]" /> : <Copy size={11} />}
              {copiedKey === "cli" ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="obsidian-well p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all text-[#E2E8F0]">
            {d.remediation_cli}
          </pre>
        </div>
      </div>
    </div>
  );
}

export function InspectionDrawer({
  item,
  onClose,
}: {
  item: DrawerItem | null;
  onClose: () => void;
}) {
  if (!item) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-[#0A0F1A]/45"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-y-3 right-3 z-40 w-[calc(100%-24px)] max-w-[540px] rounded-[8px] border border-[#D6D0C4] dark:border-[#22304A] shadow-[0_24px_64px_rgba(0,0,0,0.28)] overflow-hidden">
        <InspectorPanel item={item} onClose={onClose} />
      </div>
    </>
  );
}
