"use client"

import type { Show } from "@/lib/types"
import { PosterCard } from "./poster-card"
import { Skeleton } from "./skeleton"

export type ShowRailItem = {
  show: Show
  meta?: string
}

type ShowRailProps = {
  title: string
  subtitle?: string
  items: ShowRailItem[]
  loading?: boolean
  emptyHint?: string
  onShowPress: (show: Show) => void
  onTrackShow: (show: Show) => void
}

export const ShowRail = ({
  title,
  subtitle,
  items,
  loading = false,
  emptyHint,
  onShowPress,
  onTrackShow,
}: ShowRailProps) => {
  if (!loading && items.length === 0 && !emptyHint) return null

  return (
    <section className="pb-5" aria-label={title}>
      <div className="px-5 lg:px-6">
        <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
            {subtitle}
          </p>
        )}
      </div>

      {loading ? (
        <div className="mt-3 flex gap-3 overflow-hidden px-5 lg:px-6" aria-label={`Loading ${title}`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[2/3] w-[128px] shrink-0 lg:w-[150px]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="mx-5 mt-3 rounded-xl bg-card/50 p-4 text-[13px] leading-relaxed text-muted lg:mx-6">
          {emptyHint}
        </p>
      ) : (
        <ul className="scrollbar-hide mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 pb-1 lg:scroll-px-6 lg:px-6">
          {items.map(({ show, meta }, index) => (
            <li key={show.id} className="w-[128px] shrink-0 snap-start lg:w-[150px]">
              <PosterCard
                show={show}
                variant="discover"
                index={index}
                meta={meta}
                onPress={() => onShowPress(show)}
                onTrack={() => onTrackShow(show)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
