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
import { ServiceChip, SeverityBadge } from "./SeverityBadge";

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
        cell: ({ getValue }) => <ServiceChip service={String(getValue())} />,
      },
      {
        accessorKey: "resource_id",
        header: "Resource",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] font-medium text-[#111111] dark:text-[#FAFAFA]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "attribute",
        header: "Drifted Attribute",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#111111] dark:text-[#FAFAFA]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "expected_value",
        header: "Expected",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#067647] dark:text-[#47CD89] max-w-[200px] truncate block">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "live_value",
        header: "Live Value",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#B42318] dark:text-[#F97066] max-w-[220px] truncate block">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "Control",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#666666] dark:text-[#A1A1AA]">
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
    <div className="surface-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
        <div className="relative">
          <Search size={13} strokeWidth={1.6} className="absolute left-2.5 top-2.5 text-[#71717A]" />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Filter drifted resource or attribute..."
            className="h-8 pl-8 pr-3 w-72 text-[12.5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FAFAFA] dark:bg-[#0F0F11] rounded-[6px] text-[#111111] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#0066FF]"
          />
        </div>
        <span className="font-mono text-[11px] text-[#666666] dark:text-[#A1A1AA] tabular-nums">
          {drifts.length} drift {drifts.length === 1 ? "record" : "records"}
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
                  Zero configuration drift detected against hardened_aws.json.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
