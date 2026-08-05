"use client"

import { useEffect, useState } from "react"
import type { Show } from "@/lib/types"
import { ShowPoster } from "./show-poster"

type EditWatchlistSheetProps = {
  open: boolean
  onClose: () => void
  watchlistShows: Show[]
  onShowPress: (show: Show) => void
  onRemoveFromWatchlist: (show: Show) => void
}

export const EditWatchlistSheet = ({
  open,
  onClose,
  watchlistShows,
  onShowPress,
  onRemoveFromWatchlist,
}: EditWatchlistSheetProps) => {
  const [mounted, setMounted] = useState(open)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (open) {
      setMounted(true)
      const frame = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(frame)
    }

    setVisible(false)
    const timer = setTimeout(() => setMounted(false), 280)
    return () => clearTimeout(timer)
  }, [open])

  if (!mounted) return null

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Edit watchlist"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className={`pressable absolute inset-0 bg-ink/40 ${
          visible ? "animate-fade-in" : "animate-fade-out"
        }`}
      />

      <div
        className={`relative max-h-[min(80dvh,560px)] overflow-hidden rounded-t-2xl bg-bg shadow-[0_-8px_32px_rgba(59,44,48,0.12)] ${
          visible ? "animate-slide-up" : "animate-slide-down"
        }`}
      >
        <div className="flex justify-center pt-3" aria-hidden="true">
          <div className="sheet-handle" />
        </div>

        <div className="flex items-center justify-between border-b border-rule px-4 pb-4 pt-1">
          <div>
            <h2 className="font-[family-name:var(--font-anton)] text-xl tracking-wide text-ink">
              Edit Watchlist
            </h2>
            <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
              {watchlistShows.length} show{watchlistShows.length === 1 ? "" : "s"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="pressable flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-panel"
          >
            ✕
          </button>
        </div>

        <p className="px-4 pt-3 text-[13px] text-muted">
          Tap a show to open it, or remove shows you no longer want to watch.
        </p>

        <div className="scrollbar-hide max-h-[55dvh] overflow-y-auto px-4 py-3 pb-8">
          {watchlistShows.length === 0 && (
            <p className="animate-fade-in py-8 text-center text-sm text-muted">
              Your watchlist is empty. Add shows from Discover.
            </p>
          )}
          {watchlistShows.map((show, index) => (
            <div
              key={show.id}
              className={`flex items-center gap-3 border-b border-rule py-3 last:border-b-0 animate-slide-in-left ${staggerClass(index)}`}
            >
              <button
                type="button"
                onClick={() => {
                  onShowPress(show)
                  onClose()
                }}
                className="pressable flex min-w-0 flex-1 items-center gap-3 text-left hover:opacity-80"
              >
                <ShowPoster
                  show={show}
                  className="h-14 w-10 shrink-0"
                  rounded="rounded"
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{show.title}</p>
                  <p className="font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-wider text-muted">
                    {show.genre} · {show.year}
                  </p>
                </div>
              </button>
              <button
                type="button"
                aria-label={`Remove ${show.title} from watchlist`}
                onClick={() => onRemoveFromWatchlist(show)}
                className="pressable shrink-0 rounded-full border border-rule px-3 py-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted hover:border-rose/30 hover:bg-rose/10 hover:text-rose-deep"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const staggerClass = (index: number) => {
  const classes = [
    "stagger-1",
    "stagger-2",
    "stagger-3",
    "stagger-4",
    "stagger-5",
    "stagger-6",
  ] as const
  return classes[Math.min(index, 5)]
}
