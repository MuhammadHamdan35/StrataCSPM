import type { ScanSummary } from "../types";

interface ScanHistoryViewProps {
  scans: ScanSummary[];
  activeScanId: number | null;
  onSelectScan: (scanId: number) => void;
}

export function ScanHistoryView({ scans, activeScanId, onSelectScan }: ScanHistoryViewProps) {
  return (
    <div className="surface-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
        <div>
          <h3 className="text-[13.5px] font-semibold text-[#111111] dark:text-[#FAFAFA]">
            Persisted Scan Snapshots
          </h3>
          <p className="text-[12px] text-[#666666] dark:text-[#A1A1AA] mt-0.5">
            Click any run to load its findings, drifts, and attack-path graph.
          </p>
        </div>
        <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
          {scans.length} {scans.length === 1 ? "scan" : "scans"}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#0F0F11] text-[10.5px] font-mono uppercase tracking-[0.05em] text-[#666666] dark:text-[#A1A1AA]">
              <th className="px-5 py-2.5 font-medium">ID</th>
              <th className="px-5 py-2.5 font-medium">Timestamp (UTC)</th>
              <th className="px-5 py-2.5 font-medium">Target Endpoint</th>
              <th className="px-5 py-2.5 font-medium text-right">Posture Score</th>
              <th className="px-5 py-2.5 font-medium text-right">Findings</th>
              <th className="px-5 py-2.5 font-medium text-right">Drifts</th>
              <th className="px-5 py-2.5 font-medium text-right">IAM Paths</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {scans.length > 0 ? (
              scans.map((s) => {
                const isSelected = s.id === activeScanId;
                const scoreColor =
                  s.posture_score >= 90
                    ? "text-[#067647] dark:text-[#47CD89]"
                    : s.posture_score >= 60
                    ? "text-[#854D0E] dark:text-[#FACC15]"
                    : "text-[#B42318] dark:text-[#F97066]";
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectScan(s.id)}
                    className={`cursor-pointer transition-colors text-[12px] ${
                      isSelected
                        ? "bg-[#0066FF]/[0.06] dark:bg-[#3B82F6]/[0.12]"
                        : "hover:bg-[#FAFAFA] dark:hover:bg-[#19191D]"
                    }`}
                  >
                    <td className="px-5 py-2.5 font-mono font-semibold tabular-nums text-[#111111] dark:text-[#FAFAFA]">
                      #{s.id}
                      {isSelected && (
                        <span className="ml-2 font-sans text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#0066FF] text-[#FFFFFF]">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-2.5 font-mono text-[11.5px] tabular-nums text-[#666666] dark:text-[#A1A1AA]">
                      {new Date(s.created_at).toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td className="px-5 py-2.5 font-mono text-[11.5px] text-[#666666] dark:text-[#A1A1AA]">
                      {s.target_endpoint}
                    </td>
                    <td className={`px-5 py-2.5 text-right font-mono font-semibold tabular-nums ${scoreColor}`}>
                      {s.posture_score.toFixed(1)}%
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#111111] dark:text-[#FAFAFA]">
                      {s.total_findings}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#111111] dark:text-[#FAFAFA]">
                      {s.drift_count}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#111111] dark:text-[#FAFAFA]">
                      {s.iam_path_count}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-12 text-center text-[13px] text-[#666666] dark:text-[#A1A1AA]"
                >
                  No scan runs persisted yet. Click Run Full Scan in the top bar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
