import type { Severity } from "../types";

export function PostureBreakdownBar({
  critical,
  high,
  medium,
  low,
  activeSeverity,
  onSelectSeverity,
}: {
  critical: number;
  high: number;
  medium: number;
  low: number;
  activeSeverity: Severity | "ALL";
  onSelectSeverity: (sev: Severity | "ALL") => void;
}) {
  const items: Array<{ key: Severity; label: string; count: number; color: string }> = [
    { key: "CRITICAL", label: "Critical", count: critical, color: "#D70015" },
    { key: "HIGH", label: "High", count: high, color: "#C93400" },
    { key: "MEDIUM", label: "Medium", count: medium, color: "#9A6700" },
    { key: "LOW", label: "Low", count: low, color: "#86868B" },
  ];
  const total = critical + high + medium + low;

  return (
    <div className="space-y-2.5">
      <div className="h-[6px] w-full rounded-[3px] bg-[#ECECEF] dark:bg-[#2C2C2E] overflow-hidden flex">
        {total === 0 ? (
          <div className="h-full w-full bg-[#248A3D]" title="All policy checks passing" />
        ) : (
          items.map((item) => {
            if (item.count === 0) return null;
            const pct = (item.count / total) * 100;
            const dimmed = activeSeverity !== "ALL" && activeSeverity !== item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectSeverity(activeSeverity === item.key ? "ALL" : item.key)}
                title={`${item.label}: ${item.count}`}
                style={{ width: `${pct}%`, backgroundColor: item.color }}
                className={`h-full border-r border-white/60 dark:border-[#1C1C1E] last:border-r-0 cursor-pointer transition-opacity duration-150 ${
                  dimmed ? "opacity-25" : "opacity-100"
                }`}
              />
            );
          })
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
        <div className="flex flex-wrap items-center gap-4">
          {items.map((item) => {
            const isActive = activeSeverity === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectSeverity(isActive ? "ALL" : item.key)}
                className={`inline-flex items-center gap-1.5 transition-colors duration-150 ${
                  isActive
                    ? "text-[#0071E3] dark:text-[#0A84FF] font-medium"
                    : "text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-[2px] shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.label}</span>
                <span className="font-mono text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[11px] text-[#86868B] dark:text-[#A1A1A6] tabular-nums">
          {total === 0 ? "All policy checks passing" : `${total} total findings`}
        </span>
      </div>
    </div>
  );
}

export function CodeDiffView({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.09] bg-[#F2F2F5] dark:bg-[#242426] overflow-x-auto font-mono text-[11px] leading-[1.6] py-1.5">
      {lines.map((line, idx) => {
        const isAdd = line.startsWith("+") && !line.startsWith("+++");
        const isDel = line.startsWith("-") && !line.startsWith("---");
        const isHunk = line.startsWith("@@") || line.startsWith("---") || line.startsWith("+++");
        const rowStyle = isAdd
          ? { borderLeft: "2px solid #248A3D" }
          : isDel
          ? { borderLeft: "2px solid #D70015" }
          : { borderLeft: "2px solid transparent" };
        const color = isAdd
          ? "text-[#248A3D] dark:text-[#30D158]"
          : isDel
          ? "text-[#D70015] dark:text-[#FF453A]"
          : isHunk
          ? "text-[#0071E3] dark:text-[#0A84FF]"
          : "text-[#1D1D1F] dark:text-[#F5F5F7]";
        return (
          <div key={idx} className="flex min-w-0" style={rowStyle}>
            <span className="w-8 shrink-0 select-none text-right pr-2.5 text-[#86868B] tabular-nums">
              {idx + 1}
            </span>
            <span className={`px-2.5 min-w-0 whitespace-pre-wrap break-words ${color}`}>
              {line || " "}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const REGO_KEYWORDS = new Set([
  "package",
  "import",
  "deny",
  "contains",
  "if",
  "some",
  "in",
  "not",
  "true",
  "false",
  "else",
  "default",
  "as",
]);

function highlightRegoLine(line: string) {
  if (line.trimStart().startsWith("#")) {
    return <span className="text-[#86868B] italic">{line}</span>;
  }
  const tokens = line.split(/("[^"]*"|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('"') && tok.endsWith('"')) {
      return (
        <span key={i} className="text-[#248A3D] dark:text-[#30D158]">
          {tok}
        </span>
      );
    }
    if (REGO_KEYWORDS.has(tok)) {
      return (
        <span key={i} className="text-[#0071E3] dark:text-[#0A84FF] font-medium">
          {tok}
        </span>
      );
    }
    if (tok === "rego" || tok === "v1" || tok === "input" || tok === "object" || tok === "sprintf") {
      return (
        <span key={i} className="text-[#9A6700] dark:text-[#FFD60A]">
          {tok}
        </span>
      );
    }
    return <span key={i}>{tok}</span>;
  });
}

export function RegoCodeView({ source }: { source: string }) {
  const lines = source.split("\n");
  return (
    <div className="bg-[#F2F2F5] dark:bg-[#242426] overflow-x-auto font-mono text-[12px] leading-[1.68] py-3 text-[#1D1D1F] dark:text-[#F5F5F7]">
      {lines.map((line, idx) => (
        <div key={idx} className="flex min-w-max hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
          <span className="w-10 shrink-0 select-none text-right pr-3 text-[#86868B] tabular-nums">
            {idx + 1}
          </span>
          <span className="pr-5 whitespace-pre">{line ? highlightRegoLine(line) : " "}</span>
        </div>
      ))}
    </div>
  );
}
