import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Download, Play, RotateCcw } from "lucide-react";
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
import { SegmentedControl } from "./SegmentedControl";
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
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={onRunScan}
            className="h-[32px] px-3.5 inline-flex items-center gap-1.5 text-[12.5px] font-medium rounded-[7px] bg-[#0071E3] hover:bg-[#0077ED] active:bg-[#0062CC] dark:bg-[#0A84FF] dark:hover:bg-[#1E8FFF] text-[#FFFFFF] shadow-[0_1px_2px_rgba(0,113,227,0.22)] disabled:opacity-50 transition-colors duration-150 ease-apple"
          >
            <Play size={12.5} strokeWidth={1.85} />
            {busyAction === "scan" ? "Scanning..." : "Run Scan"}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={onResetSeed}
            className="hig-btn h-[32px] px-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium disabled:opacity-50"
          >
            <RotateCcw size={13} strokeWidth={1.5} />
            Reset Baseline
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={onSimulateDrift}
            className="hig-btn h-[32px] px-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium disabled:opacity-50"
          >
            <AlertTriangle size={13} strokeWidth={1.5} />
            Simulate Drift
          </button>
          <button
            type="button"
            disabled={!scan || busyAction !== null}
            onClick={onExportSarif}
            className="hig-btn h-[32px] px-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium disabled:opacity-50"
          >
            <Download size={13} strokeWidth={1.5} />
            Export SARIF
          </button>
        </div>

        {scan && (
          <span className="font-mono text-[11px] text-[#86868B] dark:text-[#A1A1A6] tabular-nums">
            Scan #{scan.id} · {new Date(scan.created_at).toISOString().replace("T", " ").slice(0, 19)} UTC
          </span>
        )}
      </div>

      {/* Unified 4-Column Grouped KPI Strip */}
      <div className="hig-surface grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/[0.08] dark:divide-white/[0.09] overflow-hidden">
        <button
          type="button"
          onClick={() => setActiveTab("controls")}
          className="px-5 py-4 text-left hover:bg-[#F5F5F7]/70 dark:hover:bg-[#242426] transition-colors duration-150 ease-apple"
        >
          <div className="text-[28px] font-semibold tracking-[-0.022em] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums leading-none">
            {compliance ? `${compliance.compliance_percent.toFixed(1)}%` : "--"}
          </div>
          <div className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] mt-2">
            Compliance Score
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("findings")}
          className="px-5 py-4 text-left hover:bg-[#F5F5F7]/70 dark:hover:bg-[#242426] transition-colors duration-150 ease-apple"
        >
          <div className="text-[28px] font-semibold tracking-[-0.022em] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums leading-none">
            {scan?.total_findings ?? 0}
          </div>
          <div className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] mt-2">
            Active Findings
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("drift")}
          className="px-5 py-4 text-left hover:bg-[#F5F5F7]/70 dark:hover:bg-[#242426] transition-colors duration-150 ease-apple"
        >
          <div className="text-[28px] font-semibold tracking-[-0.022em] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums leading-none">
            {scan?.drift_count ?? 0}
          </div>
          <div className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] mt-2">
            Configuration Drifts
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("iam")}
          className="px-5 py-4 text-left hover:bg-[#F5F5F7]/70 dark:hover:bg-[#242426] transition-colors duration-150 ease-apple"
        >
          <div className="text-[28px] font-semibold tracking-[-0.022em] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums leading-none">
            {scan?.iam_path_count ?? 0}
          </div>
          <div className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] mt-2">
            IAM Attack Paths
          </div>
        </button>
      </div>

      {/* Refined 6px Segmented Posture Severity Bar */}
      <PostureBreakdownBar
        critical={scan?.critical_count ?? 0}
        high={scan?.high_count ?? 0}
        medium={scan?.medium_count ?? 0}
        low={scan?.low_count ?? 0}
        activeSeverity={sevFilter}
        onSelectSeverity={setSevFilter}
      />

      {/* Quiet Bordered Escalation Callout Strip (neutral surface + 3px crimson left accent) */}
      {iamPaths.length > 0 && (
        <div
          className="hig-surface px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
          style={{ borderLeftWidth: "3px", borderLeftColor: "#D70015" }}
        >
          <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#D70015] dark:text-[#FF453A] mr-2">
              PRIV-ESCALATION
            </span>
            {iamPaths.length} reachable IAM attack {iamPaths.length === 1 ? "path" : "paths"} detected to full account admin.
          </span>
          <button
            type="button"
            onClick={() => onNavigate("iam")}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
          >
            Inspect Attack Paths
            <ArrowRight size={13} strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* macOS Segmented Control + Grouped Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            ariaLabel="Overview Table View"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: "resources", label: "Cloud Resources", count: cloudResources.length },
              { value: "findings", label: "Findings", count: filteredFindings.length },
              { value: "controls", label: "CIS Controls", count: compliance?.controls.length ?? 0 },
            ]}
          />

          {sevFilter !== "ALL" && (
            <button
              type="button"
              onClick={() => setSevFilter("ALL")}
              className="font-mono text-[11px] text-[#0071E3] dark:text-[#0A84FF] hover:underline"
            >
              Clear {sevFilter} filter
            </button>
          )}
        </div>

        <div className="hig-surface overflow-x-auto">
          {activeTab === "resources" && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/70 dark:bg-[#242426]/60 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                  <th className="px-4 py-2.5">Resource</th>
                  <th className="px-4 py-2.5">Service</th>
                  <th className="px-4 py-2.5 w-[240px]">Finding Breakdown</th>
                  <th className="px-4 py-2.5 text-right">Drifts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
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
                        className="h-[42px] cursor-pointer hover:bg-[#F5F5F7]/75 dark:hover:bg-[#242426] transition-colors duration-150 ease-apple text-[12.5px]"
                      >
                        <td className="px-4 py-2 font-mono text-[12px] text-[#0071E3] dark:text-[#0A84FF]">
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
                        <td className="px-4 py-2 font-mono text-[12px] text-right tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                          {r.driftCount}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-12 text-center text-[12.5px] text-[#6E6E73] dark:text-[#A1A1A6]"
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
                <tr className="border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/70 dark:bg-[#242426]/60 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                  <th className="px-4 py-2.5">Severity</th>
                  <th className="px-4 py-2.5">Finding</th>
                  <th className="px-4 py-2.5">Control</th>
                  <th className="px-4 py-2.5">Exposure</th>
                  <th className="px-4 py-2.5">Resource</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                {filteredFindings.length > 0 ? (
                  filteredFindings.map((f) => (
                    <tr
                      key={f.id}
                      onClick={() => onSelectItem({ kind: "finding", data: f })}
                      className="h-[42px] cursor-pointer hover:bg-[#F5F5F7]/75 dark:hover:bg-[#242426] transition-colors duration-150 ease-apple text-[12.5px]"
                    >
                      <td className="px-4 py-2 whitespace-nowrap">
                        <SeverityBadge severity={f.severity} />
                      </td>
                      <td className="px-4 py-2 text-[#1D1D1F] dark:text-[#F5F5F7] max-w-[320px] truncate">
                        {f.title}
                      </td>
                      <td className="px-4 py-2 font-mono text-[11.5px] text-[#6E6E73] dark:text-[#A1A1A6] whitespace-nowrap">
                        {f.cis_control} / {f.nist_control}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap">
                        <ExposureTag ruleId={f.rule_id} />
                      </td>
                      <td className="px-4 py-2 font-mono text-[11.5px] text-[#0071E3] dark:text-[#0A84FF] whitespace-nowrap">
                        {f.resource_id}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-12 text-center text-[12.5px] text-[#6E6E73] dark:text-[#A1A1A6]"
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
                <tr className="border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/70 dark:bg-[#242426]/60 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                  <th className="px-4 py-2.5">Control</th>
                  <th className="px-4 py-2.5">Posture Requirement</th>
                  <th className="px-4 py-2.5 text-right">Findings</th>
                  <th className="px-4 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                {compliance && compliance.controls.length > 0 ? (
                  compliance.controls.map((c) => (
                    <tr
                      key={c.control_id}
                      className="h-[42px] hover:bg-[#F5F5F7]/75 dark:hover:bg-[#242426] transition-colors duration-150 ease-apple text-[12.5px]"
                    >
                      <td className="px-4 py-2 font-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-nowrap">
                        {c.control_id}
                      </td>
                      <td className="px-4 py-2 text-[#6E6E73] dark:text-[#A1A1A6]">
                        {c.title}
                      </td>
                      <td className="px-4 py-2 font-mono text-[12px] text-right tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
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
                      className="px-4 py-12 text-center text-[12.5px] text-[#6E6E73] dark:text-[#A1A1A6]"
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
