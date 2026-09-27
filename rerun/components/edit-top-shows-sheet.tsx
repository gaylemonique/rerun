"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import type { Show } from "@/lib/types"
import { isTopShowCandidate, TOP_SHOWS_LIMIT } from "@/lib/user-library"
import { ShowPoster } from "./show-poster"

type EditTopShowsSheetProps = {
  open: boolean
  onClose: () => void
  topShows: Show[]
  libraryShows: Show[]
  onChange: (tmdbIds: number[]) => void
}

export const EditTopShowsSheet = ({
  open,
  onClose,
  topShows,
  libraryShows,
  onChange,
}: EditTopShowsSheetProps) => {
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    if (open) {
      setClosing(false)
      setMounted(true)
      const frame = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(frame)
    }

    if (!mounted) return

    setClosing(true)
    setVisible(false)
    const timer = setTimeout(() => {
      setMounted(false)
      setClosing(false)
    }, 280)
    return () => clearTimeout(timer)
  }, [open, mounted])

  useEffect(() => {
    if (!mounted) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mounted])

  if (!mounted || typeof document === "undefined") return null

  const topIds = topShows.map((show) => show.tmdbId)
  const isFull = topIds.length >= TOP_SHOWS_LIMIT
  // Liked and highly rated shows are the likeliest picks, so they come first.
  const others = libraryShows
    .filter((show) => !topIds.includes(show.tmdbId))
    .sort((a, b) => Number(isTopShowCandidate(b)) - Number(isTopShowCandidate(a)))

  const handleRemove = (show: Show) => onChange(topIds.filter((id) => id !== show.tmdbId))
  const handleAdd = (show: Show) => {
    if (isFull) return
    onChange([...topIds, show.tmdbId])
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end lg:items-center lg:justify-center lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Edit top 4 shows"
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
        className={`relative max-h-[min(85dvh,640px)] w-full overflow-hidden rounded-t-2xl bg-bg shadow-[0_-8px_32px_rgba(59,44,48,0.12)] lg:max-w-md lg:rounded-2xl lg:shadow-[0_16px_48px_rgba(59,44,48,0.18)] ${
          visible
            ? "animate-slide-up lg:animate-scale-in"
            : closing
              ? "animate-slide-down lg:animate-fade-out"
              : "translate-y-full opacity-0"
        }`}
      >
        <div className="flex justify-center pt-3 lg:hidden" aria-hidden="true">
          <div className="sheet-handle" />
        </div>

        <div className="flex items-center justify-between border-b border-rule px-4 pb-4 pt-1">
          <div>
            <h2 className="font-[family-name:var(--font-anton)] text-xl tracking-wide text-ink">
              Edit Top 4
            </h2>
            <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
              {topIds.length} of {TOP_SHOWS_LIMIT} picked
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

        <div className="scrollbar-hide max-h-[min(70dvh,540px)] overflow-y-auto px-4 py-3 pb-8">
          {topShows.length === 0 ? (
            <p className="py-4 text-[13px] text-muted">
              No shows picked. Add up to {TOP_SHOWS_LIMIT} from your library below.
            </p>
          ) : (
            topShows.map((show, index) => (
              <ShowRow key={show.id} show={show} label={`${index + 1}`}>
                <button
                  type="button"
                  aria-label={`Remove ${show.title} from your top 4`}
                  onClick={() => handleRemove(show)}
                  className="pressable shrink-0 rounded-full border border-rule px-3 py-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted hover:border-rose/30 hover:bg-rose/10 hover:text-rose-deep"
                >
                  Remove
                </button>
              </ShowRow>
            ))
          )}

          {others.length > 0 && (
            <>
              <h3 className="mt-5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
                {isFull ? "Remove a show to add another" : "Add from your library"}
              </h3>
              {others.map((show) => (
                <ShowRow key={show.id} show={show}>
                  <button
                    type="button"
                    aria-label={`Add ${show.title} to your top 4`}
                    disabled={isFull}
                    onClick={() => handleAdd(show)}
                    className="pressable shrink-0 rounded-full border border-rule px-3 py-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-ink hover:border-rose/30 hover:text-rose-deep disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Add
                  </button>
                </ShowRow>
              ))}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

const ShowRow = ({
  show,
  label,
  children,
}: {
  show: Show
  label?: string
  children: React.ReactNode
}) => (
  <div className="flex items-center gap-3 border-b border-rule py-3 last:border-b-0">
    {label && (
      <span className="w-4 shrink-0 text-center font-[family-name:var(--font-space-mono)] text-[11px] text-muted">
        {label}
      </span>
    )}
    <ShowPoster show={show} className="h-14 w-10 shrink-0" rounded="rounded" size="sm" />
    <div className="min-w-0 flex-1">
      <p className="truncate font-medium text-ink">{show.title}</p>
      <p className="font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-wider text-muted">
        {show.genre} · {show.year}
      </p>
    </div>
    {children}
  </div>
)
