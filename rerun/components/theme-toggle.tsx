"use client"

import type { ReactNode } from "react"
import { useTheme, type Theme } from "./theme-provider"

type ThemeToggleProps = {
  variant?: "icon" | "segmented"
  className?: string
}

const SunIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
)

const MoonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M20 14.5A8.5 8.5 0 0 1 9.5 4 7 7 0 1 0 20 14.5Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

export const ThemeToggle = ({ variant = "icon", className = "" }: ThemeToggleProps) => {
  const { theme, setTheme, toggleTheme } = useTheme()

  if (variant === "segmented") {
    const options: { value: Theme; label: string; icon: ReactNode }[] = [
      { value: "light", label: "Light", icon: <SunIcon /> },
      { value: "dark", label: "Dark", icon: <MoonIcon /> },
    ]

    return (
      <div
        role="group"
        aria-label="Color theme"
        className={`flex rounded-xl border border-rule bg-panel/40 p-1 ${className}`}
      >
        {options.map((option) => {
          const isActive = theme === option.value

          return (
            <button
              key={option.value}
              type="button"
              aria-label={`${option.label} mode`}
              aria-pressed={isActive}
              onClick={() => setTheme(option.value)}
              className={`pressable flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider transition-colors ${
                isActive
                  ? "bg-bg text-rose-deep shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {option.icon}
              {option.label}
            </button>
          )
        })}
      </div>
    )
  }

  const isDark = theme === "dark"

  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      onClick={toggleTheme}
      className={`pressable flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-panel ${className}`}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
