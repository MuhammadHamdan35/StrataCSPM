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

const NAV_TABS: Array<{ id: ViewId; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "findings", label: "Findings", icon: ShieldAlert },
  { id: "iam", label: "Attack Graph", icon: GitBranch },
  { id: "drift", label: "Drift", icon: Activity },
  { id: "policies", label: "Policies", icon: FileCode2 },
  { id: "history", label: "History", icon: History },
];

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

  const targetHost = health?.aws_endpoint_url
    ? health.aws_endpoint_url.replace(/^https?:\/\//, "")
    : "127.0.0.1:5050";

  const tabCount = (id: ViewId): number | null => {
    if (id === "findings") return activeScan?.total_findings ?? null;
    if (id === "drift") return activeScan?.drift_count ?? null;
    if (id === "iam") return activeScan?.iam_path_count ?? null;
    if (id === "policies") return policies.length || null;
    return null;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EDEAE4] dark:bg-[#0A0F1A] text-[#1A1D24] dark:text-[#F1F5F9]">
      {/* Full-width Obsidian Top Command Bar (NO left sidebar) */}
      <header className="h-14 px-5 bg-[#111622] dark:bg-[#060911] border-b border-[#263042] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-6 min-w-0">
          <button
            type="button"
            onClick={() => handleNavigate("overview")}
            className="flex items-center gap-2 shrink-0"
          >
            <span className="h-7 w-7 rounded-[5px] bg-[#14B8A6] text-[#060911] flex items-center justify-center">
              <ShieldCheck size={16} strokeWidth={2.2} />
            </span>
            <span className="font-mono text-[13.5px] font-semibold tracking-[0.02em] text-[#F8FAFC]">
              STRATA<span className="text-[#14B8A6]">CSPM</span>
            </span>
          </button>

          <nav className="hidden lg:flex items-center h-14 gap-1">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeView === tab.id;
              const count = tabCount(tab.id);
              const isAlert =
                (tab.id === "iam" && (count ?? 0) > 0) ||
                (tab.id === "drift" && (count ?? 0) > 0);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleNavigate(tab.id)}
                  className={`relative h-14 px-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                    isActive ? "text-[#F8FAFC]" : "text-[#94A3B8] hover:text-[#E2E8F0]"
                  }`}
                >
                  <Icon
                    size={14}
                    strokeWidth={1.6}
                    className={isActive ? "text-[#14B8A6]" : ""}
                  />
                  <span>{tab.label}</span>
                  {count !== null && (
                    <span
                      className={`font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded-[3px] leading-none ${
                        isAlert
                          ? "bg-[#B91C1C] text-[#FFFFFF]"
                          : isActive
                          ? "bg-[#1E293B] text-[#14B8A6]"
                          : "bg-[#1A2233] text-[#94A3B8]"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute inset-x-2 bottom-0 h-[2px] bg-[#14B8A6]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden xl:inline-flex items-center gap-2 h-8 px-2.5 rounded-[5px] border border-[#263042] bg-[#1A2233] text-[11.5px] text-[#94A3B8] hover:border-[#14B8A6] hover:text-[#E2E8F0] transition-colors"
          >
            <Search size={12} strokeWidth={1.6} />
            <span>Search</span>
            <kbd className="font-mono text-[9.5px] px-1 py-0.5 rounded-[3px] bg-[#0D111A] border border-[#263042]">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleResetSeed()}
            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium rounded-[5px] border border-[#263042] bg-[#1A2233] text-[#E2E8F0] hover:border-[#475569] disabled:opacity-45 transition-colors"
          >
            <RotateCcw size={12} strokeWidth={1.6} />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleSimulateDrift()}
            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium rounded-[5px] border border-[#9A3412] bg-[#2C1B12] text-[#FDBA74] hover:border-[#FB923C] disabled:opacity-45 transition-colors"
          >
            <AlertTriangle size={12} strokeWidth={1.6} />
            <span className="hidden sm:inline">Inject Drift</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleRunScan()}
            className="h-8 px-3 inline-flex items-center gap-1.5 text-[11.5px] font-semibold rounded-[5px] bg-[#14B8A6] text-[#060911] hover:bg-[#2DD4BF] disabled:opacity-50 transition-colors"
          >
            <Play size={12} strokeWidth={2} />
            {busyAction === "scan" ? "Scanning..." : "Run Scan"}
          </button>

          <button
            type="button"
            disabled={!activeScan || busyAction !== null}
            onClick={() => void handleExportSarif()}
            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium rounded-[5px] border border-[#263042] bg-[#1A2233] text-[#E2E8F0] hover:border-[#475569] disabled:opacity-45 transition-colors"
          >
            <Download size={12} strokeWidth={1.6} />
            <span className="hidden md:inline">SARIF</span>
          </button>

          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="h-8 w-8 inline-flex items-center justify-center rounded-[5px] border border-[#263042] bg-[#1A2233] text-[#E2E8F0] hover:border-[#14B8A6] transition-colors"
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun size={14} strokeWidth={1.6} /> : <Moon size={14} strokeWidth={1.6} />}
          </button>
        </div>
      </header>

      {/* Responsive mobile/tablet tab bar */}
      <div className="lg:hidden px-4 py-2 bg-[#111622] dark:bg-[#060911] border-b border-[#263042] flex items-center gap-1.5 overflow-x-auto">
        {NAV_TABS.map((tab) => {
          const isActive = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigate(tab.id)}
              className={`px-2.5 py-1 rounded-[4px] font-mono text-[11px] whitespace-nowrap ${
                isActive
                  ? "bg-[#14B8A6] text-[#060911] font-semibold"
                  : "bg-[#1A2233] text-[#94A3B8]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Live Telemetry Ribbon */}
      <div className="px-5 py-2 bg-[#E3DED4] dark:bg-[#0F1624] border-b border-[#D2CCC0] dark:border-[#22304A] flex flex-wrap items-center justify-between gap-x-6 gap-y-1 font-mono text-[11px] text-[#44403C] dark:text-[#94A3B8]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span>
            TARGET <strong className="text-[#1A1D24] dark:text-[#F1F5F9]">{targetHost}</strong>
          </span>
          <span>
            REGION <strong className="text-[#1A1D24] dark:text-[#F1F5F9]">{activeScan?.region ?? "us-east-1"}</strong>
          </span>
          <span>
            SCAN{" "}
            <strong className="text-[#1A1D24] dark:text-[#F1F5F9] tabular-nums">
              {activeScan ? `#${activeScan.id}` : "NONE"}
            </strong>
          </span>
          <span>
            SCORE{" "}
            <strong className="text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
              {activeScan ? `${activeScan.posture_score.toFixed(1)}%` : "--"}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            MOTO{" "}
            <strong className={health?.moto_ok ? "text-[#15803D] dark:text-[#34D399]" : "text-[#B91C1C] dark:text-[#F87171]"}>
              {health?.moto_ok ? "UP" : "DOWN"}
            </strong>
          </span>
          <span>
            OPA{" "}
            <strong className={health?.opa_ok ? "text-[#15803D] dark:text-[#34D399]" : "text-[#B91C1C] dark:text-[#F87171]"}>
              {health?.opa_ok ? "UP" : "DOWN"}
            </strong>
          </span>
          <span>
            SQLITE{" "}
            <strong className={health?.sqlite_ok ? "text-[#15803D] dark:text-[#34D399]" : "text-[#B91C1C] dark:text-[#F87171]"}>
              {health?.sqlite_ok ? "OK" : "ERR"}
            </strong>
          </span>
        </div>
      </div>

      {/* Main Stone Canvas */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-[1440px] mx-auto px-5 py-5 space-y-5">
          {banner && (
            <div
              className={`px-4 py-2.5 rounded-[6px] border text-[12px] font-mono flex items-center justify-between gap-3 ${
                banner.kind === "error"
                  ? "border-[#B91C1C]/40 bg-[#F9E7E5] dark:bg-[#2C141A] text-[#B91C1C] dark:text-[#F87171]"
                  : "border-[#0F766E]/35 bg-[#F7F5F0] dark:bg-[#121A2A] text-[#1A1D24] dark:text-[#F1F5F9]"
              }`}
            >
              <span>{banner.text}</span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="text-[#57534E] dark:text-[#94A3B8] hover:text-[#1A1D24] dark:hover:text-[#F1F5F9]"
                aria-label="Dismiss notification"
              >
                <X size={13} strokeWidth={1.6} />
              </button>
            </div>
          )}

          {activeView === "overview" && (
            <PostureOverview
              scan={activeScan}
              scans={scans}
              findings={findings}
              drifts={drifts}
              iamPaths={iamPaths}
              compliance={compliance}
              onNavigate={handleNavigate}
              onSelectScan={(id) => void loadScanDetails(id)}
            />
          )}
          {activeView === "findings" && (
            <FindingsTable findings={findings} initialServiceFilter={serviceFilterSeed} />
          )}
          {activeView === "drift" && <DriftTable drifts={drifts} />}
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
