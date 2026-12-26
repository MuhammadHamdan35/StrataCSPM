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
import { SeverityBadge } from "./SeverityBadge";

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
        header: "Resource",
        cell: ({ row }) => (
          <div>
            <div className="font-mono text-[12px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              {row.original.resource_id}
            </div>
            <div className="font-mono text-[10.5px] uppercase text-[#6E6E73] dark:text-[#98989D] mt-0.5">
              {row.original.service}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "attribute",
        header: "Drifted Attribute",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#1D1D1F] dark:text-[#F5F5F7]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "expected_value",
        header: "Expected Baseline",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D] max-w-[220px] truncate block">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "live_value",
        header: "Live Value",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#D70015] dark:text-[#FF453A] max-w-[240px] truncate block">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "Control",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#6E6E73] dark:text-[#98989D]">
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
    <div className="rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.10] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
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
            placeholder="Search drifted resource or attribute..."
            className="h-8 pl-8 pr-3 w-72 text-[12.5px] border border-black/[0.08] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-[8px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] focus:outline-none focus:border-[#0071E3] dark:focus:border-[#0A84FF] transition-colors"
          />
        </div>
        <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] tabular-nums">
          {drifts.length} drift {drifts.length === 1 ? "record" : "records"}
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
