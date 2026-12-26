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
import type { DriftRecord, Severity } from "../types";
import { ExposureTag, ServiceLabel, SeverityBadge } from "./SeverityBadge";

interface DriftTableProps {
  drifts: DriftRecord[];
  onSelect: (drift: DriftRecord) => void;
}

const SEV_ORDER: Record<Severity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function DriftTable({ drifts, onSelect }: DriftTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "severity", desc: false }]);
  const [globalFilter, setGlobalFilter] = useState("");

  const columns = useMemo<ColumnDef<DriftRecord>[]>(
    () => [
      {
        accessorKey: "severity",
        header: "Severity",
        sortingFn: (a, b) => SEV_ORDER[a.original.severity] - SEV_ORDER[b.original.severity],
        cell: ({ row }) => <SeverityBadge severity={row.original.severity} />,
      },
      {
        accessorKey: "resource_id",
        header: "Cloud Resource",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#0067B8] dark:text-[#3B82F6]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "attribute",
        header: "Drifted Attribute",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#111827] dark:text-[#F3F4F6]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "Control",
        cell: ({ row }) => (
          <span className="font-mono text-[11.5px] text-[#374151] dark:text-[#D1D5DB] whitespace-nowrap">
            {row.original.cis_control} / {row.original.nist_control}
          </span>
        ),
      },
      {
        id: "exposure",
        header: "Exposure",
        cell: ({ row }) => <ExposureTag ruleId={row.original.rule_id} isDrift />,
      },
      {
        accessorKey: "service",
        header: "Service",
        cell: ({ getValue }) => <ServiceLabel service={String(getValue())} />,
      },
      {
        accessorKey: "live_value",
        header: "Live Value",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#B91C1C] dark:text-[#F87171] max-w-[200px] truncate block">
            {String(getValue())}
          </span>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: drifts,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2A2E37] flex items-center justify-between gap-3">
        <div className="relative">
          <Search
            size={13}
            strokeWidth={1.5}
            className="absolute left-2.5 top-2.5 text-[#6B7280] dark:text-[#9CA3AF]"
          />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Filter drifted resource or attribute..."
            className="h-8 pl-8 pr-3 w-64 text-[12.5px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] rounded-[6px] text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0067B8]"
          />
        </div>
        <span className="font-mono text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
          {drifts.length} drift {drifts.length === 1 ? "record" : "records"}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr
                key={hg.id}
                className="border-b border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026]"
              >
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="px-4 py-2.5 text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF] cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ArrowUpDown size={11} strokeWidth={1.5} />
                    </span>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#2A2E37]">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelect(row.original)}
                  className="h-10 cursor-pointer hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026] transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2 whitespace-nowrap align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-[13px] text-[#6B7280] dark:text-[#9CA3AF]"
                >
                  No configuration drift detected against hardened_aws.json.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
