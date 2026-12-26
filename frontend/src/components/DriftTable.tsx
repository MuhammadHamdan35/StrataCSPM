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
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="font-mono text-[11.5px] text-[#0071E3] dark:text-[#0A84FF] break-words">
              {row.original.resource_id}
            </div>
            <div className="font-mono text-[10.5px] text-[#86868B] dark:text-[#A1A1A6] break-words mt-0.5">
              {row.original.attribute}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "Control",
        cell: ({ row }) => (
          <span className="font-mono text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] whitespace-nowrap">
            {row.original.cis_control}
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
        accessorKey: "expected_value",
        header: "Expected Value",
        cell: ({ getValue }) => (
          <span className="font-mono text-[10.5px] text-[#248A3D] dark:text-[#30D158] whitespace-normal break-words block leading-snug">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "live_value",
        header: "Live Value",
        cell: ({ getValue }) => (
          <span className="font-mono text-[10.5px] text-[#D70015] dark:text-[#FF453A] whitespace-normal break-words block leading-snug">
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
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search
            size={13}
            strokeWidth={1.5}
            className="absolute left-2.5 top-[9px] text-[#86868B]"
          />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Filter drifted resource or attribute..."
            className="h-[32px] pl-8 pr-3 w-64 text-[12.5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F2F2F5] dark:bg-[#242426] rounded-[7px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] focus:outline-none focus:border-[#0071E3] dark:focus:border-[#0A84FF]"
          />
        </div>
        <span className="font-mono text-[11px] text-[#86868B] dark:text-[#A1A1A6] tabular-nums">
          {drifts.length} drift {drifts.length === 1 ? "record" : "records"}
        </span>
      </div>

      {/* table-fixed with balanced percentages eliminates horizontal scrolling at 1440x900 */}
      <div className="hig-surface overflow-hidden">
        <table className="w-full table-fixed text-left border-collapse">
          <colgroup>
            <col className="w-[9%]" />
            <col className="w-[19%]" />
            <col className="w-[7%]" />
            <col className="w-[13%]" />
            <col className="w-[10%]" />
            <col className="w-[18%]" />
            <col className="w-[24%]" />
          </colgroup>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr
                key={hg.id}
                className="border-b border-black/[0.08] dark:border-white/[0.09] bg-[#F5F5F7]/70 dark:bg-[#242426]/60"
              >
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="px-3 py-2.5 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ArrowUpDown size={10.5} strokeWidth={1.5} className="text-[#86868B]" />
                    </span>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelect(row.original)}
                  className="min-h-[42px] cursor-pointer hover:bg-[#F5F5F7]/75 dark:hover:bg-[#242426] transition-colors duration-150 ease-apple"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-2.5 align-top">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-[13px] text-[#6E6E73] dark:text-[#A1A1A6]"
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
