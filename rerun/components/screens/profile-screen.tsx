"use client"

import { useState } from "react"
import type { FollowCounts, Review, Show, UserProfile } from "@/lib/types"
import { computeUserStats } from "@/lib/user-stats"
import { AvatarPicker } from "../avatar-picker"
import { MobileHeader } from "../mobile-header"
import { ShowPoster } from "../show-poster"

type ProfileScreenProps = {
  profile: UserProfile
  libraryShows: Show[]
  reviews: Review[]
  followCounts: FollowCounts
  onShowPress: (showId: string) => void
  onEditWatchlist: () => void
  onFindPeople: () => void
  onSignOut: () => void
  onProfileUpdate?: (profile: UserProfile) => void
}

export const ProfileScreen = ({
  profile,
  libraryShows,
  reviews,
  followCounts,
  onShowPress,
  onEditWatchlist,
  onFindPeople,
  onSignOut,
  onProfileUpdate,
}: ProfileScreenProps) => {
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const stats = computeUserStats(libraryShows, reviews)
  const topShows = libraryShows.filter((s) => s.liked || (s.rating ?? 0) >= 4).slice(0, 4)
  const recentLogs = libraryShows.filter((s) => s.status === "watching").slice(0, 3)
  const allWatchlistShows = libraryShows.filter((s) => s.watchlist || s.status === "plan")
  const watchlistShows = allWatchlistShows.slice(0, 4)

  return (
    <div className="flex flex-col">
      <MobileHeader profile={profile} title="Profile" subtitle="Your TV diary at a glance" />

      <div className="animate-fade-in px-4 pt-4 pb-5 lg:px-6">
        <div className="flex items-center gap-4">
          <AvatarPicker
            profile={profile}
            size="lg"
            editable
            onAvatarChange={(avatarUrl) => {
              setAvatarError(null)
              onProfileUpdate?.({ ...profile, avatarUrl })
            }}
            onError={setAvatarError}
          />

          <div className="grid min-w-0 flex-1 grid-cols-3 gap-px overflow-hidden rounded-xl border border-rule bg-rule">
            {[
              { value: stats.episodesLogged, label: "Episodes" },
              { value: stats.reviews, label: "Reviews" },
              { value: stats.hoursWatched, label: "Hours" },
            ].map((stat) => (
              <div key={stat.label} className="bg-bg px-3 py-3.5 text-center sm:px-4 sm:py-4">
                <p className="font-[family-name:var(--font-anton)] text-xl text-rose-deep">
                  {stat.value}
                </p>
                <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-widest text-muted">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {avatarError && (
          <p className="mt-3 text-[13px] text-rose-deep" role="alert">
            {avatarError}
          </p>
        )}

        <h2 className="mt-4 font-[family-name:var(--font-anton)] text-[clamp(22px,6vw,28px)] tracking-wide text-ink">
          {profile.displayName}
        </h2>
        <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[11px] text-muted">
          @{profile.username}
        </p>
        {profile.bio && (
          <p className="mt-2 max-w-prose text-[13px] leading-relaxed text-muted">
            {profile.bio}
          </p>
        )}
        <p className="mt-2 text-[13px] text-muted">
          {followCounts.followers} followers · {followCounts.following} following
        </p>
        <button
          type="button"
          onClick={onFindPeople}
          className="pressable mt-3 rounded-full border border-rule px-5 py-2 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-rose-deep hover:border-rose/30 hover:bg-rose/10"
        >
          Find people
        </button>
      </div>

      <div className="flex flex-col gap-6 px-4 pb-2 lg:px-6">
      <section>
        <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          Top 4 Shows
        </h3>
        <div className="mt-4 grid grid-cols-4 gap-2.5">
          {topShows.length > 0 ? (
            topShows.map((show, index) => (
              <button
                key={show.id}
                type="button"
                aria-label={show.title}
                onClick={() => onShowPress(show.id)}
                className={`surface-lift aspect-[2/3] overflow-hidden rounded animate-scale-in ${["stagger-1", "stagger-2", "stagger-3", "stagger-4"][index]}`}
              >
                <ShowPoster show={show} className="h-full w-full" rounded="rounded" size="sm" />
              </button>
            ))
          ) : (
            <p className="col-span-4 text-[13px] text-muted">
              Start logging shows to fill your top 4.
            </p>
          )}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Watchlist
          </h3>
          {allWatchlistShows.length > 0 && (
            <button
              type="button"
              aria-label="Edit watchlist"
              onClick={onEditWatchlist}
              className="pressable relative z-10 -mr-1 rounded-full px-2 py-1 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-rose-deep hover:bg-rose/10 hover:text-rose"
            >
              Edit
            </button>
          )}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2.5">
          {watchlistShows.length > 0 ? (
            watchlistShows.map((show, index) => (
              <button
                key={show.id}
                type="button"
                aria-label={show.title}
                onClick={() => onShowPress(show.id)}
                className={`surface-lift aspect-[2/3] overflow-hidden rounded animate-scale-in ${["stagger-1", "stagger-2", "stagger-3", "stagger-4"][index]}`}
              >
                <ShowPoster show={show} className="h-full w-full" rounded="rounded" size="sm" />
              </button>
            ))
          ) : (
            <p className="col-span-4 text-[13px] text-muted">
              Add shows from Discover to build your watchlist.
            </p>
          )}
        </div>
      </section>

      <section>
        <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          Currently Watching
        </h3>
        <div className="mt-4 flex flex-col gap-2.5">
          {recentLogs.length > 0 ? (
            recentLogs.map((show, index) => (
              <button
                key={show.id}
                type="button"
                onClick={() => onShowPress(show.id)}
                className={`pressable flex items-center gap-4 rounded-xl border border-rule p-4 text-left hover:border-rose/20 hover:bg-panel/30 animate-slide-in-left ${["stagger-1", "stagger-2", "stagger-3"][index]}`}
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
                <div className="h-8 w-8 shrink-0">
                  <svg viewBox="0 0 36 36" className="h-8 w-8 -rotate-90">
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#e6d5d8"
                      strokeWidth="3"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#a96e7b"
                      strokeWidth="3"
                      strokeDasharray={`${(show.progress ?? 0) * 0.88} 88`}
                      strokeLinecap="round"
                      className="transition-all duration-500"
                    />
                  </svg>
                </div>
              </button>
            ))
          ) : (
            <p className="text-[13px] text-muted">Nothing in rotation yet.</p>
          )}
        </div>
      </section>

      <section className="border-t border-rule pt-6">
        <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          Favorite Genres
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {profile.favoriteGenres.map((genre) => (
            <span
              key={genre}
              className="rounded-full bg-olive px-4 py-1.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-bg"
            >
              {genre}
            </span>
          ))}
        </div>
        {!profile.favoriteGenres.length && (
          <p className="mt-2 text-[13px] text-muted">No favorite genres set.</p>
        )}
      </section>

      <div>
        <button
          type="button"
          onClick={onSignOut}
          className="pressable w-full rounded-full border border-rule py-3 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-muted hover:border-rose/30 hover:bg-panel/40 hover:text-ink"
        >
          Sign out
        </button>
      </div>

      <footer className="border-t border-rule py-5 text-center font-[family-name:var(--font-space-mono)] text-[10.5px] uppercase tracking-wider text-muted">
        Rerun — member since {profile.memberSince}
      </footer>
      </div>
    </div>
  )
}
