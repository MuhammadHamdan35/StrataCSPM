import { useState } from "react";
import type { ScanSummary } from "../types";

export function PostureGauge({
  score,
  hasData,
}: {
  score: number;
  hasData: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, hasData ? score : 0));
  const size = 148;
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const color = !hasData
    ? "#A1A1AA"
    : clamped >= 90
    ? "#18A058"
    : clamped >= 60
    ? "#E5A000"
    : "#E5484D";

  const statusText = !hasData
    ? "NO SCAN"
    : clamped >= 90
    ? "HEALTHY"
    : clamped >= 60
    ? "AT RISK"
    : "CRITICAL";

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-[#E4E4E7] dark:text-[#27272A]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="butt"
          style={{ transition: "stroke-dashoffset 450ms ease, stroke 250ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-sans text-[30px] font-semibold tracking-[-0.03em] leading-none text-[#111111] dark:text-[#FAFAFA] tabular-nums">
          {hasData ? `${clamped.toFixed(0)}%` : "--"}
        </span>
        <span
          className="font-mono text-[9.5px] font-semibold tracking-[0.08em] mt-1.5"
          style={{ color }}
        >
          {statusText}
        </span>
      </div>
    </div>
  );
}

export function SeverityStackedBar({
  critical,
  high,
  medium,
  low,
}: {
  critical: number;
  high: number;
  medium: number;
  low: number;
}) {
  const total = critical + high + medium + low;
  const segments = [
    { key: "CRITICAL", label: "Critical", count: critical, color: "#E5484D" },
    { key: "HIGH", label: "High", count: high, color: "#F76808" },
    { key: "MEDIUM", label: "Medium", count: medium, color: "#E5A000" },
    { key: "LOW", label: "Low", count: low, color: "#71717A" },
  ];

  return (
    <div className="space-y-2.5">
      <div className="h-2 w-full rounded-[3px] bg-[#E4E4E7] dark:bg-[#27272A] overflow-hidden flex">
        {total > 0 &&
          segments.map((seg) => {
            if (seg.count === 0) return null;
            const pct = (seg.count / total) * 100;
            return (
              <div
                key={seg.key}
                style={{ width: `${pct}%`, backgroundColor: seg.color }}
                className="h-full transition-all duration-300"
                title={`${seg.label}: ${seg.count}`}
              />
            );
          })}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {segments.map((seg) => (
          <div key={seg.key} className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-[2px] shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-[11px] text-[#666666] dark:text-[#A1A1AA] truncate">
                {seg.label}
              </span>
            </div>
            <div className="font-mono text-[15px] font-semibold text-[#111111] dark:text-[#FAFAFA] tabular-nums mt-0.5 pl-3.5">
              {seg.count}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PostureTrendChart({
  scans,
  activeScanId,
  onSelectScan,
}: {
  scans: ScanSummary[];
  activeScanId: number | null;
  onSelectScan: (scanId: number) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const chronological = [...scans].reverse().slice(-12);

  if (chronological.length === 0) {
    return (
      <div className="h-[172px] flex items-center justify-center rounded-[8px] border border-dashed border-black/[0.10] dark:border-white/[0.12] text-[12.5px] text-[#666666] dark:text-[#A1A1AA]">
        Run scans to plot live posture score history.
      </div>
    );
  }

  const width = 620;
  const height = 172;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const points = chronological.map((s, idx) => {
    const x =
      chronological.length === 1
        ? padL + plotW / 2
        : padL + (idx / (chronological.length - 1)) * plotW;
    const y = padT + (1 - Math.max(0, Math.min(100, s.posture_score)) / 100) * plotH;
    return { x, y, scan: s };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : "";

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;
  const displayScan = hovered?.scan ?? chronological[chronological.length - 1];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono">
        <span className="text-[#666666] dark:text-[#A1A1AA]">
          {hovered ? "INSPECTING" : "LATEST"}: <span className="text-[#111111] dark:text-[#FAFAFA] font-semibold">#{displayScan.id}</span>
        </span>
        <div className="flex items-center gap-3 tabular-nums text-[#666666] dark:text-[#A1A1AA]">
          <span>
            SCORE <strong className="text-[#111111] dark:text-[#FAFAFA]">{displayScan.posture_score.toFixed(1)}%</strong>
          </span>
          <span>
            FINDINGS <strong className="text-[#111111] dark:text-[#FAFAFA]">{displayScan.total_findings}</strong>
          </span>
          <span>
            DRIFTS <strong className="text-[#111111] dark:text-[#FAFAFA]">{displayScan.drift_count}</strong>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[160px] block overflow-visible"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {[0, 50, 100].map((val) => {
          const y = padT + (1 - val / 100) * plotH;
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="currentColor"
                strokeDasharray={val === 0 ? "none" : "3 3"}
                className="text-black/[0.08] dark:text-white/[0.10]"
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[#666666] dark:fill-[#A1A1AA] font-mono text-[10px]"
              >
                {val}%
              </text>
            </g>
          );
        })}

        {areaPath && (
          <path d={areaPath} fill="#0066FF" fillOpacity="0.08" />
        )}

        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#0066FF"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}

        {points.map((pt, idx) => {
          const isActive = pt.scan.id === activeScanId;
          const isHovered = idx === hoveredIdx;
          const dotColor =
            pt.scan.posture_score >= 90
              ? "#18A058"
              : pt.scan.posture_score >= 60
              ? "#E5A000"
              : "#E5484D";
          return (
            <g
              key={pt.scan.id}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={() => onSelectScan(pt.scan.id)}
            >
              <rect
                x={pt.x - 14}
                y={padT}
                width={28}
                height={plotH}
                fill="transparent"
              />
              {(isActive || isHovered) && (
                <line
                  x1={pt.x}
                  y1={padT}
                  x2={pt.x}
                  y2={padT + plotH}
                  stroke={dotColor}
                  strokeOpacity="0.35"
                  strokeDasharray="2 2"
                />
              )}
              <rect
                x={pt.x - (isHovered || isActive ? 5 : 3.5)}
                y={pt.y - (isHovered || isActive ? 5 : 3.5)}
                width={isHovered || isActive ? 10 : 7}
                height={isHovered || isActive ? 10 : 7}
                rx={2}
                fill={dotColor}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <text
                x={pt.x}
                y={height - 8}
                textAnchor="middle"
                className={`font-mono text-[10px] ${
                  isActive
                    ? "fill-[#0066FF] dark:fill-[#3B82F6] font-semibold"
                    : "fill-[#666666] dark:fill-[#A1A1AA]"
                }`}
              >
                #{pt.scan.id}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function CodeDiffView({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#0D0D10] overflow-x-auto font-mono text-[11.5px] leading-[1.6]">
      {lines.map((line, idx) => {
        const isAdd = line.startsWith("+") && !line.startsWith("+++");
        const isDel = line.startsWith("-") && !line.startsWith("---");
        const isHunk = line.startsWith("@@") || line.startsWith("---") || line.startsWith("+++");
        const rowBg = isAdd
          ? "bg-[#ECFDF3] dark:bg-[#0D2818]"
          : isDel
          ? "bg-[#FEF3F2] dark:bg-[#2A1215]"
          : isHunk
          ? "bg-[#F4F4F5] dark:bg-[#19191E]"
          : "";
        const textColor = isAdd
          ? "text-[#067647] dark:text-[#47CD89]"
          : isDel
          ? "text-[#B42318] dark:text-[#F97066]"
          : isHunk
          ? "text-[#0066FF] dark:text-[#60A5FA]"
          : "text-[#111111] dark:text-[#E4E4E7]";
        return (
          <div key={idx} className={`flex min-w-max ${rowBg}`}>
            <span className="w-9 shrink-0 select-none text-right pr-2.5 text-[#A1A1AA] dark:text-[#52525B] border-r border-black/[0.06] dark:border-white/[0.06] tabular-nums">
              {idx + 1}
            </span>
            <span className={`px-3 whitespace-pre ${textColor}`}>{line || " "}</span>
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
  const trimmed = line.trimStart();
  if (trimmed.startsWith("#")) {
    return <span className="text-[#71717A] dark:text-[#71717A] italic">{line}</span>;
  }

  const tokens = line.split(/("[^"]*"|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('"') && tok.endsWith('"')) {
      return (
        <span key={i} className="text-[#067647] dark:text-[#47CD89]">
          {tok}
        </span>
      );
    }
    if (REGO_KEYWORDS.has(tok)) {
      return (
        <span key={i} className="text-[#0066FF] dark:text-[#60A5FA] font-medium">
          {tok}
        </span>
      );
    }
    if (tok === "rego" || tok === "v1" || tok === "input" || tok === "object" || tok === "sprintf") {
      return (
        <span key={i} className="text-[#B54708] dark:text-[#FDB022]">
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
    <div className="bg-[#FAFAFA] dark:bg-[#0D0D10] overflow-x-auto font-mono text-[12px] leading-[1.65] py-3">
      {lines.map((line, idx) => (
        <div key={idx} className="flex min-w-max hover:bg-black/[0.025] dark:hover:bg-white/[0.03]">
          <span className="w-11 shrink-0 select-none text-right pr-3 text-[#A1A1AA] dark:text-[#52525B] tabular-nums">
            {idx + 1}
          </span>
          <span className="pr-5 whitespace-pre text-[#111111] dark:text-[#E4E4E7]">
            {line ? highlightRegoLine(line) : " "}
          </span>
        </div>
      ))}
    </div>
  );
}
