import type { TmdbPaginatedResponse, TmdbSeasonDetail, TmdbTvDetail, TmdbTvResult } from "./types"

const TMDB_BASE_URL = "https://api.themoviedb.org/3"

const getApiKey = () => {
  const key = process.env.TMDB_API_KEY
  if (!key) {
    throw new Error("TMDB_API_KEY is not configured")
  }
  return key
}

type FetchOptions = {
  path: string
  params?: Record<string, string | number | undefined>
}

export const tmdbFetch = async <T>({ path, params = {} }: FetchOptions): Promise<T> => {
  const url = new URL(`${TMDB_BASE_URL}${path}`)
  url.searchParams.set("api_key", getApiKey())

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value))
    }
  }

  const response = await fetch(url.toString(), {
    next: { revalidate: 3600 },
  })

  if (!response.ok) {
    throw new Error(`TMDB request failed (${response.status})`)
  }

  return response.json() as Promise<T>
}

export const getTrendingTv = () =>
  tmdbFetch<TmdbPaginatedResponse<TmdbTvResult>>({
    path: "/trending/tv/day",
  })

export const searchTv = (query: string, page = 1) =>
  tmdbFetch<TmdbPaginatedResponse<TmdbTvResult>>({
    path: "/search/tv",
    params: { query, page, include_adult: "false" },
  })

export const discoverTv = (params: Record<string, string | number | undefined>) =>
  tmdbFetch<TmdbPaginatedResponse<TmdbTvResult>>({
    path: "/discover/tv",
    params: { sort_by: "popularity.desc", ...params },
  })

export const getTvShow = (id: number) =>
  tmdbFetch<TmdbTvDetail>({ path: `/tv/${id}` })

export const getTvSeason = (showId: number, seasonNumber: number) =>
  tmdbFetch<TmdbSeasonDetail>({
    path: `/tv/${showId}/season/${seasonNumber}`,
  })

export const getTvRecommendations = (showId: number) =>
  tmdbFetch<TmdbPaginatedResponse<TmdbTvResult>>({
    path: `/tv/${showId}/recommendations`,
  })
