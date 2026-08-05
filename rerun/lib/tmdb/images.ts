const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p"

export const getPosterUrl = (path: string | null | undefined, size = "w342") => {
  if (!path) return null
  return `${TMDB_IMAGE_BASE}/${size}${path}`
}

export const getBackdropUrl = (path: string | null | undefined, size = "w780") => {
  if (!path) return null
  return `${TMDB_IMAGE_BASE}/${size}${path}`
}

export const getStillUrl = (path: string | null | undefined, size = "w300") => {
  if (!path) return null
  return `${TMDB_IMAGE_BASE}/${size}${path}`
}
