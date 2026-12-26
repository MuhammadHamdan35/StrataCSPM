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
import type { DrawerItem, DriftRecord, Severity } from "../types";
import { CvssMeter, ServiceChip } from "./SeverityBadge";

interface DriftTableProps {
  drifts: DriftRecord[];
  selectedItem: DrawerItem | null;
  onSelect: (drift: DriftRecord) => void;
}

const SEV_ORDER: Record<Severity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function DriftTable({ drifts, selectedItem, onSelect }: DriftTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "severity", desc: false }]);
  const [globalFilter, setGlobalFilter] = useState("");

  const columns = useMemo<ColumnDef<DriftRecord>[]>(
    () => [
      {
        accessorKey: "severity",
        header: "CVSS / Severity",
        sortingFn: (a, b) => SEV_ORDER[a.original.severity] - SEV_ORDER[b.original.severity],
        cell: ({ row }) => <CvssMeter severity={row.original.severity} />,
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
          <span className="font-mono text-[11px] font-medium text-[#0972D3] dark:text-[#539BF5]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "attribute",
        header: "Drifted Attribute",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#16191F] dark:text-[#EEF2F6]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "expected_value",
        header: "Baseline",
        cell: ({ getValue }) => (
          <span className="font-mono text-[10.5px] text-[#1E8E3E] dark:text-[#4ADE80] max-w-[180px] truncate block">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "live_value",
        header: "Live Value",
        cell: ({ getValue }) => (
          <span className="font-mono text-[10.5px] text-[#91243E] dark:text-[#F87171] max-w-[200px] truncate block">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "CIS",
        cell: ({ getValue }) => (
          <span className="font-mono text-[10.5px] text-[#545B64] dark:text-[#9AA5B4]">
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
    <div className="panel-box overflow-hidden">
      <div className="panel-header px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="relative">
          <Search size={12} className="absolute left-2.5 top-2 text-[#545B64]" />
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Filter drifted resource or attribute..."
            className="h-7 pl-7 pr-2.5 w-64 text-[11.5px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#11161D] rounded-[2px] text-[#16191F] dark:text-[#EEF2F6] focus:outline-none focus:border-[#0972D3]"
          />
        </div>
        <span className="font-mono text-[11px] text-[#545B64] dark:text-[#9AA5B4] tabular-nums">
          {drifts.length} drift{drifts.length === 1 ? "" : "s"} detected
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr
                key={hg.id}
                className="border-b border-[#CFD6DE] dark:border-[#2B3647] bg-[#F8FAFC] dark:bg-[#131922]"
              >
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="px-3 py-2 text-[10px] font-mono uppercase tracking-[0.05em] text-[#545B64] dark:text-[#9AA5B4] font-semibold cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ArrowUpDown size={10} />
                    </span>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[#E2E6EB] dark:divide-[#243040]">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => {
                const isSel =
                  selectedItem?.kind === "drift" && selectedItem.data.id === row.original.id;
                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelect(row.original)}
                    className={`h-10 cursor-pointer transition-colors ${
                      isSel
                        ? "bg-[#EFF6FF] dark:bg-[#12243A]"
                        : "hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633]"
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3 py-1.5 whitespace-nowrap align-middle">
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
                  className="px-4 py-10 text-center text-[12px] text-[#545B64] dark:text-[#9AA5B4]"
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
