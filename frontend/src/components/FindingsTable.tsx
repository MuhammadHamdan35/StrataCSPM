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
import { SegmentedControl } from "./SegmentedControl";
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
  const [severityFilter, setSeverityFilter] = useState<"ALL" | Severity>("ALL");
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
          <div className="min-w-[200px] max-w-[330px]">
            <div className="text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {row.original.title}
            </div>
            <div className="font-mono text-[11px] text-[#86868B] dark:text-[#A1A1A6] truncate">
              {row.original.rule_id}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "Control",
        cell: ({ row }) => (
          <span className="font-mono text-[11.5px] text-[#6E6E73] dark:text-[#A1A1A6] whitespace-nowrap">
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
          <span className="font-mono text-[11.5px] text-[#0071E3] dark:text-[#0A84FF] break-all">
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
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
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
              placeholder="Filter rule, resource, control..."
              className="h-[32px] pl-8 pr-3 w-56 text-[12.5px] border border-black/[0.08] dark:border-white/[0.10] bg-[#F2F2F5] dark:bg-[#242426] rounded-[7px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] focus:outline-none focus:border-[#0071E3] dark:focus:border-[#0A84FF]"
            />
          </div>

          <SegmentedControl
            size="sm"
            ariaLabel="Filter by Severity"
            value={severityFilter}
            onChange={setSeverityFilter}
            options={[
              { value: "ALL", label: "All" },
              { value: "CRITICAL", label: "Critical" },
              { value: "HIGH", label: "High" },
              { value: "MEDIUM", label: "Medium" },
              { value: "LOW", label: "Low" },
            ]}
          />

          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="h-[30px] px-2.5 text-[12px] border border-black/[0.08] dark:border-white/[0.10] bg-[#FFFFFF] dark:bg-[#242426] rounded-[7px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:border-[#0071E3]"
          >
            <option value="ALL">All services</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <span className="font-mono text-[11px] text-[#86868B] dark:text-[#A1A1A6] tabular-nums">
          {table.getRowModel().rows.length} of {findings.length}
        </span>
      </div>

      <div className="hig-surface overflow-x-auto">
        <table className="w-full text-left border-collapse">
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
                    className="px-4 py-2.5 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] cursor-pointer select-none whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ArrowUpDown size={11} strokeWidth={1.5} className="text-[#86868B]" />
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
                  className="h-[42px] cursor-pointer hover:bg-[#F5F5F7]/75 dark:hover:bg-[#242426] transition-colors duration-150 ease-apple"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2 align-middle">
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
