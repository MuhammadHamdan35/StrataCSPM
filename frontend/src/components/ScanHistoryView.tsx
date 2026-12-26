import type { ScanSummary } from "../types";

interface ScanHistoryViewProps {
  scans: ScanSummary[];
  activeScanId: number | null;
  onSelectScan: (scanId: number) => void;
}

export function ScanHistoryView({ scans, activeScanId, onSelectScan }: ScanHistoryViewProps) {
  return (
    <div className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px]">
      <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center justify-between">
        <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F1F5F9]">
          Persisted Scan History (SQLite)
        </h3>
        <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
          {scans.length} scan{scans.length === 1 ? "" : "s"}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
              <th className="px-3 py-2 font-medium">ID</th>
              <th className="px-3 py-2 font-medium">Timestamp (UTC)</th>
              <th className="px-3 py-2 font-medium">Target</th>
              <th className="px-3 py-2 font-medium text-right">Score</th>
              <th className="px-3 py-2 font-medium text-right">Findings</th>
              <th className="px-3 py-2 font-medium text-right">Drifts</th>
              <th className="px-3 py-2 font-medium text-right">IAM Paths</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
            {scans.length > 0 ? (
              scans.map((s) => {
                const isSelected = s.id === activeScanId;
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectScan(s.id)}
                    className={`h-9 cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F17] font-mono text-[11.5px] ${
                      isSelected ? "bg-[#F8FAFC] dark:bg-[#0B0F17] border-l-[3px] border-l-[#1D4ED8]" : "border-l-[3px] border-l-transparent"
                    }`}
                  >
                    <td className="px-3 py-1.5 tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">#{s.id}</td>
                    <td className="px-3 py-1.5 tabular-nums text-[#475569] dark:text-[#94A3B8]">
                      {new Date(s.created_at).toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-3 py-1.5 text-[#475569] dark:text-[#94A3B8]">{s.target_endpoint}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {s.posture_score.toFixed(1)}%
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {s.total_findings}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {s.drift_count}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {s.iam_path_count}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-[12px] font-sans text-[#475569] dark:text-[#94A3B8]">
                  No scan runs persisted yet. Click Run Full Scan in the utility bar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
