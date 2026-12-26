import { useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Maximize2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { IamAttackPath } from "../types";
import { ExposureTag, SeverityBadge } from "./SeverityBadge";
import { CodeDiffView } from "./VisualCharts";

interface IamPathsViewProps {
  paths: IamAttackPath[];
}

export function IamPathsView({ paths }: IamPathsViewProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    paths[0]?.nodes[1]?.id ?? paths[0]?.nodes[0]?.id ?? null
  );

  if (paths.length === 0) {
    return (
      <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] p-12 text-center">
        <div className="text-[14px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
          No IAM privilege escalation paths detected
        </div>
        <p className="text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF] mt-1 max-w-md mx-auto">
          NetworkX traversal confirmed no reachable chain from non-admin IAM principals to full account admin (*:*). Run Simulate Drift and Run Scan to inspect escalation paths.
        </p>
      </div>
    );
  }

  const path = paths[Math.min(activeIdx, paths.length - 1)];
  const nodeW = 212;
  const nodeH = 68;
  const gapX = 116;
  const padX = 44;
  const padY = 56;
  const count = Math.max(path.nodes.length, 1);
  const svgW = Math.max(720, padX * 2 + count * nodeW + (count - 1) * gapX);
  const svgH = nodeH + padY * 2;
  const nodeY = padY;

  const positioned = path.nodes.map((node, idx) => ({
    ...node,
    x: padX + idx * (nodeW + gapX),
    y: nodeY,
  }));
  const posById = new Map(positioned.map((n) => [n.id, n]));
  const selectedNode =
    positioned.find((n) => n.id === selectedNodeId) ?? positioned[1] ?? positioned[0];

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
    <div className="space-y-4">
      {paths.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {paths.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setActiveIdx(idx);
                setSelectedNodeId(p.nodes[1]?.id ?? p.nodes[0]?.id ?? null);
              }}
              className={`px-3 py-1.5 rounded-[6px] border font-mono text-[11.5px] transition-colors ${
                idx === activeIdx
                  ? "border-[#0067B8] dark:border-[#3B82F6] bg-[#F8F9FA] dark:bg-[#1D2026] text-[#111827] dark:text-[#F3F4F6] font-medium"
                  : "border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] text-[#6B7280] dark:text-[#9CA3AF]"
              }`}
            >
              Path #{idx + 1} · {p.steps.length} steps
            </button>
          ))}
        </div>
      )}

      <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2A2E37] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <SeverityBadge severity={path.severity} />
            <ExposureTag ruleId="iam_priv_escalation_passrole" />
            <span className="text-[13px] font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
              {path.title}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, +(z - 0.15).toFixed(2)))}
              className="h-7 w-7 flex items-center justify-center rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
              title="Zoom Out"
            >
              <ZoomOut size={13} strokeWidth={1.5} />
            </button>
            <span className="px-1.5 tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.15).toFixed(2)))}
              className="h-7 w-7 flex items-center justify-center rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
              title="Zoom In"
            >
              <ZoomIn size={13} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="h-7 w-7 flex items-center justify-center rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
              title="Reset Zoom"
            >
              <Maximize2 size={12} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Calm Minimal Graph Surface */}
        <div className="bg-[#FAFAFA] dark:bg-[#13151A] border-b border-[#E5E7EB] dark:border-[#2A2E37] overflow-auto">
          <div style={{ width: `${svgW * zoom}px`, height: `${svgH * zoom}px`, minWidth: "100%" }}>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full block">
              <defs>
                <marker
                  id="iam-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#6B7280" />
                </marker>
              </defs>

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
                  edge.permission.length > 20 ? edge.permission.slice(0, 19) + "…" : edge.permission;
                const pillW = Math.max(96, label.length * 6.2 + 14);
                return (
                  <g key={idx}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#9CA3AF"
                      strokeWidth="1.25"
                      markerEnd="url(#iam-arrow)"
                    />
                    <rect
                      x={midX - pillW / 2}
                      y={y1 - 24}
                      width={pillW}
                      height={18}
                      rx={3}
                      className="fill-[#FFFFFF] dark:fill-[#1D2026] stroke-[#E5E7EB] dark:stroke-[#2A2E37]"
                      strokeWidth="1"
                    />
                    <text
                      x={midX}
                      y={y1 - 12}
                      textAnchor="middle"
                      className="fill-[#374151] dark:fill-[#D1D5DB] font-mono text-[9.5px]"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}

              {positioned.map((node, idx) => {
                const isSelected = node.id === selectedNode?.id;
                const isAdmin = node.kind === "privilege" || node.kind === "admin_role";
                const isPivot = !isAdmin && idx === 1;
                const roleLabel = isAdmin
                  ? "ADMIN TARGET"
                  : isPivot
                  ? "PIVOT ROLE"
                  : node.kind === "user"
                  ? "PRINCIPAL"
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
                      rx={6}
                      className={`fill-[#FFFFFF] dark:fill-[#16181D] ${
                        isSelected
                          ? "stroke-[#0067B8] dark:stroke-[#3B82F6]"
                          : "stroke-[#D1D5DB] dark:stroke-[#2A2E37]"
                      }`}
                      strokeWidth={isSelected ? "1.5" : "1"}
                    />
                    <rect
                      x={0}
                      y={0}
                      width={3}
                      height={nodeH}
                      rx={1}
                      fill={isAdmin ? "#B91C1C" : isPivot ? "#C2410C" : "#6B7280"}
                    />
                    <text
                      x={14}
                      y={21}
                      className="fill-[#6B7280] dark:fill-[#9CA3AF] font-mono text-[9px] font-medium tracking-[0.05em]"
                    >
                      {roleLabel}
                    </text>
                    <text
                      x={14}
                      y={38}
                      className="fill-[#111827] dark:fill-[#F3F4F6] font-mono text-[11px] font-semibold"
                    >
                      {node.label.length > 26 ? node.label.slice(0, 25) + "…" : node.label}
                    </text>
                    <text
                      x={14}
                      y={55}
                      className="fill-[#6B7280] dark:fill-[#9CA3AF] font-mono text-[9.5px]"
                    >
                      {node.id.length > 29 ? node.id.slice(0, 28) + "…" : node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Detail & Remediation Panel */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            {selectedNode && (
              <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] p-3.5 text-[12px] space-y-1.5">
                <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
                  Selected Node
                </div>
                <div className="font-mono font-semibold text-[#111827] dark:text-[#F3F4F6]">
                  {selectedNode.label}
                </div>
                <div className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] break-all">
                  {selectedNode.id}
                </div>
                <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#2A2E37] font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                  Inbound: {inbound.length} · Outbound: {outbound.length}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
                Escalation Chain
              </div>
              {path.steps.map((s, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center gap-1.5 px-3 py-2 border border-[#E5E7EB] dark:border-[#2A2E37] rounded-[6px] bg-[#FFFFFF] dark:bg-[#16181D] font-mono text-[11px]"
                >
                  <span className="text-[#6B7280] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[#111827] dark:text-[#F3F4F6]">{s.principal}</span>
                  <ArrowRight size={11} className="text-[#6B7280]" />
                  <span className="text-[#B91C1C] dark:text-[#F87171]">{s.permission}</span>
                  <ArrowRight size={11} className="text-[#6B7280]" />
                  <span className="text-[#111827] dark:text-[#F3F4F6]">{s.target}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
                  Terraform HCL Remediation
                </span>
                <button
                  type="button"
                  onClick={() => void copyText("hcl", path.remediation_hcl)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
                >
                  {copiedKey === "hcl" ? <Check size={12} /> : <Copy size={12} strokeWidth={1.5} />}
                  {copiedKey === "hcl" ? "Copied" : "Copy HCL"}
                </button>
              </div>
              <CodeDiffView content={path.remediation_hcl} />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF]">
                  AWS CLI Mitigation
                </span>
                <button
                  type="button"
                  onClick={() => void copyText("cli", path.remediation_cli)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[4px] border border-[#E5E7EB] dark:border-[#2A2E37] text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
                >
                  {copiedKey === "cli" ? <Check size={12} /> : <Copy size={12} strokeWidth={1.5} />}
                  {copiedKey === "cli" ? "Copied" : "Copy CLI"}
                </button>
              </div>
              <pre className="p-3 rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#111315] font-mono text-[11.5px] whitespace-pre-wrap break-all text-[#111827] dark:text-[#E5E7EB]">
                {path.remediation_cli}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
