import { useState } from "react";
import { ArrowRight, Check, Copy, Crown, KeyRound, ShieldAlert, User } from "lucide-react";
import type { IamAttackPath } from "../types";
import { SeverityBadge } from "./SeverityBadge";
import { CodeDiffView } from "./VisualCharts";

interface IamPathsViewProps {
  paths: IamAttackPath[];
}

function AttackPathGraphCard({ path }: { path: IamAttackPath }) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    path.nodes[1]?.id ?? path.nodes[0]?.id ?? null
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const nodeW = 212;
  const nodeH = 74;
  const gapX = 112;
  const padX = 48;
  const padY = 58;
  const count = Math.max(path.nodes.length, 1);
  const svgW = Math.max(760, padX * 2 + count * nodeW + (count - 1) * gapX);
  const svgH = nodeH + padY * 2;
  const nodeY = padY;

  const positioned = path.nodes.map((node, idx) => ({
    ...node,
    x: padX + idx * (nodeW + gapX),
    y: nodeY,
  }));

  const posById = new Map(positioned.map((n) => [n.id, n]));
  const selectedNode = positioned.find((n) => n.id === selectedNodeId) ?? null;

  const incomingEdges = selectedNode
    ? path.edges.filter((e) => e.target === selectedNode.id)
    : [];
  const outgoingEdges = selectedNode
    ? path.edges.filter((e) => e.source === selectedNode.id)
    : [];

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
    <div className="surface-card overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <SeverityBadge severity={path.severity} />
          <span className="text-[13.5px] font-semibold text-[#111111] dark:text-[#FAFAFA] truncate">
            {path.title}
          </span>
        </div>
        <div className="font-mono text-[11px] text-[#666666] dark:text-[#A1A1AA] whitespace-nowrap">
          {path.cis_control} · {path.nist_control}
        </div>
      </div>

      {/* Wiz-style interactive SVG Attack-Path Graph on dot-grid canvas */}
      <div className="bg-[#FAFAFA] dark:bg-[#0D0D10] border-b border-black/[0.06] dark:border-white/[0.08] overflow-x-auto">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[700px] h-[200px] block">
          <defs>
            <pattern
              id={`dotgrid-${path.id}`}
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <rect
                x="9"
                y="9"
                width="1.5"
                height="1.5"
                className="fill-black/[0.11] dark:fill-white/[0.10]"
              />
            </pattern>
            <marker
              id={`arrow-${path.id}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#E5484D" />
            </marker>
          </defs>

          <rect width={svgW} height={svgH} fill={`url(#dotgrid-${path.id})`} />

          {/* Directed Edges */}
          {path.edges.map((edge, idx) => {
            const src = posById.get(edge.source);
            const tgt = posById.get(edge.target);
            if (!src || !tgt) return null;
            const x1 = src.x + nodeW;
            const y1 = src.y + nodeH / 2;
            const x2 = tgt.x - 4;
            const y2 = tgt.y + nodeH / 2;
            const midX = (x1 + x2) / 2;
            const midY = y1;
            const label = edge.permission.length > 18 ? edge.permission.slice(0, 17) + "…" : edge.permission;
            const pillW = Math.max(92, label.length * 6.4 + 14);
            return (
              <g key={idx}>
                <path
                  d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke="#E5484D"
                  strokeWidth="1.75"
                  markerEnd={`url(#arrow-${path.id})`}
                />
                <rect
                  x={midX - pillW / 2}
                  y={midY - 26}
                  width={pillW}
                  height={19}
                  rx={4}
                  className="fill-[#FEF3F2] dark:fill-[#2A1215] stroke-[#FDA29B] dark:stroke-[#912018]"
                  strokeWidth="1"
                />
                <text
                  x={midX}
                  y={midY - 13}
                  textAnchor="middle"
                  className="fill-[#B42318] dark:fill-[#F97066] font-mono text-[9.5px] font-semibold"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Graph Nodes */}
          {positioned.map((node, idx) => {
            const isSelected = node.id === selectedNodeId;
            const isAdmin = node.kind === "privilege" || node.kind === "admin_role";
            const isChokePoint = !isAdmin && idx === 1;
            const strokeClass = isSelected
              ? "stroke-[#0066FF] dark:stroke-[#3B82F6]"
              : isAdmin || isChokePoint
              ? "stroke-[#E5484D]/70 dark:stroke-[#F97066]/70"
              : "stroke-black/[0.12] dark:stroke-white/[0.14]";
            const kindLabel = isAdmin
              ? "CROWN JEWEL"
              : node.kind === "user"
              ? "ENTRY PRINCIPAL"
              : isChokePoint
              ? "CHOKE POINT ROLE"
              : "IAM ROLE";

            const IconComponent = isAdmin ? Crown : node.kind === "user" ? User : KeyRound;
            const iconColor = isAdmin ? "#E5484D" : isChokePoint ? "#F76808" : "#0066FF";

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
                  rx={8}
                  className={`fill-[#FFFFFF] dark:fill-[#141417] ${strokeClass}`}
                  strokeWidth={isSelected ? "2" : "1.25"}
                />
                <rect
                  x={12}
                  y={14}
                  width={26}
                  height={26}
                  rx={6}
                  className="fill-[#F4F4F5] dark:fill-[#1C1C21]"
                />
                <foreignObject x={18} y={20} width={14} height={14}>
                  <IconComponent size={14} strokeWidth={1.75} style={{ color: iconColor }} />
                </foreignObject>
                <text
                  x={46}
                  y={24}
                  className="fill-[#71717A] font-mono text-[9px] font-semibold tracking-[0.06em]"
                >
                  {kindLabel}
                </text>
                <text
                  x={46}
                  y={40}
                  className="fill-[#111111] dark:fill-[#FAFAFA] font-mono text-[11px] font-semibold"
                >
                  {node.label.length > 22 ? node.label.slice(0, 21) + "…" : node.label}
                </text>
                <text
                  x={12}
                  y={61}
                  className="fill-[#71717A] font-mono text-[9.5px]"
                >
                  {node.id.length > 32 ? node.id.slice(0, 31) + "…" : node.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector Strip + Summary */}
      <div className="p-5 space-y-5">
        {selectedNode && (
          <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#0F0F11] p-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 text-[12px]">
            <div>
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                Selected Node
              </div>
              <div className="font-mono font-semibold text-[#111111] dark:text-[#FAFAFA] mt-1">
                {selectedNode.label}
              </div>
              <div className="font-mono text-[10.5px] text-[#666666] dark:text-[#A1A1AA] break-all mt-0.5">
                {selectedNode.id}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                Blast Radius
              </div>
              <div className="text-[#111111] dark:text-[#FAFAFA] mt-1">{path.blast_radius}</div>
            </div>
            <div>
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                Graph Edges
              </div>
              <div className="font-mono text-[11px] text-[#666666] dark:text-[#A1A1AA] mt-1 space-y-0.5">
                <div>Inbound: {incomingEdges.length} · Outbound: {outgoingEdges.length}</div>
                {outgoingEdges[0] && (
                  <div className="text-[#B42318] dark:text-[#F97066] truncate">
                    grants {outgoingEdges[0].permission}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step-by-step chain */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.06em] text-[#666666] dark:text-[#A1A1AA]">
            Escalation Sequence
          </div>
          {path.steps.map((step, idx) => (
            <div
              key={idx}
              className="flex flex-wrap items-center gap-2 rounded-[8px] border border-black/[0.06] dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#0F0F11] px-3 py-2 font-mono text-[11.5px]"
            >
              <span className="text-[10.5px] text-[#71717A] tabular-nums w-5">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="px-2 py-0.5 rounded-[5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#1C1C21] text-[#111111] dark:text-[#FAFAFA]">
                {step.principal}
              </span>
              <ArrowRight size={12} strokeWidth={1.6} className="text-[#71717A]" />
              <span className="px-2 py-0.5 rounded-[5px] border border-[#FDA29B] dark:border-[#912018] bg-[#FEF3F2] dark:bg-[#2A1215] text-[#B42318] dark:text-[#F97066]">
                {step.permission}
              </span>
              <ArrowRight size={12} strokeWidth={1.6} className="text-[#71717A]" />
              <span className="px-2 py-0.5 rounded-[5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#1C1C21] text-[#111111] dark:text-[#FAFAFA]">
                {step.target}
              </span>
              <span className="text-[11.5px] font-sans text-[#666666] dark:text-[#A1A1AA] ml-auto">
                {step.detail}
              </span>
            </div>
          ))}
        </div>

        {/* Remediation HCL & CLI */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.05em] text-[#666666] dark:text-[#A1A1AA]">
                Terraform Patch Diff
              </span>
              <button
                type="button"
                onClick={() => void copyText("hcl", path.remediation_hcl)}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-[5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F4F4F5] dark:bg-[#1C1C21] text-[#111111] dark:text-[#FAFAFA] hover:border-[#0066FF]"
              >
                {copiedKey === "hcl" ? <Check size={11} className="text-[#18A058]" /> : <Copy size={11} />}
                {copiedKey === "hcl" ? "Copied" : "Copy"}
              </button>
            </div>
            <CodeDiffView content={path.remediation_hcl} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.05em] text-[#666666] dark:text-[#A1A1AA]">
                AWS CLI Mitigation
              </span>
              <button
                type="button"
                onClick={() => void copyText("cli", path.remediation_cli)}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-[5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F4F4F5] dark:bg-[#1C1C21] text-[#111111] dark:text-[#FAFAFA] hover:border-[#0066FF]"
              >
                {copiedKey === "cli" ? <Check size={11} className="text-[#18A058]" /> : <Copy size={11} />}
                {copiedKey === "cli" ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="p-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#0D0D10] font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap break-all text-[#111111] dark:text-[#E4E4E7]">
              {path.remediation_cli}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

export function IamPathsView({ paths }: IamPathsViewProps) {
  if (paths.length === 0) {
    return (
      <div className="surface-card p-14 text-center">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#ECFDF3] dark:bg-[#0C261B] text-[#18A058] mb-3">
          <ShieldAlert size={18} strokeWidth={1.6} />
        </div>
        <div className="text-[15px] font-semibold text-[#111111] dark:text-[#FAFAFA]">
          No IAM privilege escalation paths detected
        </div>
        <p className="text-[12.5px] text-[#666666] dark:text-[#A1A1AA] mt-1 max-w-md mx-auto">
          NetworkX traversal confirmed no reachable chain from non-admin IAM principals to full account admin (*:*). Click Simulate Drift and Run Full Scan to generate live attack paths.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {paths.map((p) => (
        <AttackPathGraphCard key={p.id} path={p} />
      ))}
    </div>
  );
}
