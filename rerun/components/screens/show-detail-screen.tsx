"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import type { EpisodeDisplay } from "@/lib/tmdb/mappers"
import { getBackdropUrl, getPosterUrl } from "@/lib/tmdb/images"
import { fetchShowDetail, fetchShowEpisodes } from "@/lib/tmdb/hooks"
import type { Review, Show } from "@/lib/types"
import { isCurrentlyWatching } from "@/lib/user-library"
import { formatReviewDate, getEpisodeReview, getReviewLabel } from "@/lib/user-reviews"
import { StarRating, getPosterClass } from "../ui"
import { EpisodeStill } from "../episode-still"
import { FilterPills } from "../filter-pills"
import { MobileHeader } from "../mobile-header"
import { Skeleton } from "../skeleton"

type ShowDetailScreenProps = {
  show: Show
  reviews: Review[]
  userInitials: string
  onBack: () => void
  onToggleLike: () => void
  onToggleWatchlist: () => void
  onLogEpisode: (season?: number, episode?: number) => void
  onUndoEpisode: (previousSeasonEpisodeCount?: number) => void
  onRate: (rating: number) => void
  onWriteReview: () => void
  onWriteEpisodeReview: (season: number, episode: number) => void
}

type EpisodeRowProps = EpisodeDisplay & {
  index: number
  isLatestLogged: boolean
  hasReview: boolean
  onLog: () => void
  onUndo: () => void
  onReview: () => void
}

const EpisodeRow = ({
  season,
  episode,
  title,
  watched,
  stillPath,
  index,
  isLatestLogged,
  hasReview,
  onLog,
  onUndo,
  onReview,
}: EpisodeRowProps) => (
  <div
    className={`flex items-center gap-3 border-b border-rule py-3 last:border-b-0 animate-slide-in-left ${["stagger-1", "stagger-2", "stagger-3", "stagger-4", "stagger-5", "stagger-6"][Math.min(index, 5)]}`}
  >
    <div className="relative shrink-0">
      <EpisodeStill title={title} stillPath={stillPath} />
      {watched && (
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-olive-deep text-[9px] text-cream animate-scale-in">
          ✓
        </span>
      )}
    </div>
    <div className="min-w-0 flex-1">
      <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
        S{season}E{episode}
        {watched && " · Watched"}
        {hasReview && " · Reviewed"}
      </p>
      <p className="truncate text-sm text-ink">{title}</p>
    </div>
    <button
      type="button"
      aria-label={hasReview ? `Edit review for ${title}` : `Review ${title}`}
      onClick={onReview}
      className={`pressable shrink-0 rounded-full px-2.5 py-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider ${
        hasReview
          ? "bg-rose/15 text-rose-deep"
          : "border border-rule text-muted hover:border-rose/30 hover:bg-panel/40"
      }`}
    >
      {hasReview ? "★" : "Review"}
    </button>
    {!watched && (
      <button
        type="button"
        aria-label={`Log ${title}`}
        onClick={onLog}
        className="pressable shrink-0 rounded-full bg-olive px-3 py-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-cream hover:bg-olive-deep"
      >
        Log
      </button>
    )}
    {isLatestLogged && (
      <button
        type="button"
        aria-label={`Undo log for ${title}`}
        onClick={onUndo}
        className="pressable shrink-0 rounded-full border border-rule px-3 py-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted hover:border-rose/30 hover:bg-panel/40"
      >
        Undo
      </button>
    )}
  </div>
)

export const ShowDetailScreen = ({
  show: initialShow,
  reviews,
  userInitials,
  onBack,
  onToggleLike,
  onToggleWatchlist,
  onLogEpisode,
  onUndoEpisode,
  onRate,
  onWriteReview,
  onWriteEpisodeReview,
}: ShowDetailScreenProps) => {
  const [show, setShow] = useState(initialShow)
  const [episodes, setEpisodes] = useState<EpisodeDisplay[]>([])
  const [detailLoading, setDetailLoading] = useState(true)
  const [episodesLoading, setEpisodesLoading] = useState(true)
  const [selectedSeason, setSelectedSeason] = useState(
    () => initialShow.currentSeason ?? 1
  )

  const seasonOptions = useMemo(() => {
    const count = Math.max(show.seasons, 1)
    return Array.from({ length: count }, (_, index) => `S${index + 1}`)
  }, [show.seasons])

  const selectedSeasonLabel = `S${selectedSeason}`

  useEffect(() => {
    setShow((prev) => ({ ...prev, ...initialShow }))
  }, [initialShow])

  useEffect(() => {
    if (initialShow.currentSeason) {
      setSelectedSeason(initialShow.currentSeason)
    }
  }, [initialShow.tmdbId, initialShow.currentSeason])

  useEffect(() => {
    let cancelled = false

    const loadDetail = async () => {
      setDetailLoading(true)
      try {
        const detail = await fetchShowDetail(initialShow.tmdbId)
        if (cancelled) return
        setShow({ ...detail, ...initialShow, seasons: detail.seasons, episodes: detail.episodes })
      } catch {
        if (!cancelled) setShow(initialShow)
      } finally {
        if (!cancelled) setDetailLoading(false)
      }
    }

    loadDetail()
    return () => {
      cancelled = true
    }
  }, [initialShow.tmdbId])

  useEffect(() => {
    let cancelled = false

    const loadEpisodes = async () => {
      setEpisodesLoading(true)
      try {
        const seasonEpisodes = await fetchShowEpisodes(initialShow.tmdbId, selectedSeason)
        if (cancelled) return

        const currentSeason = initialShow.currentSeason ?? 0
        const currentEpisode = initialShow.currentEpisode ?? 0

        setEpisodes(
          seasonEpisodes.map((episode) => ({
            ...episode,
            watched:
              episode.season < currentSeason ||
              (episode.season === currentSeason && episode.episode <= currentEpisode),
          }))
        )
      } catch {
        if (!cancelled) setEpisodes([])
      } finally {
        if (!cancelled) setEpisodesLoading(false)
      }
    }

    loadEpisodes()
    return () => {
      cancelled = true
    }
  }, [
    initialShow.tmdbId,
    initialShow.currentSeason,
    initialShow.currentEpisode,
    selectedSeason,
  ])

  const backdropUrl = getBackdropUrl(show.backdropPath ?? show.posterPath)
  const posterFallbackUrl = getPosterUrl(show.posterPath, "w780")
  const isOnWatchlist = show.watchlist || show.status === "plan"

  const handleLogNextEpisode = () => {
    onLogEpisode()
  }

  const handleUndoLastEpisode = async () => {
    const season = initialShow.currentSeason ?? 1
    const episode = initialShow.currentEpisode ?? 0
    if (episode <= 0) return

    let previousSeasonEpisodeCount: number | undefined
    if (episode === 1 && season > 1) {
      try {
        const previousSeasonEpisodes = await fetchShowEpisodes(
          initialShow.tmdbId,
          season - 1
        )
        previousSeasonEpisodeCount = previousSeasonEpisodes.length
      } catch {
        previousSeasonEpisodeCount = undefined
      }
    }

    onUndoEpisode(previousSeasonEpisodeCount)
  }

  const canUndo = (initialShow.currentEpisode ?? 0) > 0

  const showReviews = reviews.filter((r) => r.tmdbId === initialShow.tmdbId)

  return (
    <div className="flex flex-col pb-8 lg:max-w-3xl">
      <MobileHeader
        showBack
        title={show.title}
        subtitle={`${show.genre} · ${show.year}`}
        onBack={onBack}
      />

      <div className="animate-scale-in relative mx-4 mt-4 aspect-[16/9] overflow-hidden rounded-xl bg-panel shadow-[0_8px_24px_rgba(59,44,48,0.12)] lg:mx-6">
        {backdropUrl ? (
          <Image
            src={backdropUrl}
            alt={show.title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
            preload
          />
        ) : posterFallbackUrl ? (
          <Image
            src={posterFallbackUrl}
            alt={show.title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-top"
            preload
          />
        ) : (
          <div
            className={`absolute inset-0 ${getPosterClass(show.theme)}`}
            aria-hidden="true"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(59,44,48,0.85)] via-[rgba(59,44,48,0.2)] to-transparent" />
        <div className="absolute bottom-4 left-4 right-4">
          <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-cream/75">
            {show.network} · {show.seasons} seasons · {show.episodes} eps
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-anton)] text-[clamp(20px,5vw,28px)] tracking-wide text-cream">
            {show.title}
          </h2>
        </div>
      </div>

      <div className="flex animate-fade-in items-center justify-between gap-4 px-4 py-4">
        <div>
          <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
            Your rating
          </p>
          <div className="mt-1 flex items-center gap-2">
            <StarRating
              rating={show.rating || 0}
              size="md"
              interactive
              onChange={onRate}
            />
            {show.rating > 0 && (
              <span className="text-sm font-medium text-ink">{show.rating}</span>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
            Avg rating
          </p>
          <div className="mt-1 flex items-center justify-end gap-2">
            <StarRating rating={show.avgRating} size="md" />
            <span className="text-sm font-medium text-ink">{show.avgRating}</span>
          </div>
        </div>
      </div>

      <div className="flex gap-2 px-4 pb-4">
        <button
          type="button"
          aria-label={show.liked ? "Unlike show" : "Like show"}
          aria-pressed={show.liked}
          onClick={onToggleLike}
          className={`pressable flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider ${
            show.liked
              ? "bg-rose-deep text-cream shadow-[0_2px_8px_rgba(169,110,123,0.3)]"
              : "border border-rule text-muted hover:border-rose/30 hover:bg-panel/40"
          }`}
        >
          ♥ {show.liked ? "Liked" : "Like"}
        </button>
        <button
          type="button"
          aria-label={isOnWatchlist ? "Remove from watchlist" : "Add to watchlist"}
          aria-pressed={isOnWatchlist}
          onClick={onToggleWatchlist}
          className={`pressable flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider ${
            isOnWatchlist
              ? "bg-olive text-cream shadow-[0_2px_8px_rgba(101,105,55,0.3)]"
              : "border border-rule text-muted hover:border-olive/30 hover:bg-panel/40"
          }`}
        >
          {isOnWatchlist ? "✓ Watchlist" : "+ Watchlist"}
        </button>
        <button
          type="button"
          aria-label="Log next episode"
          onClick={handleLogNextEpisode}
          className="pressable flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-bg shadow-[0_2px_8px_rgba(59,44,48,0.2)] hover:bg-ink/90"
        >
          Log ep
        </button>
      </div>

      {show.status === "completed" && canUndo && (
        <div className="mx-4 mb-4 flex justify-end px-1">
          <button
            type="button"
            aria-label="Undo last logged episode"
            onClick={handleUndoLastEpisode}
            className="pressable font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted hover:text-rose-deep"
          >
            Undo last episode
          </button>
        </div>
      )}

      {show.progress !== undefined && isCurrentlyWatching(show) && (
        <div className="mx-4 mb-4 animate-fade-in rounded-xl bg-panel/60 px-4 py-3">
          <div className="flex items-center justify-between">
            <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
              Progress
            </p>
            <div className="flex items-center gap-3">
              {canUndo && (
                <button
                  type="button"
                  aria-label="Undo last logged episode"
                  onClick={handleUndoLastEpisode}
                  className="pressable font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted hover:text-rose-deep"
                >
                  Undo last
                </button>
              )}
              <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-rose-deep">
                S{show.currentSeason}E{show.currentEpisode}
              </p>
            </div>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rule">
            <div
              className="progress-fill h-full rounded-full bg-rose-deep"
              style={{ width: `${show.progress}%` }}
            />
          </div>
        </div>
      )}

      <section className="animate-fade-in px-4 pb-4">
        <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          Synopsis
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{show.synopsis}</p>
        <p className="mt-2 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
          Created by {show.creator}
        </p>
      </section>

      <section className="border-t border-rule py-4">
        <div className="px-4">
          <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Episodes
          </h3>
          {!episodesLoading && episodes.length > 0 && (
            <p className="mt-1 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
              {episodes.length} episode{episodes.length === 1 ? "" : "s"} · Season {selectedSeason}
            </p>
          )}
        </div>

        {show.seasons > 1 && (
          <div className="mt-3">
            <FilterPills
              options={seasonOptions}
              active={selectedSeasonLabel}
              onChange={(label) => setSelectedSeason(parseInt(label.slice(1), 10))}
              compact
              ariaLabel="Season filters"
            />
          </div>
        )}

        {detailLoading || episodesLoading ? (
          <div className="mt-3 space-y-3 px-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <Skeleton className="h-12 w-[72px] shrink-0 rounded" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : episodes.length > 0 ? (
          <div className="mt-2 px-4">
            {episodes.map((ep, index) => (
              <EpisodeRow
                key={`${ep.season}-${ep.episode}`}
                {...ep}
                index={index}
                isLatestLogged={
                  ep.season === (initialShow.currentSeason ?? 0) &&
                  ep.episode === (initialShow.currentEpisode ?? 0)
                }
                hasReview={Boolean(
                  getEpisodeReview(reviews, initialShow.tmdbId, ep.season, ep.episode)
                )}
                onLog={() => onLogEpisode(ep.season, ep.episode)}
                onUndo={handleUndoLastEpisode}
                onReview={() => onWriteEpisodeReview(ep.season, ep.episode)}
              />
            ))}
          </div>
        ) : (
          <p className="mt-3 px-4 text-sm text-muted">No episodes available for this season.</p>
        )}
      </section>

      <section className="border-t border-rule px-4 py-4 pb-10">
        <div className="flex items-center justify-between">
          <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Reviews
          </h3>
          <button
            type="button"
            aria-label="Write a review for this show"
            onClick={onWriteReview}
            className="pressable rounded-full bg-ink px-3 py-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-bg hover:bg-ink/90"
          >
            Write review
          </button>
        </div>

        {showReviews.length === 0 ? (
          <p className="mt-3 rounded-xl bg-card/50 p-4 text-[13px] leading-relaxed text-muted">
            No reviews yet. Rate this show or review a specific episode to share your thoughts.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {showReviews.map((review) => (
              <article
                key={review.id}
                className="rounded-xl bg-card/50 p-4 transition-colors hover:bg-card/70"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-panel font-[family-name:var(--font-space-mono)] text-[10px] font-bold text-rose-deep">
                    {userInitials}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink">You</p>
                    <p className="font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-wider text-muted">
                      {getReviewLabel(review)} · {formatReviewDate(review.date)}
                    </p>
                  </div>
                </div>
                <div className="mt-2">
                  <StarRating rating={review.rating} />
                </div>
                {review.text && (
                  <p className="mt-2 text-[13px] leading-relaxed text-ink/80">{review.text}</p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
