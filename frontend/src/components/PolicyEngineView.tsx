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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-4 surface-card overflow-hidden">
        <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
          <h3 className="text-[12.5px] font-semibold text-[#111111] dark:text-[#FAFAFA]">
            Rego v1 Rules
          </h3>
          <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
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
                className={`w-full text-left px-3 py-2.5 rounded-[7px] flex items-center justify-between gap-2 transition-colors ${
                  isActive
                    ? "bg-[#0066FF]/[0.08] dark:bg-[#3B82F6]/[0.15]"
                    : "hover:bg-[#FAFAFA] dark:hover:bg-[#19191D]"
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`font-mono text-[11.5px] font-medium truncate ${
                      isActive
                        ? "text-[#0066FF] dark:text-[#60A5FA]"
                        : "text-[#111111] dark:text-[#FAFAFA]"
                    }`}
                  >
                    {p.rule_id}
                  </div>
                  <div className="font-mono text-[10.5px] text-[#71717A] mt-0.5 truncate">
                    {p.cis_control} · {p.nist_control}
                  </div>
                </div>
                <SeverityBadge severity={p.severity} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 surface-card overflow-hidden flex flex-col">
        <div className="px-5 py-3 border-b border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#FFFFFF] dark:bg-[#141417]">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileCode2 size={15} strokeWidth={1.6} className="text-[#0066FF] dark:text-[#60A5FA] shrink-0" />
            <div className="min-w-0">
              <div className="font-mono text-[12px] font-semibold text-[#111111] dark:text-[#FAFAFA] truncate">
                {active ? `policies/${active.filename}` : "Select a policy"}
              </div>
              {active && (
                <div className="text-[11.5px] text-[#666666] dark:text-[#A1A1AA]">
                  {active.title}
                </div>
              )}
            </div>
          </div>
          {active && (
            <div className="flex items-center gap-2">
              <ServiceChip service={active.service} />
              <SeverityBadge severity={active.severity} />
            </div>
          )}
        </div>
        <div className="flex-1">
          {active ? (
            <RegoCodeView source={active.source_rego} />
          ) : (
            <div className="p-8 text-[12.5px] text-[#666666] dark:text-[#A1A1AA]">
              No policy selected.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
