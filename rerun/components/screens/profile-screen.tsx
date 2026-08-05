"use client"

import { getInitials } from "@/lib/auth"
import type { Show, UserProfile } from "@/lib/types"
import { computeUserStats } from "@/lib/user-stats"
import { MobileHeader } from "../mobile-header"
import { ShowPoster } from "../show-poster"

type ProfileScreenProps = {
  profile: UserProfile
  libraryShows: Show[]
  onShowPress: (showId: string) => void
  onEditWatchlist: () => void
  onSignOut: () => void
}

export const ProfileScreen = ({
  profile,
  libraryShows,
  onShowPress,
  onEditWatchlist,
  onSignOut,
}: ProfileScreenProps) => {
  const initials = getInitials(profile)
  const stats = computeUserStats(libraryShows)
  const topShows = libraryShows.filter((s) => s.liked || (s.rating ?? 0) >= 4).slice(0, 4)
  const recentLogs = libraryShows.filter((s) => s.status === "watching").slice(0, 3)
  const allWatchlistShows = libraryShows.filter((s) => s.watchlist || s.status === "plan")
  const watchlistShows = allWatchlistShows.slice(0, 4)

  return (
    <div className="flex flex-col lg:px-2">
      <MobileHeader profile={profile} title="Profile" subtitle="Your TV diary at a glance" />

      <div className="lg:grid lg:grid-cols-[280px_1fr] lg:gap-8 lg:px-6">
        <div className="flex animate-fade-in flex-col items-center px-4 pb-5 pt-2 lg:items-start lg:px-0 lg:pb-0 lg:pt-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-rose bg-panel font-[family-name:var(--font-anton)] text-2xl text-rose-deep shadow-[0_4px_16px_rgba(169,110,123,0.15)]">
          {initials}
        </div>
        <h2 className="mt-3 font-[family-name:var(--font-anton)] text-[clamp(22px,6vw,28px)] tracking-wide text-ink">
          {profile.displayName}
        </h2>
        <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[11px] text-muted">
          @{profile.username}
        </p>
        {profile.bio && (
          <p className="mt-2 max-w-[280px] text-center text-[13px] leading-relaxed text-muted">
            {profile.bio}
          </p>
        )}
        <p className="mt-2 text-[13px] text-muted">
          {stats.followers} followers · {stats.following} following
        </p>
        </div>

        <div className="lg:space-y-6">
      <div className="mx-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-rule bg-rule lg:mx-0">
        {[
          { value: stats.episodesLogged, label: "Episodes" },
          { value: stats.reviews, label: "Reviews" },
          { value: stats.hoursWatched, label: "Hours" },
        ].map((stat) => (
          <div key={stat.label} className="bg-bg px-3 py-4 text-center">
            <p className="font-[family-name:var(--font-anton)] text-xl text-rose-deep">
              {stat.value}
            </p>
            <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-widest text-muted">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-6 px-4">
        <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          Top 4 Shows
        </h3>
        <div className="mt-3 grid grid-cols-4 gap-2">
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

      <section className="mt-6 px-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Watchlist
          </h3>
          {allWatchlistShows.length > 0 && (
            <button
              type="button"
              onClick={onEditWatchlist}
              className="pressable font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-rose-deep hover:text-rose"
            >
              Edit
            </button>
          )}
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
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

      <section className="mt-6 px-4">
        <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          Currently Watching
        </h3>
        <div className="mt-3 flex flex-col gap-2">
          {recentLogs.length > 0 ? (
            recentLogs.map((show, index) => (
              <button
                key={show.id}
                type="button"
                onClick={() => onShowPress(show.id)}
                className={`pressable flex items-center gap-3 rounded-xl border border-rule p-3 text-left hover:border-rose/20 hover:bg-panel/30 animate-slide-in-left ${["stagger-1", "stagger-2", "stagger-3"][index]}`}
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

      <section className="mt-6 border-t border-rule px-4 py-4">
        <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          Favorite Genres
        </h3>
        <div className="mt-2 flex flex-wrap gap-2">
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

      <div className="px-4 py-4">
        <button
          type="button"
          onClick={onSignOut}
          className="pressable w-full rounded-full border border-rule py-3 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-muted hover:border-rose/30 hover:bg-panel/40 hover:text-ink"
        >
          Sign out
        </button>
      </div>

      <footer className="border-t border-rule px-4 py-5 text-center font-[family-name:var(--font-space-mono)] text-[10.5px] uppercase tracking-wider text-muted">
        Rerun — member since {profile.memberSince}
      </footer>
        </div>
      </div>
    </div>
  )
}
