import type { LibraryFilter } from "./types"

export const genreFilters = [
  "All",
  "Drama",
  "Comedy",
  "Sci-Fi",
  "Crime",
  "Horror",
  "2025",
] as const

export const libraryFilters: { id: LibraryFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "watching", label: "Watching" },
  { id: "completed", label: "Done" },
  { id: "liked", label: "Liked" },
  { id: "watchlist", label: "Watchlist" },
]
