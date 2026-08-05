"use client"

import { useCallback, useEffect, useState } from "react"
import {
  fetchFollowCounts,
  fetchUserPublicShows,
  followUser,
  isFollowingUser,
  unfollowUser,
} from "@/lib/social"
import { fetchLibraryShows } from "@/lib/tmdb/hooks"
import type { FollowCounts, PublicProfile, Show, UserProfile } from "@/lib/types"
import { computeUserStats } from "@/lib/user-stats"
import { MobileHeader } from "../mobile-header"
import { ShowPoster } from "../show-poster"
import { UserAvatar } from "../user-avatar"

type PublicProfileScreenProps = {
  profile: UserProfile
  viewedProfile: PublicProfile
  isOwnProfile?: boolean
  onBack: () => void
  onShowPress?: (show: Show) => void
  onFollowChange?: () => void
}

export const PublicProfileScreen = ({
  profile,
  viewedProfile,
  isOwnProfile = false,
  onBack,
  onShowPress,
  onFollowChange,
}: PublicProfileScreenProps) => {
  const [shows, setShows] = useState<Show[]>([])
  const [loading, setLoading] = useState(true)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)
  const [counts, setCounts] = useState<FollowCounts>({ followers: 0, following: 0 })

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const [publicShows, followCounts, following] = await Promise.all([
        fetchUserPublicShows(viewedProfile.id, fetchLibraryShows),
        fetchFollowCounts(viewedProfile.id),
        isOwnProfile ? Promise.resolve(true) : isFollowingUser(viewedProfile.id),
      ])
      setShows(publicShows)
      setCounts(followCounts)
      setIsFollowing(following)
      setLoading(false)
    }
    load()
  }, [viewedProfile.id, isOwnProfile])

  const stats = computeUserStats(shows)
  const topShows = shows.filter((s) => s.liked || (s.rating ?? 0) >= 4).slice(0, 4)
  const watchingShows = shows.filter((s) => s.status === "watching").slice(0, 3)

  const handleToggleFollow = useCallback(async () => {
    if (isOwnProfile || followLoading) return

    setFollowLoading(true)
    const success = isFollowing
      ? await unfollowUser(viewedProfile.id)
      : await followUser(viewedProfile.id)

    if (success) {
      setIsFollowing(!isFollowing)
      const nextCounts = await fetchFollowCounts(viewedProfile.id)
      setCounts(nextCounts)
      onFollowChange?.()
    }
    setFollowLoading(false)
  }, [followLoading, isFollowing, isOwnProfile, onFollowChange, viewedProfile.id])

  return (
    <div className="flex min-h-full flex-col bg-bg">
      <MobileHeader
        profile={profile}
        title={viewedProfile.displayName}
        subtitle={`@${viewedProfile.username}`}
        showBack
        onBack={onBack}
      />

      <div className="flex flex-col px-4 pb-8 pt-4 lg:px-6">
        <div className="flex flex-col items-center text-center">
          <UserAvatar profile={viewedProfile} size="lg" />
          <h2 className="mt-3 font-[family-name:var(--font-anton)] text-[clamp(22px,6vw,28px)] tracking-wide text-ink">
            {viewedProfile.displayName}
          </h2>
          <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[11px] text-muted">
            @{viewedProfile.username}
          </p>
          {viewedProfile.bio && (
            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted">
              {viewedProfile.bio}
            </p>
          )}
          <p className="mt-2 text-[13px] text-muted">
            {counts.followers} followers · {counts.following} following
          </p>

          {!isOwnProfile && (
            <button
              type="button"
              disabled={followLoading}
              onClick={handleToggleFollow}
              aria-label={isFollowing ? "Unfollow" : "Follow"}
              className={`pressable mt-4 rounded-full px-8 py-2.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider transition-colors disabled:opacity-60 ${
                isFollowing
                  ? "border border-rule text-muted hover:border-rose/30 hover:text-ink"
                  : "bg-olive text-bg hover:bg-olive-deep"
              }`}
            >
              {followLoading ? "..." : isFollowing ? "Following" : "Follow"}
            </button>
          )}
        </div>

        <div className="mx-auto mt-6 grid w-full max-w-sm grid-cols-3 gap-px overflow-hidden rounded-xl border border-rule bg-rule">
          {[
            { value: stats.episodesLogged, label: "Episodes" },
            { value: stats.inRotation, label: "Watching" },
            { value: stats.completed, label: "Completed" },
          ].map((stat) => (
            <div key={stat.label} className="bg-bg px-4 py-4 text-center">
              <p className="font-[family-name:var(--font-anton)] text-xl text-rose-deep">
                {stat.value}
              </p>
              <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-widest text-muted">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-4 gap-2.5">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="aspect-[2/3] animate-pulse rounded bg-panel/50" />
            ))}
          </div>
        ) : (
          <>
            <section className="mt-6">
              <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
                Top Shows
              </h3>
              <div className="mt-4 grid grid-cols-4 gap-2.5">
                {topShows.length > 0 ? (
                  topShows.map((show) => (
                    <button
                      key={show.id}
                      type="button"
                      aria-label={show.title}
                      onClick={() => onShowPress?.(show)}
                      className="surface-lift aspect-[2/3] overflow-hidden rounded"
                    >
                      <ShowPoster show={show} className="h-full w-full" rounded="rounded" size="sm" />
                    </button>
                  ))
                ) : (
                  <p className="col-span-4 text-[13px] text-muted">No favorites yet.</p>
                )}
              </div>
            </section>

            <section className="mt-6">
              <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
                Currently Watching
              </h3>
              <div className="mt-4 flex flex-col gap-2.5">
                {watchingShows.length > 0 ? (
                  watchingShows.map((show) => (
                    <button
                      key={show.id}
                      type="button"
                      onClick={() => onShowPress?.(show)}
                      className="pressable flex items-center gap-4 rounded-xl border border-rule p-4 text-left hover:border-rose/20 hover:bg-panel/30"
                    >
                      <ShowPoster
                        show={show}
                        className="h-12 w-9 shrink-0"
                        rounded="rounded"
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{show.title}</p>
                        <p className="font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-wider text-muted">
                          S{show.currentSeason}E{show.currentEpisode} · {show.progress}% done
                        </p>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="text-[13px] text-muted">Nothing in rotation.</p>
                )}
              </div>
            </section>

            {viewedProfile.favoriteGenres.length > 0 && (
              <section className="mt-6 border-t border-rule pt-5">
                <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
                  Favorite Genres
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {viewedProfile.favoriteGenres.map((genre) => (
                    <span
                      key={genre}
                      className="rounded-full bg-olive px-4 py-1.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-bg"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        <footer className="mt-8 border-t border-rule pt-5 text-center font-[family-name:var(--font-space-mono)] text-[10.5px] uppercase tracking-wider text-muted">
          Member since {viewedProfile.memberSince}
        </footer>
      </div>
    </div>
  )
}
