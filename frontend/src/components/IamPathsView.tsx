import { useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Crown,
  KeyRound,
  Maximize2,
  ShieldCheck,
  Target,
  User,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { IamAttackPath } from "../types";
import { SeverityBadge } from "./SeverityBadge";
import { CodeDiffView } from "./VisualCharts";

interface IamPathsViewProps {
  paths: IamAttackPath[];
}

export function IamPathsView({ paths }: IamPathsViewProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [highlightChoke, setHighlightChoke] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    paths[0]?.nodes[1]?.id ?? paths[0]?.nodes[0]?.id ?? null
  );

  if (paths.length === 0) {
    return (
      <div className="panel-box p-12 text-center">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] bg-[#ECFDF3] dark:bg-[#0D2818] text-[#1E8E3E] mb-3">
          <ShieldCheck size={20} strokeWidth={1.6} />
        </div>
        <div className="text-[14px] font-semibold text-[#16191F] dark:text-[#EEF2F6]">
          No IAM Privilege Escalation Paths Detected
        </div>
        <p className="text-[12px] text-[#545B64] dark:text-[#9AA5B4] mt-1 max-w-md mx-auto">
          NetworkX directed graph traversal verified no reachable path from non-admin principals to full admin (*:*). Click Simulate Drift then Run Full Scan to generate live attack paths.
        </p>
      </div>
    );
  }

  const path = paths[Math.min(activeIdx, paths.length - 1)];

  const nodeW = 216;
  const nodeH = 74;
  const gapX = 112;
  const padX = 44;
  const padY = 58;
  const count = Math.max(path.nodes.length, 1);
  const svgW = Math.max(740, padX * 2 + count * nodeW + (count - 1) * gapX);
  const svgH = nodeH + padY * 2;
  const nodeY = padY;

  const positioned = path.nodes.map((node, idx) => ({
    ...node,
    x: padX + idx * (nodeW + gapX),
    y: nodeY,
  }));
  const posById = new Map(positioned.map((n) => [n.id, n]));
  const selectedNode = positioned.find((n) => n.id === selectedNodeId) ?? positioned[1] ?? positioned[0];

  const inbound = selectedNode ? path.edges.filter((e) => e.target === selectedNode.id) : [];
  const outbound = selectedNode ? path.edges.filter((e) => e.source === selectedNode.id) : [];

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Path selector tabs */}
      {paths.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {paths.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setActiveIdx(idx);
                setSelectedNodeId(p.nodes[1]?.id ?? p.nodes[0]?.id ?? null);
              }}
              className={`px-3 py-1.5 rounded-[2px] border font-mono text-[11px] transition-colors ${
                idx === activeIdx
                  ? "border-[#0972D3] bg-[#EFF6FF] dark:bg-[#12243A] text-[#0972D3] dark:text-[#539BF5] font-semibold"
                  : "border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] text-[#545B64] dark:text-[#9AA5B4]"
              }`}
            >
              Path #{idx + 1} · {p.steps.length} hops
            </button>
          ))}
        </div>
      )}

      <div className="panel-box overflow-hidden">
        {/* Graph Toolbar */}
        <div className="panel-header px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <SeverityBadge severity={path.severity} />
            <span className="text-[12.5px] font-semibold text-[#16191F] dark:text-[#EEF2F6] truncate">
              {path.title}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10.5px]">
            <button
              type="button"
              onClick={() => setHighlightChoke((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-[2px] border ${
                highlightChoke
                  ? "border-[#91243E] bg-[#FDF2F4] dark:bg-[#31131C] text-[#91243E] dark:text-[#F87171]"
                  : "border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28] text-[#545B64]"
              }`}
            >
              <Target size={11} />
              Choke Point
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
              className="h-6 w-6 flex items-center justify-center rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28]"
              title="Zoom Out"
            >
              <ZoomOut size={12} />
            </button>
            <span className="px-1.5 tabular-nums text-[#545B64] dark:text-[#9AA5B4]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
              className="h-6 w-6 flex items-center justify-center rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28]"
              title="Zoom In"
            >
              <ZoomIn size={12} />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="h-6 w-6 flex items-center justify-center rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#171E28]"
              title="Reset Zoom"
            >
              <Maximize2 size={11} />
            </button>
          </div>
        </div>

        {/* Zoomable Graph Canvas */}
        <div className="bg-[#0F141A] border-b border-[#2B3647] overflow-auto">
          <div style={{ width: `${svgW * zoom}px`, height: `${svgH * zoom}px`, minWidth: "100%" }}>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full block">
              <defs>
                <pattern id="enggrid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1E2733" strokeWidth="1" />
                </pattern>
                <marker
                  id="redarrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#F87171" />
                </marker>
              </defs>
              <rect width={svgW} height={svgH} fill="url(#enggrid)" />

              {path.edges.map((edge, idx) => {
                const src = posById.get(edge.source);
                const tgt = posById.get(edge.target);
                if (!src || !tgt) return null;
                const x1 = src.x + nodeW;
                const y1 = src.y + nodeH / 2;
                const x2 = tgt.x - 4;
                const y2 = tgt.y + nodeH / 2;
                const midX = (x1 + x2) / 2;
                const label =
                  edge.permission.length > 18 ? edge.permission.slice(0, 17) + "…" : edge.permission;
                const pillW = Math.max(92, label.length * 6.4 + 14);
                return (
                  <g key={idx}>
                    <path
                      d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke="#F87171"
                      strokeWidth="1.75"
                      markerEnd="url(#redarrow)"
                    />
                    <rect
                      x={midX - pillW / 2}
                      y={y1 - 26}
                      width={pillW}
                      height={19}
                      rx={2}
                      fill="#31131C"
                      stroke="#F87171"
                      strokeWidth="1"
                    />
                    <text
                      x={midX}
                      y={y1 - 13}
                      textAnchor="middle"
                      className="fill-[#FCA5A5] font-mono text-[9.5px] font-semibold"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}

              {positioned.map((node, idx) => {
                const isSelected = node.id === selectedNode?.id;
                const isAdmin = node.kind === "privilege" || node.kind === "admin_role";
                const isChoke = !isAdmin && idx === 1;
                const stroke = isSelected
                  ? "#539BF5"
                  : highlightChoke && isChoke
                  ? "#DD6B20"
                  : isAdmin
                  ? "#C92A2A"
                  : "#3B4758";
                const IconComp = isAdmin ? Crown : node.kind === "user" ? User : KeyRound;
                const iconCol = isAdmin ? "#F87171" : isChoke ? "#FDBA74" : "#539BF5";
                const kindLabel = isAdmin
                  ? "ADMIN TARGET"
                  : isChoke && highlightChoke
                  ? "CHOKE POINT"
                  : node.kind === "user"
                  ? "ENTRY USER"
                  : "IAM ROLE";

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer"
                    onClick={() => setSelectedNodeId(node.id)}
                  >
                    <rect
                      width={nodeW}
                      height={nodeH}
                      rx={3}
                      fill="#171E28"
                      stroke={stroke}
                      strokeWidth={isSelected || (highlightChoke && isChoke) ? "2" : "1.25"}
                    />
                    <rect x={10} y={12} width={26} height={26} rx={2} fill="#212B3A" />
                    <foreignObject x={16} y={18} width={14} height={14}>
                      <IconComp size={14} strokeWidth={1.75} style={{ color: iconCol }} />
                    </foreignObject>
                    <text x={44} y={22} className="fill-[#9AA5B4] font-mono text-[9px] font-semibold">
                      {kindLabel}
                    </text>
                    <text x={44} y={38} className="fill-[#EEF2F6] font-mono text-[11px] font-semibold">
                      {node.label.length > 22 ? node.label.slice(0, 21) + "…" : node.label}
                    </text>
                    <text x={10} y={60} className="fill-[#6E7681] font-mono text-[9.5px]">
                      {node.id.length > 32 ? node.id.slice(0, 31) + "…" : node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Bottom Details Grid */}
        <div className="p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div className="lg:col-span-5 space-y-3">
            {selectedNode && (
              <div className="border border-[#CFD6DE] dark:border-[#2B3647] rounded-[2px] bg-[#F8FAFC] dark:bg-[#131922] p-3 text-[11.5px] space-y-1.5">
                <div className="font-mono text-[10px] font-semibold uppercase text-[#0972D3] dark:text-[#539BF5]">
                  Selected Node Inspector
                </div>
                <div className="font-mono font-semibold text-[#16191F] dark:text-[#EEF2F6]">
                  {selectedNode.label}
                </div>
                <div className="font-mono text-[10.5px] text-[#545B64] dark:text-[#9AA5B4] break-all">
                  {selectedNode.id}
                </div>
                <div className="pt-1.5 border-t border-[#CFD6DE] dark:border-[#2B3647] font-mono text-[10.5px] text-[#545B64] dark:text-[#9AA5B4]">
                  Inbound: {inbound.length} · Outbound: {outbound.length}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="font-mono text-[10px] font-semibold uppercase text-[#545B64] dark:text-[#9AA5B4]">
                Step-by-Step Chain
              </div>
              {path.steps.map((s, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 border border-[#CFD6DE] dark:border-[#2B3647] rounded-[2px] bg-[#F4F6F8] dark:bg-[#131922] font-mono text-[10.5px]"
                >
                  <span className="text-[#545B64] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[#16191F] dark:text-[#EEF2F6]">{s.principal}</span>
                  <ArrowRight size={11} className="text-[#545B64]" />
                  <span className="text-[#91243E] dark:text-[#F87171] font-semibold">{s.permission}</span>
                  <ArrowRight size={11} className="text-[#545B64]" />
                  <span className="text-[#16191F] dark:text-[#EEF2F6]">{s.target}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase text-[#545B64] dark:text-[#9AA5B4]">
                  Terraform Remediation Diff
                </span>
                <button
                  type="button"
                  onClick={() => void copyText("hcl", path.remediation_hcl)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-mono border border-[#CFD6DE] dark:border-[#2B3647] rounded-[2px]"
                >
                  {copiedKey === "hcl" ? <Check size={11} className="text-[#1E8E3E]" /> : <Copy size={11} />}
                  {copiedKey === "hcl" ? "Copied" : "Copy"}
                </button>
              </div>
              <CodeDiffView content={path.remediation_hcl} />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase text-[#545B64] dark:text-[#9AA5B4]">
                  AWS CLI Mitigation
                </span>
                <button
                  type="button"
                  onClick={() => void copyText("cli", path.remediation_cli)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-mono border border-[#CFD6DE] dark:border-[#2B3647] rounded-[2px]"
                >
                  {copiedKey === "cli" ? <Check size={11} className="text-[#1E8E3E]" /> : <Copy size={11} />}
                  {copiedKey === "cli" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="p-2.5 rounded-[2px] border border-[#2B3647] bg-[#0F141A] font-mono text-[11px] whitespace-pre-wrap break-all text-[#E6EDF3]">
                {path.remediation_cli}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
