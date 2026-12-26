import { useCallback, useEffect, useState } from "react";
import {
  Activity,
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
  const [darkMode, setDarkMode] = useState(false);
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
    <div className="h-screen flex flex-col bg-[#FFFFFF] dark:bg-[#16181D] text-[#111827] dark:text-[#F3F4F6] overflow-hidden">
      {/* Clean 48px Theme-Matched Top Bar */}
      <header className="h-12 px-4 border-b border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setNavCollapsed((v) => !v)}
            className="h-7 w-7 flex items-center justify-center rounded-[6px] text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F5F5F7] dark:hover:bg-[#1D2026] hover:text-[#111827] dark:hover:text-[#F3F4F6]"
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
            className="text-[14px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#F3F4F6] shrink-0"
          >
            StrataCSPM
          </button>

          <span className="h-4 w-px bg-[#E5E7EB] dark:bg-[#2A2E37] shrink-0" />

          <h1 className="text-[13.5px] font-medium text-[#374151] dark:text-[#D1D5DB] truncate">
            {activeNav.label}
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden sm:flex items-center gap-2 h-8 px-2.5 w-60 rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F5F5F7] dark:bg-[#111315] text-[12px] text-[#6B7280] dark:text-[#9CA3AF] hover:border-[#D1D5DB] dark:hover:border-[#374151]"
          >
            <Search size={13} strokeWidth={1.5} />
            <span className="flex-1 text-left truncate">Search...</span>
            <kbd className="font-mono text-[10px] px-1 py-0.5 rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D]">
              Ctrl K
            </kbd>
          </button>

          <span className="hidden md:inline font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] px-2 py-1 rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] whitespace-nowrap">
            AWS-LOCAL {targetHost}
          </span>

          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="h-8 w-8 flex items-center justify-center rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F5F5F7] dark:hover:bg-[#1D2026]"
            aria-label="Toggle Light and Dark mode"
          >
            {darkMode ? <Sun size={15} strokeWidth={1.5} /> : <Moon size={15} strokeWidth={1.5} />}
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Collapsible 224px Left Navigation Rail */}
        <aside
          className={`${
            navCollapsed ? "w-[56px]" : "w-[224px]"
          } shrink-0 border-r border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F5F5F7] dark:bg-[#111315] flex flex-col transition-all duration-150`}
        >
          <nav className="flex-1 py-3 space-y-5 overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group} className="space-y-0.5">
                {!navCollapsed && (
                  <div className="px-4 pb-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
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
                      className={`w-full h-9 px-3.5 flex items-center gap-2.5 text-[13px] border-l-2 transition-colors ${
                        isActive
                          ? "border-l-[#0067B8] dark:border-l-[#3B82F6] bg-[#E8EBF0] dark:bg-[#232730] text-[#111827] dark:text-[#F3F4F6] font-medium"
                          : "border-l-transparent text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#ECEEF2] dark:hover:bg-[#1A1D24] hover:text-[#111827] dark:hover:text-[#F3F4F6]"
                      }`}
                    >
                      <Icon size={15} strokeWidth={1.5} className="shrink-0" />
                      {!navCollapsed && (
                        <>
                          <span className="truncate flex-1 text-left">{item.label}</span>
                          {count !== null && (
                            <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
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
            <div className="px-4 py-3 border-t border-[#E5E7EB] dark:border-[#2A2E37] font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] space-y-1">
              <div className="flex justify-between">
                <span>Moto API</span>
                <span className="text-[#111827] dark:text-[#F3F4F6]">
                  {health?.moto_ok ? "READY" : "OFFLINE"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>OPA Engine</span>
                <span className="text-[#111827] dark:text-[#F3F4F6]">
                  {health?.opa_ok ? "READY" : "OFFLINE"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>SQLite</span>
                <span className="text-[#111827] dark:text-[#F3F4F6]">
                  {health?.sqlite_ok ? "OK" : "ERROR"}
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* Workspace Canvas */}
        <main className="flex-1 overflow-y-auto bg-[#FFFFFF] dark:bg-[#16181D]">
          <div className="max-w-[1280px] mx-auto px-6 py-6 space-y-5">
            {banner && (
              <div
                className={`px-4 py-2.5 rounded-[6px] border text-[12.5px] flex items-center justify-between gap-3 ${
                  banner.kind === "error"
                    ? "border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FFFFFF] dark:bg-[#16181D] text-[#B91C1C] dark:text-[#F87171]"
                    : "border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] text-[#111827] dark:text-[#F3F4F6]"
                }`}
              >
                <span>{banner.text}</span>
                <button
                  type="button"
                  onClick={() => setBanner(null)}
                  className="text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F3F4F6]"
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
