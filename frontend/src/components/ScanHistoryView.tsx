import { Download } from "lucide-react";
import type { ScanSummary } from "../types";
import { NessusSeverityBar } from "./SeverityBadge";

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
    <div className="panel-box overflow-hidden">
      <div className="panel-header px-3.5 py-2.5 flex items-center justify-between">
        <span className="text-[12px] font-semibold text-[#16191F] dark:text-[#EEF2F6]">
          All Scan Runs (SQLite Archive)
        </span>
        <span className="font-mono text-[11px] text-[#545B64] dark:text-[#9AA5B4] tabular-nums">
          {scans.length} runs
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#CFD6DE] dark:border-[#2B3647] bg-[#F8FAFC] dark:bg-[#131922] text-[10px] font-mono uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4]">
              <th className="px-3 py-2 font-semibold">Scan</th>
              <th className="px-3 py-2 font-semibold">Timestamp (UTC)</th>
              <th className="px-3 py-2 font-semibold">Target</th>
              <th className="px-3 py-2 font-semibold w-[220px]">Severity Bar</th>
              <th className="px-3 py-2 font-semibold text-right">Score</th>
              <th className="px-3 py-2 font-semibold text-right">Drifts</th>
              <th className="px-3 py-2 font-semibold text-right">IAM Paths</th>
              <th className="px-3 py-2 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6EB] dark:divide-[#243040] text-[12px]">
            {scans.length > 0 ? (
              scans.map((s) => {
                const isSel = s.id === activeScanId;
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectScan(s.id)}
                    className={`h-10 cursor-pointer transition-colors ${
                      isSel
                        ? "bg-[#EFF6FF] dark:bg-[#12243A]"
                        : "hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633]"
                    }`}
                  >
                    <td className="px-3 py-1.5 font-mono font-semibold tabular-nums text-[#0972D3] dark:text-[#539BF5]">
                      #{s.id}
                      {isSel && (
                        <span className="ml-1.5 text-[9px] px-1 py-0.5 rounded-[2px] bg-[#0972D3] text-[#FFFFFF]">
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-[11px] tabular-nums text-[#545B64] dark:text-[#9AA5B4]">
                      {new Date(s.created_at).toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-[11px] text-[#545B64] dark:text-[#9AA5B4]">
                      {s.target_endpoint}
                    </td>
                    <td className="px-3 py-1.5">
                      <NessusSeverityBar
                        critical={s.critical_count}
                        high={s.high_count}
                        medium={s.medium_count}
                        low={s.low_count}
                        compact
                      />
                    </td>
                    <td className="px-3 py-1.5 font-mono font-semibold text-right tabular-nums text-[#16191F] dark:text-[#EEF2F6]">
                      {s.posture_score.toFixed(1)}%
                    </td>
                    <td className="px-3 py-1.5 font-mono text-right tabular-nums text-[#16191F] dark:text-[#EEF2F6]">
                      {s.drift_count}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-right tabular-nums text-[#16191F] dark:text-[#EEF2F6]">
                      {s.iam_path_count}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onExportSarif(s.id);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] rounded-[2px] hover:border-[#0972D3]"
                      >
                        <Download size={10} />
                        SARIF
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[12px] text-[#545B64]">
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
