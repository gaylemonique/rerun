"use client"

import { discoverFilterOptions, yearFilterOptions } from "@/lib/constants"
import type { NextWatchPick } from "@/lib/community"
import type { FriendsWatchingShow, GenreFilter, RankedShow, Show, UserProfile } from "@/lib/types"
import { FilterPills } from "../filter-pills"
import { MobileHeader } from "../mobile-header"
import { PosterCard } from "../poster-card"
import { ShowRail } from "../show-rail"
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
  nextWatch: NextWatchPick[]
  nextWatchLoading: boolean
  hasNextWatchSeeds: boolean
  friendsWatching: FriendsWatchingShow[]
  topRatedShows: RankedShow[]
  rankingsLoading: boolean
}

const countLabel = (count: number, singular: string, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`

const friendsWatchingMeta = ({ friendNames: [first, ...others] }: FriendsWatchingShow) =>
  others.length ? `${first} + ${countLabel(others.length, "other")}` : first

const topRatedMeta = ({ avgRating, ratingCount }: RankedShow) =>
  `★ ${avgRating?.toFixed(1) ?? "–"} · ${countLabel(ratingCount, "rating")}`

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
  nextWatch,
  nextWatchLoading,
  hasNextWatchSeeds,
  friendsWatching,
  topRatedShows,
  rankingsLoading,
}: DiscoverScreenProps) => {
  const hasSearch = searchQuery.trim().length > 0
  const showRails = !hasSearch && activeFilter === "All"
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

      {showRails && (
        <div className="animate-fade-in pt-1">
          <ShowRail
            title="For your next watch"
            subtitle={hasNextWatchSeeds ? "Based on your ratings and favourite genres" : undefined}
            items={nextWatch.map(({ show, reason }) => ({ show, meta: reason }))}
            loading={nextWatchLoading}
            emptyHint={
              hasNextWatchSeeds
                ? undefined
                : "Rate a few shows 4 stars or higher, or pick favourite genres on your profile, and picks for you will show up here."
            }
            onShowPress={onShowPress}
            onTrackShow={onTrackShow}
          />
          <ShowRail
            title="What your friends are watching"
            subtitle={friendsWatching.length ? "From people you follow" : undefined}
            items={friendsWatching.map((entry) => ({ show: entry.show, meta: friendsWatchingMeta(entry) }))}
            loading={rankingsLoading}
            emptyHint="When people you follow start watching a show, it will show up here."
            onShowPress={onShowPress}
            onTrackShow={onTrackShow}
          />
          <ShowRail
            title="Top rated on Rerun"
            subtitle="Highest rated by Rerun users"
            items={topRatedShows.map((ranked) => ({ show: ranked.show, meta: topRatedMeta(ranked) }))}
            loading={rankingsLoading}
            onShowPress={onShowPress}
            onTrackShow={onTrackShow}
          />
          <h2 className="px-5 pb-3 font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink lg:px-6">
            Trending now
          </h2>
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
