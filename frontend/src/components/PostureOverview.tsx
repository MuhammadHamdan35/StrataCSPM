import { ChevronRight } from "lucide-react";
import type { ComplianceSummary, HealthResponse, ScanSummary, ViewId } from "../types";
import { SEVERITY_STYLES, StatusTag } from "./SeverityBadge";

interface PostureOverviewProps {
  health: HealthResponse | null;
  scan: ScanSummary | null;
  compliance: ComplianceSummary | null;
  onNavigate: (view: ViewId) => void;
}

export function PostureOverview({ health, scan, compliance, onNavigate }: PostureOverviewProps) {
  const score = scan?.posture_score ?? 0;
  const totalFindings = scan?.total_findings ?? 0;

  const scoreTone =
    score >= 90
      ? "text-[#1D8348] dark:text-[#30D158]"
      : score >= 60
      ? "text-[#9A6700] dark:text-[#FFD60A]"
      : "text-[#D70015] dark:text-[#FF453A]";

  const scoreBar =
    score >= 90
      ? "bg-[#1D8348] dark:bg-[#30D158]"
      : score >= 60
      ? "bg-[#B27B00] dark:bg-[#FFD60A]"
      : "bg-[#D70015] dark:bg-[#FF453A]";

  const secondaryMetrics = [
    {
      label: "Total Findings",
      value: scan ? String(scan.total_findings) : "0",
      sub: scan ? `${scan.critical_count} critical, ${scan.high_count} high` : "Awaiting scan",
      target: "findings" as ViewId,
    },
    {
      label: "Active Drifts",
      value: scan ? String(scan.drift_count) : "0",
      sub: "Compared to hardened baseline",
      target: "drift" as ViewId,
    },
    {
      label: "IAM Attack Paths",
      value: scan ? String(scan.iam_path_count) : "0",
      sub: "Escalation chains to admin",
      target: "iam" as ViewId,
    },
    {
      label: "CIS Compliance",
      value: compliance ? `${compliance.compliance_percent.toFixed(1)}%` : "--",
      sub: compliance
        ? `${compliance.passed_controls} of ${compliance.total_controls} passing`
        : "CIS AWS v3.0",
      target: "policies" as ViewId,
    },
  ];

  const severityRows: Array<{ label: string; key: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"; count: number }> = [
    { label: "Critical", key: "CRITICAL", count: scan?.critical_count ?? 0 },
    { label: "High", key: "HIGH", count: scan?.high_count ?? 0 },
    { label: "Medium", key: "MEDIUM", count: scan?.medium_count ?? 0 },
    { label: "Low", key: "LOW", count: scan?.low_count ?? 0 },
  ];

  return (
    <div className="space-y-5">
      {/* Top Bento Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <button
          type="button"
          onClick={() => onNavigate("findings")}
          className="xl:col-span-4 text-left p-5 rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#0071E3]/40 dark:hover:border-[#0A84FF]/50 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                Security Posture Score
              </div>
              <div
                className={`text-[40px] font-semibold tracking-[-0.03em] leading-none mt-2 tabular-nums ${
                  scan ? scoreTone : "text-[#1D1D1F] dark:text-[#F5F5F7]"
                }`}
              >
                {scan ? `${scan.posture_score.toFixed(1)}%` : "--"}
              </div>
            </div>
            <ChevronRight size={16} strokeWidth={1.5} className="text-[#8E8E93] mt-0.5 shrink-0" />
          </div>

          <div className="mt-5 space-y-2">
            <div className="h-2 w-full bg-[#E5E5EA] dark:bg-[#2C2C2E] rounded-[4px] overflow-hidden">
              <div
                className={`h-full rounded-[4px] transition-all duration-300 ${scoreBar}`}
                style={{ width: `${Math.max(0, Math.min(100, scan ? score : 0))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11.5px] text-[#6E6E73] dark:text-[#98989D] tabular-nums">
              <span>{scan ? `Scan #${scan.id} completed` : "Run a scan to evaluate posture"}</span>
              <span>{scan ? scan.region : "us-east-1"}</span>
            </div>
          </div>
        </button>

        <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {secondaryMetrics.map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={() => onNavigate(m.target)}
              className="text-left p-5 rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#0071E3]/40 dark:hover:border-[#0A84FF]/50 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                  {m.label}
                </span>
                <ChevronRight size={14} strokeWidth={1.5} className="text-[#8E8E93] shrink-0" />
              </div>
              <div className="mt-3">
                <div className="text-[30px] font-semibold tracking-[-0.025em] leading-none text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                  {m.value}
                </div>
                <div className="text-[11.5px] text-[#6E6E73] dark:text-[#98989D] mt-2 leading-snug tabular-nums">
                  {m.sub}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lower Split: CIS Controls + Severity & Runtime */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                CIS AWS v3.0 &amp; NIST 800-53 Controls
              </h3>
              <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                Live posture compliance mapped across core security controls.
              </p>
            </div>
            <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] tabular-nums whitespace-nowrap">
              {compliance
                ? `${compliance.passed_controls} Pass, ${compliance.failed_controls} Fail`
                : "No data"}
            </span>
          </div>

          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            {compliance && compliance.controls.length > 0 ? (
              compliance.controls.map((c) => (
                <div
                  key={c.control_id}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.025] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[11.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {c.control_id}
                    </div>
                    <div className="text-[12.5px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 truncate">
                      {c.title}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[12px] text-[#6E6E73] dark:text-[#98989D] tabular-nums">
                      {c.finding_count} {c.finding_count === 1 ? "issue" : "issues"}
                    </span>
                    <StatusTag status={c.status} />
                  </div>
                </div>
              ))
            ) : (
              <div className="px-5 py-10 text-center text-[13px] text-[#6E6E73] dark:text-[#98989D]">
                Run a full scan to populate CIS AWS v3.0 compliance results.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-5">
          {/* Severity Distribution */}
          <div className="rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08]">
              <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                Severity Distribution
              </h3>
            </div>
            <div className="p-5 space-y-3.5">
              {severityRows.map((row) => {
                const pct = totalFindings > 0 ? (row.count / totalFindings) * 100 : 0;
                const style = SEVERITY_STYLES[row.key];
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {row.label}
                      </span>
                      <span className="font-medium text-[#6E6E73] dark:text-[#98989D] tabular-nums">
                        {row.count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#E5E5EA] dark:bg-[#2C2C2E] rounded-[4px] overflow-hidden">
                      <div
                        className={`h-full rounded-[4px] transition-all duration-300 ${style.barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* System Diagnostics */}
          <div className="rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08]">
              <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                System Diagnostics
              </h3>
            </div>
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] text-[12.5px]">
              <div className="px-5 py-3 flex items-center justify-between">
                <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">Moto AWS API</span>
                <StatusTag status={health?.moto_ok ? "PASS" : "FAIL"} />
              </div>
              <div className="px-5 py-3 flex items-center justify-between">
                <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">OPA Policy Engine</span>
                <StatusTag status={health?.opa_ok ? "PASS" : "FAIL"} />
              </div>
              <div className="px-5 py-3 flex items-center justify-between">
                <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">SQLite Database</span>
                <StatusTag status={health?.sqlite_ok ? "PASS" : "FAIL"} />
              </div>
              <div className="px-5 py-3 font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D] break-all">
                {health?.opa_version ?? "OPA engine unavailable"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
