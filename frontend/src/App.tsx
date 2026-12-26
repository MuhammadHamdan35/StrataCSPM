import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Download,
  FileCode2,
  GitBranch,
  History,
  LayoutDashboard,
  Moon,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { api } from "./api";
import { DriftTable } from "./components/DriftTable";
import { FindingsTable } from "./components/FindingsTable";
import { IamPathsView } from "./components/IamPathsView";
import { InspectionDrawer } from "./components/InspectionDrawer";
import { PolicyEngineView } from "./components/PolicyEngineView";
import { PostureOverview } from "./components/PostureOverview";
import { ScanHistoryView } from "./components/ScanHistoryView";
import type {
  ComplianceSummary,
  DrawerItem,
  DriftRecord,
  FindingRecord,
  HealthResponse,
  IamAttackPath,
  PolicyRule,
  ScanSummary,
  ViewId,
} from "./types";

const NAV_ITEMS: Array<{
  id: ViewId;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: "overview",
    label: "Posture Overview",
    subtitle: "Summary of cloud security health, compliance controls, and runtime status.",
    icon: LayoutDashboard,
  },
  {
    id: "findings",
    label: "Findings",
    subtitle: "Inspect CIS AWS v3.0 and NIST 800-53 violations from live scans and OPA.",
    icon: ShieldAlert,
  },
  {
    id: "drift",
    label: "Drift Detection",
    subtitle: "Out-of-band configuration changes compared against hardened_aws.json.",
    icon: Activity,
  },
  {
    id: "iam",
    label: "IAM Attack Paths",
    subtitle: "Directed privilege escalation chains analyzed via NetworkX graph traversal.",
    icon: GitBranch,
  },
  {
    id: "policies",
    label: "Policy Engine",
    subtitle: "Browse Open Policy Agent Rego v1 rules loaded for evaluation.",
    icon: FileCode2,
  },
  {
    id: "history",
    label: "Scan History",
    subtitle: "Review and switch between persisted SQLite posture snapshots.",
    icon: History,
  },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeView, setActiveView] = useState<ViewId>("overview");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [scans, setScans] = useState<ScanSummary[]>([]);
  const [activeScan, setActiveScan] = useState<ScanSummary | null>(null);
  const [findings, setFindings] = useState<FindingRecord[]>([]);
  const [drifts, setDrifts] = useState<DriftRecord[]>([]);
  const [iamPaths, setIamPaths] = useState<IamAttackPath[]>([]);
  const [compliance, setCompliance] = useState<ComplianceSummary | null>(null);
  const [policies, setPolicies] = useState<PolicyRule[]>([]);
  const [drawerItem, setDrawerItem] = useState<DrawerItem | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: "info" | "error"; text: string } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  const loadScanDetails = useCallback(async (scanId: number) => {
    const [s, f, d, p, c] = await Promise.all([
      api.getScan(scanId),
      api.getFindings(scanId),
      api.getDrift(scanId),
      api.getIamPaths(scanId),
      api.getCompliance(scanId),
    ]);
    setActiveScan(s);
    setFindings(f);
    setDrifts(d);
    setIamPaths(p);
    setCompliance(c);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [h, sList, pols] = await Promise.all([
        api.health(),
        api.listScans(),
        api.getPolicies(),
      ]);
      setHealth(h);
      setScans(sList);
      setPolicies(pols);
      if (sList.length > 0) {
        await loadScanDetails(sList[0].id);
      }
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to connect to StrataCSPM API.",
      });
    }
  }, [loadScanDetails]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleResetSeed = async () => {
    setBusyAction("reset");
    setBanner(null);
    try {
      await api.resetSeed();
      setBanner({ kind: "info", text: "Moto AWS lab reset and hardened baseline seeded." });
      setHealth(await api.health());
    } catch (err) {
      setBanner({ kind: "error", text: err instanceof Error ? err.message : "Reset failed." });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSimulateDrift = async () => {
    setBusyAction("drift");
    setBanner(null);
    try {
      await api.simulateDrift();
      setBanner({
        kind: "info",
        text: "Injected 4 live out-of-band drifts (SSH 0.0.0.0/0, S3 public exposure, IAM PassRole/*:*, CloudTrail stop).",
      });
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Drift injection failed.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunScan = async () => {
    setBusyAction("scan");
    setBanner(null);
    try {
      const created = await api.runScan(false);
      const updatedScans = await api.listScans();
      setScans(updatedScans);
      await loadScanDetails(created.id);
      setBanner({
        kind: "info",
        text: `Scan #${created.id} complete: ${created.total_findings} findings, ${created.drift_count} drifts, ${created.iam_path_count} IAM attack paths.`,
      });
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Scan execution failed.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportSarif = async () => {
    if (!activeScan) return;
    setBusyAction("sarif");
    try {
      const sarif = await api.getSarif(activeScan.id);
      const blob = new Blob([JSON.stringify(sarif, null, 2)], { type: "application/sarif+json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `stratacspm-scan-${activeScan.id}.sarif.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBanner({ kind: "info", text: `Exported SARIF 2.1.0 report for scan #${activeScan.id}.` });
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "SARIF export failed.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];
  const targetHost = health?.aws_endpoint_url
    ? health.aws_endpoint_url.replace(/^https?:\/\//, "")
    : "127.0.0.1:5050";

  const navBadgeCount = (id: ViewId): number | null => {
    if (id === "findings") return activeScan?.total_findings ?? null;
    if (id === "drift") return activeScan?.drift_count ?? null;
    if (id === "iam") return activeScan?.iam_path_count ?? null;
    if (id === "policies") return policies.length || null;
    return null;
  };

  return (
    <div className="min-h-screen flex bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7]">
      {/* Recessed macOS sidebar */}
      <aside className="w-[244px] shrink-0 border-r border-black/[0.08] dark:border-white/[0.10] bg-[#F0F0F3] dark:bg-[#161618] flex flex-col">
        <div className="h-14 px-4 flex items-center gap-2.5 shrink-0">
          <div className="h-7 w-7 rounded-[8px] bg-[#0071E3] dark:bg-[#0A84FF] flex items-center justify-center text-[#FFFFFF] shrink-0">
            <ShieldCheck size={16} strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7] leading-tight">
              StrataCSPM
            </div>
            <div className="text-[10.5px] text-[#6E6E73] dark:text-[#98989D] leading-tight">
              Cloud Security Console
            </div>
          </div>
        </div>

        <nav className="flex-1 px-2.5 py-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const count = navBadgeCount(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full h-9 px-2.5 rounded-[8px] flex items-center gap-2.5 text-[13px] font-medium text-left transition-colors ${
                  isActive
                    ? "bg-black/[0.07] dark:bg-white/[0.11] text-[#1D1D1F] dark:text-[#F5F5F7]"
                    : "text-[#6E6E73] dark:text-[#98989D] hover:bg-black/[0.035] dark:hover:bg-white/[0.05] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
                }`}
              >
                <Icon
                  size={15}
                  strokeWidth={1.6}
                  className={isActive ? "text-[#0071E3] dark:text-[#0A84FF]" : ""}
                />
                <span className="truncate flex-1">{item.label}</span>
                {count !== null && (
                  <span
                    className={`text-[11px] tabular-nums px-1.5 py-0.5 rounded-[5px] leading-none ${
                      isActive
                        ? "bg-[#FFFFFF] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7]"
                        : "text-[#8E8E93]"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3">
          <div className="rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-[#FFFFFF]/80 dark:bg-[#1C1C1E] p-3 text-[11.5px] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#6E6E73] dark:text-[#98989D]">API Status</span>
              <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                {health ? (health.status === "ok" ? "Healthy" : "Degraded") : "Offline"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6E6E73] dark:text-[#98989D]">Region</span>
              <span className="font-mono text-[11px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                {activeScan?.region ?? "us-east-1"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6E6E73] dark:text-[#98989D]">Active Scan</span>
              <span className="font-mono text-[11px] tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                {activeScan ? `#${activeScan.id}` : "None"}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Airy macOS toolbar */}
        <header className="h-14 px-6 border-b border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#000000] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#1C1C1E] font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D] whitespace-nowrap">
              AWS Local · {targetHost}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleResetSeed()}
              className="h-8 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium rounded-[8px] border border-black/[0.08] dark:border-white/[0.12] bg-[#FFFFFF] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-black/[0.03] dark:hover:bg-white/[0.06] disabled:opacity-45 transition-colors"
            >
              <RotateCcw size={13} strokeWidth={1.6} />
              Reset Baseline
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleSimulateDrift()}
              className="h-8 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium rounded-[8px] border border-[#C93400]/20 dark:border-[#FF9F0A]/30 bg-[#FFF5EB] dark:bg-[#3A2612] text-[#C93400] dark:text-[#FF9F0A] hover:border-[#C93400]/40 disabled:opacity-45 transition-colors"
            >
              <AlertTriangle size={13} strokeWidth={1.6} />
              Simulate Drift
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleRunScan()}
              className="h-8 px-3.5 inline-flex items-center gap-1.5 text-[12px] font-medium rounded-[8px] bg-[#0071E3] dark:bg-[#0A84FF] text-[#FFFFFF] shadow-[0_1px_2px_rgba(0,113,227,0.28)] hover:bg-[#0077ED] dark:hover:bg-[#1E8FFF] disabled:opacity-50 transition-colors"
            >
              <Play size={13} strokeWidth={1.75} />
              {busyAction === "scan" ? "Scanning..." : "Run Full Scan"}
            </button>
            <button
              type="button"
              disabled={!activeScan || busyAction !== null}
              onClick={() => void handleExportSarif()}
              className="h-8 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium rounded-[8px] border border-black/[0.08] dark:border-white/[0.12] bg-[#FFFFFF] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-black/[0.03] dark:hover:bg-white/[0.06] disabled:opacity-45 transition-colors"
            >
              <Download size={13} strokeWidth={1.6} />
              Export SARIF
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="h-8 w-8 inline-flex items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.12] bg-[#FFFFFF] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-black/[0.03] dark:hover:bg-white/[0.06] transition-colors"
              aria-label="Toggle Light and Dark appearance"
              title="Toggle appearance"
            >
              {darkMode ? <Sun size={15} strokeWidth={1.6} /> : <Moon size={15} strokeWidth={1.6} />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-[1280px] mx-auto px-7 py-6 space-y-5">
            {banner && (
              <div
                className={`px-4 py-2.5 rounded-[10px] border text-[12.5px] flex items-center justify-between gap-3 ${
                  banner.kind === "error"
                    ? "border-[#D70015]/20 dark:border-[#FF453A]/30 bg-[#FFF0F0] dark:bg-[#3A1618] text-[#D70015] dark:text-[#FF453A]"
                    : "border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7]"
                }`}
              >
                <span>{banner.text}</span>
                <button
                  type="button"
                  onClick={() => setBanner(null)}
                  className="text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
                  aria-label="Dismiss notification"
                >
                  <X size={14} strokeWidth={1.5} />
                </button>
              </div>
            )}

            {/* In-canvas Apple page heading */}
            <div>
              <h1 className="text-[24px] font-semibold tracking-[-0.022em] text-[#1D1D1F] dark:text-[#F5F5F7] leading-tight">
                {activeNav.label}
              </h1>
              <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-1">
                {activeNav.subtitle}
              </p>
            </div>

            {activeView === "overview" && (
              <PostureOverview
                health={health}
                scan={activeScan}
                compliance={compliance}
                onNavigate={setActiveView}
              />
            )}
            {activeView === "findings" && (
              <FindingsTable
                findings={findings}
                onSelect={(f) => setDrawerItem({ kind: "finding", data: f })}
              />
            )}
            {activeView === "drift" && (
              <DriftTable
                drifts={drifts}
                onSelect={(d) => setDrawerItem({ kind: "drift", data: d })}
              />
            )}
            {activeView === "iam" && <IamPathsView paths={iamPaths} />}
            {activeView === "policies" && <PolicyEngineView policies={policies} />}
            {activeView === "history" && (
              <ScanHistoryView
                scans={scans}
                activeScanId={activeScan?.id ?? null}
                onSelectScan={(id) => void loadScanDetails(id)}
              />
            )}
          </div>
        </main>
      </div>

      <InspectionDrawer item={drawerItem} onClose={() => setDrawerItem(null)} />
    </div>
  );
}
