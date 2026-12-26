import { useMemo, useState } from "react";
import { Download, Play, RotateCcw, AlertTriangle, ArrowRight } from "lucide-react";
import type {
  ComplianceSummary,
  DrawerItem,
  DriftRecord,
  FindingRecord,
  IamAttackPath,
  ScanSummary,
  Severity,
  ViewId,
} from "../types";
import {
  ExposureTag,
  ResourceSeverityBar,
  ServiceLabel,
  SeverityBadge,
  StatusTag,
} from "./SeverityBadge";
import { PostureBreakdownBar } from "./VisualCharts";

interface PostureOverviewProps {
  scan: ScanSummary | null;
  findings: FindingRecord[];
  drifts: DriftRecord[];
  iamPaths: IamAttackPath[];
  compliance: ComplianceSummary | null;
  busyAction: string | null;
  onResetSeed: () => void;
  onSimulateDrift: () => void;
  onRunScan: () => void;
  onExportSarif: () => void;
  onSelectItem: (item: DrawerItem) => void;
  onNavigate: (view: ViewId) => void;
}

export function PostureOverview({
  scan,
  findings,
  drifts,
  iamPaths,
  compliance,
  busyAction,
  onResetSeed,
  onSimulateDrift,
  onRunScan,
  onExportSarif,
  onSelectItem,
  onNavigate,
}: PostureOverviewProps) {
  const [activeTab, setActiveTab] = useState<"resources" | "findings" | "controls">("resources");
  const [sevFilter, setSevFilter] = useState<Severity | "ALL">("ALL");

  const filteredFindings = useMemo(
    () =>
      findings.filter((f) => {
        if (sevFilter !== "ALL" && f.severity !== sevFilter) return false;
        return true;
      }),
    [findings, sevFilter]
  );

  const cloudResources = useMemo(() => {
    const canonicalResourceKey = (service: string, resourceId: string): string => {
      if (service.toLowerCase() === "iam" && resourceId.includes("/")) {
        return resourceId.split("/")[0];
      }
      return resourceId;
    };

    const map = new Map<
      string,
      {
        resource_id: string;
        resource_arn: string;
        service: string;
        critical: number;
        high: number;
        medium: number;
        low: number;
        driftCount: number;
        firstFinding: FindingRecord | null;
        firstDrift: DriftRecord | null;
      }
    >();

    for (const f of filteredFindings) {
      const key = canonicalResourceKey(f.service, f.resource_id);
      const cur = map.get(key) ?? {
        resource_id: key,
        resource_arn: f.resource_arn,
        service: f.service,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        driftCount: 0,
        firstFinding: f,
        firstDrift: null,
      };
      if (f.severity === "CRITICAL") cur.critical += 1;
      else if (f.severity === "HIGH") cur.high += 1;
      else if (f.severity === "MEDIUM") cur.medium += 1;
      else cur.low += 1;
      if (!cur.firstFinding) cur.firstFinding = f;
      map.set(key, cur);
    }

    for (const d of drifts) {
      if (sevFilter !== "ALL" && d.severity !== sevFilter) continue;
      const key = canonicalResourceKey(d.service, d.resource_id);
      const cur = map.get(key) ?? {
        resource_id: key,
        resource_arn: d.resource_arn,
        service: d.service,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        driftCount: 0,
        firstFinding: null,
        firstDrift: d,
      };
      cur.driftCount += 1;
      if (!cur.firstDrift) cur.firstDrift = d;
      map.set(key, cur);
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        b.critical * 100 +
        b.high * 10 +
        b.driftCount -
        (a.critical * 100 + a.high * 10 + a.driftCount)
    );
  }, [filteredFindings, drifts, sevFilter]);

  return (
    <div className="space-y-6">
      {/* Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={onRunScan}
            className="h-8 px-3.5 inline-flex items-center gap-1.5 text-[12.5px] font-medium rounded-[6px] bg-[#0067B8] hover:bg-[#005A9E] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-[#FFFFFF] disabled:opacity-50 transition-colors"
          >
            <Play size={13} strokeWidth={1.75} />
            {busyAction === "scan" ? "Scanning..." : "Run Scan"}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={onResetSeed}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] disabled:opacity-50 transition-colors"
          >
            <RotateCcw size={13} strokeWidth={1.5} />
            Reset Baseline
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={onSimulateDrift}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] disabled:opacity-50 transition-colors"
          >
            <AlertTriangle size={13} strokeWidth={1.5} />
            Simulate Drift
          </button>
          <button
            type="button"
            disabled={!scan || busyAction !== null}
            onClick={onExportSarif}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] disabled:opacity-50 transition-colors"
          >
            <Download size={13} strokeWidth={1.5} />
            Export SARIF
          </button>
        </div>

        {scan && (
          <span className="font-mono text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
            Scan #{scan.id} · {new Date(scan.created_at).toISOString().replace("T", " ").slice(0, 19)} UTC
          </span>
        )}
      </div>

      {/* Flat 4-column KPI strip separated by 1px hairline dividers */}
      <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB] dark:divide-[#2A2E37]">
        <button
          type="button"
          onClick={() => setActiveTab("controls")}
          className="px-5 py-4 text-left hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] transition-colors"
        >
          <div className="text-[28px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#F3F4F6] tabular-nums leading-none">
            {compliance ? `${compliance.compliance_percent.toFixed(1)}%` : "--"}
          </div>
          <div className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] mt-2">
            Compliance Score
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("findings")}
          className="px-5 py-4 text-left hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] transition-colors"
        >
          <div className="text-[28px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#F3F4F6] tabular-nums leading-none">
            {scan?.total_findings ?? 0}
          </div>
          <div className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] mt-2">
            Active Findings
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("drift")}
          className="px-5 py-4 text-left hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] transition-colors"
        >
          <div className="text-[28px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#F3F4F6] tabular-nums leading-none">
            {scan?.drift_count ?? 0}
          </div>
          <div className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] mt-2">
            Configuration Drifts
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("iam")}
          className="px-5 py-4 text-left hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] transition-colors"
        >
          <div className="text-[28px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#F3F4F6] tabular-nums leading-none">
            {scan?.iam_path_count ?? 0}
          </div>
          <div className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] mt-2">
            IAM Attack Paths
          </div>
        </button>
      </div>

      {/* Single Understated Horizontal Posture Breakdown Bar */}
      <PostureBreakdownBar
        critical={scan?.critical_count ?? 0}
        high={scan?.high_count ?? 0}
        medium={scan?.medium_count ?? 0}
        low={scan?.low_count ?? 0}
        activeSeverity={sevFilter}
        onSelectSeverity={setSevFilter}
      />

      {iamPaths.length > 0 && (
        <div className="px-4 py-2.5 rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
          <span className="text-[#111827] dark:text-[#F3F4F6]">
            <span className="font-mono text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171] mr-2">
              PRIV-ESCALATION
            </span>
            {iamPaths.length} reachable IAM attack {iamPaths.length === 1 ? "path" : "paths"} detected to full account admin.
          </span>
          <button
            type="button"
            onClick={() => onNavigate("iam")}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0067B8] dark:text-[#3B82F6] hover:underline"
          >
            Inspect Attack Paths <ArrowRight size={13} strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* Clean Underline Tabs: Cloud Resources | Findings | CIS Controls */}
      <div>
        <div className="border-b border-[#E5E7EB] dark:border-[#2A2E37] flex items-center gap-6 text-[13px]">
          {[
            { id: "resources", label: "Cloud Resources", count: cloudResources.length },
            { id: "findings", label: "Findings", count: filteredFindings.length },
            { id: "controls", label: "CIS Controls", count: compliance?.controls.length ?? 0 },
          ].map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`py-2.5 font-medium border-b-2 transition-colors flex items-center gap-2 ${
                  isActive
                    ? "border-[#0067B8] dark:border-[#3B82F6] text-[#111827] dark:text-[#F3F4F6]"
                    : "border-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]"
                }`}
              >
                <span>{t.label}</span>
                <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-0 border-x border-b border-[#E5E7EB] dark:border-[#2A2E37] rounded-b-[6px] overflow-x-auto bg-[#FFFFFF] dark:bg-[#16181D]">
          {activeTab === "resources" && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  <th className="px-4 py-2.5">Resource</th>
                  <th className="px-4 py-2.5">Service</th>
                  <th className="px-4 py-2.5 w-[220px]">Finding Breakdown</th>
                  <th className="px-4 py-2.5 text-right">Drifts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#2A2E37]">
                {cloudResources.length > 0 ? (
                  cloudResources.map((r) => {
                    const target: DrawerItem | null = r.firstFinding
                      ? { kind: "finding", data: r.firstFinding }
                      : r.firstDrift
                      ? { kind: "drift", data: r.firstDrift }
                      : null;
                    return (
                      <tr
                        key={r.resource_id}
                        onClick={() => target && onSelectItem(target)}
                        className="h-10 cursor-pointer hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] transition-colors text-[12.5px]"
                      >
                        <td className="px-4 py-2 font-mono text-[12px] text-[#0067B8] dark:text-[#3B82F6]">
                          {r.resource_id}
                        </td>
                        <td className="px-4 py-2">
                          <ServiceLabel service={r.service} />
                        </td>
                        <td className="px-4 py-2">
                          <ResourceSeverityBar
                            critical={r.critical}
                            high={r.high}
                            medium={r.medium}
                            low={r.low}
                            driftCount={r.driftCount}
                            onClickSeverity={(sev) => setSevFilter(sev)}
                          />
                        </td>
                        <td className="px-4 py-2 font-mono text-[12px] text-right tabular-nums text-[#111827] dark:text-[#F3F4F6]">
                          {r.driftCount}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-10 text-center text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF]"
                    >
                      No misconfigured cloud resources in the active scan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === "findings" && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  <th className="px-4 py-2.5">Severity</th>
                  <th className="px-4 py-2.5">Finding</th>
                  <th className="px-4 py-2.5">Control</th>
                  <th className="px-4 py-2.5">Exposure</th>
                  <th className="px-4 py-2.5">Resource</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#2A2E37]">
                {filteredFindings.length > 0 ? (
                  filteredFindings.map((f) => (
                    <tr
                      key={f.id}
                      onClick={() => onSelectItem({ kind: "finding", data: f })}
                      className="h-10 cursor-pointer hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] transition-colors text-[12.5px]"
                    >
                      <td className="px-4 py-2 whitespace-nowrap">
                        <SeverityBadge severity={f.severity} />
                      </td>
                      <td className="px-4 py-2 text-[#111827] dark:text-[#F3F4F6] max-w-[320px] truncate">
                        {f.title}
                      </td>
                      <td className="px-4 py-2 font-mono text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
                        {f.cis_control} / {f.nist_control}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap">
                        <ExposureTag ruleId={f.rule_id} />
                      </td>
                      <td className="px-4 py-2 font-mono text-[11.5px] text-[#0067B8] dark:text-[#3B82F6] whitespace-nowrap">
                        {f.resource_id}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF]"
                    >
                      No findings match the active severity filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === "controls" && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  <th className="px-4 py-2.5">Control</th>
                  <th className="px-4 py-2.5">Posture Requirement</th>
                  <th className="px-4 py-2.5 text-right">Findings</th>
                  <th className="px-4 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#2A2E37]">
                {compliance && compliance.controls.length > 0 ? (
                  compliance.controls.map((c) => (
                    <tr
                      key={c.control_id}
                      className="h-10 hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] text-[12.5px]"
                    >
                      <td className="px-4 py-2 font-mono text-[11.5px] text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap">
                        {c.control_id}
                      </td>
                      <td className="px-4 py-2 text-[#374151] dark:text-[#D1D5DB]">
                        {c.title}
                      </td>
                      <td className="px-4 py-2 font-mono text-[12px] text-right tabular-nums text-[#111827] dark:text-[#F3F4F6]">
                        {c.finding_count}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <StatusTag status={c.status} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-10 text-center text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF]"
                    >
                      Run a scan to evaluate CIS AWS v3.0 control compliance.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
