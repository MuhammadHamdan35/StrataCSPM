import { useState } from "react";
import { Check, Copy, Terminal, X } from "lucide-react";
import type { DrawerItem } from "../types";
import { SeverityBadge } from "./SeverityBadge";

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
  const expected = d.expected_value;
  const live = d.live_value;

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
      {/* Dim scrim */}
      <div
        className="fixed inset-0 z-30 bg-black/20 dark:bg-black/45"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Floating macOS inspector sheet */}
      <div className="fixed inset-y-3 right-3 z-40 w-[calc(100%-24px)] max-w-[540px] rounded-[14px] border border-black/[0.10] dark:border-white/[0.12] bg-[#FFFFFF] dark:bg-[#1C1C1E] shadow-[0_24px_60px_rgba(0,0,0,0.18)] flex flex-col overflow-hidden">
        <div className="h-13 px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <SeverityBadge severity={d.severity} />
            <span className="font-mono text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] truncate">
              {d.rule_id}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-7 w-7 flex items-center justify-center rounded-[8px] bg-black/[0.04] dark:bg-white/[0.08] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors"
            aria-label="Close inspection sheet"
          >
            <X size={15} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div>
            <div className="text-[11px] font-medium text-[#0071E3] dark:text-[#0A84FF] mb-1">
              {isFinding ? `Finding Inspection · ${item.data.source}` : "Live Drift Inspection"}
            </div>
            <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
              {title}
            </h2>
            {isFinding && (
              <p className="mt-1.5 text-[13px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                {item.data.message}
              </p>
            )}
          </div>

          {/* Grouped Apple metadata card */}
          <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F5F5F7]/60 dark:bg-[#161618] divide-y divide-black/[0.06] dark:divide-white/[0.08] text-[12.5px]">
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <span className="text-[#6E6E73] dark:text-[#98989D]">Service</span>
              <span className="font-mono font-medium uppercase text-[#1D1D1F] dark:text-[#F5F5F7]">
                {d.service}
              </span>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <span className="text-[#6E6E73] dark:text-[#98989D]">Resource ID</span>
              <span className="font-mono text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                {d.resource_id}
              </span>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <span className="text-[#6E6E73] dark:text-[#98989D]">CIS Control</span>
              <span className="font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                {d.cis_control}
              </span>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <span className="text-[#6E6E73] dark:text-[#98989D]">NIST 800-53</span>
              <span className="font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">
                {d.nist_control}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11.5px] font-medium text-[#6E6E73] dark:text-[#98989D]">
              Resource ARN
            </div>
            <div className="font-mono text-[11.5px] px-3.5 py-2.5 rounded-[10px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F5F5F7] dark:bg-[#161618] text-[#1D1D1F] dark:text-[#F5F5F7] break-all">
              {d.resource_arn}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11.5px] font-medium text-[#6E6E73] dark:text-[#98989D]">
              Expected vs. Live State
            </div>
            <div className="grid grid-cols-1 gap-2">
              <div className="px-3.5 py-2.5 rounded-[10px] border border-[#1D8348]/20 bg-[#EDF8F1]/60 dark:border-[#30D158]/25 dark:bg-[#13321D]/60">
                <div className="text-[10.5px] font-semibold text-[#1D8348] dark:text-[#30D158] mb-0.5">
                  Expected baseline
                </div>
                <div className="font-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7] break-all">
                  {expected}
                </div>
              </div>
              <div className="px-3.5 py-2.5 rounded-[10px] border border-[#D70015]/20 bg-[#FFF0F0]/70 dark:border-[#FF453A]/25 dark:bg-[#3A1618]/60">
                <div className="text-[10.5px] font-semibold text-[#D70015] dark:text-[#FF453A] mb-0.5">
                  Live AWS value
                </div>
                <div className="font-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7] break-all">
                  {live}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                Terraform HCL Remediation Patch
              </span>
              <button
                type="button"
                onClick={() => copyText("hcl", d.remediation_hcl)}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium px-2.5 py-1 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] transition-colors"
              >
                {copiedKey === "hcl" ? (
                  <Check size={12} strokeWidth={1.75} className="text-[#1D8348] dark:text-[#30D158]" />
                ) : (
                  <Copy size={12} strokeWidth={1.5} />
                )}
                {copiedKey === "hcl" ? "Copied" : "Copy HCL"}
              </button>
            </div>
            <pre className="p-3.5 rounded-[10px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F5F5F7] dark:bg-[#111113] font-mono text-[11px] leading-relaxed overflow-x-auto text-[#1D1D1F] dark:text-[#F5F5F7]">
              {d.remediation_hcl.split("\n").map((line, idx) => {
                let cls = "block";
                if (line.startsWith("+") && !line.startsWith("+++")) {
                  cls = "block text-[#1D8348] dark:text-[#30D158]";
                } else if (line.startsWith("-") && !line.startsWith("---")) {
                  cls = "block text-[#D70015] dark:text-[#FF453A]";
                } else if (line.startsWith("@@")) {
                  cls = "block text-[#0071E3] dark:text-[#0A84FF]";
                }
                return (
                  <span key={idx} className={cls}>
                    {line}
                  </span>
                );
              })}
            </pre>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                <Terminal size={12} strokeWidth={1.5} />
                AWS CLI Mitigation
              </span>
              <button
                type="button"
                onClick={() => copyText("cli", d.remediation_cli)}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium px-2.5 py-1 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] transition-colors"
              >
                {copiedKey === "cli" ? (
                  <Check size={12} strokeWidth={1.75} className="text-[#1D8348] dark:text-[#30D158]" />
                ) : (
                  <Copy size={12} strokeWidth={1.5} />
                )}
                {copiedKey === "cli" ? "Copied" : "Copy CLI"}
              </button>
            </div>
            <pre className="p-3.5 rounded-[10px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F5F5F7] dark:bg-[#111113] font-mono text-[11px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all text-[#1D1D1F] dark:text-[#F5F5F7]">
              {d.remediation_cli}
            </pre>
          </div>
        </div>
      </div>
    </>
  );
}
