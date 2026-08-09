"use client"

import { colorPalettes, type ColorPalette } from "@/lib/palette"
import { useTheme } from "./theme-provider"

type PalettePickerProps = {
  className?: string
}

export const PalettePicker = ({ className = "" }: PalettePickerProps) => {
  const { palette, setPalette } = useTheme()

  const handleSelect = (next: ColorPalette) => {
    setPalette(next)
  }

  const handleKeyDown = (
    event: React.KeyboardEvent,
    next: ColorPalette
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      handleSelect(next)
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label="Color palette"
      className={`grid grid-cols-2 gap-3 ${className}`}
    >
      {colorPalettes.map((option) => {
        const isActive = palette === option.id

        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={`${option.label} palette`}
            tabIndex={0}
            onClick={() => handleSelect(option.id)}
            onKeyDown={(event) => handleKeyDown(event, option.id)}
            className={`pressable rounded-2xl border px-3.5 py-3 text-left transition-colors ${
              isActive
                ? "border-rose bg-panel/50 shadow-[0_0_0_1px_rgba(169,110,123,0.25)]"
                : "border-rule bg-bg hover:border-rose/40 hover:bg-panel/30"
            }`}
          >
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {option.swatches.map((swatch) => (
                <span
                  key={swatch}
                  className="h-5 w-5 rounded-full border border-rule/60 shadow-sm"
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
            <p className="mt-2.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-ink">
              {option.label}
            </p>
            <p className="mt-0.5 text-[12px] leading-snug text-muted">{option.description}</p>
          </button>
        )
      })}
    </div>
  )
}
