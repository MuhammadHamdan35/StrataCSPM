import { useMemo, useState } from "react";
import { Check, Copy, FileCode2, Search } from "lucide-react";
import type { PolicyRule } from "../types";
import { ServiceChip, SeverityBadge } from "./SeverityBadge";
import { RegoCodeView } from "./VisualCharts";

interface PolicyEngineViewProps {
  policies: PolicyRule[];
}

export function PolicyEngineView({ policies }: PolicyEngineViewProps) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(policies[0]?.rule_id ?? "");
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return policies;
    return policies.filter(
      (p) =>
        p.rule_id.toLowerCase().includes(q) ||
        p.cis_control.toLowerCase().includes(q) ||
        p.service.toLowerCase().includes(q)
    );
  }, [policies, query]);

  const active = filtered.find((p) => p.rule_id === selectedId) ?? filtered[0] ?? null;

  const copySource = async () => {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(active.source_rego);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
      <div className="lg:col-span-4 panel-box overflow-hidden">
        <div className="panel-header p-2.5 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#16191F] dark:text-[#EEF2F6]">
              Rego v1 Rules ({filtered.length})
            </span>
          </div>
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-2 text-[#545B64]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rule, CIS, service..."
              className="w-full h-7 pl-7 pr-2 text-[11.5px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#11161D] rounded-[2px] text-[#16191F] dark:text-[#EEF2F6] focus:outline-none focus:border-[#0972D3]"
            />
          </div>
        </div>
        <div className="divide-y divide-[#E2E6EB] dark:divide-[#243040]">
          {filtered.map((p) => {
            const isActive = active?.rule_id === p.rule_id;
            return (
              <button
                key={p.rule_id}
                type="button"
                onClick={() => setSelectedId(p.rule_id)}
                className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                  isActive
                    ? "bg-[#EFF6FF] dark:bg-[#12243A] border-l-[3px] border-l-[#0972D3]"
                    : "hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633] border-l-[3px] border-l-transparent"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-[11px] font-semibold text-[#16191F] dark:text-[#EEF2F6] truncate">
                    {p.rule_id}
                  </div>
                  <div className="font-mono text-[10px] text-[#545B64] dark:text-[#9AA5B4] mt-0.5">
                    {p.cis_control} · {p.nist_control}
                  </div>
                </div>
                <SeverityBadge severity={p.severity} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 panel-box overflow-hidden">
        <div className="panel-header px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileCode2 size={14} className="text-[#0972D3] dark:text-[#539BF5] shrink-0" />
            <span className="font-mono text-[11.5px] font-semibold text-[#16191F] dark:text-[#EEF2F6] truncate">
              {active ? `policies/${active.filename}` : "No policy selected"}
            </span>
          </div>
          {active && (
            <div className="flex items-center gap-2">
              <ServiceChip service={active.service} />
              <SeverityBadge severity={active.severity} />
              <button
                type="button"
                onClick={() => void copySource()}
                className="inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10.5px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] rounded-[2px]"
              >
                {copied ? <Check size={11} className="text-[#1E8E3E]" /> : <Copy size={11} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          )}
        </div>
        {active ? (
          <RegoCodeView source={active.source_rego} />
        ) : (
          <div className="p-8 text-[12px] text-[#545B64]">No matching rule.</div>
        )}
      </div>
    </div>
  );
}
