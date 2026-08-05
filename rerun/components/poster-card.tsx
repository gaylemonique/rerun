"use client"

import type { Show } from "@/lib/types"
import { ShowPoster } from "./show-poster"

type PosterCardProps = {
  show: Show
  variant?: "discover" | "library"
  onPress?: () => void
  onTrack?: () => void
  index?: number
}

const staggerClasses = [
  "stagger-1",
  "stagger-2",
  "stagger-3",
  "stagger-4",
  "stagger-5",
  "stagger-6",
] as const

const getMetaLabel = (show: Show) => {
  if (show.status === "completed") return "Completed"
  if (show.status === "watching" && show.currentSeason && show.currentEpisode) {
    return `S${show.currentSeason}E${show.currentEpisode} · Watching`
  }
  if (show.status === "plan") return "Watchlist"
  return `${show.genre} · ${show.year}`
}

export const PosterCard = ({
  show,
  variant = "discover",
  onPress,
  onTrack,
  index = 0,
}: PosterCardProps) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      onPress?.()
    }
  }

  const handleTrackClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onTrack?.()
  }

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`${show.title}, ${show.genre}, ${show.year}`}
      onClick={onPress}
      onKeyDown={handleKeyDown}
      className={`surface-lift group relative aspect-[2/3] cursor-pointer overflow-hidden rounded-md animate-scale-in ${staggerClasses[Math.min(index, 5)]}`}
    >
      <ShowPoster
        show={show}
        className="h-full w-full transition-transform duration-500 ease-out group-active:scale-[1.03]"
        rounded="rounded-md"
      />

      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(59,44,48,0.8)] via-[rgba(59,44,48,0.1)] to-transparent transition-opacity duration-300 group-active:from-[rgba(59,44,48,0.85)]"
        aria-hidden="true"
      />

      {variant === "discover" && (
        <button
          type="button"
          aria-label={`Add ${show.title} to library`}
          onClick={handleTrackClick}
          className="pressable absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-bg/90 text-sm leading-none text-rose-deep shadow-sm backdrop-blur-sm hover:bg-bg hover:scale-110"
        >
          +
        </button>
      )}

      {variant === "library" && (
        <div className="absolute right-2 top-2 z-10 flex gap-1.5">
          {show.liked && (
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-deep text-[11px] text-bg animate-scale-in"
              aria-label="Liked"
            >
              ♥
            </span>
          )}
          {show.watched && (
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full bg-olive-deep text-[11px] text-bg animate-scale-in"
              aria-label="Watched"
            >
              ✓
            </span>
          )}
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 z-[1] p-2.5">
        <h3 className="font-[family-name:var(--font-anton)] text-sm leading-tight text-bg">
          {show.title}
        </h3>
        <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[8.5px] uppercase tracking-wider text-bg/75">
          {getMetaLabel(show)}
        </p>
      </div>

      {variant === "library" && show.progress !== undefined && (
        <div
          className="absolute bottom-0 left-0 right-0 z-[2] h-[3px] bg-bg/25"
          aria-hidden="true"
        >
          <div
            className="progress-fill h-full bg-rose-deep"
            style={{ width: `${show.progress}%` }}
          />
        </div>
      )}
    </article>
  )
}
