import type { ActivityItem, Show } from "./types"

export type UserStats = {
  inRotation: number
  completed: number
  episodesLogged: number
  reviews: number
  following: number
  followers: number
  hoursWatched: number
}

export const computeUserStats = (shows: Show[]): UserStats => {
  const watching = shows.filter((s) => s.status === "watching")
  const completed = shows.filter((s) => s.status === "completed")
  const episodesLogged = shows.reduce((total, show) => {
    if (!show.currentEpisode) return total
    return total + show.currentEpisode
  }, 0)

  return {
    inRotation: watching.length,
    completed: completed.length,
    episodesLogged,
    reviews: 0,
    following: 0,
    followers: 0,
    hoursWatched: 0,
  }
}

export const buildActivityFeed = (shows: Show[]): ActivityItem[] => {
  const items: ActivityItem[] = []

  for (const show of shows) {
    if (show.status === "watching" && show.currentSeason && show.currentEpisode) {
      items.push({
        id: `${show.id}-logged`,
        type: "logged",
        showId: show.id,
        showTitle: show.title,
        theme: show.theme,
        detail: `S${show.currentSeason}E${show.currentEpisode}`,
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
