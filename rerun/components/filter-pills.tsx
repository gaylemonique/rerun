"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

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
      "border-olive bg-olive text-bg shadow-[0_2px_8px_rgba(101,105,55,0.25)]",
    countActive: "bg-bg/20 text-bg",
    countInactive: "bg-rule/60 text-muted",
  },
  rose: {
    active:
      "border-rose-deep bg-card text-rose-deep shadow-[0_2px_8px_rgba(169,110,123,0.2)]",
    countActive: "bg-rose-deep/15 text-rose-deep",
    countInactive: "bg-rule/60 text-muted",
  },
} as const

export const FilterPills = <T extends string>({
  options,
  active,
  onChange,
  variant = "olive",
  compact = false,
  ariaLabel = "Filters",
  className = "",
  showTopBorder = false,
}: FilterPillsProps<T>) => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<Map<T, HTMLButtonElement>>(new Map())
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const normalizedOptions = useMemo(() => normalizeOptions(options), [options])
  const styles = variantStyles[variant]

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
  }, [updateScrollState, normalizedOptions])

  useEffect(() => {
    const activeTab = tabRefs.current.get(active)
    activeTab?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    })
  }, [active])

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

  const paddingY = compact ? "py-2.5" : "py-3.5"

  return (
    <div
      className={`relative ${showTopBorder ? "border-t border-rule" : ""} ${className}`}
    >
      {canScrollLeft && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-bg via-bg/80 to-transparent"
          aria-hidden="true"
        />
      )}
      {canScrollRight && (
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-bg via-bg/80 to-transparent"
          aria-hidden="true"
        />
      )}

      <div ref={scrollRef} className="scrollbar-hide overflow-x-auto">
        <div
          className={`flex w-max min-w-full gap-2 px-5 ${paddingY} lg:px-6`}
          role="tablist"
          aria-label={ariaLabel}
        >
          {normalizedOptions.map((option, index) => {
            const isActive = option.value === active
            const showCount = option.count !== undefined && option.count > 0

            return (
              <button
                key={option.value}
                ref={(node) => {
                  if (node) tabRefs.current.set(option.value, node)
                  else tabRefs.current.delete(option.value)
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onChange(option.value)}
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
            )
          })}
        </div>
      </div>
    </div>
  )
}
