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
import { SEVERITY_STYLES, SeverityBadge } from "./SeverityBadge";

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
        accessorKey: "service",
        header: "Service",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] uppercase text-[#475569] dark:text-[#94A3B8]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "resource_id",
        header: "Resource ID",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#0F172A] dark:text-[#F1F5F9]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "attribute",
        header: "Drifted Attribute",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#0F172A] dark:text-[#F1F5F9]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "expected_value",
        header: "Expected Baseline",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] max-w-[220px] truncate block">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "live_value",
        header: "Live Value",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#991B1B] dark:text-[#FCA5A5] max-w-[240px] truncate block">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "CIS",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8]">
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
    <div className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px]">
      <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center justify-between gap-2">
        <div className="relative">
          <Search size={13} strokeWidth={1.5} className="absolute left-2.5 top-2 text-[#475569] dark:text-[#94A3B8]" />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Filter drifted resource or attribute..."
            className="h-7 pl-7 pr-2.5 w-64 text-[12px] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>
        <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
          {drifts.length} drift record{drifts.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17]">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] font-medium cursor-pointer select-none whitespace-nowrap"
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
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => {
                const sevStyle = SEVERITY_STYLES[row.original.severity] ?? SEVERITY_STYLES.LOW;
                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelect(row.original)}
                    className={`h-9 cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#0B0F17] ${sevStyle.bar}`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3 py-1.5 whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-3 py-8 text-center text-[12px] text-[#475569] dark:text-[#94A3B8]">
                  Zero configuration drift detected against hardened_aws.json baseline.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
