"use client"

type FilterPillsProps<T extends string> = {
  options: readonly T[]
  active: T
  onChange: (value: T) => void
}

export const FilterPills = <T extends string>({
  options,
  active,
  onChange,
}: FilterPillsProps<T>) => {
  return (
    <div className="scrollbar-hide overflow-x-auto">
      <div
        className="flex w-max min-w-full gap-2.5 px-5 py-4 lg:px-6"
        role="tablist"
        aria-label="Filters"
      >
        {options.map((option) => {
          const isActive = option === active
          return (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(option)}
              className={`pressable shrink-0 rounded-2xl border px-4 py-2 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider ${
                isActive
                  ? "scale-100 border-olive bg-olive text-bg shadow-[0_2px_8px_rgba(101,105,55,0.25)]"
                  : "scale-100 border-rule text-muted hover:border-rose/30 hover:bg-panel/50"
              }`}
            >
              {option}
            </button>
          )
        })}
      </div>
    </div>
  )
}
