"use client"

import { useState } from "react"
import type {
  ActivityItem,
  Review,
  Show,
  SocialActivityItem,
  UserProfile,
} from "@/lib/types"
import { buildActivityFeed } from "@/lib/user-stats"
import { formatReviewDate, getReviewLabel } from "@/lib/user-reviews"
import { MobileHeader } from "../mobile-header"
import { ShowPoster } from "../show-poster"
import { StarRating } from "../ui"
import { UserAvatar } from "../user-avatar"

const activityIcon: Record<string, string> = {
  logged: "▶",
  reviewed: "★",
  liked: "♥",
  watchlist: "+",
}

type ActivityFeedTab = "you" | "following"

type ActivityScreenProps = {
  shows: Show[]
  reviews: Review[]
  profile: UserProfile
  followingFeed: SocialActivityItem[]
  followingLoading: boolean
  onFindPeople: () => void
  onViewProfile: (userId: string) => void
  onEditReview: (review: Review, show: Show) => void
}

export const ActivityScreen = ({
  shows,
  reviews,
  profile,
  followingFeed,
  followingLoading,
  onFindPeople,
  onViewProfile,
  onEditReview,
}: ActivityScreenProps) => {
  const [activeTab, setActiveTab] = useState<ActivityFeedTab>("you")
  const activityFeed = buildActivityFeed(shows, reviews)

  return (
    <div className="flex flex-col">
      <MobileHeader
        profile={profile}
        title="Activity"
        subtitle="Your logs and updates from people you follow"
      />

      <div className="px-4 pt-4 lg:px-6">
        <div className="flex gap-2 rounded-full border border-rule bg-panel/40 p-1">
          {(["you", "following"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              aria-pressed={activeTab === tab}
              className={`pressable flex-1 rounded-full py-2 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider transition-colors ${
                activeTab === tab
                  ? "bg-bg text-rose-deep shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {tab === "you" ? "You" : "Following"}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "you" ? (
        <YouFeed
          activityFeed={activityFeed}
          shows={shows}
          reviews={reviews}
          onEditReview={onEditReview}
        />
      ) : (
        <FollowingFeed
          items={followingFeed}
          loading={followingLoading}
          onFindPeople={onFindPeople}
          onViewProfile={onViewProfile}
        />
      )}

      <footer className="border-t border-rule px-4 py-5 text-center font-[family-name:var(--font-space-mono)] text-[10.5px] uppercase tracking-wider text-muted">
        Rerun — your diary
      </footer>
    </div>
  )
}

type YouFeedProps = {
  activityFeed: ActivityItem[]
  shows: Show[]
  reviews: Review[]
  onEditReview: (review: Review, show: Show) => void
}

const YouFeed = ({ activityFeed, shows, reviews, onEditReview }: YouFeedProps) => (
  <>
    <section className="px-4 pt-5 pb-4 lg:px-6">
      <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
        Recent
      </h2>
      <div className="mt-4 flex flex-col gap-3.5 lg:grid lg:grid-cols-2 lg:gap-4 xl:grid-cols-3">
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

    <section className="border-t border-rule px-4 py-5 lg:px-6">
      <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
        Your Reviews
      </h2>
      <div className="mt-4 flex flex-col gap-3">
        {reviews.length > 0 ? (
          reviews.map((review, index) => (
            <ReviewCard
              key={review.id}
              review={review}
              show={shows.find((s) => s.tmdbId === review.tmdbId)}
              index={index}
              onEdit={onEditReview}
            />
          ))
        ) : (
          <p className="animate-fade-in rounded-xl border border-rule bg-panel/30 p-5 text-[13px] leading-relaxed text-muted">
            No reviews yet. Rate a show or review an episode to leave your first review.
          </p>
        )}
      </div>
    </section>
  </>
)

type FollowingFeedProps = {
  items: SocialActivityItem[]
  loading: boolean
  onFindPeople: () => void
  onViewProfile: (userId: string) => void
}

const FollowingFeed = ({
  items,
  loading,
  onFindPeople,
  onViewProfile,
}: FollowingFeedProps) => (
  <section className="px-4 pt-5 pb-4 lg:px-6">
    <h2 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
      From people you follow
    </h2>

    {loading && (
      <div className="mt-4 flex flex-col gap-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-20 animate-pulse rounded-xl border border-rule bg-panel/40"
          />
        ))}
      </div>
    )}

    {!loading && items.length === 0 && (
      <div className="mt-4 rounded-xl border border-rule bg-panel/30 p-5">
        <p className="text-[13px] leading-relaxed text-muted">
          Follow other members to see their logs, likes, and watchlist updates here.
        </p>
        <button
          type="button"
          onClick={onFindPeople}
          className="pressable mt-4 rounded-full bg-olive px-5 py-2.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-cream hover:bg-olive-deep"
        >
          Find people to follow
        </button>
      </div>
    )}

    <div className="mt-4 flex flex-col gap-3.5 lg:grid lg:grid-cols-2 lg:gap-4 xl:grid-cols-3">
      {!loading &&
        items.map((item, index) => (
          <SocialActivityCard
            key={`${item.userId}-${item.id}`}
            item={item}
            index={index}
            onViewProfile={() => onViewProfile(item.userId)}
          />
        ))}
    </div>
  </section>
)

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
      className={`pressable flex items-start gap-4 rounded-xl border border-rule bg-bg p-4 transition-colors hover:border-rose/20 hover:bg-panel/30 animate-slide-in-left ${staggerClasses[Math.min(index, 5)]}`}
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

type ReviewCardProps = {
  review: Review
  show?: Show
  index: number
  onEdit: (review: Review, show: Show) => void
}

const ReviewCard = ({ review, show, index, onEdit }: ReviewCardProps) => {
  if (!show) return null

  return (
    <article
      className={`flex items-start gap-4 rounded-xl border border-rule bg-bg p-4 animate-slide-in-left ${staggerClasses[Math.min(index, 5)]}`}
    >
      <ShowPoster show={show} className="h-14 w-10 shrink-0" rounded="rounded" size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{review.showTitle}</p>
        <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-wider text-muted">
          {getReviewLabel(review)} · {formatReviewDate(review.date)}
        </p>
        <div className="mt-1.5">
          <StarRating rating={review.rating} />
        </div>
        {review.text && (
          <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted">{review.text}</p>
        )}
      </div>
      <button
        type="button"
        aria-label={`Edit or delete your ${getReviewLabel(review)} review of ${review.showTitle}`}
        onClick={() => onEdit(review, show)}
        className="pressable shrink-0 rounded-full border border-rule px-3 py-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted hover:border-rose/30 hover:text-rose-deep"
      >
        Edit
      </button>
    </article>
  )
}

type SocialActivityCardProps = {
  item: SocialActivityItem
  index: number
  onViewProfile: () => void
}

const SocialActivityCard = ({ item, index, onViewProfile }: SocialActivityCardProps) => (
  <article
    className={`rounded-xl border border-rule bg-bg p-4 animate-slide-in-left ${staggerClasses[Math.min(index, 5)]}`}
  >
    <button
      type="button"
      onClick={onViewProfile}
      className="pressable flex w-full items-center gap-2 text-left"
      aria-label={`View ${item.displayName}'s profile`}
    >
      <UserAvatar
        profile={{
          id: item.userId,
          username: item.username,
          displayName: item.displayName,
          favoriteGenres: [],
          createdAt: "",
          isPrivate: false,
          followsPrivate: false,
        }}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{item.displayName}</p>
        <p className="truncate font-[family-name:var(--font-space-mono)] text-[9px] text-muted">
          @{item.username}
        </p>
      </div>
    </button>

    <div className="mt-3 flex items-start gap-3">
      <span className="text-sm text-rose-deep" aria-hidden="true">
        {activityIcon[item.type]}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{item.showTitle}</p>
        <p className="mt-0.5 text-[13px] text-muted">{item.detail}</p>
        <p className="mt-1 font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-wider text-muted">
          {item.date}
        </p>
      </div>
    </div>
  </article>
)
