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
    <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2A2E37] flex items-center justify-between">
        <span className="text-[12.5px] font-medium text-[#111827] dark:text-[#F3F4F6]">
          Persisted Posture Scans
        </span>
        <span className="font-mono text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
          {scans.length} runs
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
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
          <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#2A2E37] text-[12.5px]">
            {scans.length > 0 ? (
              scans.map((s) => {
                const isSel = s.id === activeScanId;
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectScan(s.id)}
                    className={`h-10 cursor-pointer transition-colors ${
                      isSel
                        ? "bg-[#F8F9FA] dark:bg-[#1D2026]"
                        : "hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
                    }`}
                  >
                    <td className="px-4 py-2 font-mono font-medium tabular-nums text-[#0067B8] dark:text-[#3B82F6]">
                      #{s.id}
                      {isSel && (
                        <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB]">
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11.5px] tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                      {new Date(s.created_at).toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF]">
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
                    <td className="px-4 py-2 font-mono font-medium text-right tabular-nums text-[#111827] dark:text-[#F3F4F6]">
                      {s.posture_score.toFixed(1)}%
                    </td>
                    <td className="px-4 py-2 font-mono text-right tabular-nums text-[#111827] dark:text-[#F3F4F6]">
                      {s.drift_count}
                    </td>
                    <td className="px-4 py-2 font-mono text-right tabular-nums text-[#111827] dark:text-[#F3F4F6]">
                      {s.iam_path_count}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onExportSarif(s.id);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#FFFFFF] dark:hover:bg-[#16181D]"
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
                <td colSpan={8} className="px-4 py-12 text-center text-[13px] text-[#6B7280]">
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
