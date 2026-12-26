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
    { key: "CRITICAL", label: "Critical", count: critical, color: "#B91C1C" },
    { key: "HIGH", label: "High", count: high, color: "#C2410C" },
    { key: "MEDIUM", label: "Medium", count: medium, color: "#A16207" },
    { key: "LOW", label: "Low", count: low, color: "#6B7280" },
  ];
  const total = critical + high + medium + low;

  return (
    <div className="space-y-2">
      <div className="h-[6px] w-full rounded-[2px] bg-[#E5E7EB] dark:bg-[#2A2E37] overflow-hidden flex">
        {total === 0 ? (
          <div className="h-full w-full bg-[#15803D]" title="Clean baseline" />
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
                className={`h-full border-r border-white/50 dark:border-[#16181D] last:border-r-0 cursor-pointer transition-opacity ${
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
                className={`inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? "text-[#0067B8] dark:text-[#3B82F6] font-medium"
                    : "text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-[2px] shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.label}</span>
                <span className="font-mono text-[#111827] dark:text-[#F3F4F6] tabular-nums">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
          {total === 0 ? "All policy checks passing" : `${total} total findings`}
        </span>
      </div>
    </div>
  );
}

export function CodeDiffView({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#111315] overflow-x-auto font-mono text-[11.5px] leading-[1.6] py-1">
      {lines.map((line, idx) => {
        const isAdd = line.startsWith("+") && !line.startsWith("+++");
        const isDel = line.startsWith("-") && !line.startsWith("---");
        const isHunk = line.startsWith("@@") || line.startsWith("---") || line.startsWith("+++");
        const rowBg = isAdd
          ? "bg-[#F0FDF4] dark:bg-[#13261B]"
          : isDel
          ? "bg-[#FEF2F2] dark:bg-[#2A1517]"
          : isHunk
          ? "bg-[#F3F4F6] dark:bg-[#1D2026]"
          : "";
        const color = isAdd
          ? "text-[#15803D] dark:text-[#4ADE80]"
          : isDel
          ? "text-[#B91C1C] dark:text-[#F87171]"
          : isHunk
          ? "text-[#0067B8] dark:text-[#60A5FA]"
          : "text-[#111827] dark:text-[#E5E7EB]";
        return (
          <div key={idx} className={`flex min-w-max ${rowBg}`}>
            <span className="w-8 shrink-0 select-none text-right pr-2 text-[#9CA3AF] border-r border-[#E5E7EB] dark:border-[#2A2E37] tabular-nums">
              {idx + 1}
            </span>
            <span className={`px-3 whitespace-pre ${color}`}>{line || " "}</span>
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
    return <span className="text-[#6B7280] italic">{line}</span>;
  }
  const tokens = line.split(/("[^"]*"|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('"') && tok.endsWith('"')) {
      return (
        <span key={i} className="text-[#15803D] dark:text-[#4ADE80]">
          {tok}
        </span>
      );
    }
    if (REGO_KEYWORDS.has(tok)) {
      return (
        <span key={i} className="text-[#0067B8] dark:text-[#60A5FA] font-medium">
          {tok}
        </span>
      );
    }
    if (tok === "rego" || tok === "v1" || tok === "input" || tok === "object" || tok === "sprintf") {
      return (
        <span key={i} className="text-[#A16207] dark:text-[#FACC15]">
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
    <div className="bg-[#F8F9FA] dark:bg-[#111315] overflow-x-auto font-mono text-[12px] leading-[1.65] py-3 text-[#111827] dark:text-[#E5E7EB]">
      {lines.map((line, idx) => (
        <div key={idx} className="flex min-w-max hover:bg-[#F3F4F6] dark:hover:bg-[#1D2026]">
          <span className="w-10 shrink-0 select-none text-right pr-3 text-[#9CA3AF] tabular-nums">
            {idx + 1}
          </span>
          <span className="pr-5 whitespace-pre">{line ? highlightRegoLine(line) : " "}</span>
        </div>
      ))}
    </div>
  );
}
