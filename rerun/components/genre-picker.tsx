"use client"

import type { Genre } from "@/lib/types"

export const GENRE_OPTIONS: readonly Genre[] = [
  "Drama",
  "Comedy",
  "Sci-Fi",
  "Crime",
  "Horror",
  "Mystery",
  "Thriller",
  "Western",
  "Romance",
]

type GenrePickerProps = {
  selected: Genre[]
  onChange: (next: Genre[]) => void
  disabled?: boolean
}

/** 3-column grid of toggle tiles; a check mark shows selection so it isn't color alone. */
export const GenrePicker = ({ selected, onChange, disabled = false }: GenrePickerProps) => {
  const toggle = (genre: Genre) => {
    onChange(
      selected.includes(genre)
        ? selected.filter((g) => g !== genre)
        : [...selected, genre]
    )
  }

  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Favorite genres">
      {GENRE_OPTIONS.map((genre) => {
        const isSelected = selected.includes(genre)
        return (
          <button
            key={genre}
            type="button"
            aria-pressed={isSelected}
            disabled={disabled}
            onClick={() => toggle(genre)}
            className={`pressable relative flex h-16 items-end rounded-xl border px-3 pb-2.5 text-left text-[14px] font-medium transition-colors duration-150 disabled:opacity-60 ${
              isSelected
                ? "border-olive-deep bg-olive-deep text-cream shadow-[0_2px_8px_rgba(101,105,55,0.25)] dark:border-olive dark:bg-olive dark:text-bg"
                : "border-rule text-ink hover:border-rose/40 hover:bg-panel/40"
            }`}
          >
            <span
              className={`absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full border ${
                isSelected
                  ? "border-cream bg-cream text-olive-deep dark:border-bg dark:bg-bg dark:text-olive"
                  : "border-rule"
              }`}
              aria-hidden="true"
            >
              {isSelected ? (
                <svg width="10" height="10" viewBox="0 0 10 10">
                  <path
                    d="M2 5.2l2 2L8 3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : null}
            </span>
            {genre}
          </button>
        )
      })}
    </div>
  )
}
