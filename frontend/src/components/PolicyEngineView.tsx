import { useState } from "react";
import type { PolicyRule } from "../types";
import { SeverityBadge } from "./SeverityBadge";

interface PolicyEngineViewProps {
  policies: PolicyRule[];
}

export function PolicyEngineView({ policies }: PolicyEngineViewProps) {
  const [selectedId, setSelectedId] = useState<string>(policies[0]?.rule_id ?? "");
  const active = policies.find((p) => p.rule_id === selectedId) ?? policies[0] ?? null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-5 border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center justify-between">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F1F5F9]">
            OPA Rego v1 Rule Library
          </h3>
          <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
            {policies.length} rules
          </span>
        </div>
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
          {policies.map((p) => {
            const isActive = active?.rule_id === p.rule_id;
            return (
              <button
                key={p.rule_id}
                type="button"
                onClick={() => setSelectedId(p.rule_id)}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F17] ${
                  isActive
                    ? "bg-[#F8FAFC] dark:bg-[#0B0F17] border-l-[3px] border-l-[#1D4ED8]"
                    : "border-l-[3px] border-l-transparent"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-[11.5px] font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {p.rule_id}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5 truncate">
                    {p.cis_control} / {p.nist_control} | {p.service.toUpperCase()}
                  </div>
                </div>
                <SeverityBadge severity={p.severity} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-7 border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] flex flex-col">
        <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center justify-between">
          <div>
            <h3 className="text-[12px] font-semibold font-mono text-[#0F172A] dark:text-[#F1F5F9]">
              {active ? `policies/${active.filename}` : "Select a policy"}
            </h3>
            {active && (
              <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                {active.title} ({active.cis_control} / {active.nist_control})
              </div>
            )}
          </div>
          {active && <SeverityBadge severity={active.severity} />}
        </div>
        <pre className="p-3.5 font-mono text-[11.5px] leading-relaxed overflow-x-auto bg-[#F8FAFC] dark:bg-[#0B0F17] text-[#0F172A] dark:text-[#F1F5F9] flex-1">
          {active?.source_rego ?? "No Rego policy selected."}
        </pre>
      </div>
    </div>
  );
}
