import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ChevronRight,
  Download,
  FileCode2,
  GitBranch,
  History,
  LayoutDashboard,
  Moon,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { api } from "./api";
import { CommandPalette } from "./components/CommandPalette";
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

interface NavItem {
  id: ViewId;
  group: "POSTURE" | "GRAPH & DRIFT" | "GOVERNANCE";
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    group: "POSTURE",
    label: "Posture Overview",
    subtitle: "Executive health score, trajectory, service matrix, and CIS control status.",
    icon: LayoutDashboard,
  },
  {
    id: "findings",
    group: "POSTURE",
    label: "Findings Explorer",
    subtitle: "Filterable violations from live Moto AWS inspection and OPA Rego v1.",
    icon: ShieldAlert,
  },
  {
    id: "iam",
    group: "GRAPH & DRIFT",
    label: "IAM Attack Paths",
    subtitle: "Interactive security graph highlighting privilege escalation chains to admin.",
    icon: GitBranch,
  },
  {
    id: "drift",
    group: "GRAPH & DRIFT",
    label: "Drift Detection",
    subtitle: "Live out-of-band mutations compared against hardened_aws.json baseline.",
    icon: Activity,
  },
  {
    id: "policies",
    group: "GOVERNANCE",
    label: "Policy Engine (OPA)",
    subtitle: "Syntax-highlighted Rego v1 policy library mapped to CIS AWS v3.0 & NIST.",
    icon: FileCode2,
  },
  {
    id: "history",
    group: "GOVERNANCE",
    label: "Scan History",
    subtitle: "Switch between persisted SQLite scans to compare historical posture.",
    icon: History,
  },
];

const NAV_GROUPS: NavItem["group"][] = ["POSTURE", "GRAPH & DRIFT", "GOVERNANCE"];

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeView, setActiveView] = useState<ViewId>("overview");
  const [serviceFilterSeed, setServiceFilterSeed] = useState<string>("ALL");
  const [paletteOpen, setPaletteOpen] = useState(false);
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
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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

  const handleNavigate = (view: ViewId, svcFilter?: string) => {
    setActiveView(view);
    if (view === "findings") {
      setServiceFilterSeed(svcFilter ?? "ALL");
    }
  };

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
        text: "Injected 4 out-of-band drifts (SSH 0.0.0.0/0, S3 public, IAM PassRole/*:*, CloudTrail stop).",
      });
    } catch (err) {
      setBanner({ kind: "error", text: err instanceof Error ? err.message : "Drift injection failed." });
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
        text: `Scan #${created.id} complete: ${created.total_findings} findings, ${created.drift_count} drifts, ${created.iam_path_count} IAM paths.`,
      });
    } catch (err) {
      setBanner({ kind: "error", text: err instanceof Error ? err.message : "Scan failed." });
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
      setBanner({ kind: "error", text: err instanceof Error ? err.message : "SARIF export failed." });
    } finally {
      setBusyAction(null);
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];
  const targetHost = health?.aws_endpoint_url
    ? health.aws_endpoint_url.replace(/^https?:\/\//, "")
    : "127.0.0.1:5050";

  const navCount = (id: ViewId): number | null => {
    if (id === "findings") return activeScan?.total_findings ?? null;
    if (id === "drift") return activeScan?.drift_count ?? null;
    if (id === "iam") return activeScan?.iam_path_count ?? null;
    if (id === "policies") return policies.length || null;
    return null;
  };

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#0A0A0B] text-[#111111] dark:text-[#FAFAFA]">
      {/* Grouped Vercel / Wiz Sidebar */}
      <aside className="w-[240px] shrink-0 border-r border-black/[0.08] dark:border-white/[0.08] bg-[#F6F6F7] dark:bg-[#0F0F11] flex flex-col">
        <div className="h-[52px] px-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center gap-2.5 shrink-0">
          <div className="h-6 w-6 rounded-[6px] bg-[#111111] dark:bg-[#FAFAFA] flex items-center justify-center text-[#FFFFFF] dark:text-[#111111] shrink-0">
            <ShieldCheck size={14} strokeWidth={2} />
          </div>
          <span className="text-[13.5px] font-semibold tracking-[-0.02em] text-[#111111] dark:text-[#FAFAFA]">
            StrataCSPM
          </span>
          <span className="ml-auto font-mono text-[9.5px] px-1.5 py-0.5 rounded-[4px] border border-black/[0.08] dark:border-white/[0.10] text-[#666666] dark:text-[#A1A1AA]">
            v1.0
          </span>
        </div>

        {/* Workspace context */}
        <div className="px-3 pt-3 pb-1">
          <div className="px-2.5 py-2 rounded-[7px] bg-[#FFFFFF] dark:bg-[#141417] border border-black/[0.07] dark:border-white/[0.08] text-[11px]">
            <div className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[#71717A]">
              Environment
            </div>
            <div className="font-mono font-medium text-[#111111] dark:text-[#FAFAFA] mt-0.5 truncate">
              aws-local · {targetHost}
            </div>
          </div>
        </div>

        <nav className="flex-1 px-2.5 py-2 space-y-4 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group} className="space-y-0.5">
              <div className="px-2.5 pb-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
                {group}
              </div>
              {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                const count = navCount(item.id);
                const isAlert =
                  (item.id === "iam" && (count ?? 0) > 0) ||
                  (item.id === "drift" && (count ?? 0) > 0);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full h-8 px-2.5 rounded-[6px] flex items-center gap-2 text-[12.5px] font-medium text-left transition-colors ${
                      isActive
                        ? "bg-[#FFFFFF] dark:bg-[#1C1C21] text-[#111111] dark:text-[#FAFAFA] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.10)]"
                        : "text-[#666666] dark:text-[#A1A1AA] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-[#111111] dark:hover:text-[#FAFAFA]"
                    }`}
                  >
                    <Icon
                      size={14}
                      strokeWidth={1.65}
                      className={isActive ? "text-[#0066FF] dark:text-[#3B82F6]" : ""}
                    />
                    <span className="truncate flex-1">{item.label}</span>
                    {count !== null && (
                      <span
                        className={`font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded-[4px] leading-none ${
                          isAlert
                            ? "bg-[#FEF3F2] dark:bg-[#2A1215] text-[#B42318] dark:text-[#F97066]"
                            : isActive
                            ? "bg-[#F4F4F5] dark:bg-[#27272A] text-[#111111] dark:text-[#FAFAFA]"
                            : "text-[#71717A]"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-black/[0.06] dark:border-white/[0.08] font-mono text-[10.5px] space-y-1.5 text-[#666666] dark:text-[#A1A1AA]">
          <div className="flex items-center justify-between">
            <span>API</span>
            <span className={health?.status === "ok" ? "text-[#18A058] font-semibold" : "text-[#E5484D] font-semibold"}>
              {health ? health.status.toUpperCase() : "OFFLINE"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>OPA</span>
            <span>{health?.opa_ok ? "READY" : "DOWN"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>ACTIVE SCAN</span>
            <span className="tabular-nums text-[#111111] dark:text-[#FAFAFA]">
              {activeScan ? `#${activeScan.id}` : "NONE"}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Crisp 52px top header */}
        <header className="h-[52px] px-6 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#FFFFFF] dark:bg-[#0F0F11] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0 text-[12.5px]">
            <span className="text-[#666666] dark:text-[#A1A1AA] font-medium">StrataCSPM</span>
            <ChevronRight size={13} strokeWidth={1.5} className="text-[#A1A1AA]" />
            <span className="font-semibold text-[#111111] dark:text-[#FAFAFA] truncate">
              {activeNav.label}
            </span>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="ml-3 hidden md:inline-flex items-center gap-2 h-7 px-2.5 rounded-[6px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#141417] text-[11.5px] text-[#71717A] hover:border-black/[0.18] dark:hover:border-white/[0.20] transition-colors"
            >
              <Search size={12} strokeWidth={1.6} />
              <span>Quick jump...</span>
              <kbd className="font-mono text-[9.5px] px-1 py-0.5 rounded-[3px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#1C1C21]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleResetSeed()}
              className="h-7 px-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium rounded-[6px] border border-black/[0.10] dark:border-white/[0.12] bg-[#FFFFFF] dark:bg-[#141417] text-[#111111] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C21] disabled:opacity-45 transition-colors"
            >
              <RotateCcw size={12} strokeWidth={1.6} />
              Reset Baseline
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleSimulateDrift()}
              className="h-7 px-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium rounded-[6px] border border-[#FEC84B] dark:border-[#93370D] bg-[#FFFAEB] dark:bg-[#2A1A0D] text-[#B54708] dark:text-[#FDB022] hover:opacity-90 disabled:opacity-45 transition-opacity"
            >
              <AlertTriangle size={12} strokeWidth={1.6} />
              Simulate Drift
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleRunScan()}
              className="h-7 px-3 inline-flex items-center gap-1.5 text-[11.5px] font-medium rounded-[6px] bg-[#0066FF] dark:bg-[#3B82F6] text-[#FFFFFF] hover:opacity-95 disabled:opacity-50 transition-opacity"
            >
              <Play size={12} strokeWidth={1.8} />
              {busyAction === "scan" ? "Scanning..." : "Run Full Scan"}
            </button>
            <button
              type="button"
              disabled={!activeScan || busyAction !== null}
              onClick={() => void handleExportSarif()}
              className="h-7 px-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium rounded-[6px] border border-black/[0.10] dark:border-white/[0.12] bg-[#FFFFFF] dark:bg-[#141417] text-[#111111] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C21] disabled:opacity-45 transition-colors"
            >
              <Download size={12} strokeWidth={1.6} />
              SARIF
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="h-7 w-7 inline-flex items-center justify-center rounded-[6px] border border-black/[0.10] dark:border-white/[0.12] bg-[#FFFFFF] dark:bg-[#141417] text-[#111111] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C21] transition-colors"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun size={14} strokeWidth={1.6} /> : <Moon size={14} strokeWidth={1.6} />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-[1360px] mx-auto px-6 py-5 space-y-4">
            {banner && (
              <div
                className={`px-4 py-2 rounded-[8px] border text-[12px] font-mono flex items-center justify-between gap-3 ${
                  banner.kind === "error"
                    ? "border-[#FDA29B] dark:border-[#912018] bg-[#FEF3F2] dark:bg-[#2A1215] text-[#B42318] dark:text-[#F97066]"
                    : "border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#141417] text-[#111111] dark:text-[#FAFAFA]"
                }`}
              >
                <span>{banner.text}</span>
                <button
                  type="button"
                  onClick={() => setBanner(null)}
                  className="text-[#71717A] hover:text-[#111111] dark:hover:text-[#FAFAFA]"
                  aria-label="Dismiss banner"
                >
                  <X size={13} strokeWidth={1.6} />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[#111111] dark:text-[#FAFAFA] leading-tight">
                  {activeNav.label}
                </h1>
                <p className="text-[12.5px] text-[#666666] dark:text-[#A1A1AA] mt-0.5">
                  {activeNav.subtitle}
                </p>
              </div>
              {activeScan && (
                <div className="font-mono text-[11px] text-[#71717A] tabular-nums">
                  SCAN #{activeScan.id} · {new Date(activeScan.created_at).toISOString().replace("T", " ").slice(0, 19)} UTC
                </div>
              )}
            </div>

            {activeView === "overview" && (
              <PostureOverview
                health={health}
                scan={activeScan}
                scans={scans}
                findings={findings}
                drifts={drifts}
                compliance={compliance}
                onNavigate={handleNavigate}
                onSelectScan={(id) => void loadScanDetails(id)}
              />
            )}
            {activeView === "findings" && (
              <FindingsTable
                findings={findings}
                initialServiceFilter={serviceFilterSeed}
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

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        findings={findings}
        drifts={drifts}
        policies={policies}
        onNavigate={(v) => handleNavigate(v)}
        onSelectFinding={(f) => setDrawerItem({ kind: "finding", data: f })}
        onSelectDrift={(d) => setDrawerItem({ kind: "drift", data: d })}
        onResetSeed={() => void handleResetSeed()}
        onSimulateDrift={() => void handleSimulateDrift()}
        onRunScan={() => void handleRunScan()}
        onExportSarif={() => void handleExportSarif()}
      />
    </div>
  );
}
