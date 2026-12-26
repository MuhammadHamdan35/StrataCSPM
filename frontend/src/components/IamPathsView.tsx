import { useState } from "react";
import { ArrowRight, Check, Copy, Crown, KeyRound, ShieldCheck, User } from "lucide-react";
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

  const incomingEdges = selectedNode ? path.edges.filter((e) => e.target === selectedNode.id) : [];
  const outgoingEdges = selectedNode ? path.edges.filter((e) => e.source === selectedNode.id) : [];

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
    <div className="stone-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#D6D0C4] dark:border-[#22304A] bg-[#E8E4DC]/60 dark:bg-[#0F1624] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <SeverityBadge severity={path.severity} />
          <span className="text-[13.5px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9] truncate">
            {path.title}
          </span>
        </div>
        <div className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8] whitespace-nowrap">
          {path.cis_control} · {path.nist_control}
        </div>
      </div>

      {/* Dark Obsidian Attack-Path Graph Canvas */}
      <div className="bg-[#131822] dark:bg-[#080C15] border-b border-[#263042] overflow-x-auto">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[700px] h-[206px] block">
          <defs>
            <pattern id={`dotgrid-${path.id}`} width="22" height="22" patternUnits="userSpaceOnUse">
              <rect x="10" y="10" width="1.5" height="1.5" fill="#334155" />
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
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#F87171" />
            </marker>
          </defs>

          <rect width={svgW} height={svgH} fill={`url(#dotgrid-${path.id})`} />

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
                  stroke="#F87171"
                  strokeWidth="1.75"
                  markerEnd={`url(#arrow-${path.id})`}
                />
                <rect
                  x={midX - pillW / 2}
                  y={midY - 26}
                  width={pillW}
                  height={19}
                  rx={3}
                  fill="#2C141A"
                  stroke="#F87171"
                  strokeOpacity="0.6"
                  strokeWidth="1"
                />
                <text
                  x={midX}
                  y={midY - 13}
                  textAnchor="middle"
                  className="fill-[#FCA5A5] font-mono text-[9.5px] font-semibold"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {positioned.map((node, idx) => {
            const isSelected = node.id === selectedNodeId;
            const isAdmin = node.kind === "privilege" || node.kind === "admin_role";
            const isChokePoint = !isAdmin && idx === 1;
            const strokeColor = isSelected
              ? "#14B8A6"
              : isAdmin || isChokePoint
              ? "#F87171"
              : "#334155";
            const kindLabel = isAdmin
              ? "CROWN JEWEL"
              : node.kind === "user"
              ? "ENTRY PRINCIPAL"
              : isChokePoint
              ? "CHOKE POINT ROLE"
              : "IAM ROLE";

            const IconComponent = isAdmin ? Crown : node.kind === "user" ? User : KeyRound;
            const iconColor = isAdmin ? "#F87171" : isChokePoint ? "#FB923C" : "#14B8A6";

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
                  fill="#1B2434"
                  stroke={strokeColor}
                  strokeWidth={isSelected ? "2" : "1.25"}
                />
                <rect x={12} y={14} width={26} height={26} rx={5} fill="#0F1624" />
                <foreignObject x={18} y={20} width={14} height={14}>
                  <IconComponent size={14} strokeWidth={1.75} style={{ color: iconColor }} />
                </foreignObject>
                <text
                  x={46}
                  y={24}
                  className="fill-[#94A3B8] font-mono text-[9px] font-semibold tracking-[0.06em]"
                >
                  {kindLabel}
                </text>
                <text
                  x={46}
                  y={40}
                  className="fill-[#F8FAFC] font-mono text-[11px] font-semibold"
                >
                  {node.label.length > 22 ? node.label.slice(0, 21) + "…" : node.label}
                </text>
                <text x={12} y={61} className="fill-[#64748B] font-mono text-[9.5px]">
                  {node.id.length > 32 ? node.id.slice(0, 31) + "…" : node.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="p-5 space-y-5">
        {selectedNode && (
          <div className="rounded-[6px] border border-[#D6D0C4] dark:border-[#22304A] bg-[#EDEAE4]/70 dark:bg-[#0F1624] p-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 text-[12px]">
            <div>
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.06em] text-[#0F766E] dark:text-[#14B8A6]">
                Selected Node
              </div>
              <div className="font-mono font-semibold text-[#1A1D24] dark:text-[#F1F5F9] mt-1">
                {selectedNode.label}
              </div>
              <div className="font-mono text-[10.5px] text-[#57534E] dark:text-[#94A3B8] break-all mt-0.5">
                {selectedNode.id}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
                Blast Radius
              </div>
              <div className="text-[#1A1D24] dark:text-[#F1F5F9] mt-1">{path.blast_radius}</div>
            </div>
            <div>
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
                Edges
              </div>
              <div className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8] mt-1">
                Inbound: {incomingEdges.length} · Outbound: {outgoingEdges.length}
                {outgoingEdges[0] && (
                  <div className="text-[#B91C1C] dark:text-[#F87171] truncate mt-0.5">
                    grants {outgoingEdges[0].permission}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
            Escalation Sequence
          </div>
          {path.steps.map((step, idx) => (
            <div
              key={idx}
              className="flex flex-wrap items-center gap-2 rounded-[6px] border border-[#D6D0C4] dark:border-[#22304A] bg-[#EDEAE4]/60 dark:bg-[#0F1624] px-3 py-2 font-mono text-[11.5px]"
            >
              <span className="text-[10.5px] text-[#57534E] dark:text-[#94A3B8] tabular-nums w-5">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="px-2 py-0.5 rounded-[4px] border border-[#C8C2B6] dark:border-[#2A3954] bg-[#F7F5F0] dark:bg-[#1B2538] text-[#1A1D24] dark:text-[#F1F5F9]">
                {step.principal}
              </span>
              <ArrowRight size={12} strokeWidth={1.6} className="text-[#78716C]" />
              <span className="px-2 py-0.5 rounded-[4px] border border-[#B91C1C]/35 dark:border-[#F87171]/35 bg-[#F9E7E5] dark:bg-[#2C141A] text-[#B91C1C] dark:text-[#F87171]">
                {step.permission}
              </span>
              <ArrowRight size={12} strokeWidth={1.6} className="text-[#78716C]" />
              <span className="px-2 py-0.5 rounded-[4px] border border-[#C8C2B6] dark:border-[#2A3954] bg-[#F7F5F0] dark:bg-[#1B2538] text-[#1A1D24] dark:text-[#F1F5F9]">
                {step.target}
              </span>
              <span className="text-[11.5px] font-sans text-[#57534E] dark:text-[#94A3B8] ml-auto">
                {step.detail}
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-[#D6D0C4] dark:border-[#22304A]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
                Terraform Patch Diff
              </span>
              <button
                type="button"
                onClick={() => void copyText("hcl", path.remediation_hcl)}
                className="inline-flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-0.5 rounded-[4px] border border-[#C8C2B6] dark:border-[#22304A] bg-[#EDEAE4] dark:bg-[#1B2538] text-[#1A1D24] dark:text-[#F1F5F9] hover:border-[#0F766E]"
              >
                {copiedKey === "hcl" ? <Check size={11} className="text-[#15803D]" /> : <Copy size={11} />}
                {copiedKey === "hcl" ? "Copied" : "Copy"}
              </button>
            </div>
            <CodeDiffView content={path.remediation_hcl} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8]">
                AWS CLI Mitigation
              </span>
              <button
                type="button"
                onClick={() => void copyText("cli", path.remediation_cli)}
                className="inline-flex items-center gap-1 text-[11px] font-mono font-medium px-2 py-0.5 rounded-[4px] border border-[#C8C2B6] dark:border-[#22304A] bg-[#EDEAE4] dark:bg-[#1B2538] text-[#1A1D24] dark:text-[#F1F5F9] hover:border-[#0F766E]"
              >
                {copiedKey === "cli" ? <Check size={11} className="text-[#15803D]" /> : <Copy size={11} />}
                {copiedKey === "cli" ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="obsidian-well p-3 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap break-all text-[#E2E8F0]">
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
      <div className="stone-card p-12 text-center">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] bg-[#E3F1E8] dark:bg-[#0D2820] text-[#15803D] dark:text-[#34D399] mb-3">
          <ShieldCheck size={20} strokeWidth={1.6} />
        </div>
        <div className="text-[15px] font-semibold text-[#1A1D24] dark:text-[#F1F5F9]">
          No IAM privilege escalation paths detected
        </div>
        <p className="text-[12.5px] text-[#57534E] dark:text-[#94A3B8] mt-1 max-w-md mx-auto">
          NetworkX traversal verified no reachable chain from non-admin principals to full admin (*:*). Use Simulate Drift and Run Scan to inspect live attack paths.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {paths.map((p) => (
        <AttackPathGraphCard key={p.id} path={p} />
      ))}
    </div>
  );
}
