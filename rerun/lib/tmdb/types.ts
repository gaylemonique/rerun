export type TmdbTvResult = {
  id: number
  name: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  first_air_date: string
  genre_ids: number[]
  vote_average: number
  number_of_seasons?: number
  number_of_episodes?: number
}

export type TmdbTvDetail = TmdbTvResult & {
  created_by: { id: number; name: string }[]
  networks: { id: number; name: string }[]
  genres: { id: number; name: string }[]
  number_of_seasons: number
  number_of_episodes: number
  seasons?: { season_number: number; episode_count: number }[]
  status: string
  last_episode_to_air?: Pick<TmdbEpisode, "air_date" | "season_number" | "episode_number"> | null
}

export type TmdbEpisode = {
  id: number
  name: string
  overview: string
  season_number: number
  episode_number: number
  still_path: string | null
  air_date: string
  vote_average: number
}

export type TmdbSeasonDetail = {
  id: number
  name: string
  season_number: number
  episodes: TmdbEpisode[]
}

export type TmdbPaginatedResponse<T> = {
  page: number
  results: T[]
  total_pages: number
  total_results: number
}
