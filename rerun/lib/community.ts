import { apiFetch } from "@/lib/api/base"
import { discoverFilterOptions } from "@/lib/constants"
import type { CommunityReview, CommunityShowStats, Genre, RankedShow, Show } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"

export type CommunityRanking = "popular" | "top_rated"

export const fetchShowCommunityReviews = async (tmdbId: number): Promise<CommunityReview[]> => {
  const supabase = createClient()

  const { data, error } = await supabase.rpc("rerun_get_show_community_reviews", {
    target_tmdb_id: tmdbId,
    max_results: 30,
  })

  if (error || !data) return []

  return data.map((row) => ({
    id: row.id,
    userId: row.user_id,
    username: row.username,
    displayName: row.display_name || row.username,
    avatarUrl: row.avatar_url ?? undefined,
    rating: Number(row.rating),
    text: row.text,
    date: row.updated_at,
    season: row.season ?? undefined,
    episode: row.episode ?? undefined,
    likeCount: Number(row.like_count ?? 0),
    likedByMe: Boolean(row.liked_by_me),
  }))
}

/** Like or unlike another member's review. Returns false if it did not save. */
export const setReviewLike = async (reviewId: string, liked: boolean): Promise<boolean> => {
  const supabase = createClient()
  const { error } = await supabase.rpc("rerun_set_review_like", {
    target_review_id: reviewId,
    liked,
  })
  return !error
}

export const fetchShowCommunityStats = async (
  tmdbId: number
): Promise<CommunityShowStats | null> => {
  const supabase = createClient()

  const { data, error } = await supabase.rpc("rerun_get_show_community_stats", {
    target_tmdb_id: tmdbId,
  })

  const row = data?.[0]
  if (error || !row) return null

  return {
    avgRating: row.avg_rating == null ? null : Number(row.avg_rating),
    ratingCount: Number(row.rating_count ?? 0),
    trackerCount: Number(row.tracker_count ?? 0),
  }
}

export const fetchCommunityRanking = async (
  ranking: CommunityRanking,
  fetchShows: (tmdbIds: number[]) => Promise<Show[]>,
  limit = 10
): Promise<RankedShow[]> => {
  const supabase = createClient()

  const { data, error } = await supabase.rpc("rerun_get_community_rankings", {
    ranking,
    max_results: limit,
  })

  if (error || !data?.length) return []

  const shows = await fetchShows(data.map((row) => row.tmdb_id))
  const showByTmdbId = new Map(shows.map((show) => [show.tmdbId, show]))

  return data.flatMap((row) => {
    const show = showByTmdbId.get(row.tmdb_id)
    if (!show) return []
    return [
      {
        show,
        trackerCount: Number(row.tracker_count ?? 0),
        ratingCount: Number(row.rating_count ?? 0),
        avgRating: row.avg_rating == null ? null : Number(row.avg_rating),
      },
    ]
  })
}

const MAX_RATED_SEEDS = 4
const MAX_GENRE_SOURCES = 3
const MIN_SEED_RATING = 4

/** Shows the user rated highly, best rated first */
export const pickRecommendationSeeds = (libraryShows: Show[]): Show[] =>
  libraryShows
    .filter((show) => show.rating >= MIN_SEED_RATING)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, MAX_RATED_SEEDS)

const fetchShowList = async (url: string): Promise<Show[]> => {
  const res = await apiFetch(url)
  if (!res.ok) return []
  const data = await res.json()
  return data.shows ?? []
}

const discoverableGenres = new Set<string>(
  discoverFilterOptions.map((option) => option.value).filter((value) => value !== "All")
)

export type NextWatchPick = {
  show: Show
  reason: string
}

type NextWatchInput = {
  /** Shows rated 4+ from pickRecommendationSeeds */
  ratedShows: Show[]
  favoriteGenres: Genre[]
}

/**
 * Pools TMDB recommendations for the user's highly rated shows with popular
 * shows from their favourite genres. Picks suggested by a 5-star show count
 * more than a 4-star one, and anything in a favourite genre gets a boost.
 * Callers filter out shows already tracked.
 */
export const fetchNextWatchPicks = async ({
  ratedShows,
  favoriteGenres,
}: NextWatchInput): Promise<NextWatchPick[]> => {
  const genreSources = favoriteGenres
    .filter((genre) => discoverableGenres.has(genre))
    .slice(0, MAX_GENRE_SOURCES)

  if (!ratedShows.length && !genreSources.length) return []

  const [ratedResults, genreResults] = await Promise.all([
    Promise.all(
      ratedShows.map((seed) =>
        fetchShowList(`/api/tmdb/show/${seed.tmdbId}/recommendations`).catch(() => [] as Show[])
      )
    ),
    Promise.all(
      genreSources.map((genre) =>
        fetchShowList(`/api/tmdb/discover?filter=${encodeURIComponent(genre)}`).catch(
          () => [] as Show[]
        )
      )
    ),
  ])

  const seedIds = new Set(ratedShows.map((seed) => seed.tmdbId))
  const pooled = new Map<
    number,
    { show: Show; score: number; reason: string; reasonWeight: number }
  >()

  const add = (show: Show, weight: number, reason: string) => {
    if (seedIds.has(show.tmdbId)) return
    const existing = pooled.get(show.tmdbId)
    if (!existing) {
      pooled.set(show.tmdbId, { show, score: weight, reason, reasonWeight: weight })
      return
    }
    existing.score += weight
    if (weight > existing.reasonWeight) {
      existing.reason = reason
      existing.reasonWeight = weight
    }
  }

  const positionWeight = (position: number, total: number) => 1 + (total - position) / total

  ratedResults.forEach((shows, seedIndex) => {
    const seed = ratedShows[seedIndex]
    // 4 stars → 1, 5 stars → 2
    const seedWeight = seed.rating - (MIN_SEED_RATING - 1)
    shows.forEach((show, position) => {
      add(show, seedWeight * positionWeight(position, shows.length), `You rated ${seed.title}`)
    })
  })

  genreResults.forEach((shows, genreIndex) => {
    shows.forEach((show, position) => {
      add(show, 0.8 * positionWeight(position, shows.length), `You like ${genreSources[genreIndex]}`)
    })
  })

  const favorites = new Set<Genre>(favoriteGenres)

  return [...pooled.values()]
    .map((entry) => {
      const showGenres = entry.show.genres?.length ? entry.show.genres : [entry.show.genre]
      const matches = Math.min(showGenres.filter((genre) => favorites.has(genre)).length, 2)
      return { ...entry, score: entry.score * (1 + 0.5 * matches) }
    })
    .sort((a, b) => b.score - a.score)
    .map(({ show, reason }) => ({ show, reason }))
}
