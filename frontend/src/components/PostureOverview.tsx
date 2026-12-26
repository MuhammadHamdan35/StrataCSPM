import {
  Activity,
  ChevronRight,
  Database,
  GitBranch,
  KeyRound,
  Lock,
  ScrollText,
  Server,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type {
  ComplianceSummary,
  DriftRecord,
  FindingRecord,
  HealthResponse,
  ScanSummary,
  ViewId,
} from "../types";
import { StatusTag } from "./SeverityBadge";
import { PostureGauge, PostureTrendChart, SeverityStackedBar } from "./VisualCharts";

interface PostureOverviewProps {
  health: HealthResponse | null;
  scan: ScanSummary | null;
  scans: ScanSummary[];
  findings: FindingRecord[];
  drifts: DriftRecord[];
  compliance: ComplianceSummary | null;
  onNavigate: (view: ViewId, serviceFilter?: string) => void;
  onSelectScan: (scanId: number) => void;
}

const AWS_SERVICES = [
  { key: "s3", name: "Amazon S3", desc: "Public access, encryption, versioning", icon: Database },
  { key: "iam", name: "AWS IAM", desc: "Wildcard admin, PassRole escalation", icon: KeyRound },
  { key: "ec2", name: "EC2 & VPC", desc: "Security groups, EBS encryption", icon: Server },
  { key: "kms", name: "AWS KMS", desc: "Customer managed key rotation", icon: Lock },
  { key: "cloudtrail", name: "CloudTrail", desc: "Multi-region audit trail logging", icon: ScrollText },
];

export function PostureOverview({
  health,
  scan,
  scans,
  findings,
  drifts,
  compliance,
  onNavigate,
  onSelectScan,
}: PostureOverviewProps) {
  const kpiRow = [
    {
      label: "Active Findings",
      value: scan ? String(scan.total_findings) : "0",
      sub: scan ? `${scan.critical_count} critical · ${scan.high_count} high` : "Awaiting scan",
      icon: ShieldAlert,
      accent: scan && scan.critical_count > 0 ? "text-[#E5484D]" : "text-[#666666] dark:text-[#A1A1AA]",
      view: "findings" as ViewId,
    },
    {
      label: "Live Drifts",
      value: scan ? String(scan.drift_count) : "0",
      sub: "Out-of-band vs baseline",
      icon: Activity,
      accent: scan && scan.drift_count > 0 ? "text-[#F76808]" : "text-[#666666] dark:text-[#A1A1AA]",
      view: "drift" as ViewId,
    },
    {
      label: "IAM Attack Paths",
      value: scan ? String(scan.iam_path_count) : "0",
      sub: "Chains to admin (*:*)",
      icon: GitBranch,
      accent: scan && scan.iam_path_count > 0 ? "text-[#E5484D]" : "text-[#666666] dark:text-[#A1A1AA]",
      view: "iam" as ViewId,
    },
    {
      label: "CIS Compliance",
      value: compliance ? `${compliance.compliance_percent.toFixed(0)}%` : "--",
      sub: compliance ? `${compliance.passed_controls}/${compliance.total_controls} passing` : "CIS AWS v3.0",
      icon: ShieldCheck,
      accent:
        compliance && compliance.compliance_percent >= 90
          ? "text-[#18A058]"
          : "text-[#0066FF] dark:text-[#3B82F6]",
      view: "policies" as ViewId,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Row 1: Hero Gauge + Live Trend Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 surface-card p-5 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[13px] font-semibold text-[#111111] dark:text-[#FAFAFA]">
                Posture Health Index
              </h2>
              <p className="text-[12px] text-[#666666] dark:text-[#A1A1AA] mt-0.5">
                {scan
                  ? `Weighted score from live Moto AWS, OPA & IAM graph (#${scan.id})`
                  : "Run a full scan to evaluate your live AWS posture."}
              </p>
            </div>
            <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-[5px] bg-[#F4F4F5] dark:bg-[#1C1C21] text-[#666666] dark:text-[#A1A1AA] shrink-0">
              {scan?.region ?? "us-east-1"}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <PostureGauge score={scan?.posture_score ?? 0} hasData={scan !== null} />
            <div className="flex-1 w-full">
              <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#666666] dark:text-[#A1A1AA] mb-2.5">
                Findings by Severity
              </div>
              <SeverityStackedBar
                critical={scan?.critical_count ?? 0}
                high={scan?.high_count ?? 0}
                medium={scan?.medium_count ?? 0}
                low={scan?.low_count ?? 0}
              />
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 surface-card p-5 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {kpiRow.map((k) => {
              const Icon = k.icon;
              return (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => onNavigate(k.view)}
                  className="text-left p-3 rounded-[8px] bg-[#FAFAFA] dark:bg-[#0F0F11] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0066FF]/40 dark:hover:border-[#3B82F6]/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-[#666666] dark:text-[#A1A1AA] truncate">
                      {k.label}
                    </span>
                    <Icon size={13} strokeWidth={1.6} className={k.accent} />
                  </div>
                  <div className="font-sans text-[24px] font-semibold tracking-[-0.025em] text-[#111111] dark:text-[#FAFAFA] tabular-nums mt-1 leading-none">
                    {k.value}
                  </div>
                  <div className="text-[10.5px] text-[#666666] dark:text-[#A1A1AA] mt-1.5 truncate tabular-nums">
                    {k.sub}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="text-[11px] font-mono uppercase tracking-[0.05em] text-[#666666] dark:text-[#A1A1AA] mb-1.5">
              Posture Score Trajectory
            </div>
            <PostureTrendChart
              scans={scans}
              activeScanId={scan?.id ?? null}
              onSelectScan={onSelectScan}
            />
          </div>
        </div>
      </div>

      {/* Row 2: AWS Service Posture Matrix */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-[12px] font-mono font-semibold uppercase tracking-[0.06em] text-[#666666] dark:text-[#A1A1AA]">
            AWS Service Posture Matrix
          </h2>
          <span className="text-[11.5px] text-[#666666] dark:text-[#A1A1AA]">
            Click a service to filter Findings
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {AWS_SERVICES.map((svc) => {
            const Icon = svc.icon;
            const svcFindings = findings.filter((f) => f.service.toLowerCase() === svc.key);
            const svcDrifts = drifts.filter((d) => d.service.toLowerCase() === svc.key);
            const issueCount = svcFindings.length;
            const hasCritical = svcFindings.some((f) => f.severity === "CRITICAL");
            return (
              <button
                key={svc.key}
                type="button"
                onClick={() => onNavigate("findings", svc.key)}
                className="surface-card-interactive p-4 text-left flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-8 w-8 rounded-[7px] bg-[#F4F4F5] dark:bg-[#1C1C21] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center">
                    <Icon
                      size={16}
                      strokeWidth={1.6}
                      className={
                        hasCritical
                          ? "text-[#E5484D]"
                          : issueCount > 0
                          ? "text-[#F76808]"
                          : "text-[#0066FF] dark:text-[#3B82F6]"
                      }
                    />
                  </div>
                  <StatusTag status={issueCount === 0 && svcDrifts.length === 0 ? "PASS" : "FAIL"} />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[13.5px] font-semibold text-[#111111] dark:text-[#FAFAFA]">
                      {svc.name}
                    </span>
                    <ChevronRight size={13} strokeWidth={1.5} className="text-[#A1A1AA]" />
                  </div>
                  <div className="text-[11.5px] text-[#666666] dark:text-[#A1A1AA] mt-0.5 line-clamp-1">
                    {svc.desc}
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-2 border-t border-black/[0.05] dark:border-white/[0.07] font-mono text-[10.5px] tabular-nums text-[#666666] dark:text-[#A1A1AA]">
                  <span>
                    <strong className="text-[#111111] dark:text-[#FAFAFA]">{issueCount}</strong> findings
                  </span>
                  <span>
                    <strong className="text-[#111111] dark:text-[#FAFAFA]">{svcDrifts.length}</strong> drifts
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 3: Compliance Checklist & Runtime Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 surface-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[13.5px] font-semibold text-[#111111] dark:text-[#FAFAFA]">
                CIS AWS v3.0 &amp; NIST 800-53 Compliance
              </h3>
              <p className="text-[12px] text-[#666666] dark:text-[#A1A1AA] mt-0.5">
                Automated control verification across live cloud resources.
              </p>
            </div>
            {compliance && (
              <div className="flex items-center gap-2.5">
                <div className="w-24 h-1.5 rounded-[3px] bg-[#E4E4E7] dark:bg-[#27272A] overflow-hidden">
                  <div
                    className="h-full bg-[#18A058] transition-all duration-300"
                    style={{ width: `${compliance.compliance_percent}%` }}
                  />
                </div>
                <span className="font-mono text-[11.5px] font-semibold text-[#111111] dark:text-[#FAFAFA] tabular-nums">
                  {compliance.passed_controls}/{compliance.total_controls}
                </span>
              </div>
            )}
          </div>

          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {compliance && compliance.controls.length > 0 ? (
              compliance.controls.map((c) => (
                <div
                  key={c.control_id}
                  className="px-5 py-2.5 flex items-center justify-between gap-4 hover:bg-[#FAFAFA] dark:hover:bg-[#19191D] transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="font-mono text-[11px] font-medium px-2 py-0.5 rounded-[5px] bg-[#F4F4F5] dark:bg-[#1C1C21] text-[#111111] dark:text-[#FAFAFA] whitespace-nowrap">
                      {c.control_id}
                    </span>
                    <span className="text-[12.5px] text-[#52525B] dark:text-[#A1A1AA] truncate">
                      {c.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
                      {c.finding_count} {c.finding_count === 1 ? "issue" : "issues"}
                    </span>
                    <StatusTag status={c.status} />
                  </div>
                </div>
              ))
            ) : (
              <div className="px-5 py-10 text-center text-[12.5px] text-[#666666] dark:text-[#A1A1AA]">
                Run a full scan to evaluate CIS AWS v3.0 control compliance.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 surface-card overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08]">
            <h3 className="text-[13.5px] font-semibold text-[#111111] dark:text-[#FAFAFA]">
              Engine Runtime Status
            </h3>
            <p className="text-[12px] text-[#666666] dark:text-[#A1A1AA] mt-0.5">
              Local Drive D services and policy runtime.
            </p>
          </div>
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.07] text-[12.5px] flex-1">
            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <div className="font-medium text-[#111111] dark:text-[#FAFAFA]">Moto AWS API</div>
                <div className="font-mono text-[10.5px] text-[#71717A]">
                  {health?.aws_endpoint_url ?? "http://127.0.0.1:5050"}
                </div>
              </div>
              <StatusTag status={health?.moto_ok ? "PASS" : "FAIL"} />
            </div>
            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <div className="font-medium text-[#111111] dark:text-[#FAFAFA]">OPA Rego Engine</div>
                <div className="font-mono text-[10.5px] text-[#71717A]">
                  {health?.opa_version ?? "Unavailable"}
                </div>
              </div>
              <StatusTag status={health?.opa_ok ? "PASS" : "FAIL"} />
            </div>
            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <div className="font-medium text-[#111111] dark:text-[#FAFAFA]">SQLite Persistence</div>
                <div className="font-mono text-[10.5px] text-[#71717A] truncate max-w-[190px]">
                  data/stratacspm.db
                </div>
              </div>
              <StatusTag status={health?.sqlite_ok ? "PASS" : "FAIL"} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
