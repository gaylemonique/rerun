import type { FilterOption } from "@/components/filter-pills"
import type { GenreFilter, LibraryFilter } from "./types"

const year = new Date().getFullYear()
const YEAR_RANGE_START = 1990

export const currentYearFilter = String(year) as GenreFilter

export const yearFilterOptions: FilterOption<GenreFilter>[] = Array.from(
  { length: year - YEAR_RANGE_START + 1 },
  (_, index) => {
    const value = String(year - index) as GenreFilter
    return { value, label: value }
  }
)

export const discoverFilterOptions: FilterOption<GenreFilter>[] = [
  { value: "All", label: "All" },
  { value: "Drama", label: "Drama" },
  { value: "Comedy", label: "Comedy" },
  { value: "Sci-Fi", label: "Sci-Fi" },
  { value: "Crime", label: "Crime" },
  { value: "Horror", label: "Horror" },
  { value: "Mystery", label: "Mystery" },
  { value: "Romance", label: "Romance" },
]

/** Genre + year options accepted by the discover API */
export const allDiscoverFilterOptions: FilterOption<GenreFilter>[] = [
  ...discoverFilterOptions,
  ...yearFilterOptions,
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
