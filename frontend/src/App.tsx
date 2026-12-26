import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ChevronRight,
  FileCode2,
  GitBranch,
  History,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldAlert,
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
import { SegmentedControl } from "./components/SegmentedControl";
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
  group: "POSTURE" | "ANALYSIS" | "GOVERNANCE";
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: "overview", group: "POSTURE", label: "Overview", icon: LayoutDashboard },
  { id: "findings", group: "POSTURE", label: "Findings", icon: ShieldAlert },
  { id: "drift", group: "ANALYSIS", label: "Configuration Drift", icon: Activity },
  { id: "iam", group: "ANALYSIS", label: "IAM Attack Paths", icon: GitBranch },
  { id: "policies", group: "GOVERNANCE", label: "Policy Engine (OPA)", icon: FileCode2 },
  { id: "history", group: "GOVERNANCE", label: "Scan History", icon: History },
];

const NAV_GROUPS: NavItem["group"][] = ["POSTURE", "ANALYSIS", "GOVERNANCE"];

export default function App() {
  const [themeMode, setThemeMode] = useState<"light" | "dark">("light");
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [activeView, setActiveView] = useState<ViewId>("overview");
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
    if (themeMode === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
  }, [themeMode]);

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
        text: "Injected 4 out-of-band drifts (SSH 0.0.0.0/0, S3 public exposure, IAM PassRole/*:*, CloudTrail stop).",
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
    <div className="h-screen flex flex-col bg-[#FFFFFF] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7] overflow-hidden">
      {/* Unified 52px macOS Toolbar */}
      <header className="h-[52px] px-4 border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7] dark:bg-[#161618] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setNavCollapsed((v) => !v)}
            className="h-7 w-7 flex items-center justify-center rounded-[7px] text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors duration-150 ease-apple"
            aria-label="Toggle sidebar"
          >
            {navCollapsed ? (
              <PanelLeftOpen size={15} strokeWidth={1.5} />
            ) : (
              <PanelLeftClose size={15} strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveView("overview")}
            className="text-[13.5px] font-semibold tracking-[-0.022em] text-[#1D1D1F] dark:text-[#F5F5F7] shrink-0"
          >
            StrataCSPM
          </button>

          <ChevronRight size={13} strokeWidth={1.5} className="text-[#86868B] shrink-0" />

          <h1 className="text-[13.5px] font-medium tracking-[-0.01em] text-[#6E6E73] dark:text-[#A1A1A6] truncate">
            {activeNav.label}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="hidden md:flex items-center gap-2 h-8 px-3 w-[270px] rounded-[7px] border border-black/[0.08] dark:border-white/[0.09] bg-[#FFFFFF] dark:bg-[#242426] text-[12px] text-[#86868B] dark:text-[#A1A1A6] hover:border-black/[0.16] dark:hover:border-white/[0.18] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors duration-150 ease-apple"
        >
          <Search size={13} strokeWidth={1.5} className="shrink-0" />
          <span className="flex-1 text-left truncate">Search resources, rules...</span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-[4px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F2F2F5] dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#A1A1A6]">
            Ctrl+K
          </kbd>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden lg:inline font-mono text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] px-2 py-1 rounded-[5px] border border-black/[0.08] dark:border-white/[0.09] bg-[#FFFFFF] dark:bg-[#242426] whitespace-nowrap">
            AWS-LOCAL · {targetHost}
          </span>

          <SegmentedControl
            size="sm"
            ariaLabel="Appearance"
            value={themeMode}
            onChange={setThemeMode}
            options={[
              { value: "light", label: <Sun size={13} strokeWidth={1.6} /> },
              { value: "dark", label: <Moon size={13} strokeWidth={1.6} /> },
            ]}
          />
        </div>
      </header>

      {/* Window Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Collapsible 224px macOS Sidebar */}
        <aside
          className={`${
            navCollapsed ? "w-[58px]" : "w-[224px]"
          } shrink-0 border-r border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7] dark:bg-[#161618] flex flex-col transition-all duration-150 ease-apple`}
        >
          <nav className="flex-1 py-3 px-2 space-y-5 overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group} className="space-y-0.5">
                {!navCollapsed && (
                  <div className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B] dark:text-[#86868B]">
                    {group}
                  </div>
                )}
                {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  const count = navCount(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveView(item.id)}
                      title={item.label}
                      className={`w-full h-[34px] px-2.5 rounded-[7px] flex items-center gap-2.5 text-[13px] transition-colors duration-150 ease-apple ${
                        isActive
                          ? "bg-[#0071E3]/[0.10] dark:bg-[#0A84FF]/[0.16] text-[#0071E3] dark:text-[#0A84FF] font-medium"
                          : "text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                      }`}
                    >
                      <Icon
                        size={15}
                        strokeWidth={1.55}
                        className={`shrink-0 ${
                          isActive
                            ? "text-[#0071E3] dark:text-[#0A84FF]"
                            : "text-[#6E6E73] dark:text-[#A1A1A6]"
                        }`}
                      />
                      {!navCollapsed && (
                        <>
                          <span className="truncate flex-1 text-left">{item.label}</span>
                          {count !== null && (
                            <span
                              className={`font-mono text-[11px] tabular-nums ${
                                isActive
                                  ? "text-[#0071E3] dark:text-[#0A84FF]"
                                  : "text-[#86868B] dark:text-[#A1A1A6]"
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
              </div>
            ))}
          </nav>

          {!navCollapsed && (
            <div className="mx-2 mb-3 px-3 py-2.5 rounded-[10px] border border-black/[0.08] dark:border-white/[0.09] bg-[#FFFFFF] dark:bg-[#1C1C1E] font-mono text-[11px] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Moto API</span>
                <span
                  className={
                    health?.moto_ok
                      ? "text-[#248A3D] dark:text-[#30D158] font-medium"
                      : "text-[#D70015] dark:text-[#FF453A] font-medium"
                  }
                >
                  {health?.moto_ok ? "READY" : "OFFLINE"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6]">OPA Engine</span>
                <span
                  className={
                    health?.opa_ok
                      ? "text-[#248A3D] dark:text-[#30D158] font-medium"
                      : "text-[#D70015] dark:text-[#FF453A] font-medium"
                  }
                >
                  {health?.opa_ok ? "READY" : "OFFLINE"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6]">SQLite</span>
                <span
                  className={
                    health?.sqlite_ok
                      ? "text-[#1D1D1F] dark:text-[#F5F5F7] font-medium"
                      : "text-[#D70015] dark:text-[#FF453A] font-medium"
                  }
                >
                  {health?.sqlite_ok ? "OK" : "ERROR"}
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* Primary Workspace Surface */}
        <main className="flex-1 overflow-y-auto bg-[#FFFFFF] dark:bg-[#1C1C1E]">
          <div className="max-w-[1260px] mx-auto px-6 py-6 space-y-5">
            {banner && (
              <div
                className="px-4 py-2.5 rounded-[10px] border border-black/[0.08] dark:border-white/[0.09] bg-[#FFFFFF] dark:bg-[#242426] text-[12.5px] flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                style={{
                  borderLeftWidth: "3px",
                  borderLeftColor: banner.kind === "error" ? "#D70015" : "#0071E3",
                }}
              >
                <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">{banner.text}</span>
                <button
                  type="button"
                  onClick={() => setBanner(null)}
                  className="text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
                  aria-label="Dismiss message"
                >
                  <X size={14} strokeWidth={1.5} />
                </button>
              </div>
            )}

            {activeView === "overview" && (
              <PostureOverview
                scan={activeScan}
                findings={findings}
                drifts={drifts}
                iamPaths={iamPaths}
                compliance={compliance}
                busyAction={busyAction}
                onResetSeed={() => void handleResetSeed()}
                onSimulateDrift={() => void handleSimulateDrift()}
                onRunScan={() => void handleRunScan()}
                onExportSarif={() => void handleExportSarif()}
                onSelectItem={setDrawerItem}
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
            {activeView === "iam" && <IamPathsView paths={iamPaths} themeMode={themeMode} />}
            {activeView === "policies" && <PolicyEngineView policies={policies} />}
            {activeView === "history" && (
              <ScanHistoryView
                scans={scans}
                activeScanId={activeScan?.id ?? null}
                onSelectScan={(id) => void loadScanDetails(id)}
                onExportSarif={(id) => void handleExportSarif(id)}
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
        onNavigate={(v) => setActiveView(v)}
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
