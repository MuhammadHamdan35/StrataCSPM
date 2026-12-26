import { useMemo, useState } from "react";
import { ArrowRight, BarChart3, ChevronDown, ChevronUp, Filter, GitBranch, X } from "lucide-react";
import type {
  ComplianceSummary,
  DrawerItem,
  DriftRecord,
  FindingRecord,
  HealthResponse,
  IamAttackPath,
  ScanSummary,
  Severity,
  ViewId,
} from "../types";
import { CvssMeter, NessusSeverityBar, ServiceChip, SeverityBadge, StatusTag } from "./SeverityBadge";
import { ScanTimelineChart, ServiceRiskBarChart, SeverityDonutChart } from "./VisualCharts";

interface PostureOverviewProps {
  health: HealthResponse | null;
  scan: ScanSummary | null;
  scans: ScanSummary[];
  findings: FindingRecord[];
  drifts: DriftRecord[];
  iamPaths: IamAttackPath[];
  compliance: ComplianceSummary | null;
  selectedItem: DrawerItem | null;
  onSelectItem: (item: DrawerItem) => void;
  onSelectScan: (scanId: number) => void;
  onNavigate: (view: ViewId) => void;
}

export function PostureOverview({
  health,
  scan,
  scans,
  findings,
  drifts,
  iamPaths,
  compliance,
  selectedItem,
  onSelectItem,
  onSelectScan,
  onNavigate,
}: PostureOverviewProps) {
  const [chartsVisible, setChartsVisible] = useState(true);
  const [activeTab, setActiveTab] = useState<"assets" | "vulns" | "controls">("assets");
  const [sevFilter, setSevFilter] = useState<Severity | "ALL">("ALL");
  const [svcFilter, setSvcFilter] = useState<string>("ALL");

  const filteredFindings = useMemo(
    () =>
      findings.filter((f) => {
        if (sevFilter !== "ALL" && f.severity !== sevFilter) return false;
        if (svcFilter !== "ALL" && f.service.toLowerCase() !== svcFilter) return false;
        return true;
      }),
    [findings, sevFilter, svcFilter]
  );

  // Aggregate findings + drifts by cloud asset (Nessus "Hosts" model)
  const assets = useMemo(() => {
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
      const key = f.resource_id;
      const cur = map.get(key) ?? {
        resource_id: f.resource_id,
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
      map.set(key, cur);
    }

    for (const d of drifts) {
      if (sevFilter !== "ALL" && d.severity !== sevFilter) continue;
      if (svcFilter !== "ALL" && d.service.toLowerCase() !== svcFilter) continue;
      const cur = map.get(d.resource_id) ?? {
        resource_id: d.resource_id,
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
      map.set(d.resource_id, cur);
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        b.critical * 100 +
        b.high * 10 +
        b.driftCount -
        (a.critical * 100 + a.high * 10 + a.driftCount)
    );
  }, [filteredFindings, drifts, sevFilter, svcFilter]);

  const hasFilter = sevFilter !== "ALL" || svcFilter !== "ALL";

  return (
    <div className="space-y-3">
      {/* Collapsible Greenbone GSA 3-Chart Analytical Header */}
      <div className="panel-box overflow-hidden">
        <div className="panel-header px-3.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 size={14} strokeWidth={1.6} className="text-[#0972D3] dark:text-[#539BF5]" />
            <span className="text-[12px] font-semibold text-[#16191F] dark:text-[#EEF2F6]">
              Posture Analytics
            </span>
            <span className="font-mono text-[10.5px] text-[#545B64] dark:text-[#9AA5B4]">
              (Click any chart segment or bar to cross-filter tables below)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setChartsVisible((v) => !v)}
            className="inline-flex items-center gap-1 font-mono text-[10.5px] px-2 py-0.5 rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] text-[#16191F] dark:text-[#EEF2F6] hover:border-[#0972D3]"
          >
            {chartsVisible ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {chartsVisible ? "Hide Charts" : "Show Charts"}
          </button>
        </div>

        {chartsVisible && (
          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#CFD6DE] dark:divide-[#2B3647]">
            <div className="p-3.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#545B64] dark:text-[#9AA5B4] mb-2.5">
                Results by Severity (CVSS)
              </div>
              <SeverityDonutChart
                critical={scan?.critical_count ?? 0}
                high={scan?.high_count ?? 0}
                medium={scan?.medium_count ?? 0}
                low={scan?.low_count ?? 0}
                activeSeverity={sevFilter}
                onToggleSeverity={setSevFilter}
              />
            </div>

            <div className="p-3.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#545B64] dark:text-[#9AA5B4] mb-2.5">
                Findings by AWS Service
              </div>
              <ServiceRiskBarChart
                findings={findings}
                activeService={svcFilter}
                onToggleService={setSvcFilter}
              />
            </div>

            <div className="p-3.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#545B64] dark:text-[#9AA5B4] mb-1.5">
                Scan History &amp; Score Trend
              </div>
              <ScanTimelineChart
                scans={scans}
                activeScanId={scan?.id ?? null}
                onSelectScan={onSelectScan}
              />
            </div>
          </div>
        )}
      </div>

      {/* Active Cross-Filter Pill Strip */}
      {hasFilter && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 bg-[#EFF6FF] dark:bg-[#12243A] border border-[#0972D3]/35 rounded-[3px] text-[11.5px]">
          <Filter size={12} className="text-[#0972D3] dark:text-[#539BF5]" />
          <span className="font-medium text-[#16191F] dark:text-[#EEF2F6]">Active filters:</span>
          {sevFilter !== "ALL" && (
            <button
              type="button"
              onClick={() => setSevFilter("ALL")}
              className="inline-flex items-center gap-1 font-mono text-[10.5px] px-1.5 py-0.5 bg-[#FFFFFF] dark:bg-[#171E28] border border-[#0972D3]/40 rounded-[2px]"
            >
              severity={sevFilter} <X size={10} />
            </button>
          )}
          {svcFilter !== "ALL" && (
            <button
              type="button"
              onClick={() => setSvcFilter("ALL")}
              className="inline-flex items-center gap-1 font-mono text-[10.5px] px-1.5 py-0.5 bg-[#FFFFFF] dark:bg-[#171E28] border border-[#0972D3]/40 rounded-[2px]"
            >
              service={svcFilter.toUpperCase()} <X size={10} />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSevFilter("ALL");
              setSvcFilter("ALL");
            }}
            className="ml-auto font-mono text-[10.5px] text-[#0972D3] dark:text-[#539BF5] hover:underline"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Nessus Pro 70/30 Split: Results Tabs Left + Scan Details Sidebar Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        <div className="xl:col-span-8 panel-box overflow-hidden">
          <div className="panel-header px-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {[
                { id: "assets", label: `Assets (${assets.length})` },
                { id: "vulns", label: `Vulnerabilities (${filteredFindings.length})` },
                { id: "controls", label: `CIS Controls (${compliance?.controls.length ?? 0})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as typeof activeTab)}
                  className={`px-3 py-2 text-[12px] font-medium border-b-2 transition-colors ${
                    activeTab === t.id
                      ? "border-[#0972D3] text-[#0972D3] dark:border-[#539BF5] dark:text-[#539BF5] bg-[#FFFFFF] dark:bg-[#171E28]"
                      : "border-transparent text-[#545B64] dark:text-[#9AA5B4] hover:text-[#16191F] dark:hover:text-[#EEF2F6]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="hidden sm:inline font-mono text-[10.5px] text-[#545B64] dark:text-[#9AA5B4]">
              Click row to inspect
            </span>
          </div>

          <div className="overflow-x-auto">
            {activeTab === "assets" && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#CFD6DE] dark:border-[#2B3647] bg-[#F8FAFC] dark:bg-[#131922] text-[10px] font-mono uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4]">
                    <th className="px-3 py-2 font-semibold">Asset / Resource</th>
                    <th className="px-3 py-2 font-semibold">Service</th>
                    <th className="px-3 py-2 font-semibold w-[220px]">Severity Breakdown</th>
                    <th className="px-3 py-2 font-semibold text-right">Drifts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EB] dark:divide-[#243040] text-[12px]">
                  {assets.length > 0 ? (
                    assets.map((a) => {
                      const targetItem: DrawerItem | null = a.firstFinding
                        ? { kind: "finding", data: a.firstFinding }
                        : a.firstDrift
                        ? { kind: "drift", data: a.firstDrift }
                        : null;
                      return (
                        <tr
                          key={a.resource_id}
                          onClick={() => targetItem && onSelectItem(targetItem)}
                          className="h-10 cursor-pointer hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633] transition-colors"
                        >
                          <td className="px-3 py-1.5">
                            <div className="font-mono text-[11.5px] font-medium text-[#0972D3] dark:text-[#539BF5]">
                              {a.resource_id}
                            </div>
                          </td>
                          <td className="px-3 py-1.5">
                            <ServiceChip service={a.service} />
                          </td>
                          <td className="px-3 py-1.5">
                            <NessusSeverityBar
                              critical={a.critical}
                              high={a.high}
                              medium={a.medium}
                              low={a.low}
                              compact
                              onClickSeverity={(sev) => setSevFilter(sev)}
                            />
                          </td>
                          <td className="px-3 py-1.5 font-mono text-[11.5px] text-right tabular-nums text-[#16191F] dark:text-[#EEF2F6]">
                            {a.driftCount}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-10 text-center text-[12px] text-[#545B64] dark:text-[#9AA5B4]"
                      >
                        No affected assets under the active filter. Environment posture is clean.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {activeTab === "vulns" && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#CFD6DE] dark:border-[#2B3647] bg-[#F8FAFC] dark:bg-[#131922] text-[10px] font-mono uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4]">
                    <th className="px-3 py-2 font-semibold">CVSS / Severity</th>
                    <th className="px-3 py-2 font-semibold">Finding</th>
                    <th className="px-3 py-2 font-semibold">Service</th>
                    <th className="px-3 py-2 font-semibold">Resource</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EB] dark:divide-[#243040] text-[12px]">
                  {filteredFindings.length > 0 ? (
                    filteredFindings.map((f) => {
                      const isSel =
                        selectedItem?.kind === "finding" && selectedItem.data.id === f.id;
                      return (
                        <tr
                          key={f.id}
                          onClick={() => onSelectItem({ kind: "finding", data: f })}
                          className={`h-9 cursor-pointer transition-colors ${
                            isSel
                              ? "bg-[#EFF6FF] dark:bg-[#12243A]"
                              : "hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633]"
                          }`}
                        >
                          <td className="px-3 py-1.5">
                            <CvssMeter severity={f.severity} />
                          </td>
                          <td className="px-3 py-1.5 max-w-[300px]">
                            <div className="font-medium text-[#16191F] dark:text-[#EEF2F6] truncate">
                              {f.title}
                            </div>
                          </td>
                          <td className="px-3 py-1.5">
                            <ServiceChip service={f.service} />
                          </td>
                          <td className="px-3 py-1.5 font-mono text-[11px] text-[#545B64] dark:text-[#9AA5B4]">
                            {f.resource_id}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-10 text-center text-[12px] text-[#545B64] dark:text-[#9AA5B4]"
                      >
                        No findings match the active filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {activeTab === "controls" && (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#CFD6DE] dark:border-[#2B3647] bg-[#F8FAFC] dark:bg-[#131922] text-[10px] font-mono uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4]">
                    <th className="px-3 py-2 font-semibold">Control ID</th>
                    <th className="px-3 py-2 font-semibold">Requirement</th>
                    <th className="px-3 py-2 font-semibold text-right">Issues</th>
                    <th className="px-3 py-2 font-semibold text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EB] dark:divide-[#243040] text-[12px]">
                  {compliance && compliance.controls.length > 0 ? (
                    compliance.controls.map((c) => (
                      <tr key={c.control_id} className="h-9 hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633]">
                        <td className="px-3 py-1.5 font-mono text-[11px] font-semibold text-[#16191F] dark:text-[#EEF2F6] whitespace-nowrap">
                          {c.control_id}
                        </td>
                        <td className="px-3 py-1.5 text-[#545B64] dark:text-[#9AA5B4]">
                          {c.title}
                        </td>
                        <td className="px-3 py-1.5 font-mono text-right tabular-nums text-[#16191F] dark:text-[#EEF2F6]">
                          {c.finding_count}
                        </td>
                        <td className="px-3 py-1.5 text-right">
                          <StatusTag status={c.status} />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-[12px] text-[#545B64]">
                        Run a scan to populate CIS AWS v3.0 control status.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Nessus Pro "Scan Details" Right Sidebar Card */}
        <div className="xl:col-span-4 space-y-3">
          {iamPaths.length > 0 && (
            <div className="rounded-[4px] border border-[#91243E] bg-[#FDF2F4] dark:bg-[#31131C] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase text-[#91243E] dark:text-[#F87171]">
                  <GitBranch size={13} />
                  IAM Escalation Chain Active
                </span>
                <SeverityBadge severity="CRITICAL" />
              </div>
              <div className="text-[12px] text-[#16191F] dark:text-[#EEF2F6]">
                {iamPaths.length} reachable path(s) from non-admin IAM principal to full account admin (*:*).
              </div>
              <button
                type="button"
                onClick={() => onNavigate("iam")}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#91243E] dark:text-[#F87171] hover:underline"
              >
                Inspect Attack Graph <ArrowRight size={12} />
              </button>
            </div>
          )}

          <div className="panel-box overflow-hidden">
            <div className="panel-header px-3.5 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#16191F] dark:text-[#EEF2F6]">
              Scan Details
            </div>
            <div className="divide-y divide-[#E2E6EB] dark:divide-[#243040] text-[12px]">
              {[
                ["Policy", "CIS AWS v3.0 + NIST 800-53"],
                ["Status", scan ? "Completed" : "No Scan"],
                ["Scan ID", scan ? `#${scan.id}` : "--"],
                ["Posture Score", scan ? `${scan.posture_score.toFixed(1)}%` : "--"],
                ["Target API", health?.aws_endpoint_url ?? "http://127.0.0.1:5050"],
                ["Region", scan?.region ?? "us-east-1"],
                ["Live Drifts", String(scan?.drift_count ?? 0)],
                ["OPA Engine", health?.opa_ok ? health.opa_version : "Unavailable"],
                ["SQLite Store", health?.sqlite_ok ? "Connected" : "Error"],
              ].map(([label, value]) => (
                <div key={label} className="px-3.5 py-2 flex items-center justify-between gap-3">
                  <span className="text-[#545B64] dark:text-[#9AA5B4]">{label}</span>
                  <span className="font-mono text-[11px] font-medium text-[#16191F] dark:text-[#EEF2F6] text-right truncate max-w-[200px] tabular-nums">
                    {value}
                  </span>
                </div>
              ))}
            </div>
            {compliance && (
              <div className="p-3.5 border-t border-[#CFD6DE] dark:border-[#2B3647] bg-[#F8FAFC] dark:bg-[#131922] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#545B64] dark:text-[#9AA5B4]">CIS COMPLIANCE</span>
                  <span className="font-semibold text-[#16191F] dark:text-[#EEF2F6] tabular-nums">
                    {compliance.passed_controls}/{compliance.total_controls} ({compliance.compliance_percent.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-[#E2E6EB] dark:bg-[#263142] rounded-[2px] overflow-hidden">
                  <div
                    className="h-full bg-[#1E8E3E] transition-all duration-300"
                    style={{ width: `${compliance.compliance_percent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
