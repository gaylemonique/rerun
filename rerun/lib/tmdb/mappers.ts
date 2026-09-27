import type { Show, PosterTheme } from "@/lib/types"
import type { TmdbEpisode, TmdbTvDetail, TmdbTvResult } from "./types"
import { mapTmdbGenreId, mapTmdbGenreIds } from "./genres"

const themeKeys: PosterTheme[] = [
  "t1", "t2", "t3", "t4", "t5", "t6",
  "t7", "t8", "t9", "t10", "t11", "t12",
]

const getFallbackTheme = (tmdbId: number): PosterTheme =>
  themeKeys[tmdbId % themeKeys.length]

const getYear = (date: string) => {
  if (!date) return new Date().getFullYear()
  return parseInt(date.slice(0, 4), 10) || new Date().getFullYear()
}

const toStarRating = (voteAverage: number) =>
  Math.round((voteAverage / 2) * 10) / 10

export const mapTmdbShowToShow = (
  show: TmdbTvResult | TmdbTvDetail,
  userState: Partial<Show> = {}
): Show => {
  const detail = show as TmdbTvDetail
  const genreIds = show.genre_ids ?? detail.genres?.map((g) => g.id) ?? []

  return {
    id: `tmdb-${show.id}`,
    tmdbId: show.id,
    title: show.name,
    genre: mapTmdbGenreId(genreIds),
    genres: mapTmdbGenreIds(genreIds),
    year: getYear(show.first_air_date),
    theme: getFallbackTheme(show.id),
    posterPath: show.poster_path,
    backdropPath: show.backdrop_path,
    seasons: show.number_of_seasons ?? detail.number_of_seasons ?? 0,
    episodes: show.number_of_episodes ?? detail.number_of_episodes ?? 0,
    seasonEpisodeCounts: detail.seasons
      ? Object.fromEntries(
          detail.seasons
            .filter((season) => season.season_number > 0)
            .map((season) => [season.season_number, season.episode_count])
        )
      : undefined,
    network: detail.networks?.[0]?.name ?? "Unknown",
    creator: detail.created_by?.[0]?.name ?? "Unknown",
    synopsis: show.overview || "No synopsis available.",
    rating: userState.rating ?? 0,
    avgRating: toStarRating(show.vote_average),
    liked: userState.liked,
    watched: userState.watched,
    watchlist: userState.watchlist,
    status: userState.status,
    currentSeason: userState.currentSeason,
    currentEpisode: userState.currentEpisode,
    progress: userState.progress,
  }
}

export type EpisodeDisplay = {
  season: number
  episode: number
  title: string
  watched: boolean
  stillPath: string | null
}

export const mapTmdbEpisode = (
  episode: TmdbEpisode,
  watched = false
): EpisodeDisplay => ({
  season: episode.season_number,
  episode: episode.episode_number,
  title: episode.name,
  watched,
  stillPath: episode.still_path,
})
