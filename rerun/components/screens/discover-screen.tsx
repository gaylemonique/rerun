"use client"

import { discoverFilterOptions, yearFilterOptions } from "@/lib/constants"
import type { GenreFilter, Show, UserProfile } from "@/lib/types"
import { FilterPills } from "../filter-pills"
import { MobileHeader } from "../mobile-header"
import { PosterCard } from "../poster-card"
import { PosterGridSkeleton } from "../skeleton"

type DiscoverScreenProps = {
  shows: Show[]
  loading?: boolean
  error?: string | null
  activeFilter: GenreFilter
  searchQuery: string
  profile: UserProfile
  onFilterChange: (filter: GenreFilter) => void
  onSearchChange: (query: string) => void
  onShowPress: (show: Show) => void
  onTrackShow: (show: Show) => void
}

const getEmptyMessage = (activeFilter: GenreFilter, hasSearch: boolean) => {
  if (hasSearch) {
    return {
      title: "No shows match your search",
      hint: "Try a different keyword or clear the search",
    }
  }

  if (activeFilter === "All") {
    return {
      title: "Nothing trending right now",
      hint: "Check back soon or try another genre",
    }
  }

  const filterLabel =
    discoverFilterOptions.find((option) => option.value === activeFilter)?.label ??
    yearFilterOptions.find((option) => option.value === activeFilter)?.label ??
    activeFilter

  return {
    title: `No ${filterLabel.toLowerCase()} shows found`,
    hint: "Try another genre or search the catalog",
  }
}

export const DiscoverScreen = ({
  shows,
  loading = false,
  error = null,
  activeFilter,
  searchQuery,
  profile,
  onFilterChange,
  onSearchChange,
  onShowPress,
  onTrackShow,
}: DiscoverScreenProps) => {
  const hasSearch = searchQuery.trim().length > 0
  const searchOverridesFilter = hasSearch && activeFilter !== "All"
  const emptyMessage = getEmptyMessage(activeFilter, hasSearch)

  const handleClearSearch = () => onSearchChange("")

  const handleClearSearchKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      handleClearSearch()
    }
  }

  return (
    <div className="flex flex-col">
      <MobileHeader
        profile={profile}
        title="Discover"
        subtitle="Every show in the catalog — tap to log, like, or add to watchlist"
        showSearch
        searchPlaceholder="Search the catalog..."
        searchValue={searchQuery}
        onSearchChange={onSearchChange}
      />

      <FilterPills
        options={discoverFilterOptions}
        active={activeFilter}
        onChange={onFilterChange}
        variant="olive"
        ariaLabel="Genre filters"
        dropdown={{
          label: "Year",
          options: yearFilterOptions,
          ariaLabel: "Filter by year",
          placement: "after-first",
        }}
      />

      {searchOverridesFilter && (
        <div className="mx-5 -mt-1 mb-1 flex items-center justify-between gap-3 rounded-xl border border-rule bg-panel/25 px-3 py-2.5 animate-fade-in">
          <p className="text-[12px] leading-snug text-muted">
            Search looks across all genres —{" "}
            <span className="text-ink/80">{activeFilter}</span> filter is paused
          </p>
          <button
            type="button"
            onClick={handleClearSearch}
            onKeyDown={handleClearSearchKeyDown}
            className="pressable shrink-0 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-rose-deep underline-offset-2 hover:underline"
            aria-label="Clear search to apply genre filter"
          >
            Clear
          </button>
        </div>
      )}

      {loading && <PosterGridSkeleton />}

      {error && !loading && (
        <p className="animate-fade-in px-4 py-12 text-center text-sm text-rose-deep" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && shows.length > 0 && (
        <div className="grid grid-cols-2 gap-3 px-5 pb-6 lg:grid-cols-4 lg:gap-4 lg:px-6 xl:grid-cols-5">
          {shows.map((show, index) => (
            <PosterCard
              key={show.id}
              show={show}
              variant="discover"
              index={index}
              onPress={() => onShowPress(show)}
              onTrack={() => onTrackShow(show)}
            />
          ))}
        </div>
      )}

      {!loading && !error && shows.length === 0 && (
        <div className="animate-fade-in px-4 py-16 text-center">
          <p className="text-sm text-muted">{emptyMessage.title}</p>
          <p className="mt-1 text-[13px] text-muted/70">{emptyMessage.hint}</p>
        </div>
      )}

      <footer className="border-t border-rule px-4 py-5 text-center font-[family-name:var(--font-space-mono)] text-[10.5px] uppercase tracking-wider text-muted">
        Rerun — discover every series
      </footer>
    </div>
  )
}
