"use client"

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react"

export type FilterOption<T extends string = string> = {
  value: T
  label: string
  count?: number
}

type FilterPillsProps<T extends string> = {
  options: readonly FilterOption<T>[] | readonly T[]
  active: T
  onChange: (value: T) => void
  variant?: "olive" | "rose"
  compact?: boolean
  ariaLabel?: string
  className?: string
  showTopBorder?: boolean
  dropdown?: {
    label: string
    options: readonly FilterOption<T>[]
    ariaLabel?: string
    /** Where to place the dropdown among the pills. Defaults to end. */
    placement?: "end" | "after-first"
  }
}

const normalizeOptions = <T extends string>(
  options: readonly FilterOption<T>[] | readonly T[]
): FilterOption<T>[] =>
  options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option
  )

const variantStyles = {
  olive: {
    active:
      "border-olive bg-olive text-cream shadow-[0_2px_8px_rgba(101,105,55,0.25)]",
    countActive: "bg-cream/20 text-cream",
    countInactive: "bg-rule/60 text-muted",
    menuActive: "bg-olive/15 text-olive",
  },
  rose: {
    active:
      "border-rose-deep bg-card text-rose-deep shadow-[0_2px_8px_rgba(169,110,123,0.2)]",
    countActive: "bg-rose-deep/15 text-rose-deep",
    countInactive: "bg-rule/60 text-muted",
    menuActive: "bg-rose-deep/10 text-rose-deep",
  },
} as const

const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg
    width="10"
    height="10"
    viewBox="0 0 10 10"
    fill="none"
    aria-hidden="true"
    className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`}
  >
    <path
      d="M2 3.5L5 6.5L8 3.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

export const FilterPills = <T extends string>({
  options,
  active,
  onChange,
  variant = "olive",
  compact = false,
  ariaLabel = "Filters",
  className = "",
  showTopBorder = false,
  dropdown,
}: FilterPillsProps<T>) => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<Map<T, HTMLButtonElement>>(new Map())
  const dropdownRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const normalizedOptions = useMemo(() => normalizeOptions(options), [options])
  const styles = variantStyles[variant]

  const activeDropdownOption = useMemo(
    () => dropdown?.options.find((option) => option.value === active) ?? null,
    [active, dropdown]
  )
  const isDropdownActive = activeDropdownOption !== null

  const updateScrollState = useCallback(() => {
    const element = scrollRef.current
    if (!element) return
    setCanScrollLeft(element.scrollLeft > 4)
    setCanScrollRight(
      element.scrollLeft + element.clientWidth < element.scrollWidth - 4
    )
  }, [])

  useEffect(() => {
    updateScrollState()
    const element = scrollRef.current
    if (!element) return

    element.addEventListener("scroll", updateScrollState, { passive: true })
    const observer = new ResizeObserver(updateScrollState)
    observer.observe(element)

    return () => {
      element.removeEventListener("scroll", updateScrollState)
      observer.disconnect()
    }
  }, [updateScrollState, normalizedOptions, dropdown])

  useEffect(() => {
    if (isDropdownActive) return
    const activeTab = tabRefs.current.get(active)
    activeTab?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    })
  }, [active, isDropdownActive])

  useEffect(() => {
    if (!dropdownOpen) return

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node
      if (dropdownRef.current?.contains(target)) return
      setDropdownOpen(false)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDropdownOpen(false)
    }

    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("touchstart", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("touchstart", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [dropdownOpen])

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const lastIndex = normalizedOptions.length - 1
    let nextIndex: number | null = null

    switch (event.key) {
      case "ArrowRight":
        nextIndex = index === lastIndex ? 0 : index + 1
        break
      case "ArrowLeft":
        nextIndex = index === 0 ? lastIndex : index - 1
        break
      case "Home":
        nextIndex = 0
        break
      case "End":
        nextIndex = lastIndex
        break
      default:
        return
    }

    event.preventDefault()
    const nextOption = normalizedOptions[nextIndex]
    if (!nextOption) return

    onChange(nextOption.value)
    tabRefs.current.get(nextOption.value)?.focus()
  }

  const handleToggleDropdown = () => {
    setDropdownOpen((open) => !open)
  }

  const handleSelectDropdownOption = (value: T) => {
    onChange(value)
    setDropdownOpen(false)
  }

  const paddingY = compact ? "py-2.5" : "py-3.5"
  const dropdownLabel = activeDropdownOption?.label ?? dropdown?.label ?? "More"
  const dropdownPlacement = dropdown?.placement ?? "end"
  const showDropdownAfterFirst = Boolean(dropdown) && dropdownPlacement === "after-first"
  const showDropdownAtEnd = Boolean(dropdown) && dropdownPlacement === "end"

  const dropdownMenu = dropdown ? (
    <div ref={dropdownRef} className="relative shrink-0">
      <button
        type="button"
        role="tab"
        aria-selected={isDropdownActive}
        aria-haspopup="listbox"
        aria-expanded={dropdownOpen}
        aria-label={dropdown.ariaLabel ?? dropdown.label}
        tabIndex={isDropdownActive || !normalizedOptions.some((o) => o.value === active) ? 0 : -1}
        onClick={handleToggleDropdown}
        className={`pressable flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider transition-[border-color,background-color,color,box-shadow] duration-150 ${
          isDropdownActive
            ? styles.active
            : "border-rule text-muted hover:border-rose/30 hover:bg-panel/50"
        }`}
      >
        <span>{dropdownLabel}</span>
        <ChevronIcon open={dropdownOpen} />
      </button>

      {dropdownOpen && (
        <div
          role="listbox"
          aria-label={dropdown.ariaLabel ?? dropdown.label}
          className={`absolute top-[calc(100%+6px)] z-50 max-h-56 w-28 overflow-y-auto rounded-2xl border border-rule bg-card py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)] animate-fade-in ${
            showDropdownAfterFirst ? "left-0" : "right-0"
          }`}
        >
          {dropdown.options.map((option) => {
            const isActive = option.value === active

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isActive}
                tabIndex={0}
                onClick={() => handleSelectDropdownOption(option.value)}
                className={`flex w-full items-center px-3.5 py-2 text-left font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider transition-colors duration-100 ${
                  isActive
                    ? styles.menuActive
                    : "text-muted hover:bg-panel/60 hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  ) : null

  return (
    <div
      className={`relative ${dropdownOpen ? "z-40" : "z-0"} ${showTopBorder ? "border-t border-rule" : ""} ${className}`}
    >
      {canScrollLeft && !dropdownOpen && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-bg via-bg/80 to-transparent"
          aria-hidden="true"
        />
      )}
      {canScrollRight && !dropdownOpen && (
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-bg via-bg/80 to-transparent"
          aria-hidden="true"
        />
      )}

      <div
        ref={scrollRef}
        className={dropdownOpen ? "overflow-visible" : "scrollbar-hide overflow-x-auto"}
      >
        <div
          className={`flex w-max min-w-full gap-2 px-5 ${paddingY} lg:px-6`}
          role="tablist"
          aria-label={ariaLabel}
        >
          {normalizedOptions.map((option, index) => {
            const isActive = option.value === active
            const showCount = option.count !== undefined && option.count > 0

            return (
              <Fragment key={option.value}>
                <button
                  ref={(node) => {
                    if (node) tabRefs.current.set(option.value, node)
                    else tabRefs.current.delete(option.value)
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => {
                    setDropdownOpen(false)
                    onChange(option.value)
                  }}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  className={`pressable flex shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 py-2 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider transition-[border-color,background-color,color,box-shadow] duration-150 ${
                    isActive
                      ? styles.active
                      : "border-rule text-muted hover:border-rose/30 hover:bg-panel/50"
                  }`}
                >
                  <span>{option.label}</span>
                  {showCount && (
                    <span
                      className={`min-w-[1.125rem] rounded-full px-1.5 py-px text-[9px] leading-tight tracking-normal ${
                        isActive ? styles.countActive : styles.countInactive
                      }`}
                      aria-hidden="true"
                    >
                      {option.count}
                    </span>
                  )}
                </button>
                {showDropdownAfterFirst && index === 0 ? dropdownMenu : null}
              </Fragment>
            )
          })}

          {showDropdownAtEnd ? dropdownMenu : null}
        </div>
      </div>
    </div>
  )
}
