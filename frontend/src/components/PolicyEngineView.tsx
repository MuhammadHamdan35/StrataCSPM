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
      <div className="lg:col-span-4 hig-surface overflow-hidden">
        <div className="p-3 border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/70 dark:bg-[#242426]/60 space-y-2">
          <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#A1A1A6]">
            Rego v1 Policy Checks ({filtered.length})
          </div>
          <div className="relative">
            <Search size={13} strokeWidth={1.5} className="absolute left-2.5 top-[9px] text-[#86868B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rule, control, service..."
              className="w-full h-[32px] pl-8 pr-2.5 text-[12px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#1C1C1E] rounded-[7px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3] dark:focus:border-[#0A84FF]"
            />
          </div>
        </div>
        <div className="p-1.5 space-y-0.5">
          {filtered.map((p) => {
            const isActive = active?.rule_id === p.rule_id;
            return (
              <button
                key={p.rule_id}
                type="button"
                onClick={() => setSelectedId(p.rule_id)}
                className={`w-full text-left px-3 py-2.5 rounded-[7px] flex items-center justify-between gap-2 transition-colors duration-150 ease-apple ${
                  isActive
                    ? "bg-[#0071E3]/[0.10] dark:bg-[#0A84FF]/[0.16]"
                    : "hover:bg-[#F5F5F7] dark:hover:bg-[#242426]"
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`font-mono text-[11.5px] font-medium truncate ${
                      isActive
                        ? "text-[#0071E3] dark:text-[#0A84FF]"
                        : "text-[#1D1D1F] dark:text-[#F5F5F7]"
                    }`}
                  >
                    {p.rule_id}
                  </div>
                  <div className="font-mono text-[10.5px] text-[#86868B] dark:text-[#A1A1A6] mt-0.5">
                    {p.cis_control} · {p.nist_control}
                  </div>
                </div>
                <SeverityBadge severity={p.severity} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-8 hig-surface overflow-hidden">
        <div className="px-4 py-3 border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/70 dark:bg-[#242426]/60 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-mono text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {active ? `policies/${active.filename}` : "Select a policy"}
            </div>
            {active && (
              <div className="text-[11.5px] text-[#6E6E73] dark:text-[#A1A1A6]">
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
                className="hig-btn h-[28px] px-2.5 inline-flex items-center gap-1 text-[11px] font-medium"
              >
                {copied ? <Check size={12} className="text-[#248A3D]" /> : <Copy size={12} strokeWidth={1.5} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          )}
        </div>
        {active ? (
          <RegoCodeView source={active.source_rego} />
        ) : (
          <div className="p-8 text-[12.5px] text-[#6E6E73]">No matching policy.</div>
        )}
      </div>
    </div>
  );
}
