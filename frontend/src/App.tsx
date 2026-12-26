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
  Sun,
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

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Posture Overview", icon: LayoutDashboard },
  { id: "findings", label: "Findings Explorer", icon: ShieldAlert },
  { id: "drift", label: "Drift Detection", icon: Activity },
  { id: "iam", label: "IAM Attack Paths", icon: GitBranch },
  { id: "policies", label: "Policy Engine (OPA)", icon: FileCode2 },
  { id: "history", label: "Scan History", icon: History },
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
        text: "Injected 4 live out-of-band drifts (SSH 0.0.0.0/0, S3 public, IAM PassRole/*:*, CloudTrail stop).",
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
        text: `Scan #${created.id} complete: ${created.total_findings} findings, ${created.drift_count} drifts, ${created.iam_path_count} IAM attack path(s).`,
      });
    } catch (err) {
      setBanner({ kind: "error", text: err instanceof Error ? err.message : "Scan execution failed." });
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

  const activeTitle = NAV_ITEMS.find((n) => n.id === activeView)?.label ?? "Posture Overview";
  const targetHost = health?.aws_endpoint_url
    ? health.aws_endpoint_url.replace(/^https?:\/\//, "")
    : "127.0.0.1:5050";

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B0F17] text-[#0F172A] dark:text-[#F1F5F9]">
      {/* Fixed 220px left navigation rail */}
      <aside className="w-[220px] shrink-0 border-r border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] flex flex-col">
        <div className="h-12 px-4 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[13px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              STRATA<span className="text-[#1D4ED8]">CSPM</span>
            </span>
          </div>
          <span className="font-mono text-[10px] px-1 py-0.5 border border-[#E2E8F0] dark:border-[#1F2937] rounded-[2px] text-[#475569] dark:text-[#94A3B8]">
            v1.0
          </span>
        </div>

        <nav className="flex-1 py-2">
          <div className="px-4 py-1.5 text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
            Security Console
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full h-9 px-4 flex items-center gap-2.5 text-[12.5px] font-medium text-left transition-colors ${
                  isActive
                    ? "bg-[#F8FAFC] dark:bg-[#0B0F17] text-[#1D4ED8] dark:text-[#93C5FD] border-l-[3px] border-l-[#1D4ED8]"
                    : "text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] border-l-[3px] border-l-transparent"
                }`}
              >
                <Icon size={15} strokeWidth={1.5} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E2E8F0] dark:border-[#1F2937] text-[10.5px] font-mono text-[#475569] dark:text-[#94A3B8] space-y-1">
          <div className="flex justify-between">
            <span>API</span>
            <span>{health ? health.status.toUpperCase() : "OFFLINE"}</span>
          </div>
          <div className="flex justify-between">
            <span>REGION</span>
            <span>{activeScan?.region ?? "us-east-1"}</span>
          </div>
          <div className="flex justify-between">
            <span>ACTIVE SCAN</span>
            <span className="tabular-nums">{activeScan ? `#${activeScan.id}` : "NONE"}</span>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact 48px top utility bar */}
        <header className="h-12 px-4 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
              {activeTitle}
            </h1>
            <span className="font-mono text-[11px] px-2 py-0.5 border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B0F17] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
              TARGET: AWS-LOCAL [{targetHost}]
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleResetSeed()}
              className="h-7 px-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#94A3B8] disabled:opacity-50"
            >
              <RotateCcw size={13} strokeWidth={1.5} />
              Reset Baseline
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleSimulateDrift()}
              className="h-7 px-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] text-[#9A3412] dark:text-[#FDBA74] hover:border-[#FDBA74] disabled:opacity-50"
            >
              <AlertTriangle size={13} strokeWidth={1.5} />
              Simulate Drift
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleRunScan()}
              className="h-7 px-3 inline-flex items-center gap-1.5 text-[11.5px] font-medium border border-[#1D4ED8] bg-[#1D4ED8] rounded-[2px] text-[#FFFFFF] hover:bg-[#1E40AF] disabled:opacity-50"
            >
              <Play size={13} strokeWidth={1.5} />
              {busyAction === "scan" ? "Scanning..." : "Run Full Scan"}
            </button>
            <button
              type="button"
              disabled={!activeScan || busyAction !== null}
              onClick={() => void handleExportSarif()}
              className="h-7 px-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#94A3B8] disabled:opacity-50"
            >
              <Download size={13} strokeWidth={1.5} />
              Export SARIF
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="h-7 w-7 inline-flex items-center justify-center border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#94A3B8]"
              aria-label="Toggle Light and Dark theme"
              title="Toggle theme"
            >
              {darkMode ? <Sun size={14} strokeWidth={1.5} /> : <Moon size={14} strokeWidth={1.5} />}
            </button>
          </div>
        </header>

        {banner && (
          <div
            className={`px-4 py-2 border-b text-[12px] font-mono flex items-center justify-between ${
              banner.kind === "error"
                ? "border-[#FCA5A5] bg-[#FFFFFF] dark:bg-[#111827] text-[#991B1B] dark:text-[#FCA5A5]"
                : "border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] text-[#0F172A] dark:text-[#F1F5F9]"
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-[11px] underline ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 p-4 overflow-y-auto">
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
        </main>
      </div>

      <InspectionDrawer item={drawerItem} onClose={() => setDrawerItem(null)} />
    </div>
  );
}
