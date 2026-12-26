import type { ScanSummary } from "../types";

interface ScanHistoryViewProps {
  scans: ScanSummary[];
  activeScanId: number | null;
  onSelectScan: (scanId: number) => void;
}

export function ScanHistoryView({ scans, activeScanId, onSelectScan }: ScanHistoryViewProps) {
  return (
    <div className="rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
        <div>
          <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            Scan History
          </h3>
          <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
            Select any persisted SQLite scan to inspect its posture snapshot.
          </p>
        </div>
        <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] tabular-nums">
          {scans.length} {scans.length === 1 ? "run" : "runs"}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7]/70 dark:bg-[#161618] text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
              <th className="px-5 py-2.5">Scan ID</th>
              <th className="px-5 py-2.5">Timestamp (UTC)</th>
              <th className="px-5 py-2.5">Target</th>
              <th className="px-5 py-2.5 text-right">Score</th>
              <th className="px-5 py-2.5 text-right">Findings</th>
              <th className="px-5 py-2.5 text-right">Drifts</th>
              <th className="px-5 py-2.5 text-right">IAM Paths</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            {scans.length > 0 ? (
              scans.map((s) => {
                const isSelected = s.id === activeScanId;
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectScan(s.id)}
                    className={`cursor-pointer transition-colors text-[12.5px] ${
                      isSelected
                        ? "bg-[#0071E3]/[0.07] dark:bg-[#0A84FF]/[0.14]"
                        : "hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
                    }`}
                  >
                    <td className="px-5 py-3 font-mono font-medium tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      #{s.id}
                      {isSelected && (
                        <span className="ml-2 font-sans text-[10px] font-semibold px-1.5 py-0.5 rounded-[5px] bg-[#0071E3] dark:bg-[#0A84FF] text-[#FFFFFF]">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 font-mono text-[11.5px] tabular-nums text-[#6E6E73] dark:text-[#98989D]">
                      {new Date(s.created_at).toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-5 py-3 font-mono text-[11.5px] text-[#6E6E73] dark:text-[#98989D]">
                      {s.target_endpoint}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {s.posture_score.toFixed(1)}%
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {s.total_findings}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {s.drift_count}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {s.iam_path_count}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-12 text-center text-[13px] text-[#6E6E73] dark:text-[#98989D]"
                >
                  No scan runs persisted yet. Click Run Full Scan to evaluate the live cloud lab.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
