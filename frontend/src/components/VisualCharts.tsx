import { useState } from "react";
import type { ScanSummary } from "../types";

export function PostureGauge({
  score,
  hasData,
  darkSurface = false,
}: {
  score: number;
  hasData: boolean;
  darkSurface?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, hasData ? score : 0));
  const size = 148;
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const color = !hasData
    ? "#64748B"
    : clamped >= 90
    ? "#14B8A6"
    : clamped >= 60
    ? "#FBBF24"
    : "#F87171";

  const statusText = !hasData
    ? "NO SCAN"
    : clamped >= 90
    ? "HARDENED"
    : clamped >= 60
    ? "DEGRADED"
    : "CRITICAL";

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={darkSurface ? "#263042" : "#D6D0C4"}
          strokeWidth={stroke}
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
        <span
          className={`font-sans text-[30px] font-semibold tracking-[-0.03em] leading-none tabular-nums ${
            darkSurface ? "text-[#F8FAFC]" : "text-[#1A1D24] dark:text-[#F1F5F9]"
          }`}
        >
          {hasData ? `${clamped.toFixed(0)}%` : "--"}
        </span>
        <span
          className="font-mono text-[9.5px] font-semibold tracking-[0.09em] mt-1.5"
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
  darkSurface = false,
}: {
  critical: number;
  high: number;
  medium: number;
  low: number;
  darkSurface?: boolean;
}) {
  const total = critical + high + medium + low;
  const segments = [
    { key: "CRITICAL", label: "Critical", count: critical, color: darkSurface ? "#F87171" : "#DC2626" },
    { key: "HIGH", label: "High", count: high, color: darkSurface ? "#FB923C" : "#EA580C" },
    { key: "MEDIUM", label: "Medium", count: medium, color: darkSurface ? "#FBBF24" : "#D97706" },
    { key: "LOW", label: "Low", count: low, color: "#64748B" },
  ];

  return (
    <div className="space-y-2.5">
      <div
        className={`h-2 w-full rounded-[2px] overflow-hidden flex ${
          darkSurface ? "bg-[#263042]" : "bg-[#DDD7CB] dark:bg-[#22304A]"
        }`}
      >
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
      <div className="grid grid-cols-4 gap-3">
        {segments.map((seg) => (
          <div key={seg.key} className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-[1px] shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.04em] truncate ${
                  darkSurface ? "text-[#94A3B8]" : "text-[#57534E] dark:text-[#94A3B8]"
                }`}
              >
                {seg.label}
              </span>
            </div>
            <div
              className={`font-mono text-[16px] font-semibold tabular-nums mt-0.5 pl-3.5 ${
                darkSurface ? "text-[#F8FAFC]" : "text-[#1A1D24] dark:text-[#F1F5F9]"
              }`}
            >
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
  darkSurface = false,
}: {
  scans: ScanSummary[];
  activeScanId: number | null;
  onSelectScan: (scanId: number) => void;
  darkSurface?: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const chronological = [...scans].reverse().slice(-12);

  if (chronological.length === 0) {
    return (
      <div
        className={`h-[156px] flex items-center justify-center rounded-[6px] border border-dashed text-[12px] font-mono ${
          darkSurface
            ? "border-[#263042] text-[#94A3B8]"
            : "border-[#C8C2B6] dark:border-[#22304A] text-[#57534E] dark:text-[#94A3B8]"
        }`}
      >
        Execute a scan to plot posture score trajectory.
      </div>
    );
  }

  const width = 540;
  const height = 152;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 24;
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
    <div className="space-y-1.5">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono ${
          darkSurface ? "text-[#94A3B8]" : "text-[#57534E] dark:text-[#94A3B8]"
        }`}
      >
        <span>
          {hovered ? "POINT" : "LATEST"}:{" "}
          <strong className={darkSurface ? "text-[#14B8A6]" : "text-[#0F766E] dark:text-[#14B8A6]"}>
            #{displayScan.id}
          </strong>
        </span>
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            SCORE{" "}
            <strong className={darkSurface ? "text-[#F8FAFC]" : "text-[#1A1D24] dark:text-[#F1F5F9]"}>
              {displayScan.posture_score.toFixed(1)}%
            </strong>
          </span>
          <span>
            DRIFT{" "}
            <strong className={darkSurface ? "text-[#F8FAFC]" : "text-[#1A1D24] dark:text-[#F1F5F9]"}>
              {displayScan.drift_count}
            </strong>
          </span>
          <span>
            FIND{" "}
            <strong className={darkSurface ? "text-[#F8FAFC]" : "text-[#1A1D24] dark:text-[#F1F5F9]"}>
              {displayScan.total_findings}
            </strong>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[146px] block overflow-visible"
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
                stroke={darkSurface ? "#263042" : "#D6D0C4"}
                strokeDasharray={val === 0 ? "none" : "3 3"}
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className={`${darkSurface ? "fill-[#64748B]" : "fill-[#57534E]"} font-mono text-[9.5px]`}
              >
                {val}%
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="#14B8A6" fillOpacity="0.14" />}

        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#14B8A6"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}

        {points.map((pt, idx) => {
          const isActive = pt.scan.id === activeScanId;
          const isHovered = idx === hoveredIdx;
          const ptColor =
            pt.scan.posture_score >= 90
              ? "#14B8A6"
              : pt.scan.posture_score >= 60
              ? "#FBBF24"
              : "#F87171";
          return (
            <g
              key={pt.scan.id}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={() => onSelectScan(pt.scan.id)}
            >
              <rect x={pt.x - 14} y={padT} width={28} height={plotH} fill="transparent" />
              {(isActive || isHovered) && (
                <line
                  x1={pt.x}
                  y1={padT}
                  x2={pt.x}
                  y2={padT + plotH}
                  stroke={ptColor}
                  strokeOpacity="0.45"
                  strokeDasharray="2 2"
                />
              )}
              <rect
                x={pt.x - (isHovered || isActive ? 5 : 3.5)}
                y={pt.y - (isHovered || isActive ? 5 : 3.5)}
                width={isHovered || isActive ? 10 : 7}
                height={isHovered || isActive ? 10 : 7}
                rx={1}
                fill={ptColor}
                stroke={darkSurface ? "#131822" : "#F7F5F0"}
                strokeWidth="1.5"
              />
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                className={`font-mono text-[9.5px] ${
                  isActive
                    ? "fill-[#14B8A6] font-semibold"
                    : darkSurface
                    ? "fill-[#64748B]"
                    : "fill-[#57534E]"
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
    <div className="obsidian-well overflow-x-auto font-mono text-[11.5px] leading-[1.6] py-1">
      {lines.map((line, idx) => {
        const isAdd = line.startsWith("+") && !line.startsWith("+++");
        const isDel = line.startsWith("-") && !line.startsWith("---");
        const isHunk = line.startsWith("@@") || line.startsWith("---") || line.startsWith("+++");
        const rowBg = isAdd
          ? "bg-[#0D2E22]"
          : isDel
          ? "bg-[#31151B]"
          : isHunk
          ? "bg-[#1A2233]"
          : "";
        const textColor = isAdd
          ? "text-[#34D399]"
          : isDel
          ? "text-[#F87171]"
          : isHunk
          ? "text-[#14B8A6]"
          : "text-[#E2E8F0]";
        return (
          <div key={idx} className={`flex min-w-max ${rowBg}`}>
            <span className="w-9 shrink-0 select-none text-right pr-2.5 text-[#475569] border-r border-[#263042] tabular-nums">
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
    return <span className="text-[#64748B] italic">{line}</span>;
  }

  const tokens = line.split(/("[^"]*"|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('"') && tok.endsWith('"')) {
      return (
        <span key={i} className="text-[#34D399]">
          {tok}
        </span>
      );
    }
    if (REGO_KEYWORDS.has(tok)) {
      return (
        <span key={i} className="text-[#14B8A6] font-medium">
          {tok}
        </span>
      );
    }
    if (tok === "rego" || tok === "v1" || tok === "input" || tok === "object" || tok === "sprintf") {
      return (
        <span key={i} className="text-[#FBBF24]">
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
    <div className="bg-[#131822] dark:bg-[#080C15] overflow-x-auto font-mono text-[12px] leading-[1.65] py-3 text-[#E2E8F0]">
      {lines.map((line, idx) => (
        <div key={idx} className="flex min-w-max hover:bg-white/[0.04]">
          <span className="w-11 shrink-0 select-none text-right pr-3 text-[#475569] tabular-nums">
            {idx + 1}
          </span>
          <span className="pr-5 whitespace-pre">
            {line ? highlightRegoLine(line) : " "}
          </span>
        </div>
      ))}
    </div>
  );
}
