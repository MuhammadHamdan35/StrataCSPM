import { ArrowRight, Check, Copy } from "lucide-react";
import { useState } from "react";
import type { IamAttackPath } from "../types";
import { SeverityBadge } from "./SeverityBadge";

interface IamPathsViewProps {
  paths: IamAttackPath[];
}

export function IamPathsView({ paths }: IamPathsViewProps) {
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const copyCli = async (id: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  if (paths.length === 0) {
    return (
      <div className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] p-8 text-center">
        <div className="font-mono text-[12px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
          NO PRIVILEGE ESCALATION CHAINS DETECTED
        </div>
        <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] mt-1">
          No directed path exists from non-admin IAM principals to full account admin (*:*) in the latest scan.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {paths.map((p) => (
        <div
          key={p.id}
          className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] border-l-[3px] border-l-[#991B1B]"
        >
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <SeverityBadge severity={p.severity} />
              <span className="font-mono text-[12px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {p.title}
              </span>
            </div>
            <div className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8]">
              {p.cis_control} / {p.nist_control}
            </div>
          </div>

          <div className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11.5px]">
              <div className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] p-2.5 rounded-[2px]">
                <div className="text-[10px] font-mono uppercase text-[#475569] dark:text-[#94A3B8]">Source Principal</div>
                <div className="font-mono text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">{p.source_principal}</div>
              </div>
              <div className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] p-2.5 rounded-[2px]">
                <div className="text-[10px] font-mono uppercase text-[#475569] dark:text-[#94A3B8]">Target Privilege</div>
                <div className="font-mono text-[#991B1B] dark:text-[#FCA5A5] mt-0.5">{p.target_principal}</div>
              </div>
              <div className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] p-2.5 rounded-[2px]">
                <div className="text-[10px] font-mono uppercase text-[#475569] dark:text-[#94A3B8]">Blast Radius</div>
                <div className="text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">{p.blast_radius}</div>
              </div>
            </div>

            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] mb-2">
                Step-by-Step Escalation Chain (principal -&gt; permission -&gt; target)
              </div>
              <div className="space-y-2">
                {p.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center gap-2 border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] px-3 py-2 rounded-[2px] font-mono text-[11.5px]"
                  >
                    <span className="text-[10px] text-[#475569] dark:text-[#94A3B8] tabular-nums w-5">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="px-1.5 py-0.5 border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9]">
                      {step.principal}
                    </span>
                    <ArrowRight size={13} strokeWidth={1.5} className="text-[#475569] dark:text-[#94A3B8]" />
                    <span className="px-1.5 py-0.5 border border-[#FCA5A5] dark:border-[#991B1B] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] text-[#991B1B] dark:text-[#FCA5A5]">
                      {step.permission}
                    </span>
                    <ArrowRight size={13} strokeWidth={1.5} className="text-[#475569] dark:text-[#94A3B8]" />
                    <span className="px-1.5 py-0.5 border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9]">
                      {step.target}
                    </span>
                    <span className="text-[11px] font-sans text-[#475569] dark:text-[#94A3B8] ml-auto">
                      {step.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] dark:border-[#1F2937] pt-3 flex flex-wrap items-center justify-between gap-2">
              <code className="font-mono text-[11px] text-[#0F172A] dark:text-[#F1F5F9] break-all">
                {p.remediation_cli}
              </code>
              <button
                type="button"
                onClick={() => copyCli(p.id, p.remediation_cli)}
                className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-mono border border-[#E2E8F0] dark:border-[#1F2937] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#1D4ED8]"
              >
                {copiedId === p.id ? <Check size={12} strokeWidth={1.5} /> : <Copy size={12} strokeWidth={1.5} />}
                {copiedId === p.id ? "Copied" : "Copy Remediation CLI"}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
