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
    <div className="fixed inset-y-0 right-0 z-40 w-full max-w-[540px] border-l border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] flex flex-col">
      <div className="h-12 px-4 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <SeverityBadge severity={d.severity} />
          <span className="font-mono text-[12px] font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {d.rule_id}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-7 w-7 flex items-center justify-center border border-[#E2E8F0] dark:border-[#1F2937] rounded-[2px] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#94A3B8]"
          aria-label="Close inspection drawer"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
            {isFinding ? `Finding Inspection (${item.data.source})` : "Live Drift Inspection"}
          </div>
          <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
            {title}
          </h2>
          {isFinding && (
            <p className="mt-1.5 text-[12.5px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              {item.data.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 border border-[#E2E8F0] dark:border-[#1F2937] rounded-[2px] divide-x divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
          <div className="p-2.5">
            <div className="text-[10px] font-mono uppercase text-[#475569] dark:text-[#94A3B8]">Service</div>
            <div className="text-[12px] font-mono font-medium text-[#0F172A] dark:text-[#F1F5F9] mt-0.5 uppercase">
              {d.service}
            </div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] font-mono uppercase text-[#475569] dark:text-[#94A3B8]">Resource ID</div>
            <div className="text-[12px] font-mono font-medium text-[#0F172A] dark:text-[#F1F5F9] mt-0.5 break-all">
              {d.resource_id}
            </div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] font-mono uppercase text-[#475569] dark:text-[#94A3B8]">CIS Control</div>
            <div className="text-[12px] font-mono font-medium text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
              {d.cis_control}
            </div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] font-mono uppercase text-[#475569] dark:text-[#94A3B8]">NIST 800-53</div>
            <div className="text-[12px] font-mono font-medium text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
              {d.nist_control}
            </div>
          </div>
        </div>

        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
            Resource ARN
          </div>
          <div className="font-mono text-[11.5px] px-2.5 py-2 border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] break-all">
            {d.resource_arn}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-1">
            Expected vs. Live Attribute State
          </div>
          <div className="border border-[#E2E8F0] dark:border-[#1F2937] rounded-[2px] divide-y divide-[#E2E8F0] dark:divide-[#1F2937] font-mono text-[11.5px]">
            <div className="px-2.5 py-2 bg-[#F8FAFC] dark:bg-[#0B0F17]">
              <span className="text-[#475569] dark:text-[#94A3B8] mr-2 select-none">EXPECTED:</span>
              <span className="text-[#0F172A] dark:text-[#F1F5F9] break-all">{expected}</span>
            </div>
            <div className="px-2.5 py-2 bg-[#FFFFFF] dark:bg-[#111827] border-l-[3px] border-l-[#991B1B]">
              <span className="text-[#991B1B] dark:text-[#FCA5A5] mr-2 select-none">LIVE:    </span>
              <span className="text-[#0F172A] dark:text-[#F1F5F9] break-all">{live}</span>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
              Deterministic Terraform HCL Patch
            </span>
            <button
              type="button"
              onClick={() => copyText("hcl", d.remediation_hcl)}
              className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 border border-[#E2E8F0] dark:border-[#1F2937] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#1D4ED8]"
            >
              {copiedKey === "hcl" ? <Check size={12} strokeWidth={1.5} /> : <Copy size={12} strokeWidth={1.5} />}
              {copiedKey === "hcl" ? "Copied" : "Copy HCL"}
            </button>
          </div>
          <pre className="p-2.5 border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] rounded-[2px] font-mono text-[11px] leading-relaxed overflow-x-auto text-[#0F172A] dark:text-[#F1F5F9]">
            {d.remediation_hcl.split("\n").map((line, idx) => {
              let cls = "block";
              if (line.startsWith("+") && !line.startsWith("+++")) {
                cls = "block text-[#166534] dark:text-[#86EFAC]";
              } else if (line.startsWith("-") && !line.startsWith("---")) {
                cls = "block text-[#991B1B] dark:text-[#FCA5A5]";
              } else if (line.startsWith("@@")) {
                cls = "block text-[#1D4ED8] dark:text-[#93C5FD]";
              }
              return (
                <span key={idx} className={cls}>
                  {line}
                </span>
              );
            })}
          </pre>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
              <Terminal size={12} strokeWidth={1.5} />
              AWS CLI Mitigation
            </span>
            <button
              type="button"
              onClick={() => copyText("cli", d.remediation_cli)}
              className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 border border-[#E2E8F0] dark:border-[#1F2937] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#1D4ED8]"
            >
              {copiedKey === "cli" ? <Check size={12} strokeWidth={1.5} /> : <Copy size={12} strokeWidth={1.5} />}
              {copiedKey === "cli" ? "Copied" : "Copy CLI"}
            </button>
          </div>
          <pre className="p-2.5 border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] rounded-[2px] font-mono text-[11px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-all text-[#0F172A] dark:text-[#F1F5F9]">
            {d.remediation_cli}
          </pre>
        </div>
      </div>
    </div>
  );
}
