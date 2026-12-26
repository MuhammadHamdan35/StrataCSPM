import { useMemo, useState } from "react";
import { Check, Copy, Search } from "lucide-react";
import type { PolicyRule } from "../types";
import { ServiceLabel, SeverityBadge } from "./SeverityBadge";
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div className="lg:col-span-4 rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] overflow-hidden">
        <div className="p-3 border-b border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] space-y-2">
          <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
            Rego v1 Policy Checks ({filtered.length})
          </div>
          <div className="relative">
            <Search size={13} strokeWidth={1.5} className="absolute left-2.5 top-2.5 text-[#6B7280]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rule, control, service..."
              className="w-full h-8 pl-8 pr-2.5 text-[12px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] rounded-[6px] text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#0067B8]"
            />
          </div>
        </div>
        <div className="divide-y divide-[#E5E7EB] dark:divide-[#2A2E37]">
          {filtered.map((p) => {
            const isActive = active?.rule_id === p.rule_id;
            return (
              <button
                key={p.rule_id}
                type="button"
                onClick={() => setSelectedId(p.rule_id)}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors border-l-2 ${
                  isActive
                    ? "border-l-[#0067B8] dark:border-l-[#3B82F6] bg-[#F8F9FA] dark:bg-[#1D2026]"
                    : "border-l-transparent hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-[11.5px] font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                    {p.rule_id}
                  </div>
                  <div className="font-mono text-[10.5px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                    {p.cis_control} · {p.nist_control}
                  </div>
                </div>
                <SeverityBadge severity={p.severity} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-mono text-[12px] font-semibold text-[#111827] dark:text-[#F3F4F6] truncate">
              {active ? `policies/${active.filename}` : "Select a policy"}
            </div>
            {active && (
              <div className="text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF]">
                {active.title}
              </div>
            )}
          </div>
          {active && (
            <div className="flex items-center gap-2">
              <ServiceLabel service={active.service} />
              <SeverityBadge severity={active.severity} />
              <button
                type="button"
                onClick={() => void copySource()}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#232730]"
              >
                {copied ? <Check size={12} /> : <Copy size={12} strokeWidth={1.5} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          )}
        </div>
        {active ? (
          <RegoCodeView source={active.source_rego} />
        ) : (
          <div className="p-8 text-[12.5px] text-[#6B7280]">No matching policy.</div>
        )}
      </div>
    </div>
  );
}
