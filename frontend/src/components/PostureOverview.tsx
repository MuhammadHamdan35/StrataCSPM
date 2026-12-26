import {
  ArrowRight,
  ChevronRight,
  Database,
  GitBranch,
  KeyRound,
  Lock,
  ScrollText,
  Server,
  ShieldCheck,
} from "lucide-react";
import type {
  ComplianceSummary,
  DriftRecord,
  FindingRecord,
  IamAttackPath,
  ScanSummary,
  ViewId,
} from "../types";
import { StatusTag } from "./SeverityBadge";
import { PostureGauge, PostureTrendChart, SeverityStackedBar } from "./VisualCharts";

interface PostureOverviewProps {
  scan: ScanSummary | null;
  scans: ScanSummary[];
  findings: FindingRecord[];
  drifts: DriftRecord[];
  iamPaths: IamAttackPath[];
  compliance: ComplianceSummary | null;
  onNavigate: (view: ViewId, serviceFilter?: string) => void;
  onSelectScan: (scanId: number) => void;
}

const AWS_SERVICES = [
  { key: "s3", name: "Amazon S3", desc: "Public access, SSE encryption, versioning", icon: Database },
  { key: "iam", name: "AWS IAM", desc: "Wildcard admin & PassRole escalation", icon: KeyRound },
  { key: "ec2", name: "EC2 & VPC", desc: "Security groups, EBS volume encryption", icon: Server },
  { key: "kms", name: "AWS KMS", desc: "CMK annual rotation enforcement", icon: Lock },
  { key: "cloudtrail", name: "CloudTrail", desc: "Multi-region audit trail status", icon: ScrollText },
];

export function PostureOverview({
  scan,
  scans,
  findings,
  drifts,
  iamPaths,
  compliance,
  onNavigate,
  onSelectScan,
}: PostureOverviewProps) {
  const maxSvcIssues = Math.max(
    1,
    ...AWS_SERVICES.map((svc) => findings.filter((f) => f.service.toLowerCase() === svc.key).length)
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left Column (7 cols): Dark Obsidian Hero Command Card + Compliance Ledger */}
      <div className="xl:col-span-7 space-y-5">
        <div className="obsidian-well p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.10em] text-[#14B8A6]">
                Command Telemetry
              </div>
              <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#F8FAFC] mt-0.5">
                Cloud Security Posture Overview
              </h2>
            </div>
            <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#94A3B8]">
              <span className="px-2 py-0.5 rounded-[4px] border border-[#263042] bg-[#0D111A]">
                {scan ? `SCAN #${scan.id}` : "NO SCAN"}
              </span>
              <span className="px-2 py-0.5 rounded-[4px] border border-[#263042] bg-[#0D111A]">
                {scan?.region ?? "us-east-1"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-4 flex flex-col items-center justify-center py-2">
              <PostureGauge
                score={scan?.posture_score ?? 0}
                hasData={scan !== null}
                darkSurface
              />
            </div>
            <div className="md:col-span-8">
              <PostureTrendChart
                scans={scans}
                activeScanId={scan?.id ?? null}
                onSelectScan={onSelectScan}
                darkSurface
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#263042]">
            <SeverityStackedBar
              critical={scan?.critical_count ?? 0}
              high={scan?.high_count ?? 0}
              medium={scan?.medium_count ?? 0}
              low={scan?.low_count ?? 0}
              darkSurface
            />
          </div>
        </div>

        {/* Compliance Ledger (Warm Ivory) */}
        <div className="stone-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#D6D0C4] dark:border-[#22304A] flex flex-wrap items-center justify-between gap-3 bg-[#E8E4DC]/60 dark:bg-[#0F1624]">
            <div>
              <h3 className="text-[13.5px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9]">
                CIS AWS v3.0 &amp; NIST 800-53 Compliance Ledger
              </h3>
              <p className="text-[12px] text-[#57534E] dark:text-[#94A3B8] mt-0.5">
                Continuous verification against live Moto AWS API and Rego v1 baselines.
              </p>
            </div>
            {compliance && (
              <div className="flex items-center gap-2.5">
                <div className="w-24 h-2 rounded-[2px] bg-[#D6D0C4] dark:bg-[#22304A] overflow-hidden">
                  <div
                    className="h-full bg-[#0F766E] dark:bg-[#14B8A6] transition-all duration-300"
                    style={{ width: `${compliance.compliance_percent}%` }}
                  />
                </div>
                <span className="font-mono text-[11.5px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9] tabular-nums">
                  {compliance.compliance_percent.toFixed(0)}%
                </span>
              </div>
            )}
          </div>

          <div className="divide-y divide-[#DDD7CB] dark:divide-[#1E2B42]">
            {compliance && compliance.controls.length > 0 ? (
              compliance.controls.map((c) => (
                <div
                  key={c.control_id}
                  className="px-5 py-2.5 flex items-center justify-between gap-4 hover:bg-[#EDEAE4]/60 dark:hover:bg-[#172135] transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#E8E4DC] dark:bg-[#1B2538] text-[#1A1D24] dark:text-[#F1F5F9] border border-[#D2CCC0] dark:border-[#2A3954] whitespace-nowrap">
                      {c.control_id}
                    </span>
                    <span className="text-[12.5px] text-[#44403C] dark:text-[#CBD5E1] truncate">
                      {c.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8] tabular-nums">
                      {c.finding_count}
                    </span>
                    <StatusTag status={c.status} />
                  </div>
                </div>
              ))
            ) : (
              <div className="px-5 py-10 text-center text-[12.5px] text-[#57534E] dark:text-[#94A3B8]">
                Click Run Scan in the top command bar to evaluate compliance controls.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Column (5 cols): Active Escalation Alert + Service Posture Rail */}
      <div className="xl:col-span-5 space-y-5">
        {iamPaths.length > 0 ? (
          <div className="rounded-[8px] border border-[#B91C1C]/45 bg-[#F9E7E5] dark:border-[#F87171]/40 dark:bg-[#2C141A] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#B91C1C] dark:text-[#F87171]">
                <GitBranch size={14} strokeWidth={1.75} />
                Active Escalation Alert
              </div>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#B91C1C] text-[#FFFFFF] tabular-nums">
                {iamPaths.length} {iamPaths.length === 1 ? "PATH" : "PATHS"}
              </span>
            </div>
            <div className="text-[15px] font-semibold text-[#1A1D24] dark:text-[#F8FAFC] leading-snug">
              Non-admin IAM principal can reach full account admin (*:*)
            </div>
            <div className="font-mono text-[11px] px-3 py-2 rounded-[5px] bg-[#FFFFFF]/70 dark:bg-[#160A0E] border border-[#B91C1C]/20 dark:border-[#F87171]/25 text-[#1A1D24] dark:text-[#F1F5F9] truncate">
              {iamPaths[0].title.replace("Privilege escalation chain: ", "")}
            </div>
            <button
              type="button"
              onClick={() => onNavigate("iam")}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#B91C1C] dark:text-[#F87171] hover:underline"
            >
              Open Interactive Attack Graph
              <ArrowRight size={13} strokeWidth={1.8} />
            </button>
          </div>
        ) : (
          <div className="rounded-[8px] border border-[#15803D]/30 bg-[#E3F1E8] dark:border-[#34D399]/30 dark:bg-[#0D2820] p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck size={20} strokeWidth={1.65} className="text-[#15803D] dark:text-[#34D399] mt-0.5 shrink-0" />
              <div>
                <div className="text-[14px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9]">
                  Zero Escalation Paths Detected
                </div>
                <p className="text-[12px] text-[#44403C] dark:text-[#CBD5E1] mt-0.5">
                  IAM trust and inline policies isolate admin roles cleanly.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("iam")}
              className="font-mono text-[11px] font-medium px-2.5 py-1 rounded-[5px] border border-[#15803D]/35 dark:border-[#34D399]/35 text-[#15803D] dark:text-[#34D399] whitespace-nowrap"
            >
              View Graph
            </button>
          </div>
        )}

        {/* Quick Telemetry Counts */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate("findings")}
            className="stone-card-interactive p-4 text-left"
          >
            <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
              Open Findings
            </div>
            <div className="font-mono text-[28px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9] tabular-nums mt-1 leading-none">
              {scan?.total_findings ?? 0}
            </div>
            <div className="text-[11.5px] text-[#57534E] dark:text-[#94A3B8] mt-1.5 tabular-nums">
              {scan ? `${scan.critical_count} critical · ${scan.high_count} high` : "No scan yet"}
            </div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("drift")}
            className="stone-card-interactive p-4 text-left"
          >
            <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
              Live Drifts
            </div>
            <div className="font-mono text-[28px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9] tabular-nums mt-1 leading-none">
              {scan?.drift_count ?? 0}
            </div>
            <div className="text-[11.5px] text-[#57534E] dark:text-[#94A3B8] mt-1.5">
              vs hardened_aws.json
            </div>
          </button>
        </div>

        {/* AWS Service Posture Rail */}
        <div className="stone-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#D6D0C4] dark:border-[#22304A] bg-[#E8E4DC]/60 dark:bg-[#0F1624] flex items-center justify-between">
            <h3 className="text-[13.5px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9]">
              Service Posture Rail
            </h3>
            <span className="font-mono text-[10.5px] text-[#57534E] dark:text-[#94A3B8]">
              CLICK TO FILTER
            </span>
          </div>
          <div className="divide-y divide-[#DDD7CB] dark:divide-[#1E2B42]">
            {AWS_SERVICES.map((svc) => {
              const Icon = svc.icon;
              const svcFindings = findings.filter((f) => f.service.toLowerCase() === svc.key);
              const svcDrifts = drifts.filter((d) => d.service.toLowerCase() === svc.key);
              const isClean = svcFindings.length === 0 && svcDrifts.length === 0;
              const pct = (svcFindings.length / maxSvcIssues) * 100;
              const hasCrit = svcFindings.some((f) => f.severity === "CRITICAL");
              return (
                <button
                  key={svc.key}
                  type="button"
                  onClick={() => onNavigate("findings", svc.key)}
                  className="w-full text-left px-5 py-3.5 hover:bg-[#EDEAE4]/70 dark:hover:bg-[#172135] transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 rounded-[6px] bg-[#E8E4DC] dark:bg-[#1B2538] border border-[#D2CCC0] dark:border-[#2A3954] flex items-center justify-center shrink-0">
                        <Icon
                          size={15}
                          strokeWidth={1.6}
                          className={
                            hasCrit
                              ? "text-[#B91C1C] dark:text-[#F87171]"
                              : !isClean
                              ? "text-[#C2410C] dark:text-[#FB923C]"
                              : "text-[#0F766E] dark:text-[#14B8A6]"
                          }
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9]">
                          {svc.name}
                        </div>
                        <div className="text-[11.5px] text-[#57534E] dark:text-[#94A3B8] truncate">
                          {svc.desc}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusTag status={isClean ? "PASS" : "FAIL"} />
                      <ChevronRight size={13} strokeWidth={1.6} className="text-[#78716C]" />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pl-11">
                    <div className="flex-1 h-1.5 rounded-[2px] bg-[#DDD7CB] dark:bg-[#1E2B42] overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isClean
                            ? "bg-[#0F766E] dark:bg-[#14B8A6]"
                            : hasCrit
                            ? "bg-[#DC2626]"
                            : "bg-[#EA580C]"
                        }`}
                        style={{ width: isClean ? "100%" : `${Math.max(12, pct)}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10.5px] tabular-nums text-[#57534E] dark:text-[#94A3B8] whitespace-nowrap">
                      {svcFindings.length}f · {svcDrifts.length}d
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
