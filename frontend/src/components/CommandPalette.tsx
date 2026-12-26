import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CornerDownLeft,
  Download,
  FileCode2,
  GitBranch,
  History,
  LayoutDashboard,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
} from "lucide-react";
import type { DriftRecord, FindingRecord, PolicyRule, ViewId } from "../types";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  meta: string;
  icon: typeof Search;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  findings: FindingRecord[];
  drifts: DriftRecord[];
  policies: PolicyRule[];
  onNavigate: (view: ViewId) => void;
  onSelectFinding: (f: FindingRecord) => void;
  onSelectDrift: (d: DriftRecord) => void;
  onResetSeed: () => void;
  onSimulateDrift: () => void;
  onRunScan: () => void;
  onExportSarif: () => void;
}

export function CommandPalette({
  open,
  onClose,
  findings,
  drifts,
  policies,
  onNavigate,
  onSelectFinding,
  onSelectDrift,
  onResetSeed,
  onSimulateDrift,
  onRunScan,
  onExportSarif,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      { id: "act-scan", group: "Actions", label: "Run Full Scan", meta: "OPA + Live CSPM + IAM + Drift", icon: Play, onSelect: onRunScan },
      { id: "act-drift", group: "Actions", label: "Simulate Drift", meta: "Inject 4 out-of-band mutations", icon: AlertTriangle, onSelect: onSimulateDrift },
      { id: "act-reset", group: "Actions", label: "Reset Baseline", meta: "Re-seed hardened Moto AWS lab", icon: RotateCcw, onSelect: onResetSeed },
      { id: "act-sarif", group: "Actions", label: "Export SARIF 2.1.0", meta: "Download scan findings JSON", icon: Download, onSelect: onExportSarif },
      { id: "nav-overview", group: "Navigate", label: "Scan Dashboard", meta: "Greenbone charts + Nessus tabs", icon: LayoutDashboard, onSelect: () => onNavigate("overview") },
      { id: "nav-findings", group: "Navigate", label: "Vulnerabilities", meta: `${findings.length} findings`, icon: ShieldAlert, onSelect: () => onNavigate("findings") },
      { id: "nav-drift", group: "Navigate", label: "Drift Detection", meta: `${drifts.length} drift records`, icon: Activity, onSelect: () => onNavigate("drift") },
      { id: "nav-iam", group: "Navigate", label: "IAM Attack Graph", meta: "Zoomable privilege graph", icon: GitBranch, onSelect: () => onNavigate("iam") },
      { id: "nav-policies", group: "Navigate", label: "Policy Engine (OPA)", meta: `${policies.length} Rego v1 rules`, icon: FileCode2, onSelect: () => onNavigate("policies") },
      { id: "nav-history", group: "Navigate", label: "All Scans", meta: "SQLite scan archive", icon: History, onSelect: () => onNavigate("history") },
    ];
    for (const f of findings.slice(0, 12)) {
      base.push({
        id: `f-${f.id}`,
        group: "Vulnerabilities",
        label: f.title,
        meta: `${f.severity} · ${f.resource_id} · ${f.cis_control}`,
        icon: ShieldAlert,
        onSelect: () => onSelectFinding(f),
      });
    }
    for (const d of drifts.slice(0, 8)) {
      base.push({
        id: `d-${d.id}`,
        group: "Drifts",
        label: `${d.resource_id}: ${d.attribute}`,
        meta: `${d.severity} · ${d.live_value}`,
        icon: Activity,
        onSelect: () => onSelectDrift(d),
      });
    }
    for (const p of policies) {
      base.push({
        id: `p-${p.rule_id}`,
        group: "Policies",
        label: p.rule_id,
        meta: `${p.cis_control} · ${p.nist_control}`,
        icon: FileCode2,
        onSelect: () => onNavigate("policies"),
      });
    }
    return base;
  }, [findings, drifts, policies, onNavigate, onSelectFinding, onSelectDrift, onResetSeed, onSimulateDrift, onRunScan, onExportSarif]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter((i) => i.label.toLowerCase().includes(q) || i.meta.toLowerCase().includes(q) || i.group.toLowerCase().includes(q))
      .slice(0, 18);
  }, [items, query]);

  if (!open) return null;
  const groups = Array.from(new Set(filtered.map((i) => i.group)));

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
      <div className="fixed inset-0 bg-[#0A0E14]/60" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-[560px] rounded-[4px] border border-[#2B3647] bg-[#16191F] text-[#EEF2F6] shadow-[0_18px_48px_rgba(0,0,0,0.45)] overflow-hidden">
        <div className="flex items-center gap-2.5 px-3.5 h-11 border-b border-[#2B3647]">
          <Search size={14} className="text-[#539BF5] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "Enter" && filtered[0]) {
                filtered[0].onSelect();
                onClose();
              }
            }}
            placeholder="Search scans, findings, assets, rules, or commands..."
            className="flex-1 bg-transparent text-[13px] text-[#EEF2F6] placeholder:text-[#6E7681] focus:outline-none"
          />
          <kbd className="font-mono text-[9.5px] px-1.5 py-0.5 rounded-[2px] border border-[#2B3647] bg-[#0A0E14] text-[#9AA5B4]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-[12px] text-[#9AA5B4]">No results found.</div>
          ) : (
            groups.map((grp) => (
              <div key={grp} className="mb-1.5 last:mb-0">
                <div className="px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.06em] text-[#6E7681]">
                  {grp}
                </div>
                {filtered
                  .filter((i) => i.group === grp)
                  .map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          item.onSelect();
                          onClose();
                        }}
                        className="w-full px-2 py-1.5 rounded-[2px] flex items-center gap-2 text-left hover:bg-[#1D2633]"
                      >
                        <Icon size={13} className="text-[#539BF5] shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-medium text-[#EEF2F6] truncate">{item.label}</div>
                          <div className="font-mono text-[10px] text-[#9AA5B4] truncate">{item.meta}</div>
                        </div>
                        <CornerDownLeft size={11} className="text-[#6E7681] shrink-0" />
                      </button>
                    );
                  })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
