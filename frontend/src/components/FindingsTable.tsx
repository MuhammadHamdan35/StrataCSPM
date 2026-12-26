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
import { SEVERITY_STYLES, SeverityBadge } from "./SeverityBadge";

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
        if (serviceFilter !== "ALL" && f.service !== serviceFilter) return false;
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
        accessorKey: "rule_id",
        header: "Rule ID",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#0F172A] dark:text-[#F1F5F9]">
            {String(getValue())}
          </span>
        ),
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
        header: "Resource",
        cell: ({ getValue }) => (
          <span className="font-mono text-[11.5px] text-[#0F172A] dark:text-[#F1F5F9]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "title",
        header: "Finding",
        cell: ({ getValue }) => (
          <span className="text-[12px] text-[#0F172A] dark:text-[#F1F5F9]">
            {String(getValue())}
          </span>
        ),
      },
      {
        accessorKey: "cis_control",
        header: "CIS / NIST",
        cell: ({ row }) => (
          <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
            {row.original.cis_control} / {row.original.nist_control}
          </span>
        ),
      },
      {
        accessorKey: "source",
        header: "Source",
        cell: ({ getValue }) => (
          <span className="font-mono text-[10.5px] px-1.5 py-0.5 border border-[#E2E8F0] dark:border-[#1F2937] rounded-[2px] text-[#475569] dark:text-[#94A3B8]">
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
    <div className="border border-[#E2E8F0] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827] rounded-[2px]">
      <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937] flex flex-wrap items-center gap-2 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} strokeWidth={1.5} className="absolute left-2.5 top-2 text-[#475569] dark:text-[#94A3B8]" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Filter rule, resource, ARN..."
              className="h-7 pl-7 pr-2.5 w-60 text-[12px] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="h-7 px-2 text-[11.5px] font-mono border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="ALL">SEVERITY: ALL</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="h-7 px-2 text-[11.5px] font-mono border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17] rounded-[2px] text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="ALL">SERVICE: ALL</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
        <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
          {table.getRowModel().rows.length} rows
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr
                key={hg.id}
                className="border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F17]"
              >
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
                  No findings match the current filter. Baseline is clean or no scan has run.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
