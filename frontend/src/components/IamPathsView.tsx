import { useEffect, useMemo, useState } from "react";
import dagre from "@dagrejs/dagre";
import {
  Background,
  BackgroundVariant,
  BaseEdge,
  EdgeLabelRenderer,
  Handle,
  MarkerType,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  getSmoothStepPath,
  useReactFlow,
  useViewport,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight,
  Check,
  Copy,
  Crown,
  KeyRound,
  Maximize2,
  Target,
  User,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { IamAttackPath } from "../types";
import { SegmentedControl } from "./SegmentedControl";
import { ExposureTag, SeverityBadge } from "./SeverityBadge";
import { CodeDiffView } from "./VisualCharts";

const NODE_WIDTH = 226;
const NODE_HEIGHT = 82;

type IamNodeRole = "ENTRY POINT" | "CHOKE POINT" | "ADMIN TARGET" | "IAM ROLE";

interface IamNodeData extends Record<string, unknown> {
  label: string;
  arn: string;
  kind: string;
  roleLabel: IamNodeRole;
  accentColor: string;
  isSelected: boolean;
  dimmed: boolean;
}

interface IamEdgeData extends Record<string, unknown> {
  permission: string;
  dimmed: boolean;
  emphasized: boolean;
  isDark: boolean;
}

type IamFlowNode = Node<IamNodeData, "iamNode">;
type IamFlowEdge = Edge<IamEdgeData, "iamEdge">;

function compactPermission(raw: string): string {
  if (raw.includes("Wildcard Admin")) return "*:*";
  if (raw.includes("Trust")) return "sts:AssumeRole";
  if (raw.includes("Admin Role Escalation")) return "iam:AssumeAdmin";
  if (raw.includes("breakglass")) return "*:*";
  return raw;
}

function IamCustomNode({ data }: NodeProps<IamFlowNode>) {
  const Icon =
    data.roleLabel === "ADMIN TARGET"
      ? Crown
      : data.kind === "user"
      ? User
      : KeyRound;

  return (
    <div
      style={{
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        borderLeftWidth: "3px",
        borderLeftColor: data.accentColor,
      }}
      className={`rounded-[10px] border bg-[#FFFFFF] dark:bg-[#242426] px-3.5 py-2.5 flex flex-col justify-between transition-all duration-150 ease-apple cursor-pointer ${
        data.isSelected
          ? "border-[#0071E3] dark:border-[#0A84FF] shadow-[0_2px_10px_rgba(0,113,227,0.16)]"
          : "border-black/[0.10] dark:border-white/[0.12] shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
      } ${data.dimmed ? "opacity-35" : "opacity-100"}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{ opacity: 0, width: 4, height: 4, border: "none", left: -2 }}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.05em] text-[#6E6E73] dark:text-[#A1A1A6]">
          <Icon size={12} strokeWidth={1.6} style={{ color: data.accentColor }} />
          {data.roleLabel}
        </span>
      </div>

      <div className="font-mono text-[11.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
        {data.label}
      </div>

      <div className="font-mono text-[9.5px] text-[#86868B] dark:text-[#A1A1A6] truncate">
        {data.arn}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        style={{ opacity: 0, width: 4, height: 4, border: "none", right: -2 }}
      />
    </div>
  );
}

function IamCustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
}: EdgeProps<IamFlowEdge>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 8,
  });

  const strokeColor = data?.emphasized
    ? "#D70015"
    : data?.isDark
    ? "#8E8E93"
    : "#6E6E73";
  const labelText = data?.permission ?? "";

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: strokeColor,
          strokeWidth: data?.emphasized ? 1.8 : 1.4,
          opacity: data?.dimmed ? 0.22 : 1,
          transition: "opacity 150ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      />
      {labelText && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
              opacity: data?.dimmed ? 0.25 : 1,
            }}
            className={`px-2 py-0.5 rounded-[5px] font-mono text-[10px] font-medium whitespace-nowrap border shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-opacity duration-150 ease-apple ${
              data?.emphasized
                ? "bg-[#FFFFFF] dark:bg-[#2C2C2E] border-[#D70015]/35 dark:border-[#FF453A]/45 text-[#D70015] dark:text-[#FF453A]"
                : "bg-[#FFFFFF] dark:bg-[#2C2C2E] border-black/[0.12] dark:border-white/[0.14] text-[#1D1D1F] dark:text-[#F5F5F7]"
            }`}
          >
            {labelText}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const NODE_TYPES = { iamNode: IamCustomNode };
const EDGE_TYPES = { iamEdge: IamCustomEdge };

function layoutGraph(
  path: IamAttackPath,
  selectedNodeId: string | null,
  highlightChoke: boolean,
  isDark: boolean
): { nodes: IamFlowNode[]; edges: IamFlowEdge[]; chokeId: string | null } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "LR", ranksep: 140, nodesep: 64, marginx: 28, marginy: 28 });

  const chokeIndex = path.nodes.length >= 2 ? 1 : 0;
  const chokeNode =
    path.nodes.find((n, idx) => idx === chokeIndex && n.kind !== "privilege" && n.kind !== "admin_role") ??
    path.nodes[0] ??
    null;
  const chokeId = chokeNode?.id ?? null;

  path.nodes.forEach((n) => {
    g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });
  path.edges.forEach((e) => {
    g.setEdge(e.source, e.target);
  });

  dagre.layout(g);

  const nodes: IamFlowNode[] = path.nodes.map((n, idx) => {
    const pos = g.node(n.id);
    const isAdmin = n.kind === "privilege" || n.kind === "admin_role";
    const isChoke = n.id === chokeId && !isAdmin;
    const roleLabel: IamNodeRole = isAdmin
      ? "ADMIN TARGET"
      : isChoke
      ? "CHOKE POINT"
      : idx === 0 || n.kind === "user"
      ? "ENTRY POINT"
      : "IAM ROLE";
    const accentColor = isAdmin ? "#D70015" : isChoke ? "#C93400" : "#6E6E73";

    return {
      id: n.id,
      type: "iamNode",
      position: { x: pos.x - NODE_WIDTH / 2, y: pos.y - NODE_HEIGHT / 2 },
      draggable: false,
      selectable: true,
      data: {
        label: n.label,
        arn: n.id,
        kind: n.kind,
        roleLabel,
        accentColor,
        isSelected: n.id === selectedNodeId,
        dimmed: highlightChoke && !isChoke && !isAdmin,
      },
    };
  });

  const edges: IamFlowEdge[] = path.edges.map((e, idx) => {
    const perm = compactPermission(e.permission);
    const isChokeEdge = e.source === chokeId || e.target === chokeId;
    return {
      id: `edge-${idx}-${e.source}-${e.target}`,
      source: e.source,
      target: e.target,
      type: "iamEdge",
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
        color: isChokeEdge && highlightChoke ? "#D70015" : isDark ? "#8E8E93" : "#6E6E73",
      },
      data: {
        permission: perm,
        emphasized: isChokeEdge && highlightChoke,
        dimmed: highlightChoke && !isChokeEdge,
        isDark,
      },
    };
  });

  return { nodes, edges, chokeId };
}

function GraphCanvasInner({
  path,
  themeMode,
  selectedNodeId,
  onSelectNode,
  highlightChoke,
  onToggleChoke,
}: {
  path: IamAttackPath;
  themeMode: "light" | "dark";
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
  highlightChoke: boolean;
  onToggleChoke: () => void;
}) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  const isDark = themeMode === "dark";

  const { nodes, edges } = useMemo(
    () => layoutGraph(path, selectedNodeId, highlightChoke, isDark),
    [path, selectedNodeId, highlightChoke, isDark]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.16, duration: 150 });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [path.id, fitView]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={NODE_TYPES}
      edgeTypes={EDGE_TYPES}
      style={{
        backgroundColor: isDark ? "#141416" : "#FAFAFC",
        colorScheme: isDark ? "dark" : "light",
      }}
      onNodeClick={(_, node) => onSelectNode(node.id)}
      fitView
      fitViewOptions={{ padding: 0.16 }}
      minZoom={0.4}
      maxZoom={1.75}
      nodesConnectable={false}
      elementsSelectable
      proOptions={{ hideAttribution: true }}
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={18}
        size={1}
        color={isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.13)"}
      />

      {/* Floating macOS-style bottom toolbar */}
      <Panel position="bottom-center" className="mb-3">
        <div className="inline-flex flex-nowrap items-center gap-0.5 p-1 rounded-[9px] border border-black/[0.08] dark:border-white/[0.12] bg-[#FFFFFF] dark:bg-[#2C2C2E] shadow-[0_2px_10px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_18px_rgba(0,0,0,0.4)] font-mono text-[11px] whitespace-nowrap">
          <button
            type="button"
            onClick={() => void zoomOut({ duration: 150 })}
            className="h-7 w-7 shrink-0 flex items-center justify-center rounded-[6px] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F2F2F5] dark:hover:bg-[#3A3A3C] transition-colors"
            aria-label="Zoom Out"
          >
            <ZoomOut size={13} strokeWidth={1.6} />
          </button>
          <span className="w-10 shrink-0 text-center tabular-nums text-[#6E6E73] dark:text-[#A1A1A6]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => void zoomIn({ duration: 150 })}
            className="h-7 w-7 shrink-0 flex items-center justify-center rounded-[6px] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F2F2F5] dark:hover:bg-[#3A3A3C] transition-colors"
            aria-label="Zoom In"
          >
            <ZoomIn size={13} strokeWidth={1.6} />
          </button>
          <span className="h-4 w-px shrink-0 bg-black/[0.08] dark:bg-white/[0.10] mx-1" />
          <button
            type="button"
            onClick={() => void fitView({ padding: 0.16, duration: 150 })}
            className="h-7 px-2 shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-[6px] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F2F2F5] dark:hover:bg-[#3A3A3C] transition-colors"
          >
            <Maximize2 size={12} strokeWidth={1.6} />
            Fit View
          </button>
          <span className="h-4 w-px shrink-0 bg-black/[0.08] dark:bg-white/[0.10] mx-1" />
          <button
            type="button"
            onClick={onToggleChoke}
            className={`h-7 px-2.5 shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-[6px] font-medium transition-colors ${
              highlightChoke
                ? "bg-[#D70015]/[0.10] text-[#D70015] dark:bg-[#FF453A]/[0.18] dark:text-[#FF453A]"
                : "text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-[#F2F2F5] dark:hover:bg-[#3A3A3C]"
            }`}
          >
            <Target size={12} strokeWidth={1.6} />
            Highlight Choke Point
          </button>
        </div>
      </Panel>
    </ReactFlow>
  );
}

interface IamPathsViewProps {
  paths: IamAttackPath[];
  themeMode: "light" | "dark";
}

export function IamPathsView({ paths, themeMode }: IamPathsViewProps) {
  const [activeKey, setActiveKey] = useState<string>("0");
  const [highlightChoke, setHighlightChoke] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    paths[0]?.nodes[1]?.id ?? paths[0]?.nodes[0]?.id ?? null
  );

  if (paths.length === 0) {
    return (
      <div className="hig-surface p-12 text-center">
        <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          No IAM privilege escalation paths detected
        </div>
        <p className="text-[12.5px] text-[#6E6E73] dark:text-[#A1A1A6] mt-1 max-w-md mx-auto">
          NetworkX traversal confirmed no reachable chain from non-admin IAM principals to full account admin (*:*). Run Simulate Drift and Run Scan to inspect escalation paths.
        </p>
      </div>
    );
  }

  const activeIdx = Math.min(Number(activeKey) || 0, paths.length - 1);
  const path = paths[activeIdx];
  const selectedNode =
    path.nodes.find((n) => n.id === selectedNodeId) ?? path.nodes[1] ?? path.nodes[0];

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        {paths.length > 1 ? (
          <SegmentedControl
            ariaLabel="Attack Paths"
            value={String(activeIdx)}
            onChange={(val) => {
              setActiveKey(val);
              const next = paths[Number(val)];
              setSelectedNodeId(next?.nodes[1]?.id ?? next?.nodes[0]?.id ?? null);
            }}
            options={paths.map((p, idx) => ({
              value: String(idx),
              label: `Path #${idx + 1}`,
              count: p.steps.length,
            }))}
          />
        ) : (
          <div className="flex items-center gap-2">
            <SeverityBadge severity={path.severity} />
            <ExposureTag ruleId="iam_priv_escalation_passrole" />
          </div>
        )}

        <div className="flex items-center gap-2 font-mono text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
          <SeverityBadge severity={path.severity} />
          <span>{path.cis_control} · {path.nist_control}</span>
        </div>
      </div>

      {/* Main Split: React Flow Canvas (left 8 cols) + Node & Chain Inspector (right 4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-8 hig-surface overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/70 dark:bg-[#242426]/60 flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {path.title}
            </span>
            <span className="font-mono text-[10.5px] text-[#86868B] whitespace-nowrap">
              {path.nodes.length} nodes · {path.edges.length} edges
            </span>
          </div>

          <div className="h-[355px] w-full bg-[#FAFAFC] dark:bg-[#141416]">
            <ReactFlowProvider key={path.id}>
              <GraphCanvasInner
                path={path}
                themeMode={themeMode}
                selectedNodeId={selectedNode?.id ?? null}
                onSelectNode={setSelectedNodeId}
                highlightChoke={highlightChoke}
                onToggleChoke={() => setHighlightChoke((v) => !v)}
              />
            </ReactFlowProvider>
          </div>
        </div>

        {/* Right Node & Chain Inspector */}
        <div className="xl:col-span-4 hig-surface flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/70 dark:bg-[#242426]/60">
            <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B]">
              Node &amp; Chain Inspector
            </div>
          </div>

          <div className="p-4 space-y-4 flex-1 overflow-y-auto">
            {selectedNode && (
              <div className="rounded-[8px] border border-black/[0.08] dark:border-white/[0.09] bg-[#F2F2F5] dark:bg-[#242426] p-3 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#6E6E73] dark:text-[#A1A1A6]">
                  Selected Node · {selectedNode.kind}
                </div>
                <div className="font-mono text-[12px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] break-all">
                  {selectedNode.label}
                </div>
                <div className="font-mono text-[10.5px] text-[#6E6E73] dark:text-[#A1A1A6] break-all">
                  {selectedNode.id}
                </div>
                <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] text-[11px] font-mono text-[#6E6E73] dark:text-[#A1A1A6]">
                  Inbound: {inbound.length} · Outbound: {outbound.length}
                </div>
              </div>
            )}

            <div className="space-y-1">
              <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#86868B]">
                Blast Radius
              </div>
              <div className="text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                {path.blast_radius}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#86868B]">
                Escalation Steps
              </div>
              {path.steps.map((s, i) => (
                <div
                  key={i}
                  className="px-2.5 py-2 rounded-[7px] border border-black/[0.08] dark:border-white/[0.09] bg-[#FFFFFF] dark:bg-[#242426] font-mono text-[10.5px] space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[#86868B] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-[#1D1D1F] dark:text-[#F5F5F7]">{s.principal}</span>
                    <ArrowRight size={10} className="text-[#86868B]" />
                    <span className="text-[#D70015] dark:text-[#FF453A]">{compactPermission(s.permission)}</span>
                  </div>
                  <div className="pl-5 text-[#6E6E73] dark:text-[#A1A1A6] truncate">
                    → {s.target}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Remediation Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="hig-surface p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B]">
              Terraform HCL Remediation
            </span>
            <button
              type="button"
              onClick={() => void copyText("hcl", path.remediation_hcl)}
              className="hig-btn h-[26px] px-2.5 inline-flex items-center gap-1 text-[11px] font-medium"
            >
              {copiedKey === "hcl" ? <Check size={11.5} className="text-[#248A3D]" /> : <Copy size={11.5} strokeWidth={1.5} />}
              {copiedKey === "hcl" ? "Copied" : "Copy HCL"}
            </button>
          </div>
          <CodeDiffView content={path.remediation_hcl} />
        </div>

        <div className="hig-surface p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#86868B]">
              AWS CLI Mitigation
            </span>
            <button
              type="button"
              onClick={() => void copyText("cli", path.remediation_cli)}
              className="hig-btn h-[26px] px-2.5 inline-flex items-center gap-1 text-[11px] font-medium"
            >
              {copiedKey === "cli" ? <Check size={11.5} className="text-[#248A3D]" /> : <Copy size={11.5} strokeWidth={1.5} />}
              {copiedKey === "cli" ? "Copied" : "Copy CLI"}
            </button>
          </div>
          <pre className="p-3.5 rounded-[8px] border border-black/[0.08] dark:border-white/[0.09] bg-[#F2F2F5] dark:bg-[#242426] font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words overflow-x-auto text-[#1D1D1F] dark:text-[#F5F5F7]">
            {path.remediation_cli}
          </pre>
        </div>
      </div>
    </div>
  );
}
