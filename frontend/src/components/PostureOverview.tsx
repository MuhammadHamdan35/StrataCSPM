import type { ComplianceSummary, HealthResponse, ScanSummary, ViewId } from "../types";
import { StatusTag } from "./SeverityBadge";

interface PostureOverviewProps {
  health: HealthResponse | null;
  scan: ScanSummary | null;
  compliance: ComplianceSummary | null;
  onNavigate: (view: ViewId) => void;
}

export function PostureOverview({ health, scan, compliance, onNavigate }: PostureOverviewProps) {
  const kpis = [
    {
      label: "Posture Score",
      value: scan ? `${scan.posture_score.toFixed(1)}%` : "--",
      sub: scan ? `Scan #${scan.id}` : "No scan executed",
      onClick: () => onNavigate("findings"),
    },
    {
      label: "Total Findings",
      value: scan ? String(scan.total_findings) : "0",
      sub: scan ? `${scan.critical_count} critical / ${scan.high_count} high` : "Awaiting scan",
      onClick: () => onNavigate("findings"),
    },
    {
      label: "Active Drifts",
      value: scan ? String(scan.drift_count) : "0",
      sub: "Out-of-band vs baseline",
      onClick: () => onNavigate("drift"),
    },
    {
      label: "IAM Attack Paths",
      value: scan ? String(scan.iam_path_count) : "0",
      sub: "Escalation chains to admin",
      onClick: () => onNavigate("iam"),
    },
    {
      label: "CIS Compliance",
      value: compliance ? `${compliance.compliance_percent.toFixed(1)}%` : "--",
      sub: compliance ? `${compliance.passed_controls}/${compliance.total_controls} controls passed` : "CIS AWS v3.0",
      onClick: () => onNavigate("policies"),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-5 border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0] dark:divide-[#1F2937]">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={k.onClick}
            className="text-left p-3.5 hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F17] transition-colors"
          >
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
              {k.label}
            </div>
            <div className="text-[24px] font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9] mt-1 leading-tight">
              {k.value}
            </div>
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-1 tabular-nums">
              {k.sub}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px]">
          <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center justify-between">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F1F5F9]">
              CIS AWS v3.0 / NIST 800-53 Control Status
            </h3>
            <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
              {compliance ? `${compliance.passed_controls} PASS / ${compliance.failed_controls} FAIL` : "NO DATA"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                  <th className="px-3 py-2 font-medium">Control</th>
                  <th className="px-3 py-2 font-medium">Requirement</th>
                  <th className="px-3 py-2 font-medium text-right">Findings</th>
                  <th className="px-3 py-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
                {compliance && compliance.controls.length > 0 ? (
                  compliance.controls.map((c) => (
                    <tr
                      key={c.control_id}
                      className={`h-9 text-[12px] ${
                        c.status === "FAIL" ? "border-l-[3px] border-l-[#991B1B]" : "border-l-[3px] border-l-[#E2E8F0] dark:border-l-[#1F2937]"
                      }`}
                    >
                      <td className="px-3 py-1.5 font-mono text-[11.5px] whitespace-nowrap text-[#0F172A] dark:text-[#F1F5F9]">
                        {c.control_id}
                      </td>
                      <td className="px-3 py-1.5 text-[#475569] dark:text-[#94A3B8]">{c.title}</td>
                      <td className="px-3 py-1.5 font-mono tabular-nums text-right text-[#0F172A] dark:text-[#F1F5F9]">
                        {c.finding_count}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <StatusTag status={c.status} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-[12px] text-[#475569] dark:text-[#94A3B8]">
                      Run a full scan to populate CIS AWS v3.0 control compliance results.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px]">
            <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937]">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F1F5F9]">
                Severity Breakdown
              </h3>
            </div>
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] text-[12px]">
              {[
                { label: "CRITICAL", count: scan?.critical_count ?? 0, bar: "border-l-[#991B1B]" },
                { label: "HIGH", count: scan?.high_count ?? 0, bar: "border-l-[#9A3412]" },
                { label: "MEDIUM", count: scan?.medium_count ?? 0, bar: "border-l-[#854D0E]" },
                { label: "LOW", count: scan?.low_count ?? 0, bar: "border-l-[#334155]" },
              ].map((row) => (
                <div key={row.label} className={`px-3.5 py-2 flex items-center justify-between border-l-[3px] ${row.bar}`}>
                  <span className="font-mono text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {row.label}
                  </span>
                  <span className="font-mono text-[13px] font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px]">
            <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937]">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F1F5F9]">
                Runtime Diagnostics
              </h3>
            </div>
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] text-[11.5px] font-mono">
              <div className="px-3.5 py-2 flex items-center justify-between">
                <span className="text-[#475569] dark:text-[#94A3B8]">Moto AWS API</span>
                <StatusTag status={health?.moto_ok ? "PASS" : "FAIL"} />
              </div>
              <div className="px-3.5 py-2 flex items-center justify-between">
                <span className="text-[#475569] dark:text-[#94A3B8]">OPA Engine</span>
                <StatusTag status={health?.opa_ok ? "PASS" : "FAIL"} />
              </div>
              <div className="px-3.5 py-2 flex items-center justify-between">
                <span className="text-[#475569] dark:text-[#94A3B8]">SQLite Store</span>
                <StatusTag status={health?.sqlite_ok ? "PASS" : "FAIL"} />
              </div>
              <div className="px-3.5 py-2 text-[11px] text-[#475569] dark:text-[#94A3B8] break-all">
                {health?.opa_version ?? "OPA unavailable"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
