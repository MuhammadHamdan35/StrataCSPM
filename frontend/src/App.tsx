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
  Menu,
  Moon,
  PanelBottom,
  PanelRight,
  Play,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  Sun,
  X,
} from "lucide-react";
import { api } from "./api";
import { CommandPalette } from "./components/CommandPalette";
import { DriftTable } from "./components/DriftTable";
import { FindingsTable } from "./components/FindingsTable";
import { IamPathsView } from "./components/IamPathsView";
import { SplitInspector, type DockMode } from "./components/InspectionDrawer";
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

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Scan Dashboard", icon: LayoutDashboard },
  { id: "findings", label: "Vulnerabilities", icon: ShieldAlert },
  { id: "drift", label: "Drift Detection", icon: Activity },
  { id: "iam", label: "Attack Graph", icon: GitBranch },
  { id: "policies", label: "OPA Policies", icon: FileCode2 },
  { id: "history", label: "All Scans", icon: History },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [dockMode, setDockMode] = useState<DockMode>("right");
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
  const [selectedItem, setSelectedItem] = useState<DrawerItem | null>(null);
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
    if (f.length > 0) {
      setSelectedItem({ kind: "finding", data: f[0] });
    } else if (d.length > 0) {
      setSelectedItem({ kind: "drift", data: d[0] });
    } else {
      setSelectedItem(null);
    }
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

  const handleSelectItem = (item: DrawerItem) => {
    setSelectedItem(item);
    if (dockMode === "closed") {
      setDockMode("right");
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
      const updated = await api.listScans();
      setScans(updated);
      await loadScanDetails(created.id);
      setBanner({
        kind: "info",
        text: `Scan #${created.id} complete: ${created.total_findings} findings, ${created.drift_count} drifts, ${created.iam_path_count} IAM attack paths.`,
      });
    } catch (err) {
      setBanner({ kind: "error", text: err instanceof Error ? err.message : "Scan failed." });
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportSarif = async (scanId?: number) => {
    const id = scanId ?? activeScan?.id;
    if (!id) return;
    setBusyAction("sarif");
    try {
      const sarif = await api.getSarif(id);
      const blob = new Blob([JSON.stringify(sarif, null, 2)], { type: "application/sarif+json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `stratacspm-scan-${id}.sarif.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBanner({ kind: "info", text: `Exported SARIF 2.1.0 report for scan #${id}.` });
    } catch (err) {
      setBanner({ kind: "error", text: err instanceof Error ? err.message : "SARIF export failed." });
    } finally {
      setBusyAction(null);
    }
  };

  const targetHost = health?.aws_endpoint_url
    ? health.aws_endpoint_url.replace(/^https?:\/\//, "")
    : "127.0.0.1:5050";

  // Dynamic posture accent line below AWS top bar
  const postureLineColor = !activeScan
    ? "#0972D3"
    : activeScan.iam_path_count > 0 || activeScan.posture_score < 60
    ? "#C92A2A"
    : activeScan.posture_score < 90
    ? "#D97706"
    : "#1E8E3E";

  const activeNav = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];

  const navBadge = (id: ViewId): number | null => {
    if (id === "findings") return activeScan?.total_findings ?? null;
    if (id === "drift") return activeScan?.drift_count ?? null;
    if (id === "iam") return activeScan?.iam_path_count ?? null;
    if (id === "policies") return policies.length || null;
    return null;
  };

  const showSplit = activeView === "overview" || activeView === "findings" || activeView === "drift";

  return (
    <div className="h-screen flex flex-col bg-[#E9ECEF] dark:bg-[#11161D] text-[#16191F] dark:text-[#EEF2F6] overflow-hidden">
      {/* AWS Cloudscape Squid-Ink Global Top Bar (44px) */}
      <header className="h-11 px-3 bg-[#16191F] dark:bg-[#0A0E14] text-[#EEF2F6] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setNavCollapsed((v) => !v)}
            className="h-7 w-7 flex items-center justify-center rounded-[2px] text-[#CBD5E1] hover:bg-[#232F3E]"
            aria-label="Toggle navigation drawer"
            title="Collapse / expand sidebar"
          >
            <Menu size={16} strokeWidth={1.6} />
          </button>

          <button
            type="button"
            onClick={() => setActiveView("overview")}
            className="flex items-center gap-2 shrink-0"
          >
            <Shield size={16} strokeWidth={2} className="text-[#539BF5]" />
            <span className="font-mono text-[13px] font-semibold tracking-[0.02em]">
              StrataCSPM
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden md:flex items-center gap-2 h-7 px-2.5 ml-3 w-72 rounded-[2px] bg-[#232F3E] border border-[#3B4758] text-[11.5px] text-[#9AA5B4] hover:border-[#539BF5] text-left"
          >
            <Search size={12} />
            <span className="flex-1 truncate">Search findings, assets, rules...</span>
            <kbd className="font-mono text-[9.5px] px-1 rounded-[2px] bg-[#16191F] border border-[#3B4758]">
              Ctrl K
            </kbd>
          </button>
        </div>

        <div className="flex items-center gap-2.5 font-mono text-[10.5px] shrink-0">
          <span className="hidden lg:inline text-[#9AA5B4]">
            {targetHost} · {activeScan?.region ?? "us-east-1"}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded-[2px] border ${
              health?.moto_ok
                ? "border-[#1E8E3E]/60 text-[#4ADE80]"
                : "border-[#C92A2A]/60 text-[#F87171]"
            }`}
          >
            MOTO:{health?.moto_ok ? "UP" : "DOWN"}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded-[2px] border ${
              health?.opa_ok
                ? "border-[#1E8E3E]/60 text-[#4ADE80]"
                : "border-[#C92A2A]/60 text-[#F87171]"
            }`}
          >
            OPA:{health?.opa_ok ? "UP" : "DOWN"}
          </span>
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="h-7 w-7 flex items-center justify-center rounded-[2px] border border-[#3B4758] hover:border-[#539BF5]"
            aria-label="Toggle Light and Dark mode"
          >
            {darkMode ? <Sun size={13} /> : <Moon size={13} />}
          </button>
        </div>
      </header>

      {/* Dynamic Posture Indicator Line (2px) */}
      <div className="h-[2px] shrink-0 transition-colors duration-300" style={{ backgroundColor: postureLineColor }} />

      {/* AWS Cloudscape 3-Pane Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Pane 1: Collapsible Left Navigation Rail */}
        <aside
          className={`${
            navCollapsed ? "w-[52px]" : "w-[216px]"
          } shrink-0 border-r border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] flex flex-col transition-all duration-150`}
        >
          <nav className="flex-1 py-2 space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              const count = navBadge(item.id);
              const alert = (item.id === "iam" || item.id === "drift") && (count ?? 0) > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    if (item.id === "findings") setServiceFilterSeed("ALL");
                  }}
                  title={item.label}
                  className={`w-full h-9 px-3.5 flex items-center gap-2.5 text-[12.5px] font-medium border-l-[3px] transition-colors ${
                    isActive
                      ? "border-l-[#0972D3] bg-[#EFF6FF] dark:bg-[#12243A] text-[#0972D3] dark:text-[#539BF5]"
                      : "border-l-transparent text-[#545B64] dark:text-[#9AA5B4] hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633] hover:text-[#16191F] dark:hover:text-[#EEF2F6]"
                  }`}
                >
                  <Icon size={15} strokeWidth={1.6} className="shrink-0" />
                  {!navCollapsed && (
                    <>
                      <span className="truncate flex-1 text-left">{item.label}</span>
                      {count !== null && (
                        <span
                          className={`font-mono text-[10px] px-1.5 py-0.5 rounded-[2px] tabular-nums leading-none ${
                            alert
                              ? "bg-[#91243E] text-[#FFFFFF]"
                              : "bg-[#E9ECEF] dark:bg-[#263142] text-[#16191F] dark:text-[#EEF2F6]"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </nav>

          {!navCollapsed && (
            <div className="p-3 border-t border-[#CFD6DE] dark:border-[#2B3647] bg-[#F4F6F8] dark:bg-[#131922] font-mono text-[10.5px] space-y-1 text-[#545B64] dark:text-[#9AA5B4]">
              <div className="flex justify-between">
                <span>ACTIVE SCAN</span>
                <span className="font-semibold text-[#16191F] dark:text-[#EEF2F6] tabular-nums">
                  {activeScan ? `#${activeScan.id}` : "NONE"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>SCORE</span>
                <span className="font-semibold tabular-nums" style={{ color: postureLineColor }}>
                  {activeScan ? `${activeScan.posture_score.toFixed(1)}%` : "--"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>SQLITE</span>
                <span>{health?.sqlite_ok ? "OK" : "ERR"}</span>
              </div>
            </div>
          )}
        </aside>

        {/* Pane 2 + Pane 3 Wrapper (supports Right or Bottom Split Inspector) */}
        <div className={`flex-1 flex min-w-0 min-h-0 ${dockMode === "bottom" ? "flex-col" : "flex-row"}`}>
          <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
            {/* Nessus-style Scan Action Header Bar */}
            <div className="px-4 py-2 bg-[#FFFFFF] dark:bg-[#171E28] border-b border-[#CFD6DE] dark:border-[#2B3647] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 text-[12px] min-w-0">
                <span className="text-[#545B64] dark:text-[#9AA5B4]">StrataCSPM</span>
                <ChevronRight size={12} className="text-[#9AA5B4]" />
                <span className="font-semibold text-[#16191F] dark:text-[#EEF2F6] truncate">
                  {activeNav.label}
                </span>
                {activeScan && (
                  <span className="ml-2 font-mono text-[10.5px] px-1.5 py-0.5 rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#F4F6F8] dark:bg-[#1D2633] text-[#545B64] dark:text-[#9AA5B4] tabular-nums">
                    Scan #{activeScan.id}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleResetSeed()}
                  className="h-7 px-2.5 inline-flex items-center gap-1 text-[11.5px] font-medium rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633] disabled:opacity-45"
                >
                  <RotateCcw size={12} />
                  Reset Baseline
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleSimulateDrift()}
                  className="h-7 px-2.5 inline-flex items-center gap-1 text-[11.5px] font-medium rounded-[2px] border border-[#DD6B20] bg-[#FFF7ED] dark:bg-[#2E1A0E] text-[#B45309] dark:text-[#FDBA74] disabled:opacity-45"
                >
                  <AlertTriangle size={12} />
                  Simulate Drift
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleRunScan()}
                  className="h-7 px-3 inline-flex items-center gap-1 text-[11.5px] font-semibold rounded-[2px] bg-[#0972D3] hover:bg-[#0353A4] text-[#FFFFFF] disabled:opacity-50"
                >
                  <Play size={12} />
                  {busyAction === "scan" ? "Scanning..." : "Run Full Scan"}
                </button>
                <button
                  type="button"
                  disabled={!activeScan || busyAction !== null}
                  onClick={() => void handleExportSarif()}
                  className="h-7 px-2.5 inline-flex items-center gap-1 text-[11.5px] font-medium rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633] disabled:opacity-45"
                >
                  <Download size={12} />
                  Export SARIF
                </button>

                {showSplit && (
                  <div className="inline-flex border border-[#CFD6DE] dark:border-[#2B3647] rounded-[2px] overflow-hidden ml-1">
                    <button
                      type="button"
                      onClick={() => setDockMode(dockMode === "right" ? "closed" : "right")}
                      title="Toggle Right Split Panel"
                      className={`h-7 w-7 flex items-center justify-center border-r border-[#CFD6DE] dark:border-[#2B3647] ${
                        dockMode === "right"
                          ? "bg-[#EFF6FF] dark:bg-[#12243A] text-[#0972D3] dark:text-[#539BF5]"
                          : "bg-[#FFFFFF] dark:bg-[#171E28] text-[#545B64]"
                      }`}
                    >
                      <PanelRight size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDockMode(dockMode === "bottom" ? "closed" : "bottom")}
                      title="Toggle Bottom Split Panel"
                      className={`h-7 w-7 flex items-center justify-center ${
                        dockMode === "bottom"
                          ? "bg-[#EFF6FF] dark:bg-[#12243A] text-[#0972D3] dark:text-[#539BF5]"
                          : "bg-[#FFFFFF] dark:bg-[#171E28] text-[#545B64]"
                      }`}
                    >
                      <PanelBottom size={13} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Scrollable Workspace Content */}
            <main className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {banner && (
                <div
                  className={`px-3 py-1.5 rounded-[2px] border text-[11.5px] font-mono flex items-center justify-between gap-2 ${
                    banner.kind === "error"
                      ? "border-[#91243E] bg-[#FDF2F4] dark:bg-[#31131C] text-[#91243E] dark:text-[#F87171]"
                      : "border-[#0972D3]/40 bg-[#FFFFFF] dark:bg-[#171E28] text-[#16191F] dark:text-[#EEF2F6]"
                  }`}
                >
                  <span>{banner.text}</span>
                  <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss">
                    <X size={13} />
                  </button>
                </div>
              )}

              {activeView === "overview" && (
                <PostureOverview
                  health={health}
                  scan={activeScan}
                  scans={scans}
                  findings={findings}
                  drifts={drifts}
                  iamPaths={iamPaths}
                  compliance={compliance}
                  selectedItem={selectedItem}
                  onSelectItem={handleSelectItem}
                  onSelectScan={(id) => void loadScanDetails(id)}
                  onNavigate={(v) => setActiveView(v)}
                />
              )}
              {activeView === "findings" && (
                <FindingsTable
                  findings={findings}
                  initialServiceFilter={serviceFilterSeed}
                  selectedItem={selectedItem}
                  onSelect={(f) => handleSelectItem({ kind: "finding", data: f })}
                />
              )}
              {activeView === "drift" && (
                <DriftTable
                  drifts={drifts}
                  selectedItem={selectedItem}
                  onSelect={(d) => handleSelectItem({ kind: "drift", data: d })}
                />
              )}
              {activeView === "iam" && <IamPathsView paths={iamPaths} />}
              {activeView === "policies" && <PolicyEngineView policies={policies} />}
              {activeView === "history" && (
                <ScanHistoryView
                  scans={scans}
                  activeScanId={activeScan?.id ?? null}
                  onSelectScan={(id) => void loadScanDetails(id)}
                  onExportSarif={(id) => void handleExportSarif(id)}
                />
              )}
            </main>
          </div>

          {showSplit && (
            <SplitInspector
              item={selectedItem}
              dock={dockMode}
              onChangeDock={setDockMode}
            />
          )}
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        findings={findings}
        drifts={drifts}
        policies={policies}
        onNavigate={(v) => setActiveView(v)}
        onSelectFinding={(f) => handleSelectItem({ kind: "finding", data: f })}
        onSelectDrift={(d) => handleSelectItem({ kind: "drift", data: d })}
        onResetSeed={() => void handleResetSeed()}
        onSimulateDrift={() => void handleSimulateDrift()}
        onRunScan={() => void handleRunScan()}
        onExportSarif={() => void handleExportSarif()}
      />
    </div>
  );
}
