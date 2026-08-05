"use client"

import { libraryFilters } from "@/lib/constants"
import type { LibraryFilter, Show, UserProfile } from "@/lib/types"
import type { UserStats } from "@/lib/user-stats"
import { MobileHeader } from "../mobile-header"
import { PosterCard } from "../poster-card"
import { PosterGridSkeleton } from "../skeleton"

type LibraryScreenProps = {
  shows: Show[]
  stats: UserStats
  loading?: boolean
  activeFilter: LibraryFilter
  searchQuery: string
  profile: UserProfile
  onFilterChange: (filter: LibraryFilter) => void
  onSearchChange: (query: string) => void
  onShowPress: (show: Show) => void
}

export const LibraryScreen = ({
  shows,
  stats,
  loading = false,
  activeFilter,
  searchQuery,
  profile,
  onFilterChange,
  onSearchChange,
  onShowPress,
}: LibraryScreenProps) => {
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

      <div className="grid grid-cols-3 gap-3 px-4 pb-5">
        {[
          { value: stats.inRotation, label: "In Rotation", stagger: "stagger-1" },
          { value: stats.completed, label: "Completed", stagger: "stagger-2" },
          { value: stats.episodesLogged, label: "Episodes", stagger: "stagger-3" },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`rounded-xl border border-rule bg-panel/30 px-3 py-3 text-center animate-scale-in ${stat.stagger}`}
          >
            <p className="font-[family-name:var(--font-anton)] text-[clamp(22px,6vw,26px)] text-rose-deep">
              {stat.value}
            </p>
            <p className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[8.5px] uppercase tracking-widest text-muted">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      <div className="scrollbar-hide overflow-x-auto">
        <div
          className="flex w-max min-w-full gap-2.5 px-5 py-4 lg:px-6"
          role="tablist"
          aria-label="Library filters"
        >
          {libraryFilters.map((filter) => {
            const isActive = filter.id === activeFilter
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onFilterChange(filter.id)}
                className={`pressable shrink-0 rounded-2xl border px-4 py-2 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider ${
                  isActive
                    ? "border-rose-deep bg-card text-rose-deep shadow-[0_2px_8px_rgba(169,110,123,0.2)]"
                    : "border-rule text-muted hover:border-rose/30 hover:bg-panel/50"
                }`}
              >
                {filter.label}
              </button>
            )
          })}
        </div>
      </div>

      {loading && <PosterGridSkeleton />}

      {!loading && shows.length > 0 && (
        <div className="grid grid-cols-2 gap-3.5 px-5 pb-6 lg:grid-cols-4 lg:gap-4 lg:px-6 xl:grid-cols-5">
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
          <p className="text-sm text-muted">No shows in this list yet.</p>
          <p className="mt-1 text-[13px] text-muted/70">
            Track shows from Discover to build your library.
          </p>
        </div>
      )}

      <footer className="border-t border-rule px-4 py-5 text-center font-[family-name:var(--font-space-mono)] text-[10.5px] uppercase tracking-wider text-muted">
        Rerun — your library
      </footer>
    </div>
  )
}
