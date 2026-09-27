"use client"

import { useEffect, useState } from "react"
import { updateBio, updateFavoriteGenres, updateTopShows } from "@/lib/auth"
import { formatExactDate } from "@/lib/format-date"
import { BIO_MAX_LENGTH } from "@/lib/security/validation"
import type {
  FollowCounts,
  Genre,
  Review,
  Show,
  UserProfile,
} from "@/lib/types"
import { computeUserStats } from "@/lib/user-stats"
import { getTopShows, isCurrentlyWatching } from "@/lib/user-library"
import { AvatarPicker } from "../avatar-picker"
import { EditTopShowsSheet } from "../edit-top-shows-sheet"
import { GenrePicker } from "../genre-picker"
import { MobileHeader } from "../mobile-header"
import { ShowPoster } from "../show-poster"

type ProfileScreenProps = {
  profile: UserProfile
  libraryShows: Show[]
  reviews: Review[]
  followCounts: FollowCounts
  onShowPress: (showId: string) => void
  onEditWatchlist: () => void
  onOpenFollowList: (type: "followers" | "following") => void
  onProfileUpdate?: (profile: UserProfile) => void
}

export const ProfileScreen = ({
  profile,
  libraryShows,
  reviews,
  followCounts,
  onShowPress,
  onEditWatchlist,
  onOpenFollowList,
  onProfileUpdate,
}: ProfileScreenProps) => {
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [editingBio, setEditingBio] = useState(false)
  const [bioDraft, setBioDraft] = useState(profile.bio ?? "")
  const [bioError, setBioError] = useState<string | null>(null)
  const [bioSaving, setBioSaving] = useState(false)
  const [editingGenres, setEditingGenres] = useState(false)
  const [genresDraft, setGenresDraft] = useState<Genre[]>(profile.favoriteGenres)
  const [genresError, setGenresError] = useState<string | null>(null)
  const [genresSaving, setGenresSaving] = useState(false)
  const [topShowsOpen, setTopShowsOpen] = useState(false)
  const stats = computeUserStats(libraryShows, reviews)
  const topShows = getTopShows(libraryShows, profile.topShowIds)
  const recentLogs = libraryShows.filter((s) => isCurrentlyWatching(s)).slice(0, 3)
  const allWatchlistShows = libraryShows.filter((s) => s.watchlist || s.status === "plan")
  const watchlistShows = allWatchlistShows.slice(0, 4)

  useEffect(() => {
    if (editingBio) return
    setBioDraft(profile.bio ?? "")
  }, [profile.bio, editingBio])

  const handleTopShowsChange = async (tmdbIds: number[]) => {
    const previous = profile
    onProfileUpdate?.({ ...profile, topShowIds: tmdbIds })
    const saved = await updateTopShows(tmdbIds)
    if (!saved) onProfileUpdate?.(previous)
  }

  const handleStartEditBio = () => {
    setBioError(null)
    setBioDraft(profile.bio ?? "")
    setEditingBio(true)
  }

  const handleCancelEditBio = () => {
    setBioError(null)
    setBioDraft(profile.bio ?? "")
    setEditingBio(false)
  }

  const handleSaveBio = async () => {
    setBioError(null)
    setBioSaving(true)
    const result = await updateBio(bioDraft)
    setBioSaving(false)

    if (!result.ok) {
      setBioError(result.error)
      return
    }

    onProfileUpdate?.({ ...profile, bio: result.bio })
    setBioDraft(result.bio ?? "")
    setEditingBio(false)
  }

  const genresChanged =
    genresDraft.length !== profile.favoriteGenres.length ||
    genresDraft.some((g) => !profile.favoriteGenres.includes(g))

  const handleStartEditGenres = () => {
    setGenresError(null)
    setGenresDraft(profile.favoriteGenres)
    setEditingGenres(true)
  }

  const handleCancelEditGenres = () => {
    setGenresError(null)
    setEditingGenres(false)
  }

  const handleSaveGenres = async () => {
    setGenresError(null)
    setGenresSaving(true)
    const result = await updateFavoriteGenres(genresDraft)
    setGenresSaving(false)

    if (!result.ok) {
      setGenresError(result.error)
      return
    }

    onProfileUpdate?.({ ...profile, favoriteGenres: result.favoriteGenres })
    setEditingGenres(false)
  }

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

        <div className="mt-4">
          <div className="flex items-center gap-2">
            <h2 className="shrink-0 font-[family-name:var(--font-anton)] text-[clamp(22px,6vw,28px)] tracking-wide text-ink">
              {profile.displayName}
            </h2>

            {editingBio ? (
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <label htmlFor="profile-bio" className="sr-only">
                  Bio
                </label>
                <input
                  id="profile-bio"
                  type="text"
                  value={bioDraft}
                  placeholder="Add a bio"
                  maxLength={BIO_MAX_LENGTH}
                  aria-label="Edit bio"
                  autoFocus
                  onChange={(event) => setBioDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault()
                      handleSaveBio()
                    }
                    if (event.key === "Escape") {
                      event.preventDefault()
                      handleCancelEditBio()
                    }
                  }}
                  className="pressable min-w-0 flex-1 rounded-lg border border-rule bg-bg px-2.5 py-1 text-[13px] text-muted outline-none focus:border-rose focus:shadow-[0_0_0_3px_rgba(206,143,158,0.15)]"
                />
                <button
                  type="button"
                  aria-label="Cancel bio edit"
                  onClick={handleCancelEditBio}
                  disabled={bioSaving}
                  className="pressable shrink-0 rounded-full px-2 py-1 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted hover:bg-panel/40 hover:text-ink disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  aria-label="Save bio"
                  onClick={handleSaveBio}
                  disabled={bioSaving || bioDraft.trim() === (profile.bio ?? "").trim()}
                  className="pressable shrink-0 rounded-full bg-olive px-2.5 py-1 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-cream hover:bg-olive-deep disabled:opacity-50"
                >
                  {bioSaving ? "..." : "Save"}
                </button>
              </div>
            ) : (
              <>
                {profile.bio && (
                  <p className="min-w-0 truncate text-[13px] text-muted">
                    {profile.bio}
                  </p>
                )}
                <button
                  type="button"
                  aria-label="Edit bio"
                  onClick={handleStartEditBio}
                  className="pressable shrink-0 rounded-full px-2 py-1 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-rose-deep hover:bg-rose/10 hover:text-rose"
                >
                  Edit bio
                </button>
              </>
            )}
          </div>

          {bioError && (
            <p className="mt-2 text-[13px] text-rose-deep" role="alert">
              {bioError}
            </p>
          )}

          <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[11px] text-muted">
            @{profile.username}
          </p>
        </div>

        <div className="mt-2 flex items-center gap-1 text-[13px] text-muted">
          <button
            type="button"
            onClick={() => onOpenFollowList("followers")}
            aria-label={`View ${followCounts.followers} followers`}
            className="pressable rounded-sm hover:text-ink"
          >
            <span className="font-medium text-ink">{followCounts.followers}</span> followers
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenFollowList("following")}
            aria-label={`View ${followCounts.following} following`}
            className="pressable rounded-sm hover:text-ink"
          >
            <span className="font-medium text-ink">{followCounts.following}</span> following
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6 px-4 pb-2 lg:px-6">
      <section className="border-t border-rule pt-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Favorite Genres
          </h3>
          {!editingGenres && (
            <button
              type="button"
              aria-label="Edit favorite genres"
              onClick={handleStartEditGenres}
              className="pressable -mr-1 rounded-full px-2 py-1 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-rose-deep hover:bg-rose/10 hover:text-rose"
            >
              Edit
            </button>
          )}
        </div>

        {editingGenres ? (
          <div className="mt-3 animate-fade-in">
            <GenrePicker
              selected={genresDraft}
              onChange={(next) => {
                setGenresError(null)
                setGenresDraft(next)
              }}
              disabled={genresSaving}
            />
            {genresError ? (
              <p className="mt-3 text-[13px] text-rose-deep" role="alert">
                {genresError}
              </p>
            ) : (
              <p className="mt-3 text-[13px] text-muted" aria-live="polite">
                {genresDraft.length === 0
                  ? "Pick at least one."
                  : `${genresDraft.length} picked`}
              </p>
            )}
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleCancelEditGenres}
                disabled={genresSaving}
                className="pressable rounded-full px-4 py-2 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-muted hover:bg-panel/40 hover:text-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveGenres}
                disabled={genresSaving || genresDraft.length === 0 || !genresChanged}
                className="pressable rounded-full bg-olive-deep px-5 py-2 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-cream hover:bg-olive-deep/90 disabled:opacity-50 dark:bg-olive dark:text-bg dark:hover:bg-olive/90"
              >
                {genresSaving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.favoriteGenres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-full bg-olive-deep px-4 py-1.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-cream dark:bg-olive dark:text-bg"
                >
                  {genre}
                </span>
              ))}
            </div>
            {!profile.favoriteGenres.length && (
              <p className="mt-2 text-[13px] text-muted">No favorite genres set.</p>
            )}
          </>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
            Top 4 Shows
          </h3>
          {libraryShows.length > 0 && (
            <button
              type="button"
              aria-label="Edit top 4 shows"
              onClick={() => setTopShowsOpen(true)}
              className="pressable relative z-10 -mr-1 rounded-full px-2 py-1 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-rose-deep hover:bg-rose/10 hover:text-rose"
            >
              Edit
            </button>
          )}
        </div>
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
              {profile.topShowIds
                ? "Tap Edit to pick your top 4."
                : "Start logging shows to fill your top 4."}
            </p>
          )}
        </div>
      </section>

      <EditTopShowsSheet
        open={topShowsOpen}
        onClose={() => setTopShowsOpen(false)}
        topShows={topShows}
        libraryShows={libraryShows}
        onChange={handleTopShowsChange}
      />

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

      <footer className="border-t border-rule py-5 text-center font-[family-name:var(--font-space-mono)] text-[10.5px] uppercase tracking-wider text-muted">
        Account created {formatExactDate(profile.createdAt)}
      </footer>
      </div>
    </div>
  )
}
