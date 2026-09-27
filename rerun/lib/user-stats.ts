import type { ActivityItem, LibraryFilter, Review, Show } from "./types"
import { isCurrentlyWatching } from "./user-library"
import { formatReviewDate, getReviewLabel } from "./user-reviews"

export type UserStats = {
  inRotation: number
  completed: number
  episodesLogged: number
  reviews: number
  following: number
  followers: number
  hoursWatched: number
}

export type LibraryFilterCounts = Record<LibraryFilter, number>

const libraryShowBase = (shows: Show[]) =>
  shows.filter(
    (show) =>
      isCurrentlyWatching(show) ||
      show.status === "completed" ||
      show.liked ||
      show.watchlist
  )

export const computeLibraryFilterCounts = (shows: Show[]): LibraryFilterCounts => {
  const base = libraryShowBase(shows)

  return {
    all: base.length,
    watching: base.filter((show) => isCurrentlyWatching(show)).length,
    completed: base.filter((show) => show.status === "completed").length,
    liked: base.filter((show) => show.liked).length,
    watchlist: base.filter((show) => show.watchlist || show.status === "plan").length,
  }
}

/**
 * Episodes watched up to the user's place in the show: every episode of the seasons
 * before it plus the current episode. A finished show counts all its episodes.
 */
export const countEpisodesWatched = (show: Show): number => {
  const season = show.currentSeason ?? 0
  const episode = show.currentEpisode ?? 0
  let watched = episode

  for (let earlier = 1; earlier < season; earlier++) {
    watched += show.seasonEpisodeCounts?.[earlier] ?? 0
  }

  if (show.status === "completed" && show.episodes > watched) return show.episodes
  return watched
}

export const computeUserStats = (shows: Show[], reviews: Review[] = []): UserStats => {
  const watching = shows.filter((s) => isCurrentlyWatching(s))
  const completed = shows.filter((s) => s.status === "completed")
  const episodesLogged = shows.reduce((total, show) => total + countEpisodesWatched(show), 0)

  return {
    inRotation: watching.length,
    completed: completed.length,
    episodesLogged,
    reviews: reviews.length,
    following: 0,
    followers: 0,
    hoursWatched: 0,
  }
}

export const buildActivityFeed = (shows: Show[], reviews: Review[] = []): ActivityItem[] => {
  const items: ActivityItem[] = []

  for (const review of reviews) {
    const show = shows.find((s) => s.tmdbId === review.tmdbId)
    const label = getReviewLabel(review)
    const detail = review.text
      ? review.text.length > 60
        ? `${review.text.slice(0, 60)}…`
        : review.text
      : `Rated ${review.rating} stars`

    items.push({
      id: review.id,
      type: "reviewed",
      showId: review.showId,
      showTitle: review.showTitle || show?.title || "Unknown show",
      theme: review.theme || show?.theme || "t1",
      detail: review.season ? `${label} · ${detail}` : detail,
      date: formatReviewDate(review.date),
      rating: review.rating,
    })
  }

  for (const show of shows) {
    if (isCurrentlyWatching(show)) {
      items.push({
        id: `${show.id}-logged`,
        type: "logged",
        showId: show.id,
        showTitle: show.title,
        theme: show.theme,
        detail: `S${show.currentSeason!}E${show.currentEpisode!}`,
        date: "Recently",
      })
    }

    if (show.liked) {
      items.push({
        id: `${show.id}-liked`,
        type: "liked",
        showId: show.id,
        showTitle: show.title,
        theme: show.theme,
        detail: "Added to liked shows",
        date: "Recently",
      })
    }

    if (show.watchlist || show.status === "plan") {
      items.push({
        id: `${show.id}-watchlist`,
        type: "watchlist",
        showId: show.id,
        showTitle: show.title,
        theme: show.theme,
        detail: "Added to watchlist",
        date: "Recently",
      })
    }
  }

  return items
}
