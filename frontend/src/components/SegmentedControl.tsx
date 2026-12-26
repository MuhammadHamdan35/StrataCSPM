import type { ReactNode } from "react";

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  count?: number;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  ariaLabel,
}: {
  options: Array<SegmentOption<T>>;
  value: T;
  onChange: (next: T) => void;
  size?: "sm" | "md";
  ariaLabel?: string;
}) {
  const heightClass = size === "sm" ? "h-[26px] px-2.5 text-[11.5px]" : "h-[28px] px-3 text-[12px]";

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center p-[2px] rounded-[8px] bg-[#ECECEF] dark:bg-[#262629] border border-black/[0.04] dark:border-white/[0.06] shrink-0"
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`${heightClass} rounded-[6px] inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap transition-all duration-150 ease-apple ${
              isActive
                ? "bg-[#FFFFFF] dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                : "text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]"
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={`font-mono text-[10.5px] tabular-nums ${
                  isActive
                    ? "text-[#6E6E73] dark:text-[#A1A1A6]"
                    : "text-[#86868B] dark:text-[#86868B]"
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
