export interface SegmentedTabOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedTabsProps<T extends string> {
  ariaLabel: string;
  options: ReadonlyArray<SegmentedTabOption<T>>;
  value: T;
  onChange: (next: T) => void;
}

/**
 * Reusable accessible segmented tab control (Directive equivalent).
 */
export function SegmentedTabs<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F2EFE8] rounded-[4px]"
    >
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-[3px] transition-colors whitespace-nowrap ${
              selected
                ? 'bg-[#FAF8F4] text-[#14233C]'
                : 'text-[#626A73] hover:text-[#14233C]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
