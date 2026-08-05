"use client"

import type { ActivityItem, Show, UserProfile } from "@/lib/types"
import { buildActivityFeed } from "@/lib/user-stats"
import { MobileHeader } from "../mobile-header"
import { ShowPoster } from "../show-poster"

const activityIcon: Record<string, string> = {
  logged: "▶",
  reviewed: "★",
  liked: "♥",
  watchlist: "+",
}

type ActivityScreenProps = {
  shows: Show[]
  profile: UserProfile
}

export const ActivityScreen = ({ shows, profile }: ActivityScreenProps) => {
  const activityFeed = buildActivityFeed(shows)

  return (
    <div className="flex flex-col">
      <MobileHeader
        profile={profile}
        title="Activity"
        subtitle="Your recent logs, reviews, and lists"
      />

      <section className="px-4 pb-2 lg:px-6">
        <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          Recent
        </h2>
        <div className="mt-3 flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:gap-4 xl:grid-cols-3">
          {activityFeed.length > 0 ? (
            activityFeed.map((item, index) => (
              <ActivityCard
                key={item.id}
                item={item}
                show={shows.find((s) => s.id === item.showId)}
                index={index}
              />
            ))
          ) : (
            <p className="animate-fade-in rounded-xl border border-rule bg-panel/30 p-5 text-[13px] leading-relaxed text-muted">
              No activity yet. Start tracking shows from Discover or your Library.
            </p>
          )}
        </div>
      </section>

      <section className="border-t border-rule px-4 py-4 lg:px-6">
        <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          Your Reviews
        </h2>
        <div className="mt-3">
          <p className="animate-fade-in rounded-xl border border-rule bg-panel/30 p-5 text-[13px] leading-relaxed text-muted">
            No reviews yet. Rate a show to leave your first review.
          </p>
        </div>
      </section>

      <footer className="border-t border-rule px-4 py-5 text-center font-[family-name:var(--font-space-mono)] text-[10.5px] uppercase tracking-wider text-muted">
        Rerun — your diary
      </footer>
    </div>
  )
}

const staggerClasses = [
  "stagger-1",
  "stagger-2",
  "stagger-3",
  "stagger-4",
  "stagger-5",
  "stagger-6",
] as const

type ActivityCardProps = {
  item: ActivityItem
  show?: Show
  index: number
}

const ActivityCard = ({ item, show, index }: ActivityCardProps) => {
  if (!show) return null

  return (
    <article
      className={`pressable flex items-start gap-3 rounded-xl border border-rule bg-bg p-3 transition-colors hover:border-rose/20 hover:bg-panel/30 animate-slide-in-left ${staggerClasses[Math.min(index, 5)]}`}
    >
      <ShowPoster show={show} className="h-12 w-9" rounded="rounded" size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm text-rose-deep" aria-hidden="true">
            {activityIcon[item.type]}
          </span>
          <p className="truncate text-sm font-medium text-ink">{item.showTitle}</p>
        </div>
        <p className="mt-0.5 text-[13px] text-muted">{item.detail}</p>
        <p className="mt-1 font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-wider text-muted">
          {item.date}
        </p>
      </div>
    </article>
  )
}
