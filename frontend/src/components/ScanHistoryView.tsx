import { Download } from "lucide-react";
import type { ScanSummary } from "../types";
import { ResourceSeverityBar } from "./SeverityBadge";

interface ScanHistoryViewProps {
  scans: ScanSummary[];
  activeScanId: number | null;
  onSelectScan: (scanId: number) => void;
  onExportSarif: (scanId: number) => void;
}

export function ScanHistoryView({
  scans,
  activeScanId,
  onSelectScan,
  onExportSarif,
}: ScanHistoryViewProps) {
  return (
    <div className="hig-surface overflow-hidden">
      <div className="px-4 py-3 border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/70 dark:bg-[#242426]/60 flex items-center justify-between">
        <span className="text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
          Persisted Posture Scans
        </span>
        <span className="font-mono text-[11px] text-[#86868B] dark:text-[#A1A1A6] tabular-nums">
          {scans.length} runs
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/40 dark:bg-[#242426]/30 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
              <th className="px-4 py-2.5">Scan</th>
              <th className="px-4 py-2.5">Timestamp (UTC)</th>
              <th className="px-4 py-2.5">Target</th>
              <th className="px-4 py-2.5 w-[200px]">Finding Breakdown</th>
              <th className="px-4 py-2.5 text-right">Posture Score</th>
              <th className="px-4 py-2.5 text-right">Drifts</th>
              <th className="px-4 py-2.5 text-right">IAM Paths</th>
              <th className="px-4 py-2.5 text-right">Report</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07] text-[12.5px]">
            {scans.length > 0 ? (
              scans.map((s) => {
                const isSel = s.id === activeScanId;
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectScan(s.id)}
                    className={`h-[42px] cursor-pointer transition-colors duration-150 ease-apple ${
                      isSel
                        ? "bg-[#0071E3]/[0.06] dark:bg-[#0A84FF]/[0.12]"
                        : "hover:bg-[#F5F5F7]/75 dark:hover:bg-[#242426]"
                    }`}
                  >
                    <td className="px-4 py-2 font-mono font-medium tabular-nums text-[#0071E3] dark:text-[#0A84FF]">
                      #{s.id}
                      {isSel && (
                        <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded-[5px] border border-[#0071E3]/30 dark:border-[#0A84FF]/30 text-[#0071E3] dark:text-[#0A84FF]">
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11.5px] tabular-nums text-[#6E6E73] dark:text-[#A1A1A6]">
                      {new Date(s.created_at).toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11.5px] text-[#6E6E73] dark:text-[#A1A1A6]">
                      {s.target_endpoint}
                    </td>
                    <td className="px-4 py-2">
                      <ResourceSeverityBar
                        critical={s.critical_count}
                        high={s.high_count}
                        medium={s.medium_count}
                        low={s.low_count}
                        driftCount={s.drift_count}
                      />
                    </td>
                    <td className="px-4 py-2 font-mono font-medium text-right tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {s.posture_score.toFixed(1)}%
                    </td>
                    <td className="px-4 py-2 font-mono text-right tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {s.drift_count}
                    </td>
                    <td className="px-4 py-2 font-mono text-right tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {s.iam_path_count}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onExportSarif(s.id);
                        }}
                        className="hig-btn h-[26px] px-2 inline-flex items-center gap-1 text-[11px] font-mono"
                      >
                        <Download size={11} strokeWidth={1.5} />
                        SARIF
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-[13px] text-[#6E6E73]">
                  No scans recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
