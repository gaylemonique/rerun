"use client"

import { useEffect, useState } from "react"
import type { Show } from "@/lib/types"
import { ShowPoster } from "./show-poster"

type LogEpisodeSheetProps = {
  open: boolean
  onClose: () => void
  onSelectShow: (show: Show) => void
  watchingShows: Show[]
}

export const LogEpisodeSheet = ({
  open,
  onClose,
  onSelectShow,
  watchingShows,
}: LogEpisodeSheetProps) => {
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
      className="absolute inset-0 z-30 flex flex-col justify-end lg:items-center lg:justify-center lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Log episode"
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
        className={`relative max-h-[min(75dvh,520px)] w-full overflow-hidden rounded-t-2xl bg-bg shadow-[0_-8px_32px_rgba(59,44,48,0.12)] lg:max-h-[min(80dvh,560px)] lg:max-w-md lg:rounded-2xl lg:shadow-[0_16px_48px_rgba(59,44,48,0.18)] ${
          visible ? "animate-slide-up lg:animate-scale-in" : "animate-slide-down lg:animate-fade-out"
        }`}
      >
        <div className="flex justify-center pt-3 lg:hidden" aria-hidden="true">
          <div className="sheet-handle" />
        </div>

        <div className="flex items-center justify-between border-b border-rule px-4 pb-4 pt-1">
          <h2 className="font-[family-name:var(--font-anton)] text-xl tracking-wide text-ink">
            Log Episode
          </h2>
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
          Pick a show you&apos;re watching
        </p>

        <div className="scrollbar-hide max-h-[50dvh] overflow-y-auto px-4 py-3 pb-8">
          {watchingShows.length === 0 && (
            <p className="animate-fade-in py-8 text-center text-sm text-muted">
              No shows in progress. Add one from Discover.
            </p>
          )}
          {watchingShows.map((show, index) => (
            <button
              key={show.id}
              type="button"
              onClick={() => {
                onSelectShow(show)
                onClose()
              }}
              className={`pressable flex w-full items-center gap-3 rounded-lg border-b border-rule py-3 text-left last:border-b-0 hover:bg-panel/40 animate-slide-in-left ${staggerClass(index)}`}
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
                  Next: S{show.currentSeason}E{(show.currentEpisode ?? 0) + 1}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-olive px-3 py-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-cream">
                Log
              </span>
            </button>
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
