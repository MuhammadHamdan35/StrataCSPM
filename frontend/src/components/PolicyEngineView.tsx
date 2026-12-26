import { useState } from "react";
import { FileCode2 } from "lucide-react";
import type { PolicyRule } from "../types";
import { ServiceChip, SeverityBadge } from "./SeverityBadge";
import { RegoCodeView } from "./VisualCharts";

interface PolicyEngineViewProps {
  policies: PolicyRule[];
}

export function PolicyEngineView({ policies }: PolicyEngineViewProps) {
  const [selectedId, setSelectedId] = useState<string>(policies[0]?.rule_id ?? "");
  const active = policies.find((p) => p.rule_id === selectedId) ?? policies[0] ?? null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-4 stone-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D6D0C4] dark:border-[#22304A] bg-[#E8E4DC]/60 dark:bg-[#0F1624] flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9]">
            Rego v1 Rules
          </h3>
          <span className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8] tabular-nums">
            {policies.length} loaded
          </span>
        </div>
        <div className="p-2 space-y-0.5">
          {policies.map((p) => {
            const isActive = active?.rule_id === p.rule_id;
            return (
              <button
                key={p.rule_id}
                type="button"
                onClick={() => setSelectedId(p.rule_id)}
                className={`w-full text-left px-3 py-2.5 rounded-[5px] flex items-center justify-between gap-2 transition-colors ${
                  isActive
                    ? "bg-[#0F766E]/[0.12] dark:bg-[#14B8A6]/[0.14] border-l-[3px] border-l-[#0F766E] dark:border-l-[#14B8A6]"
                    : "hover:bg-[#EDEAE4]/70 dark:hover:bg-[#172135] border-l-[3px] border-l-transparent"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-[11.5px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9] truncate">
                    {p.rule_id}
                  </div>
                  <div className="font-mono text-[10.5px] text-[#57534E] dark:text-[#94A3B8] mt-0.5 truncate">
                    {p.cis_control} · {p.nist_control}
                  </div>
                </div>
                <SeverityBadge severity={p.severity} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 obsidian-well overflow-hidden flex flex-col">
        <div className="px-5 py-3 border-b border-[#263042] bg-[#0F141F] dark:bg-[#060911] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileCode2 size={15} strokeWidth={1.6} className="text-[#14B8A6] shrink-0" />
            <div className="min-w-0">
              <div className="font-mono text-[12px] font-semibold text-[#F8FAFC] truncate">
                {active ? `policies/${active.filename}` : "Select a policy"}
              </div>
              {active && <div className="text-[11.5px] text-[#94A3B8]">{active.title}</div>}
            </div>
          </div>
          {active && (
            <div className="flex items-center gap-2">
              <ServiceChip service={active.service} />
              <SeverityBadge severity={active.severity} />
            </div>
          )}
        </div>
        {active ? (
          <RegoCodeView source={active.source_rego} />
        ) : (
          <div className="p-8 text-[12.5px] text-[#94A3B8]">No policy selected.</div>
        )}
      </div>
    </div>
  );
}
