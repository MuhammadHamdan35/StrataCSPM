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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
          <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            OPA Rego v1 Policies
          </h3>
          <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] tabular-nums">
            {policies.length} rules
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
                className={`w-full text-left px-3.5 py-2.5 rounded-[8px] flex items-center justify-between gap-3 transition-colors ${
                  isActive
                    ? "bg-[#0071E3]/[0.10] dark:bg-[#0A84FF]/[0.18]"
                    : "hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`font-mono text-[12px] font-medium truncate ${
                      isActive
                        ? "text-[#0071E3] dark:text-[#0A84FF]"
                        : "text-[#1D1D1F] dark:text-[#F5F5F7]"
                    }`}
                  >
                    {p.rule_id}
                  </div>
                  <div className="text-[11.5px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 truncate">
                    {p.cis_control} · {p.nist_control} · {p.service.toUpperCase()}
                  </div>
                </div>
                <SeverityBadge severity={p.severity} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-7 rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold font-mono text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {active ? `policies/${active.filename}` : "Select a policy"}
            </h3>
            {active && (
              <div className="text-[12px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                {active.title} ({active.cis_control} · {active.nist_control})
              </div>
            )}
          </div>
          {active && <SeverityBadge severity={active.severity} />}
        </div>
        <pre className="p-5 font-mono text-[12px] leading-relaxed overflow-x-auto bg-[#F5F5F7]/70 dark:bg-[#111113] text-[#1D1D1F] dark:text-[#F5F5F7] flex-1">
          {active?.source_rego ?? "No Rego policy selected."}
        </pre>
      </div>
    </div>
  );
}
