"use client"

import { useState } from "react"
import { libraryFilters } from "@/lib/constants"
import type { LibraryFilter, Show, UserProfile } from "@/lib/types"
import type { LibraryFilterCounts, UserStats } from "@/lib/user-stats"
import { EpisodesLoggedSheet } from "../episodes-logged-sheet"
import { FilterPills } from "../filter-pills"
import { MobileHeader } from "../mobile-header"
import { PosterCard } from "../poster-card"
import { PosterGridSkeleton } from "../skeleton"

type LibraryScreenProps = {
  shows: Show[]
  /** Every show in the library, whatever filter or search is on */
  allShows: Show[]
  stats: UserStats
  filterCounts: LibraryFilterCounts
  loading?: boolean
  activeFilter: LibraryFilter
  searchQuery: string
  profile: UserProfile
  onFilterChange: (filter: LibraryFilter) => void
  onSearchChange: (query: string) => void
  onShowPress: (show: Show) => void
}

const getEmptyMessage = (activeFilter: LibraryFilter, hasSearch: boolean) => {
  if (hasSearch) {
    return {
      title: "No shows match your search",
      hint: "Try a different title or clear the search",
    }
  }

  const filterLabel =
    libraryFilters.find((filter) => filter.id === activeFilter)?.label ?? "list"

  if (activeFilter === "all") {
    return {
      title: "Your library is empty",
      hint: "Track shows from Discover to build your library",
    }
  }

  return {
    title: `No ${filterLabel.toLowerCase()} shows yet`,
    hint: "Track shows from Discover to fill this list",
  }
}

export const LibraryScreen = ({
  shows,
  allShows,
  stats,
  filterCounts,
  loading = false,
  activeFilter,
  searchQuery,
  profile,
  onFilterChange,
  onSearchChange,
  onShowPress,
}: LibraryScreenProps) => {
  const [episodesOpen, setEpisodesOpen] = useState(false)
  const hasSearch = searchQuery.trim().length > 0
  const emptyMessage = getEmptyMessage(activeFilter, hasSearch)

  const filterOptions = libraryFilters.map((filter) => ({
    value: filter.id,
    label: filter.label,
    count: filterCounts[filter.id],
  }))

  return (
    <div className="flex flex-col">
      <MobileHeader
        profile={profile}
        title="My Shows"
        subtitle="Everything tied to your account — watched, watching, and liked"
        showSearch
        searchPlaceholder="Search your shows..."
        searchValue={searchQuery}
        onSearchChange={onSearchChange}
      />

      <div className="grid grid-cols-3 gap-3 px-4 pt-2 pb-4">
        {[
          {
            value: stats.inRotation,
            label: "In Rotation",
            stagger: "stagger-1",
            hint: "Show the shows you're watching",
            active: activeFilter === "watching",
            onPress: () => onFilterChange(activeFilter === "watching" ? "all" : "watching"),
          },
          {
            value: stats.completed,
            label: "Completed",
            stagger: "stagger-2",
            hint: "Show the shows you've finished",
            active: activeFilter === "completed",
            onPress: () => onFilterChange(activeFilter === "completed" ? "all" : "completed"),
          },
          {
            value: stats.episodesLogged,
            label: "Episodes",
            stagger: "stagger-3",
            hint: "See the episodes you've watched, by show",
            active: false,
            onPress: () => setEpisodesOpen(true),
          },
        ].map((stat) => (
          <button
            key={stat.label}
            type="button"
            aria-label={`${stat.value} ${stat.label}. ${stat.hint}`}
            aria-pressed={stat.label === "Episodes" ? undefined : stat.active}
            onClick={stat.onPress}
            className={`pressable rounded-xl border px-3 py-4 text-center animate-scale-in hover:border-rose/30 ${
              stat.active ? "border-rose/40 bg-rose/10" : "border-rule bg-panel/30"
            } ${stat.stagger}`}
          >
            <p className="font-[family-name:var(--font-anton)] text-[clamp(22px,6vw,26px)] text-rose-deep">
              {stat.value}
            </p>
            <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[8.5px] uppercase tracking-widest text-muted">
              {stat.label}
            </p>
          </button>
        ))}
      </div>

      <EpisodesLoggedSheet
        open={episodesOpen}
        onClose={() => setEpisodesOpen(false)}
        shows={allShows}
        onShowPress={onShowPress}
      />

      <FilterPills
        options={filterOptions}
        active={activeFilter}
        onChange={onFilterChange}
        variant="rose"
        ariaLabel="Library filters"
        showTopBorder
      />

      {loading && <PosterGridSkeleton />}

      {!loading && shows.length > 0 && (
        <div className="grid grid-cols-2 gap-3.5 px-5 pt-2 pb-6 lg:grid-cols-4 lg:gap-4 lg:px-6 xl:grid-cols-5">
          {shows.map((show, index) => (
            <PosterCard
              key={show.id}
              show={show}
              variant="library"
              index={index}
              onPress={() => onShowPress(show)}
            />
          ))}
        </div>
      )}

      {!loading && shows.length === 0 && (
        <div className="animate-fade-in px-4 py-16 text-center">
          <p className="text-sm text-muted">{emptyMessage.title}</p>
          <p className="mt-1 text-[13px] text-muted/70">{emptyMessage.hint}</p>
        </div>
      )}

      <footer className="border-t border-rule px-4 py-5 text-center font-[family-name:var(--font-space-mono)] text-[10.5px] uppercase tracking-wider text-muted">
        Rerun — your library
      </footer>
    </div>
  )
}
