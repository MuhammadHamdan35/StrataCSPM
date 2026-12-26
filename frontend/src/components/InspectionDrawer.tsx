import { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import type { DrawerItem } from "../types";
import { SegmentedControl } from "./SegmentedControl";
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
        className="fixed inset-0 z-30 bg-black/[0.12] dark:bg-black/[0.45] transition-opacity duration-150 ease-apple"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="fixed inset-y-0 right-0 z-40 w-full max-w-[500px] border-l border-black/[0.08] dark:border-white/[0.09] bg-[#FFFFFF] dark:bg-[#2C2C2E] shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)] flex flex-col transition-transform duration-150 ease-apple">
        {/* Sheet Header */}
        <div className="px-5 pt-5 pb-4 border-b border-black/[0.08] dark:border-white/[0.09] space-y-3.5 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={d.severity} />
              <ExposureTag ruleId={d.rule_id} isDrift={!isFinding} />
              <ServiceLabel service={d.service} />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="hig-btn h-7 w-7 flex items-center justify-center text-[#6E6E73] dark:text-[#A1A1A6]"
              aria-label="Close inspection sheet"
            >
              <X size={14} strokeWidth={1.6} />
            </button>
          </div>

          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
              {title}
            </h2>
            <div className="mt-2.5 flex items-center gap-2">
              <code className="flex-1 font-mono text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] truncate">
                {d.resource_arn}
              </code>
              <button
                type="button"
                onClick={() => void copyText("arn", d.resource_arn)}
                className="hig-btn h-[26px] px-2 inline-flex items-center gap-1 text-[11px] font-medium shrink-0"
              >
                {copiedKey === "arn" ? <Check size={11.5} className="text-[#248A3D]" /> : <Copy size={11.5} strokeWidth={1.5} />}
                {copiedKey === "arn" ? "Copied" : "Copy ARN"}
              </button>
            </div>
          </div>

          <SegmentedControl
            ariaLabel="Inspection Sheet Tabs"
            value={tab}
            onChange={setTab}
            options={[
              { value: "overview", label: "Overview & Proof" },
              { value: "remediation", label: "Remediation" },
              { value: "compliance", label: "Compliance" },
            ]}
          />
        </div>

        {/* Sheet Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === "overview" && (
            <>
              {isFinding && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#A1A1A6]">
                    Policy Check Detail
                  </div>
                  <p className="text-[13px] text-[#1D1D1F] dark:text-[#F5F5F7] leading-relaxed">
                    {item.data.message}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#A1A1A6]">
                  Expected Baseline vs. Live State
                </div>
                <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.09] divide-y divide-black/[0.08] dark:divide-white/[0.09] overflow-hidden font-mono text-[11.5px]">
                  <div className="p-3.5 bg-[#F2F2F5] dark:bg-[#242426]">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#248A3D] dark:text-[#30D158] mb-1">
                      Expected
                    </div>
                    <div className="text-[#1D1D1F] dark:text-[#F5F5F7] break-words">
                      {d.expected_value}
                    </div>
                  </div>
                  <div className="p-3.5 bg-[#FFFFFF] dark:bg-[#1C1C1E]">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#D70015] dark:text-[#FF453A] mb-1">
                      Live State
                    </div>
                    <div className="text-[#1D1D1F] dark:text-[#F5F5F7] break-words">
                      {d.live_value}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.09] divide-y divide-black/[0.06] dark:divide-white/[0.08] bg-[#FFFFFF] dark:bg-[#1C1C1E] text-[12.5px]">
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Cloud Resource</span>
                  <span className="font-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                    {d.resource_id}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Policy Rule ID</span>
                  <span className="font-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {d.rule_id}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Detection Source</span>
                  <span className="font-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7]">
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
                  <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#A1A1A6]">
                    Terraform HCL Patch
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText("hcl", d.remediation_hcl)}
                    className="hig-btn h-[26px] px-2.5 inline-flex items-center gap-1 text-[11px] font-medium"
                  >
                    {copiedKey === "hcl" ? <Check size={11.5} className="text-[#248A3D]" /> : <Copy size={11.5} strokeWidth={1.5} />}
                    {copiedKey === "hcl" ? "Copied" : "Copy HCL"}
                  </button>
                </div>
                <CodeDiffView content={d.remediation_hcl} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#A1A1A6]">
                    AWS CLI Command
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText("cli", d.remediation_cli)}
                    className="hig-btn h-[26px] px-2.5 inline-flex items-center gap-1 text-[11px] font-medium"
                  >
                    {copiedKey === "cli" ? <Check size={11.5} className="text-[#248A3D]" /> : <Copy size={11.5} strokeWidth={1.5} />}
                    {copiedKey === "cli" ? "Copied" : "Copy CLI"}
                  </button>
                </div>
                <pre className="p-3.5 rounded-[8px] border border-black/[0.08] dark:border-white/[0.09] bg-[#F2F2F5] dark:bg-[#242426] font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words overflow-x-auto text-[#1D1D1F] dark:text-[#F5F5F7]">
                  {d.remediation_cli}
                </pre>
              </div>
            </>
          )}

          {tab === "compliance" && (
            <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.09] divide-y divide-black/[0.06] dark:divide-white/[0.08] bg-[#FFFFFF] dark:bg-[#1C1C1E] text-[12.5px]">
              {[
                ["CIS AWS Benchmark v3.0", d.cis_control],
                ["NIST SP 800-53 Rev. 5", d.nist_control],
                ["Exposure Category", isFinding ? d.rule_id : "configuration-drift"],
                ["Policy Rule ID", d.rule_id],
                ["Service", d.service.toUpperCase()],
                ["Resource ID", d.resource_id],
              ].map(([label, val]) => (
                <div key={label} className="px-4 py-3 flex items-center justify-between gap-4">
                  <span className="text-[#6E6E73] dark:text-[#A1A1A6]">{label}</span>
                  <span className="font-mono text-[11.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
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
