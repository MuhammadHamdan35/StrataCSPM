import { useState } from "react";
import type { FindingRecord, ScanSummary, Severity } from "../types";
import { SEVERITY_COLORS } from "./SeverityBadge";

export function SeverityDonutChart({
  critical,
  high,
  medium,
  low,
  activeSeverity,
  onToggleSeverity,
}: {
  critical: number;
  high: number;
  medium: number;
  low: number;
  activeSeverity: Severity | "ALL";
  onToggleSeverity: (sev: Severity | "ALL") => void;
}) {
  const slices: Array<{ key: Severity; label: string; count: number; color: string }> = [
    { key: "CRITICAL", label: "Critical", count: critical, color: SEVERITY_COLORS.CRITICAL.hex },
    { key: "HIGH", label: "High", count: high, color: SEVERITY_COLORS.HIGH.hex },
    { key: "MEDIUM", label: "Medium", count: medium, color: SEVERITY_COLORS.MEDIUM.hex },
    { key: "LOW", label: "Low", count: low, color: SEVERITY_COLORS.LOW.hex },
  ];
  const total = critical + high + medium + low;
  const size = 136;
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={total === 0 ? "#1E8E3E" : "#E9ECEF"}
            strokeWidth={stroke}
          />
          {total > 0 &&
            slices.map((s) => {
              if (s.count === 0) return null;
              const frac = s.count / total;
              const segLen = frac * circumference;
              const dashOffset = -cumulative * circumference;
              cumulative += frac;
              const dimmed = activeSeverity !== "ALL" && activeSeverity !== s.key;
              return (
                <circle
                  key={s.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={activeSeverity === s.key ? stroke + 3 : stroke}
                  strokeDasharray={`${segLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  opacity={dimmed ? 0.25 : 1}
                  className="cursor-pointer transition-opacity duration-150"
                  onClick={() => onToggleSeverity(activeSeverity === s.key ? "ALL" : s.key)}
                />
              );
            })}
        </svg>
        <button
          type="button"
          onClick={() => onToggleSeverity("ALL")}
          className="absolute inset-0 flex flex-col items-center justify-center text-center"
          title="Click to clear severity filter"
        >
          <span className="font-mono text-[22px] font-semibold leading-none text-[#16191F] dark:text-[#EEF2F6] tabular-nums">
            {total}
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.06em] text-[#545B64] dark:text-[#9AA5B4] mt-1">
            {total === 0 ? "CLEAN" : activeSeverity === "ALL" ? "TOTAL" : activeSeverity}
          </span>
        </button>
      </div>

      <div className="flex-1 space-y-1.5 min-w-0">
        {slices.map((s) => {
          const isActive = activeSeverity === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => onToggleSeverity(isActive ? "ALL" : s.key)}
              className={`w-full px-2 py-1 rounded-[2px] flex items-center justify-between text-[11.5px] border transition-colors ${
                isActive
                  ? "border-[#0972D3] bg-[#EFF6FF] dark:bg-[#12243A]"
                  : "border-transparent hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633]"
              }`}
            >
              <span className="flex items-center gap-2 text-[#16191F] dark:text-[#EEF2F6]">
                <span
                  className="w-2.5 h-2.5 rounded-[1px] shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                {s.label}
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#16191F] dark:text-[#EEF2F6]">
                {s.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ServiceRiskBarChart({
  findings,
  activeService,
  onToggleService,
}: {
  findings: FindingRecord[];
  activeService: string;
  onToggleService: (svc: string) => void;
}) {
  const services = ["s3", "iam", "ec2", "kms", "cloudtrail"];
  const rows = services.map((svc) => {
    const items = findings.filter((f) => f.service.toLowerCase() === svc);
    return {
      key: svc,
      label: svc.toUpperCase(),
      critical: items.filter((f) => f.severity === "CRITICAL").length,
      high: items.filter((f) => f.severity === "HIGH").length,
      medium: items.filter((f) => f.severity === "MEDIUM").length,
      low: items.filter((f) => f.severity === "LOW").length,
      total: items.length,
    };
  });
  const maxTotal = Math.max(1, ...rows.map((r) => r.total));

  return (
    <div className="space-y-2">
      {rows.map((r) => {
        const isActive = activeService === r.key;
        const dimmed = activeService !== "ALL" && !isActive;
        return (
          <button
            key={r.key}
            type="button"
            onClick={() => onToggleService(isActive ? "ALL" : r.key)}
            className={`w-full flex items-center gap-2.5 px-1.5 py-1 rounded-[2px] border text-left transition-colors ${
              isActive
                ? "border-[#0972D3] bg-[#EFF6FF] dark:bg-[#12243A]"
                : "border-transparent hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633]"
            } ${dimmed ? "opacity-45" : ""}`}
          >
            <span className="font-mono text-[10.5px] font-semibold w-20 text-[#16191F] dark:text-[#EEF2F6] shrink-0">
              {r.label}
            </span>
            <div className="flex-1 h-3.5 bg-[#E9ECEF] dark:bg-[#263142] rounded-[2px] overflow-hidden flex">
              {r.critical > 0 && (
                <div
                  style={{ width: `${(r.critical / maxTotal) * 100}%`, backgroundColor: "#91243E" }}
                  className="h-full"
                />
              )}
              {r.high > 0 && (
                <div
                  style={{ width: `${(r.high / maxTotal) * 100}%`, backgroundColor: "#DD6B20" }}
                  className="h-full"
                />
              )}
              {r.medium > 0 && (
                <div
                  style={{ width: `${(r.medium / maxTotal) * 100}%`, backgroundColor: "#D4A017" }}
                  className="h-full"
                />
              )}
              {r.low > 0 && (
                <div
                  style={{ width: `${(r.low / maxTotal) * 100}%`, backgroundColor: "#0972D3" }}
                  className="h-full"
                />
              )}
              {r.total === 0 && (
                <div className="h-full w-1.5 bg-[#1E8E3E]" title="Clean" />
              )}
            </div>
            <span className="font-mono text-[11px] font-semibold w-6 text-right tabular-nums text-[#16191F] dark:text-[#EEF2F6]">
              {r.total}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ScanTimelineChart({
  scans,
  activeScanId,
  onSelectScan,
}: {
  scans: ScanSummary[];
  activeScanId: number | null;
  onSelectScan: (scanId: number) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const chronological = [...scans].reverse().slice(-10);

  if (chronological.length === 0) {
    return (
      <div className="h-[136px] flex items-center justify-center border border-dashed border-[#CFD6DE] dark:border-[#2B3647] font-mono text-[11px] text-[#545B64] dark:text-[#9AA5B4]">
        No historical scan runs yet.
      </div>
    );
  }

  const w = 360;
  const h = 136;
  const padL = 32;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxFindings = Math.max(4, ...chronological.map((s) => s.total_findings));

  const points = chronological.map((s, idx) => {
    const x =
      chronological.length === 1
        ? padL + plotW / 2
        : padL + (idx / (chronological.length - 1)) * plotW;
    const y = padT + (1 - Math.max(0, Math.min(100, s.posture_score)) / 100) * plotH;
    const barH = (s.total_findings / maxFindings) * plotH;
    return { x, y, barH, scan: s };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;
  const info = hovered?.scan ?? chronological[chronological.length - 1];

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between font-mono text-[10px] text-[#545B64] dark:text-[#9AA5B4] tabular-nums">
        <span>
          SCAN <strong className="text-[#0972D3] dark:text-[#539BF5]">#{info.id}</strong>
        </span>
        <span>
          SCORE <strong className="text-[#16191F] dark:text-[#EEF2F6]">{info.posture_score.toFixed(0)}%</strong> · FIND{" "}
          <strong className="text-[#16191F] dark:text-[#EEF2F6]">{info.total_findings}</strong>
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-[120px] block overflow-visible"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {[0, 50, 100].map((v) => {
          const y = padT + (1 - v / 100) * plotH;
          return (
            <g key={v}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="currentColor"
                strokeDasharray={v === 0 ? "none" : "2 2"}
                className="text-[#CFD6DE] dark:text-[#2B3647]"
              />
              <text
                x={padL - 5}
                y={y + 3}
                textAnchor="end"
                className="fill-[#545B64] dark:fill-[#9AA5B4] font-mono text-[9px]"
              >
                {v}
              </text>
            </g>
          );
        })}

        {points.map((p) => (
          <rect
            key={`bar-${p.scan.id}`}
            x={p.x - 6}
            y={padT + plotH - p.barH}
            width={12}
            height={p.barH}
            fill={p.scan.id === activeScanId ? "#91243E" : "#CBD5E1"}
            fillOpacity={p.scan.id === activeScanId ? "0.45" : "0.4"}
          />
        ))}

        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="#0972D3" strokeWidth="1.75" />
        )}

        {points.map((p, idx) => {
          const isActive = p.scan.id === activeScanId;
          return (
            <g
              key={p.scan.id}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={() => onSelectScan(p.scan.id)}
            >
              <rect x={p.x - 12} y={padT} width={24} height={plotH} fill="transparent" />
              <rect
                x={p.x - (isActive ? 4 : 3)}
                y={p.y - (isActive ? 4 : 3)}
                width={isActive ? 8 : 6}
                height={isActive ? 8 : 6}
                fill={
                  p.scan.posture_score >= 90
                    ? "#1E8E3E"
                    : p.scan.posture_score >= 60
                    ? "#D4A017"
                    : "#91243E"
                }
                stroke="#FFFFFF"
                strokeWidth="1.25"
              />
              <text
                x={p.x}
                y={h - 6}
                textAnchor="middle"
                className={`font-mono text-[9px] ${
                  isActive
                    ? "fill-[#0972D3] dark:fill-[#539BF5] font-semibold"
                    : "fill-[#545B64] dark:fill-[#9AA5B4]"
                }`}
              >
                #{p.scan.id}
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
    <div className="rounded-[2px] border border-[#2B3647] bg-[#0F141A] overflow-x-auto font-mono text-[11px] leading-[1.55] py-1">
      {lines.map((line, idx) => {
        const isAdd = line.startsWith("+") && !line.startsWith("+++");
        const isDel = line.startsWith("-") && !line.startsWith("---");
        const isHunk = line.startsWith("@@") || line.startsWith("---") || line.startsWith("+++");
        const rowBg = isAdd ? "bg-[#0D2A1A]" : isDel ? "bg-[#31131C]" : isHunk ? "bg-[#1A2433]" : "";
        const color = isAdd
          ? "text-[#4ADE80]"
          : isDel
          ? "text-[#F87171]"
          : isHunk
          ? "text-[#539BF5]"
          : "text-[#CBD5E1]";
        return (
          <div key={idx} className={`flex min-w-max ${rowBg}`}>
            <span className="w-8 shrink-0 select-none text-right pr-2 text-[#4B5563] border-r border-[#243040] tabular-nums">
              {idx + 1}
            </span>
            <span className={`px-2.5 whitespace-pre ${color}`}>{line || " "}</span>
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
    return <span className="text-[#6E7681] italic">{line}</span>;
  }
  const tokens = line.split(/("[^"]*"|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('"') && tok.endsWith('"')) {
      return (
        <span key={i} className="text-[#7EE787]">
          {tok}
        </span>
      );
    }
    if (REGO_KEYWORDS.has(tok)) {
      return (
        <span key={i} className="text-[#539BF5] font-medium">
          {tok}
        </span>
      );
    }
    if (tok === "rego" || tok === "v1" || tok === "input" || tok === "object" || tok === "sprintf") {
      return (
        <span key={i} className="text-[#F2CC60]">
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
    <div className="bg-[#0F141A] overflow-x-auto font-mono text-[11.5px] leading-[1.6] py-2.5 text-[#E6EDF3]">
      {lines.map((line, idx) => (
        <div key={idx} className="flex min-w-max hover:bg-white/[0.04]">
          <span className="w-10 shrink-0 select-none text-right pr-3 text-[#4B5563] tabular-nums">
            {idx + 1}
          </span>
          <span className="pr-4 whitespace-pre">{line ? highlightRegoLine(line) : " "}</span>
        </div>
      ))}
    </div>
  );
}
