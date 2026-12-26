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
import { ExposureTag, ServiceLabel, SeverityBadge } from "./SeverityBadge";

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
          <div className="min-w-[220px] max-w-[340px]">
            <div className="text-[12.5px] font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
              {row.original.title}
            </div>
            <div className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
              {row.original.rule_id}
            </div>
          </div>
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
        cell: ({ row }) => <ExposureTag ruleId={row.original.rule_id} />,
      },
      {
        accessorKey: "service",
        header: "Service",
        cell: ({ getValue }) => <ServiceLabel service={String(getValue())} />,
      },
      {
        accessorKey: "resource_id",
        header: "Resource",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#0067B8] dark:text-[#3B82F6]">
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
    <div className="rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] overflow-hidden">
      {/* Fluent Command Toolbar */}
      <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2A2E37] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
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
              placeholder="Filter rule, resource, control..."
              className="h-8 pl-8 pr-3 w-60 text-[12.5px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#F8F9FA] dark:bg-[#1D2026] rounded-[6px] text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0067B8] dark:focus:border-[#3B82F6]"
            />
          </div>

          <div className="inline-flex rounded-[6px] border border-[#E5E7EB] dark:border-[#2A2E37] overflow-hidden text-[12px]">
            {[
              { id: "ALL", label: "All" },
              { id: "CRITICAL", label: "Critical" },
              { id: "HIGH", label: "High" },
              { id: "MEDIUM", label: "Medium" },
              { id: "LOW", label: "Low" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSeverityFilter(item.id)}
                className={`px-2.5 h-8 border-r last:border-r-0 border-[#E5E7EB] dark:border-[#2A2E37] font-medium transition-colors ${
                  severityFilter === item.id
                    ? "bg-[#E8EBF0] dark:bg-[#232730] text-[#111827] dark:text-[#F3F4F6]"
                    : "bg-[#FFFFFF] dark:bg-[#16181D] text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F8F9FA] dark:hover:bg-[#1D2026]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="h-8 px-2.5 text-[12px] border border-[#E5E7EB] dark:border-[#2A2E37] bg-[#FFFFFF] dark:bg-[#16181D] rounded-[6px] text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#0067B8]"
          >
            <option value="ALL">All services</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <span className="font-mono text-[11.5px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
          {table.getRowModel().rows.length} of {findings.length}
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
