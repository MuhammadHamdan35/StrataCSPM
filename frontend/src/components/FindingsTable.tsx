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
import { ServiceChip, SeverityBadge } from "./SeverityBadge";

interface FindingsTableProps {
  findings: FindingRecord[];
  initialServiceFilter?: string;
  onSelect: (finding: FindingRecord) => void;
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
  onSelect,
}: FindingsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "severity", desc: false }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [serviceFilter, setServiceFilter] = useState<string>(initialServiceFilter);

  useEffect(() => {
    setServiceFilter(initialServiceFilter);
  }, [initialServiceFilter]);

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
          <div className="min-w-[240px] max-w-[380px]">
            <div className="text-[12.5px] font-medium text-[#111111] dark:text-[#FAFAFA] truncate">
              {row.original.title}
            </div>
            <div className="font-mono text-[11px] text-[#666666] dark:text-[#A1A1AA] truncate mt-0.5">
              {row.original.rule_id}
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
        accessorKey: "resource_id",
        header: "Resource",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#111111] dark:text-[#FAFAFA]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "Compliance",
        cell: ({ row }) => (
          <span className="font-mono text-[11px] text-[#666666] dark:text-[#A1A1AA] whitespace-nowrap">
            {row.original.cis_control} · {row.original.nist_control}
          </span>
        ),
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ getValue }) => (
          <span className="inline-flex items-center font-mono text-[10px] font-medium px-1.5 py-0.5 rounded-[4px] bg-[#F4F4F5] dark:bg-[#1C1C21] text-[#666666] dark:text-[#A1A1AA] border border-black/[0.06] dark:border-white/[0.08]">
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
    <div className="surface-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center gap-2.5 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} strokeWidth={1.6} className="absolute left-2.5 top-2.5 text-[#71717A]" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Filter rule, resource, ARN..."
              className="h-8 pl-8 pr-3 w-64 text-[12.5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#0F0F11] rounded-[6px] text-[#111111] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#0066FF]"
            />
          </div>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="h-8 px-2.5 text-[12px] font-medium border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#0F0F11] rounded-[6px] text-[#111111] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0066FF]"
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
            className="h-8 px-2.5 text-[12px] font-medium border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#0F0F11] rounded-[6px] text-[#111111] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0066FF]"
          >
            <option value="ALL">All services</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
        <span className="font-mono text-[11px] text-[#666666] dark:text-[#A1A1AA] tabular-nums">
          {table.getRowModel().rows.length} rows
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr
                key={hg.id}
                className="border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#0F0F11]"
              >
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="px-5 py-2.5 text-[10.5px] font-mono uppercase tracking-[0.05em] text-[#666666] dark:text-[#A1A1AA] font-medium cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ArrowUpDown size={11} strokeWidth={1.5} className="text-[#A1A1AA]" />
                    </span>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.07]">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelect(row.original)}
                  className="cursor-pointer hover:bg-[#FAFAFA] dark:hover:bg-[#19191D] transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-5 py-2.5 whitespace-nowrap align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-5 py-12 text-center text-[13px] text-[#666666] dark:text-[#A1A1AA]"
                >
                  No findings match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
