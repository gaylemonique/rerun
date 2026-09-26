import type { Genre, GenreFilter } from "@/lib/types"

export const TMDB_GENRE_MAP: Record<number, Genre> = {
  18: "Drama",
  35: "Comedy",
  80: "Crime",
  9648: "Mystery",
  10765: "Sci-Fi",
  37: "Western",
  10749: "Romance",
}

export const GENRE_TO_TMDB_ID: Partial<Record<GenreFilter, number>> = {
  Drama: 18,
  Comedy: 35,
  "Sci-Fi": 10765,
  Crime: 80,
  Horror: 27,
  Mystery: 9648,
  Romance: 10749,
}

/** Every app genre a TMDB show belongs to, not just the first match */
export const mapTmdbGenreIds = (genreIds: number[]): Genre[] => {
  const genres = new Set<Genre>()
  for (const id of genreIds) {
    const genre =
      TMDB_GENRE_MAP[id] ??
      (Object.entries(GENRE_TO_TMDB_ID).find(([, tmdbId]) => tmdbId === id)?.[0] as Genre | undefined)
    if (genre) genres.add(genre)
  }
  return [...genres]
}

export const mapTmdbGenreId = (genreIds: number[]): Genre => {
  for (const id of genreIds) {
    const genre = TMDB_GENRE_MAP[id]
    if (genre) return genre
  }
  return "Drama"
}

export const mapGenreFilterToTmdbId = (filter: GenreFilter): number | null => {
  if (filter === "All") return null
  if (/^\d{4}$/.test(filter)) return null
  return GENRE_TO_TMDB_ID[filter] ?? null
}
