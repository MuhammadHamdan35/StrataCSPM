import { useState } from "react";
import { Check, Copy, PanelBottom, PanelRight, Terminal, X } from "lucide-react";
import type { DrawerItem } from "../types";
import { CvssMeter, ServiceChip, SeverityBadge } from "./SeverityBadge";
import { CodeDiffView } from "./VisualCharts";

export type DockMode = "right" | "bottom" | "closed";

interface SplitInspectorProps {
  item: DrawerItem | null;
  dock: DockMode;
  onChangeDock: (mode: DockMode) => void;
}

export function SplitInspector({ item, dock, onChangeDock }: SplitInspectorProps) {
  const [tab, setTab] = useState<"summary" | "remediation" | "compliance">("summary");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (dock === "closed") return null;

  const isBottom = dock === "bottom";

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <aside
      className={`${
        isBottom
          ? "h-[280px] w-full border-t"
          : "w-[440px] max-w-[44vw] h-full border-l shrink-0"
      } border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] flex flex-col overflow-hidden`}
    >
      {/* Inspector Header with Dock Switcher */}
      <div className="h-9 px-3 bg-[#F4F6F8] dark:bg-[#1D2633] border-b border-[#CFD6DE] dark:border-[#2B3647] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {item ? (
            <>
              <SeverityBadge severity={item.data.severity} />
              <span className="font-mono text-[11px] font-semibold text-[#16191F] dark:text-[#EEF2F6] truncate">
                {item.data.rule_id}
              </span>
            </>
          ) : (
            <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4]">
              Inspector Split Panel
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onChangeDock("right")}
            title="Dock Right"
            className={`h-6 w-6 flex items-center justify-center rounded-[2px] border ${
              dock === "right"
                ? "border-[#0972D3] bg-[#EFF6FF] dark:bg-[#12243A] text-[#0972D3] dark:text-[#539BF5]"
                : "border-[#CFD6DE] dark:border-[#2B3647] text-[#545B64] dark:text-[#9AA5B4]"
            }`}
          >
            <PanelRight size={13} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => onChangeDock("bottom")}
            title="Dock Bottom"
            className={`h-6 w-6 flex items-center justify-center rounded-[2px] border ${
              dock === "bottom"
                ? "border-[#0972D3] bg-[#EFF6FF] dark:bg-[#12243A] text-[#0972D3] dark:text-[#539BF5]"
                : "border-[#CFD6DE] dark:border-[#2B3647] text-[#545B64] dark:text-[#9AA5B4]"
            }`}
          >
            <PanelBottom size={13} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => onChangeDock("closed")}
            title="Close Split Panel"
            className="h-6 w-6 flex items-center justify-center rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] text-[#545B64] dark:text-[#9AA5B4] hover:text-[#16191F] dark:hover:text-[#EEF2F6]"
          >
            <X size={13} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {!item ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center text-[12px] text-[#545B64] dark:text-[#9AA5B4]">
          Select any finding, asset, or drift record to inspect Nessus-style proof output, HCL remediation diff, and compliance metadata.
        </div>
      ) : (
        <>
          {/* Plugin Tabs */}
          <div className="px-3 border-b border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] flex items-center gap-4 text-[11.5px] shrink-0">
            {[
              { id: "summary", label: "Summary & Proof" },
              { id: "remediation", label: "Remediation" },
              { id: "compliance", label: "Compliance" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`py-2 font-medium border-b-2 transition-colors ${
                  tab === t.id
                    ? "border-[#0972D3] text-[#0972D3] dark:border-[#539BF5] dark:text-[#539BF5]"
                    : "border-transparent text-[#545B64] dark:text-[#9AA5B4] hover:text-[#16191F] dark:hover:text-[#EEF2F6]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className={`flex-1 overflow-y-auto p-3.5 ${isBottom ? "grid grid-cols-1 lg:grid-cols-2 gap-4" : "space-y-3.5"}`}>
            {tab === "summary" && (
              <>
                <div className="space-y-2">
                  <div className="text-[13.5px] font-semibold text-[#16191F] dark:text-[#EEF2F6] leading-snug">
                    {item.kind === "finding"
                      ? item.data.title
                      : `Drift: ${item.data.attribute} on ${item.data.resource_id}`}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CvssMeter severity={item.data.severity} />
                    <ServiceChip service={item.data.service} />
                  </div>
                  {item.kind === "finding" && (
                    <p className="text-[12px] text-[#545B64] dark:text-[#9AA5B4] leading-relaxed">
                      {item.data.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div>
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4] mb-1">
                      Plugin Proof / Output (Expected vs. Live)
                    </div>
                    <div className="border border-[#CFD6DE] dark:border-[#2B3647] rounded-[2px] divide-y divide-[#CFD6DE] dark:divide-[#2B3647] font-mono text-[11px]">
                      <div className="px-2.5 py-2 bg-[#ECFDF3] dark:bg-[#0D2818]">
                        <span className="text-[#1E8E3E] dark:text-[#4ADE80] font-semibold mr-2">EXPECTED</span>
                        <span className="text-[#16191F] dark:text-[#EEF2F6] break-all">
                          {item.data.expected_value}
                        </span>
                      </div>
                      <div className="px-2.5 py-2 bg-[#FDF2F4] dark:bg-[#31131C]">
                        <span className="text-[#91243E] dark:text-[#F87171] font-semibold mr-2">LIVE    </span>
                        <span className="text-[#16191F] dark:text-[#EEF2F6] break-all">
                          {item.data.live_value}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4] mb-1">
                      Resource ARN
                    </div>
                    <div className="px-2.5 py-1.5 border border-[#CFD6DE] dark:border-[#2B3647] bg-[#F4F6F8] dark:bg-[#11161D] rounded-[2px] font-mono text-[11px] break-all text-[#16191F] dark:text-[#EEF2F6]">
                      {item.data.resource_arn}
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === "remediation" && (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4]">
                      Deterministic Terraform HCL Diff
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyText("hcl", item.data.remediation_hcl)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-mono border border-[#CFD6DE] dark:border-[#2B3647] bg-[#F4F6F8] dark:bg-[#1D2633] rounded-[2px] text-[#16191F] dark:text-[#EEF2F6] hover:border-[#0972D3]"
                    >
                      {copiedKey === "hcl" ? <Check size={11} className="text-[#1E8E3E]" /> : <Copy size={11} />}
                      {copiedKey === "hcl" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <CodeDiffView content={item.data.remediation_hcl} />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4]">
                      <Terminal size={11} />
                      AWS CLI Mitigation
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyText("cli", item.data.remediation_cli)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-mono border border-[#CFD6DE] dark:border-[#2B3647] bg-[#F4F6F8] dark:bg-[#1D2633] rounded-[2px] text-[#16191F] dark:text-[#EEF2F6] hover:border-[#0972D3]"
                    >
                      {copiedKey === "cli" ? <Check size={11} className="text-[#1E8E3E]" /> : <Copy size={11} />}
                      {copiedKey === "cli" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <pre className="p-2.5 rounded-[2px] border border-[#2B3647] bg-[#0F141A] font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-all text-[#E6EDF3]">
                    {item.data.remediation_cli}
                  </pre>
                </div>
              </>
            )}

            {tab === "compliance" && (
              <div className="col-span-2 border border-[#CFD6DE] dark:border-[#2B3647] rounded-[2px] divide-y divide-[#CFD6DE] dark:divide-[#2B3647] text-[12px]">
                {[
                  ["Rule Identifier", item.data.rule_id],
                  ["CIS AWS v3.0", item.data.cis_control],
                  ["NIST 800-53 Rev 5", item.data.nist_control],
                  ["AWS Service", item.data.service.toUpperCase()],
                  ["Resource ID", item.data.resource_id],
                  ["Detection Source", item.kind === "finding" ? item.data.source : "LIVE_DRIFT_ENGINE"],
                ].map(([k, v]) => (
                  <div key={k} className="px-3 py-2 flex items-center justify-between gap-4">
                    <span className="text-[#545B64] dark:text-[#9AA5B4]">{k}</span>
                    <span className="font-mono font-medium text-[#16191F] dark:text-[#EEF2F6]">{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
