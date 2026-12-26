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
import type { DrawerItem, FindingRecord, Severity } from "../types";
import { CvssMeter, ServiceChip } from "./SeverityBadge";

interface FindingsTableProps {
  findings: FindingRecord[];
  initialServiceFilter?: string;
  selectedItem: DrawerItem | null;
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
  selectedItem,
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
        header: "CVSS / Severity",
        sortingFn: (a, b) => SEV_ORDER[a.original.severity] - SEV_ORDER[b.original.severity],
        cell: ({ row }) => <CvssMeter severity={row.original.severity} />,
      },
      {
        accessorKey: "title",
        header: "Vulnerability / Policy Rule",
        cell: ({ row }) => (
          <div className="min-w-[220px] max-w-[380px]">
            <div className="text-[12px] font-medium text-[#16191F] dark:text-[#EEF2F6] truncate">
              {row.original.title}
            </div>
            <div className="font-mono text-[10.5px] text-[#545B64] dark:text-[#9AA5B4] truncate">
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
          <span className="font-mono text-[11px] text-[#0972D3] dark:text-[#539BF5]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "CIS / NIST",
        cell: ({ row }) => (
          <span className="font-mono text-[10.5px] text-[#545B64] dark:text-[#9AA5B4] whitespace-nowrap">
            {row.original.cis_control} / {row.original.nist_control}
          </span>
        ),
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ getValue }) => (
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#F4F6F8] dark:bg-[#1D2633] text-[#545B64] dark:text-[#9AA5B4]">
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
    <div className="panel-box overflow-hidden">
      <div className="panel-header px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-2 text-[#545B64]" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Filter rule, resource, ARN..."
              className="h-7 pl-7 pr-2.5 w-56 text-[11.5px] border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#11161D] rounded-[2px] text-[#16191F] dark:text-[#EEF2F6] focus:outline-none focus:border-[#0972D3]"
            />
          </div>

          {/* Greenbone-style segmented severity buttons */}
          <div className="inline-flex rounded-[2px] border border-[#CFD6DE] dark:border-[#2B3647] overflow-hidden font-mono text-[10px]">
            {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSeverityFilter(s)}
                className={`px-2 py-1 border-r last:border-r-0 border-[#CFD6DE] dark:border-[#2B3647] transition-colors ${
                  severityFilter === s
                    ? "bg-[#0972D3] text-[#FFFFFF] font-semibold"
                    : "bg-[#FFFFFF] dark:bg-[#171E28] text-[#545B64] dark:text-[#9AA5B4] hover:bg-[#F4F6F8] dark:hover:bg-[#1D2633]"
                }`}
              >
                {s === "ALL" ? "ALL" : s.slice(0, 4)}
              </button>
            ))}
          </div>

          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="h-7 px-2 text-[11px] font-mono border border-[#CFD6DE] dark:border-[#2B3647] bg-[#FFFFFF] dark:bg-[#11161D] rounded-[2px] text-[#16191F] dark:text-[#EEF2F6]"
          >
            <option value="ALL">SVC: ALL</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <span className="font-mono text-[11px] text-[#545B64] dark:text-[#9AA5B4] tabular-nums">
          {table.getRowModel().rows.length} of {findings.length} results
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
                  selectedItem?.kind === "finding" && selectedItem.data.id === row.original.id;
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
