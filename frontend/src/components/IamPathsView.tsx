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
      <div className="rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-12 text-center">
        <div className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          No privilege escalation chains detected
        </div>
        <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-1 max-w-md mx-auto">
          No directed path exists from non-admin IAM principals to full account admin (*:*) in the active scan.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {paths.map((p) => (
        <div
          key={p.id}
          className="rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <SeverityBadge severity={p.severity} />
              <span className="text-[13.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                {p.title}
              </span>
            </div>
            <div className="font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D]">
              {p.cis_control} · {p.nist_control}
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12px]">
              <div className="rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#161618] p-3">
                <div className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                  Source Principal
                </div>
                <div className="font-mono text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
                  {p.source_principal}
                </div>
              </div>
              <div className="rounded-[10px] border border-[#D70015]/15 dark:border-[#FF453A]/25 bg-[#FFF0F0]/60 dark:bg-[#3A1618]/50 p-3">
                <div className="text-[11px] font-medium text-[#D70015] dark:text-[#FF453A]">
                  Target Privilege
                </div>
                <div className="font-mono text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">
                  {p.target_principal}
                </div>
              </div>
              <div className="rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#161618] p-3">
                <div className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                  Blast Radius
                </div>
                <div className="text-[#1D1D1F] dark:text-[#F5F5F7] mt-1">{p.blast_radius}</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11.5px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                Escalation Chain
              </div>
              {p.steps.map((step, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center gap-2 rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#161618] px-3.5 py-2.5 font-mono text-[11.5px]"
                >
                  <span className="text-[11px] text-[#8E8E93] tabular-nums w-6">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="px-2 py-0.5 rounded-[6px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {step.principal}
                  </span>
                  <ArrowRight size={13} strokeWidth={1.5} className="text-[#8E8E93]" />
                  <span className="px-2 py-0.5 rounded-[6px] border border-[#D70015]/20 dark:border-[#FF453A]/30 bg-[#FFF0F0] dark:bg-[#3A1618] text-[#D70015] dark:text-[#FF453A]">
                    {step.permission}
                  </span>
                  <ArrowRight size={13} strokeWidth={1.5} className="text-[#8E8E93]" />
                  <span className="px-2 py-0.5 rounded-[6px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {step.target}
                  </span>
                  <span className="text-[11.5px] font-sans text-[#6E6E73] dark:text-[#98989D] ml-auto">
                    {step.detail}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <code className="font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D] break-all">
                {p.remediation_cli}
              </code>
              <button
                type="button"
                onClick={() => copyCli(p.id, p.remediation_cli)}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium rounded-[8px] border border-black/[0.08] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.06] dark:hover:bg-white/[0.14] transition-colors shrink-0"
              >
                {copiedId === p.id ? (
                  <Check size={13} strokeWidth={1.75} className="text-[#1D8348] dark:text-[#30D158]" />
                ) : (
                  <Copy size={13} strokeWidth={1.5} />
                )}
                {copiedId === p.id ? "Copied" : "Copy CLI"}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
