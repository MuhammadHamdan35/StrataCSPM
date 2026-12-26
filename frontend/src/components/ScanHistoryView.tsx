import type { ScanSummary } from "../types";

interface ScanHistoryViewProps {
  scans: ScanSummary[];
  activeScanId: number | null;
  onSelectScan: (scanId: number) => void;
}

export function ScanHistoryView({ scans, activeScanId, onSelectScan }: ScanHistoryViewProps) {
  return (
    <div className="stone-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#D6D0C4] dark:border-[#22304A] bg-[#E8E4DC]/60 dark:bg-[#0F1624] flex items-center justify-between">
        <div>
          <h3 className="text-[13.5px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9]">
            Persisted Scan Snapshots
          </h3>
          <p className="text-[12px] text-[#57534E] dark:text-[#94A3B8] mt-0.5">
            Click any run to load its findings, drifts, and attack-path graph.
          </p>
        </div>
        <span className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8] tabular-nums">
          {scans.length} {scans.length === 1 ? "scan" : "scans"}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D6D0C4] dark:border-[#22304A] bg-[#EDEAE4]/70 dark:bg-[#0D1320] text-[10px] font-mono uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
              <th className="px-5 py-2.5 font-semibold">ID</th>
              <th className="px-5 py-2.5 font-semibold">Timestamp (UTC)</th>
              <th className="px-5 py-2.5 font-semibold">Target Endpoint</th>
              <th className="px-5 py-2.5 font-semibold text-right">Posture Score</th>
              <th className="px-5 py-2.5 font-semibold text-right">Findings</th>
              <th className="px-5 py-2.5 font-semibold text-right">Drifts</th>
              <th className="px-5 py-2.5 font-semibold text-right">IAM Paths</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDD7CB] dark:divide-[#1E2B42]">
            {scans.length > 0 ? (
              scans.map((s) => {
                const isSelected = s.id === activeScanId;
                const scoreColor =
                  s.posture_score >= 90
                    ? "text-[#15803D] dark:text-[#34D399]"
                    : s.posture_score >= 60
                    ? "text-[#B45309] dark:text-[#FBBF24]"
                    : "text-[#B91C1C] dark:text-[#F87171]";
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectScan(s.id)}
                    className={`cursor-pointer transition-colors text-[12px] ${
                      isSelected
                        ? "bg-[#0F766E]/[0.10] dark:bg-[#14B8A6]/[0.12] border-l-[3px] border-l-[#0F766E] dark:border-l-[#14B8A6]"
                        : "hover:bg-[#EDEAE4]/70 dark:hover:bg-[#172135] border-l-[3px] border-l-transparent"
                    }`}
                  >
                    <td className="px-5 py-2.5 font-mono font-semibold tabular-nums text-[#1A1D24] dark:text-[#F1F5F9]">
                      #{s.id}
                      {isSelected && (
                        <span className="ml-2 font-mono text-[9.5px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#0F766E] dark:bg-[#14B8A6] text-[#FFFFFF] dark:text-[#060911]">
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-2.5 font-mono text-[11.5px] tabular-nums text-[#57534E] dark:text-[#94A3B8]">
                      {new Date(s.created_at).toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-5 py-2.5 font-mono text-[11.5px] text-[#57534E] dark:text-[#94A3B8]">
                      {s.target_endpoint}
                    </td>
                    <td className={`px-5 py-2.5 text-right font-mono font-semibold tabular-nums ${scoreColor}`}>
                      {s.posture_score.toFixed(1)}%
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#1A1D24] dark:text-[#F1F5F9]">
                      {s.total_findings}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#1A1D24] dark:text-[#F1F5F9]">
                      {s.drift_count}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#1A1D24] dark:text-[#F1F5F9]">
                      {s.iam_path_count}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-12 text-center text-[12.5px] text-[#57534E] dark:text-[#94A3B8]"
                >
                  No scan runs persisted yet. Click Run Scan in the top command bar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
