import { useMemo, useState } from "react";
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
import { SeverityBadge } from "./SeverityBadge";

interface FindingsTableProps {
  findings: FindingRecord[];
  onSelect: (finding: FindingRecord) => void;
}

const SEV_ORDER: Record<Severity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function FindingsTable({ findings, onSelect }: FindingsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "severity", desc: false }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [serviceFilter, setServiceFilter] = useState<string>("ALL");

  const services = useMemo(
    () => Array.from(new Set(findings.map((f) => f.service))).sort(),
    [findings]
  );

  const filteredData = useMemo(
    () =>
      findings.filter((f) => {
        if (severityFilter !== "ALL" && f.severity !== severityFilter) return false;
        if (serviceFilter !== "ALL" && f.service !== serviceFilter) return false;
        return true;
      }),
    [findings, severityFilter, serviceFilter]
  );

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
          <div className="min-w-[220px] max-w-[360px]">
            <div className="text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {row.original.title}
            </div>
            <div className="font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate mt-0.5">
              {row.original.rule_id}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "service",
        header: "Service",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] uppercase text-[#6E6E73] dark:text-[#98989D]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "resource_id",
        header: "Resource",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "Controls",
        cell: ({ row }) => (
          <span className="font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D] whitespace-nowrap">
            {row.original.cis_control} · {row.original.nist_control}
          </span>
        ),
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ getValue }) => (
          <span className="inline-flex items-center text-[10.5px] font-medium px-2 py-0.5 rounded-[6px] bg-black/[0.04] dark:bg-white/[0.07] text-[#6E6E73] dark:text-[#98989D] border border-black/[0.06] dark:border-white/[0.08]">
            {String(getValue())}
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
    <div className="rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center gap-2.5 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              strokeWidth={1.5}
              className="absolute left-2.5 top-2 text-[#8E8E93]"
            />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search rules, resources, ARNs..."
              className="h-8 pl-8 pr-3 w-64 text-[12.5px] border border-black/[0.08] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-[8px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#0071E3] dark:focus:border-[#0A84FF] transition-colors"
            />
          </div>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="h-8 px-2.5 text-[12px] font-medium border border-black/[0.08] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-[8px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
          >
            <option value="ALL">All severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="h-8 px-2.5 text-[12px] font-medium border border-black/[0.08] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-[8px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
          >
            <option value="ALL">All services</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
        <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] tabular-nums">
          {table.getRowModel().rows.length} findings
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr
                key={hg.id}
                className="border-b border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7]/70 dark:bg-[#161618]"
              >
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="px-5 py-2.5 text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ArrowUpDown size={11} strokeWidth={1.5} className="text-[#8E8E93]" />
                    </span>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelect(row.original)}
                  className="cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-5 py-3 whitespace-nowrap align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-5 py-12 text-center text-[13px] text-[#6E6E73] dark:text-[#98989D]"
                >
                  No findings match the current filter. The baseline is clean or no scan has run yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
