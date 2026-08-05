import type { FilterOption } from "@/components/filter-pills"
import type { GenreFilter, LibraryFilter } from "./types"

const year = new Date().getFullYear()
export const currentYearFilter = String(year) as GenreFilter

export const discoverFilterOptions: FilterOption<GenreFilter>[] = [
  { value: "All", label: "All" },
  { value: "Drama", label: "Drama" },
  { value: "Comedy", label: "Comedy" },
  { value: "Sci-Fi", label: "Sci-Fi" },
  { value: "Crime", label: "Crime" },
  { value: "Horror", label: "Horror" },
  { value: "Mystery", label: "Mystery" },
  { value: "Romance", label: "Romance" },
  { value: currentYearFilter, label: `New in ${year}` },
]

/** @deprecated Use discoverFilterOptions instead */
export const genreFilters = discoverFilterOptions.map((option) => option.value)

export const libraryFilters: { id: LibraryFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "watching", label: "Watching" },
  { id: "completed", label: "Done" },
  { id: "liked", label: "Liked" },
  { id: "watchlist", label: "Watchlist" },
]
