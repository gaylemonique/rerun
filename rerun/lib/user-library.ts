import type { Show } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"
import { isDeviceOffline, isNetworkFailure, quietly } from "@/lib/offline/events"
import {
  queueShowState,
  readOutbox,
  removeShowState,
  type PendingShowState,
} from "@/lib/offline/outbox"

type RerunUserShowRow = Database["public"]["Tables"]["rerun_user_shows"]["Row"]

export type UserShowState = {
  id: string
  tmdbId: number
  rating?: number
  liked?: boolean
  watched?: boolean
  watchlist?: boolean
  status?: Show["status"]
  currentSeason?: number
  currentEpisode?: number
  progress?: number
}

export type UserShowStateUpdate = Partial<
  Omit<UserShowState, "status" | "currentSeason" | "currentEpisode" | "progress">
> & {
  status?: Show["status"] | null
  currentSeason?: number | null
  currentEpisode?: number | null
  progress?: number | null
}

/** True only when the user has logged episode progress — not like/watchlist/review alone. */
export const isCurrentlyWatching = (
  show: Pick<Show, "status" | "currentSeason" | "currentEpisode">
) =>
  show.status === "watching" &&
  Boolean(show.currentSeason) &&
  Boolean(show.currentEpisode)

const mapRow = (row: RerunUserShowRow): UserShowState => ({
  id: `tmdb-${row.tmdb_id}`,
  tmdbId: row.tmdb_id,
  rating: row.rating ?? undefined,
  liked: row.liked,
  watched: row.watched,
  watchlist: row.watchlist,
  status: (row.status as Show["status"]) ?? undefined,
  currentSeason: row.current_season ?? undefined,
  currentEpisode: row.current_episode ?? undefined,
  progress: row.progress ?? undefined,
})

const mapPending = (row: PendingShowState): UserShowState => ({
  id: `tmdb-${row.tmdb_id}`,
  tmdbId: row.tmdb_id,
  rating: row.rating ?? undefined,
  liked: row.liked,
  watched: row.watched,
  watchlist: row.watchlist,
  status: (row.status as Show["status"]) ?? undefined,
  currentSeason: row.current_season ?? undefined,
  currentEpisode: row.current_episode ?? undefined,
  progress: row.progress ?? undefined,
})

/** Changes saved offline replace what the server last told us, until they are sent. */
const withPendingChanges = (userId: string, states: UserShowState[]) => {
  const pending = Object.values(readOutbox(userId).showStates)
  if (pending.length === 0) return states

  const pendingIds = new Set(pending.map((row) => row.tmdb_id))
  return [...states.filter((s) => !pendingIds.has(s.tmdbId)), ...pending.map(mapPending)]
}

export const fetchUserShowStates = async (): Promise<UserShowState[]> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from("rerun_user_shows")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })

  if (error || !data) return withPendingChanges(user.id, [])
  return withPendingChanges(user.id, data.map(mapRow))
}

export const buildMergedUserShowState = (
  states: UserShowState[],
  show: Pick<Show, "id" | "tmdbId">,
  partial: UserShowStateUpdate
): UserShowState => {
  const existing = states.find((s) => s.tmdbId === show.tmdbId)

  return {
    id: show.id,
    tmdbId: show.tmdbId,
    rating: partial.rating !== undefined ? partial.rating : existing?.rating,
    liked: partial.liked !== undefined ? partial.liked : (existing?.liked ?? false),
    watched: partial.watched !== undefined ? partial.watched : (existing?.watched ?? false),
    watchlist:
      partial.watchlist !== undefined ? partial.watchlist : (existing?.watchlist ?? false),
    status:
      partial.status !== undefined
        ? partial.status === null
          ? undefined
          : partial.status
        : existing?.status,
    currentSeason:
      partial.currentSeason !== undefined
        ? partial.currentSeason === null
          ? undefined
          : partial.currentSeason
        : existing?.currentSeason,
    currentEpisode:
      partial.currentEpisode !== undefined
        ? partial.currentEpisode === null
          ? undefined
          : partial.currentEpisode
        : existing?.currentEpisode,
    progress:
      partial.progress !== undefined
        ? partial.progress === null
          ? undefined
          : partial.progress
        : existing?.progress,
  }
}

const getProgressForPosition = (show: Show, season: number, episode: number) => {
  if (episode <= 0) return 0

  const totalEpisodes = Math.max(show.episodes, 1)
  const epsPerSeason =
    show.seasons > 0 ? Math.max(show.episodes / show.seasons, 1) : totalEpisodes
  const watchedApprox = (season - 1) * epsPerSeason + episode
  return Math.min(100, Math.round((watchedApprox / totalEpisodes) * 100))
}

export const computeLogEpisodeUpdate = (
  show: Show,
  season?: number,
  episode?: number
): Partial<UserShowState> => {
  const nextSeason = season ?? show.currentSeason ?? 1
  const nextEpisode = episode ?? (show.currentEpisode ?? 0) + 1
  const totalEpisodes = Math.max(show.episodes, 1)
  const epsPerSeason =
    show.seasons > 0 ? Math.max(show.episodes / show.seasons, 1) : totalEpisodes
  const watchedApprox = (nextSeason - 1) * epsPerSeason + nextEpisode
  const completed = watchedApprox >= totalEpisodes

  return {
    status: completed ? "completed" : "watching",
    currentSeason: nextSeason,
    currentEpisode: nextEpisode,
    progress: getProgressForPosition(show, nextSeason, nextEpisode),
    watched: completed ? true : show.watched,
    watchlist: show.watchlist ?? false,
  }
}

export const computeUndoEpisodeUpdate = (
  show: Show,
  previousSeasonEpisodeCount?: number
): UserShowStateUpdate | null => {
  const season = show.currentSeason ?? 1
  const episode = show.currentEpisode ?? 0
  if (episode <= 0) return null

  let prevSeason = season
  let prevEpisode = episode - 1

  if (prevEpisode === 0 && season > 1) {
    prevSeason = season - 1
    prevEpisode =
      previousSeasonEpisodeCount ??
      Math.max(Math.round(show.episodes / Math.max(show.seasons, 1)), 1)
  }

  const cleared = prevEpisode === 0

  if (cleared) {
    return {
      status: null,
      currentSeason: null,
      currentEpisode: null,
      progress: null,
      watched: false,
      watchlist: show.watchlist ?? false,
    }
  }

  return {
    status: "watching",
    currentSeason: prevSeason,
    currentEpisode: prevEpisode,
    progress: getProgressForPosition(show, prevSeason, prevEpisode),
    watched: false,
    watchlist: show.watchlist ?? false,
  }
}

export const saveUserShowState = async (
  update: UserShowState
): Promise<UserShowState[] | null> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const row: PendingShowState = {
    user_id: user.id,
    tmdb_id: update.tmdbId,
    rating: update.rating ?? null,
    liked: update.liked ?? false,
    watched: update.watched ?? false,
    watchlist: update.watchlist ?? false,
    status: update.status ?? null,
    current_season: update.currentSeason ?? null,
    current_episode: update.currentEpisode ?? null,
    progress: update.progress ?? null,
  }

  const { error } = await quietly(async () =>
    supabase.from("rerun_user_shows").upsert(row, { onConflict: "user_id,tmdb_id" })
  )

  if (error) {
    // No connection: keep the change and send it when the connection is back.
    if ((isNetworkFailure(error) || isDeviceOffline()) && queueShowState(user.id, row)) {
      return fetchUserShowStates()
    }
    console.error("Failed to save show state:", error.message)
    return null
  }

  // A newer change went through, so an older one waiting in the outbox is out of date.
  removeShowState(user.id, update.tmdbId)
  return fetchUserShowStates()
}

export const mergeUserState = (show: Show, states: UserShowState[]): Show => {
  const state = states.find((s) => s.tmdbId === show.tmdbId)
  if (!state) return show
  return { ...show, ...state }
}

export const mergeUserStates = (shows: Show[], states: UserShowState[]): Show[] =>
  shows.map((show) => mergeUserState(show, states))

export const upsertUserShowState = (
  states: UserShowState[],
  update: UserShowState
): UserShowState[] => {
  const index = states.findIndex((s) => s.tmdbId === update.tmdbId)
  if (index === -1) return [...states, update]
  const next = [...states]
  next[index] = { ...next[index], ...update }
  return next
}

export const TOP_SHOWS_LIMIT = 4

/** Shows that fill the Top 4 automatically until the member picks their own. */
export const isTopShowCandidate = (show: Show) => show.liked || (show.rating ?? 0) >= 4

export const getTopShows = (shows: Show[], topShowIds?: number[]): Show[] => {
  if (!topShowIds) return shows.filter(isTopShowCandidate).slice(0, TOP_SHOWS_LIMIT)
  return topShowIds.flatMap((id) => {
    const show = shows.find((s) => s.tmdbId === id)
    return show ? [show] : []
  })
}
