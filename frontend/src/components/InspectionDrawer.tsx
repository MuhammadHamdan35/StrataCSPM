import { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import type { DrawerItem } from "../types";
import { ExposureTag, ServiceLabel, SeverityBadge } from "./SeverityBadge";
import { CodeDiffView } from "./VisualCharts";

interface InspectionDrawerProps {
  item: DrawerItem | null;
  onClose: () => void;
}

export function InspectionDrawer({ item, onClose }: InspectionDrawerProps) {
  const [tab, setTab] = useState<"overview" | "remediation" | "compliance">("overview");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setTab("overview");
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  const isFinding = item.kind === "finding";
  const d = item.data;
  const title = isFinding
    ? item.data.title
    : `Configuration drift on ${item.data.attribute}`;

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
    <>
      <div
        className="fixed inset-0 z-30 bg-black/15 dark:bg-black/45"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="fixed inset-y-0 right-0 z-40 w-full max-w-[480px] border-l border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.45)] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#2A2E37] space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={d.severity} />
              <ExposureTag ruleId={d.rule_id} isDrift={!isFinding} />
              <ServiceLabel service={d.service} />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-7 w-7 flex items-center justify-center rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
              aria-label="Close inspection blade"
            >
              <X size={15} strokeWidth={1.5} />
            </button>
          </div>

          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#111827] dark:text-[#F3F4F6] leading-snug">
              {title}
            </h2>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                {d.resource_arn}
              </code>
              <button
                type="button"
                onClick={() => void copyText("arn", d.resource_arn)}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] shrink-0"
              >
                {copiedKey === "arn" ? <Check size={12} /> : <Copy size={12} strokeWidth={1.5} />}
                {copiedKey === "arn" ? "Copied" : "Copy ARN"}
              </button>
            </div>
          </div>
        </div>

        {/* Underline Tabs */}
        <div className="px-5 border-b border-[#E5E7EB] dark:border-[#2A2E37] flex items-center gap-5 text-[12.5px] shrink-0">
          {[
            { id: "overview", label: "Overview & Proof" },
            { id: "remediation", label: "Remediation" },
            { id: "compliance", label: "Compliance" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`py-2.5 font-medium border-b-2 transition-colors ${
                tab === t.id
                  ? "border-[#0067B8] dark:border-[#3B82F6] text-[#111827] dark:text-[#F3F4F6]"
                  : "border-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === "overview" && (
            <>
              {isFinding && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
                    Policy Check Detail
                  </div>
                  <p className="text-[13px] text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                    {item.data.message}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
                  Expected Baseline vs. Live State
                </div>
                <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] divide-y divide-[#E5E7EB] dark:divide-[#2A2E37] font-mono text-[11.5px]">
                  <div className="p-3 bg-[#F8F9FA] dark:bg-[#1D2026]">
                    <div className="text-[10px] uppercase tracking-[0.05em] text-[#15803D] dark:text-[#4ADE80] mb-1">
                      Expected
                    </div>
                    <div className="text-[#111827] dark:text-[#F3F4F6] break-all">
                      {d.expected_value}
                    </div>
                  </div>
                  <div className="p-3 bg-[#FFFFFF] dark:bg-[#16181D]">
                    <div className="text-[10px] uppercase tracking-[0.05em] text-[#B91C1C] dark:text-[#F87171] mb-1">
                      Live State
                    </div>
                    <div className="text-[#111827] dark:text-[#F3F4F6] break-all">
                      {d.live_value}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] divide-y divide-[#E5E7EB] dark:divide-[#2A2E37] text-[12.5px]">
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF]">Cloud Resource</span>
                  <span className="font-mono text-[11.5px] text-[#111827] dark:text-[#F3F4F6]">
                    {d.resource_id}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF]">Policy Rule ID</span>
                  <span className="font-mono text-[11.5px] text-[#111827] dark:text-[#F3F4F6]">
                    {d.rule_id}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF]">Detection Source</span>
                  <span className="font-mono text-[11.5px] text-[#111827] dark:text-[#F3F4F6]">
                    {isFinding ? item.data.source : "LIVE_DRIFT_DETECTOR"}
                  </span>
                </div>
              </div>
            </>
          )}

          {tab === "remediation" && (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
                    Terraform HCL Patch
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText("hcl", d.remediation_hcl)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
                  >
                    {copiedKey === "hcl" ? <Check size={12} /> : <Copy size={12} strokeWidth={1.5} />}
                    {copiedKey === "hcl" ? "Copied" : "Copy HCL"}
                  </button>
                </div>
                <CodeDiffView content={d.remediation_hcl} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
                    AWS CLI Command
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText("cli", d.remediation_cli)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
                  >
                    {copiedKey === "cli" ? <Check size={12} /> : <Copy size={12} strokeWidth={1.5} />}
                    {copiedKey === "cli" ? "Copied" : "Copy CLI"}
                  </button>
                </div>
                <pre className="p-3 rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#111315] font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap break-all text-[#111827] dark:text-[#E5E7EB]">
                  {d.remediation_cli}
                </pre>
              </div>
            </>
          )}

          {tab === "compliance" && (
            <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] divide-y divide-[#E5E7EB] dark:divide-[#2A2E37] text-[12.5px]">
              {[
                ["CIS AWS Benchmark v3.0", d.cis_control],
                ["NIST SP 800-53 Rev. 5", d.nist_control],
                ["Exposure Category", isFinding ? d.rule_id : "configuration-drift"],
                ["Policy Rule ID", d.rule_id],
                ["Service", d.service.toUpperCase()],
                ["Resource ID", d.resource_id],
              ].map(([label, val]) => (
                <div key={label} className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF]">{label}</span>
                  <span className="font-mono text-[11.5px] font-medium text-[#111827] dark:text-[#F3F4F6]">
                    {val}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
