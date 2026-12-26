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
import type { DriftRecord, Severity } from "../types";
import { InspectorPanel } from "./InspectionDrawer";
import { ServiceChip, SeverityBadge } from "./SeverityBadge";

interface DriftTableProps {
  drifts: DriftRecord[];
}

const SEV_ORDER: Record<Severity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function DriftTable({ drifts }: DriftTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "severity", desc: false }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(drifts[0]?.id ?? null);

  useEffect(() => {
    if (drifts.length > 0 && !drifts.some((d) => d.id === selectedId)) {
      setSelectedId(drifts[0].id);
    }
  }, [drifts, selectedId]);

  const selectedDrift = drifts.find((d) => d.id === selectedId) ?? drifts[0] ?? null;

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
        header: "Resource & Attribute",
        cell: ({ row }) => (
          <div className="min-w-[180px] max-w-[260px]">
            <div className="font-mono text-[12px] font-medium text-[#1A1D24] dark:text-[#F1F5F9] truncate">
              {row.original.resource_id}
            </div>
            <div className="font-mono text-[10.5px] text-[#B91C1C] dark:text-[#F87171] truncate mt-0.5">
              {row.original.attribute}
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
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8]">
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
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-7 stone-card overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D6D0C4] dark:border-[#22304A] bg-[#E8E4DC]/60 dark:bg-[#0F1624] flex items-center justify-between gap-3">
          <div className="relative">
            <Search size={13} strokeWidth={1.6} className="absolute left-2.5 top-2.5 text-[#57534E] dark:text-[#94A3B8]" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Filter drifted resource or attribute..."
              className="h-8 pl-8 pr-3 w-64 text-[12px] border border-[#C8C2B6] dark:border-[#22304A] bg-[#F7F5F0] dark:bg-[#121A2A] rounded-[5px] text-[#1A1D24] dark:text-[#F1F5F9] placeholder:text-[#78716C] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#14B8A6]"
            />
          </div>
          <span className="font-mono text-[11px] text-[#57534E] dark:text-[#94A3B8] tabular-nums">
            {drifts.length} drift{drifts.length === 1 ? "" : "s"}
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
                  const isActive = selectedDrift?.id === row.original.id;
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
                    Zero configuration drift detected against hardened_aws.json.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="xl:col-span-5 xl:sticky xl:top-5">
        <InspectorPanel
          inline
          item={selectedDrift ? { kind: "drift", data: selectedDrift } : null}
        />
      </div>
    </div>
  );
}
