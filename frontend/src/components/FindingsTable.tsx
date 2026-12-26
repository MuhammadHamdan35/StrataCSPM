import { useEffect, useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown, Search } from "lucide-react";
import type { FindingRecord, Severity } from "../types";
import { InspectorPanel } from "./InspectionDrawer";
import { ServiceChip, SeverityBadge } from "./SeverityBadge";

interface FindingsTableProps {
  findings: FindingRecord[];
  initialServiceFilter?: string;
}

const SEV_ORDER: Record<Severity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function FindingsTable({
  findings,
  initialServiceFilter = "ALL",
}: FindingsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "severity", desc: false }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [serviceFilter, setServiceFilter] = useState<string>(initialServiceFilter);
  const [selectedId, setSelectedId] = useState<number | null>(findings[0]?.id ?? null);

  useEffect(() => {
    setServiceFilter(initialServiceFilter);
  }, [initialServiceFilter]);

  useEffect(() => {
    if (findings.length > 0 && !findings.some((f) => f.id === selectedId)) {
      setSelectedId(findings[0].id);
    }
  }, [findings, selectedId]);

  const services = useMemo(
    () => Array.from(new Set(findings.map((f) => f.service))).sort(),
    [findings]
  );

  const filteredData = useMemo(
    () =>
      findings.filter((f) => {
        if (severityFilter !== "ALL" && f.severity !== severityFilter) return false;
        if (serviceFilter !== "ALL" && f.service.toLowerCase() !== serviceFilter.toLowerCase())
          return false;
        return true;
      }),
    [findings, severityFilter, serviceFilter]
  );

  const selectedFinding =
    filteredData.find((f) => f.id === selectedId) ?? filteredData[0] ?? null;

  const columns = useMemo<ColumnDef<FindingRecord>[]>(
    () => [
      {
        accessorKey: "severity",
        header: "Severity",
        sortingFn: (a, b) => SEV_ORDER[a.original.severity] - SEV_ORDER[b.original.severity],
        cell: ({ row }) => <SeverityBadge severity={row.original.severity} />,
      },
      {
        accessorKey: "title",
        header: "Finding",
        cell: ({ row }) => (
          <div className="min-w-[180px] max-w-[280px]">
            <div className="text-[12.5px] font-medium text-[#1A1D24] dark:text-[#F1F5F9] truncate">
              {row.original.title}
            </div>
            <div className="font-mono text-[10.5px] text-[#57534E] dark:text-[#94A3B8] truncate mt-0.5">
              {row.original.rule_id} · {row.original.resource_id}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "service",
        header: "Service",
        cell: ({ getValue }) => <ServiceChip service={String(getValue())} />,
      },
      {
        accessorKey: "cis_control",
        header: "CIS",
        cell: ({ row }) => (
          <span className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8] whitespace-nowrap">
            {row.original.cis_control}
          </span>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left Master List (7 cols) */}
      <div className="xl:col-span-7 stone-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D6D0C4] dark:border-[#22304A] bg-[#E8E4DC]/60 dark:bg-[#0F1624] flex flex-wrap items-center gap-2 justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} strokeWidth={1.6} className="absolute left-2.5 top-2.5 text-[#57534E] dark:text-[#94A3B8]" />
              <input
                type="text"
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Filter rule, resource..."
                className="h-8 pl-8 pr-2.5 w-48 text-[12px] border border-[#C8C2B6] dark:border-[#22304A] bg-[#F7F5F0] dark:bg-[#121A2A] rounded-[5px] text-[#1A1D24] dark:text-[#F1F5F9] placeholder:text-[#78716C] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#14B8A6]"
              />
            </div>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="h-8 px-2 text-[11.5px] font-mono border border-[#C8C2B6] dark:border-[#22304A] bg-[#F7F5F0] dark:bg-[#121A2A] rounded-[5px] text-[#1A1D24] dark:text-[#F1F5F9]"
            >
              <option value="ALL">ALL SEV</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="h-8 px-2 text-[11.5px] font-mono border border-[#C8C2B6] dark:border-[#22304A] bg-[#F7F5F0] dark:bg-[#121A2A] rounded-[5px] text-[#1A1D24] dark:text-[#F1F5F9]"
            >
              <option value="ALL">ALL SVC</option>
              {services.map((s) => (
                <option key={s} value={s}>
                  {s.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <span className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8] tabular-nums">
            {table.getRowModel().rows.length} rows
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr
                  key={hg.id}
                  className="border-b border-[#D6D0C4] dark:border-[#22304A] bg-[#EDEAE4]/70 dark:bg-[#0D1320]"
                >
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      onClick={header.column.getToggleSortingHandler()}
                      className="px-4 py-2 text-[10px] font-mono uppercase tracking-[0.06em] text-[#57534E] dark:text-[#94A3B8] font-semibold cursor-pointer select-none whitespace-nowrap"
                    >
                      <span className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown size={10} strokeWidth={1.6} />
                      </span>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#DDD7CB] dark:divide-[#1E2B42]">
              {table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map((row) => {
                  const isActive = selectedFinding?.id === row.original.id;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedId(row.original.id)}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? "bg-[#0F766E]/[0.10] dark:bg-[#14B8A6]/[0.12] border-l-[3px] border-l-[#0F766E] dark:border-l-[#14B8A6]"
                          : "hover:bg-[#EDEAE4]/70 dark:hover:bg-[#172135] border-l-[3px] border-l-transparent"
                      }`}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-2.5 whitespace-nowrap align-middle">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-12 text-center text-[12.5px] text-[#57534E] dark:text-[#94A3B8]"
                  >
                    No findings match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Persistent Inspector Panel (5 cols) */}
      <div className="xl:col-span-5 xl:sticky xl:top-5">
        <InspectorPanel
          inline
          item={selectedFinding ? { kind: "finding", data: selectedFinding } : null}
        />
      </div>
    </div>
  );
}
