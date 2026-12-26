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
      { id: "nav-overview", group: "Navigate", label: "Posture Overview", meta: "Gauge, trend, service matrix", icon: LayoutDashboard, onSelect: () => onNavigate("overview") },
      { id: "nav-findings", group: "Navigate", label: "Findings Explorer", meta: `${findings.length} active findings`, icon: ShieldAlert, onSelect: () => onNavigate("findings") },
      { id: "nav-drift", group: "Navigate", label: "Drift Detection", meta: `${drifts.length} drift records`, icon: Activity, onSelect: () => onNavigate("drift") },
      { id: "nav-iam", group: "Navigate", label: "IAM Attack Paths", meta: "Interactive security graph", icon: GitBranch, onSelect: () => onNavigate("iam") },
      { id: "nav-policies", group: "Navigate", label: "Policy Engine (OPA)", meta: `${policies.length} Rego v1 rules`, icon: FileCode2, onSelect: () => onNavigate("policies") },
      { id: "nav-history", group: "Navigate", label: "Scan History", meta: "SQLite scan snapshots", icon: History, onSelect: () => onNavigate("history") },
    ];

    for (const f of findings.slice(0, 12)) {
      base.push({
        id: `f-${f.id}`,
        group: "Findings",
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
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div className="fixed inset-0 bg-black/35 dark:bg-black/65" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-[560px] rounded-[12px] bg-[#FFFFFF] dark:bg-[#141417] shadow-[0_0_0_1px_rgba(0,0,0,0.12),0_24px_64px_rgba(0,0,0,0.22)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_24px_64px_rgba(0,0,0,0.5)] overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-black/[0.08] dark:border-white/[0.08]">
          <Search size={15} strokeWidth={1.6} className="text-[#666666] dark:text-[#A1A1AA] shrink-0" />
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
            placeholder="Jump to view, rule, finding, resource, or action..."
            className="flex-1 bg-transparent text-[13.5px] text-[#111111] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
          />
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-[4px] border border-black/[0.10] dark:border-white/[0.12] bg-[#F4F4F5] dark:bg-[#1C1C21] text-[#666666] dark:text-[#A1A1AA]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[12.5px] text-[#666666] dark:text-[#A1A1AA]">
              No matching commands or security objects.
            </div>
          ) : (
            groups.map((grp) => (
              <div key={grp} className="mb-2 last:mb-0">
                <div className="px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-[0.06em] text-[#71717A]">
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
                        className="w-full px-2.5 py-2 rounded-[7px] flex items-center gap-2.5 text-left hover:bg-[#F4F4F5] dark:hover:bg-[#1C1C21] transition-colors"
                      >
                        <Icon size={14} strokeWidth={1.6} className="text-[#666666] dark:text-[#A1A1AA] shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-medium text-[#111111] dark:text-[#FAFAFA] truncate">
                            {item.label}
                          </div>
                          <div className="font-mono text-[10.5px] text-[#666666] dark:text-[#A1A1AA] truncate">
                            {item.meta}
                          </div>
                        </div>
                        <CornerDownLeft size={12} strokeWidth={1.5} className="text-[#A1A1AA] shrink-0" />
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
