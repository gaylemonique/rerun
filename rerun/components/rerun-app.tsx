"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { signOut } from "@/lib/auth"
import type { UserProfile } from "@/lib/types"
import { AppShell } from "./app-shell"
import { DesktopSidebar } from "./desktop-sidebar"
import {
  fetchDiscoverShows,
  fetchLibraryShows,
  useDebouncedValue,
} from "@/lib/tmdb/hooks"
import type { GenreFilter, LibraryFilter, Show, TabId } from "@/lib/types"
import {
  buildMergedUserShowState,
  computeLogEpisodeUpdate,
  computeUndoEpisodeUpdate,
  fetchUserShowStates,
  mergeUserState,
  mergeUserStates,
  saveUserShowState,
  upsertUserShowState,
  type UserShowState,
  type UserShowStateUpdate,
} from "@/lib/user-library"
import { computeUserStats } from "@/lib/user-stats"
import { BottomNav } from "./bottom-nav"
import { EditWatchlistSheet } from "./edit-watchlist-sheet"
import { LogEpisodeSheet } from "./log-episode-sheet"
import { ActivityScreen } from "./screens/activity-screen"
import { DiscoverScreen } from "./screens/discover-screen"
import { LibraryScreen } from "./screens/library-screen"
import { ProfileScreen } from "./screens/profile-screen"
import { ShowDetailScreen } from "./screens/show-detail-screen"

const filterLibraryShows = (shows: Show[], filter: LibraryFilter, query: string) => {
  let result = shows.filter(
    (s) => s.status === "watching" || s.status === "completed" || s.liked || s.watchlist
  )

  switch (filter) {
    case "watching":
      result = result.filter((s) => s.status === "watching")
      break
    case "completed":
      result = result.filter((s) => s.status === "completed")
      break
    case "liked":
      result = result.filter((s) => s.liked)
      break
    case "watchlist":
      result = result.filter((s) => s.watchlist || s.status === "plan")
      break
  }

  if (query.trim()) {
    const q = query.toLowerCase()
    result = result.filter((s) => s.title.toLowerCase().includes(q))
  }

  return result
}

type RerunAppProps = {
  profile: UserProfile
  onSignOut: () => void
}

export const RerunApp = ({ profile, onSignOut }: RerunAppProps) => {
  const [activeTab, setActiveTab] = useState<TabId>("discover")
  const [selectedShow, setSelectedShow] = useState<Show | null>(null)
  const [logSheetOpen, setLogSheetOpen] = useState(false)
  const [watchlistSheetOpen, setWatchlistSheetOpen] = useState(false)

  const [discoverFilter, setDiscoverFilter] = useState<GenreFilter>("All")
  const [discoverSearch, setDiscoverSearch] = useState("")

  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>("all")
  const [librarySearch, setLibrarySearch] = useState("")

  const [discoverShows, setDiscoverShows] = useState<Show[]>([])
  const [rawDiscoverShows, setRawDiscoverShows] = useState<Show[]>([])
  const [libraryShows, setLibraryShows] = useState<Show[]>([])
  const [discoverLoading, setDiscoverLoading] = useState(true)
  const [libraryLoading, setLibraryLoading] = useState(true)
  const [discoverError, setDiscoverError] = useState<string | null>(null)

  const [userStates, setUserStates] = useState<UserShowState[]>([])

  const debouncedSearch = useDebouncedValue(discoverSearch)

  useEffect(() => {
    const loadStates = async () => {
      const states = await fetchUserShowStates()
      setUserStates(states)
    }
    loadStates()
  }, [])

  useEffect(() => {
    let cancelled = false

    const loadDiscover = async () => {
      setDiscoverLoading(true)
      setDiscoverError(null)
      try {
        const shows = await fetchDiscoverShows(discoverFilter, debouncedSearch)
        if (!cancelled) {
          setRawDiscoverShows(shows)
        }
      } catch (error) {
        if (!cancelled) {
          setDiscoverError(
            error instanceof Error ? error.message : "Failed to load shows"
          )
          setRawDiscoverShows([])
        }
      } finally {
        if (!cancelled) setDiscoverLoading(false)
      }
    }

    loadDiscover()
    return () => {
      cancelled = true
    }
  }, [discoverFilter, debouncedSearch])

  useEffect(() => {
    setDiscoverShows(mergeUserStates(rawDiscoverShows, userStates))
  }, [rawDiscoverShows, userStates])

  useEffect(() => {
    let cancelled = false

    const loadLibrary = async () => {
      setLibraryLoading(true)
      try {
        if (userStates.length === 0) {
          if (!cancelled) setLibraryShows([])
          return
        }
        const tmdbIds = userStates.map((s) => s.tmdbId)
        const shows = await fetchLibraryShows(tmdbIds)
        if (!cancelled) {
          setLibraryShows(mergeUserStates(shows, userStates))
        }
      } catch {
        if (!cancelled) setLibraryShows([])
      } finally {
        if (!cancelled) setLibraryLoading(false)
      }
    }

    loadLibrary()
    return () => {
      cancelled = true
    }
  }, [userStates])

  const filteredLibraryShows = useMemo(
    () => filterLibraryShows(libraryShows, libraryFilter, librarySearch),
    [libraryShows, libraryFilter, librarySearch]
  )

  const watchingShows = useMemo(
    () => libraryShows.filter((s) => s.status === "watching"),
    [libraryShows]
  )

  const watchlistShows = useMemo(
    () => libraryShows.filter((s) => s.watchlist || s.status === "plan"),
    [libraryShows]
  )

  const userStats = useMemo(() => computeUserStats(libraryShows), [libraryShows])

  const activityShows = useMemo(() => libraryShows, [libraryShows])

  const handleShowPress = (show: Show) => {
    setSelectedShow(mergeUserState(show, userStates))
  }

  const handleShowById = (showId: string) => {
    const show = libraryShows.find((s) => s.id === showId)
    if (show) setSelectedShow(show)
  }

  const persistShowUpdate = useCallback((show: Show, partial: UserShowStateUpdate) => {
    setUserStates((prev) => {
      const merged = buildMergedUserShowState(prev, show, partial)
      const mergedShow = { ...show, ...merged }

      setSelectedShow((current) => (current?.tmdbId === show.tmdbId ? mergedShow : current))
      saveUserShowState(merged).then((states) => {
        if (states) setUserStates(states)
      })

      return upsertUserShowState(prev, merged)
    })
  }, [])

  const handleTrackShow = useCallback(
    (show: Show) => {
      persistShowUpdate(show, { watchlist: true, status: "plan" })
    },
    [persistShowUpdate]
  )

  const handleToggleLike = useCallback(
    (show: Show) => {
      persistShowUpdate(show, { liked: !show.liked })
    },
    [persistShowUpdate]
  )

  const handleToggleWatchlist = useCallback(
    (show: Show) => {
      const isOnWatchlist = Boolean(show.watchlist || show.status === "plan")
      const nextWatchlist = !isOnWatchlist
      const partial: UserShowStateUpdate = { watchlist: nextWatchlist }

      if (nextWatchlist && show.status !== "watching" && show.status !== "completed") {
        partial.status = "plan"
      }

      if (!nextWatchlist && (show.status === "plan" || show.watchlist)) {
        partial.status = null
      }

      persistShowUpdate(show, partial)
    },
    [persistShowUpdate]
  )

  const handleLogEpisode = useCallback(
    (show: Show, season?: number, episode?: number) => {
      persistShowUpdate(show, computeLogEpisodeUpdate(show, season, episode))
    },
    [persistShowUpdate]
  )

  const handleUndoEpisode = useCallback(
    (show: Show, previousSeasonEpisodeCount?: number) => {
      const update = computeUndoEpisodeUpdate(show, previousSeasonEpisodeCount)
      if (!update) return
      persistShowUpdate(show, update)
    },
    [persistShowUpdate]
  )

  const handleRateShow = useCallback(
    (show: Show, rating: number) => {
      persistShowUpdate(show, { rating })
    },
    [persistShowUpdate]
  )

  const handleLogSheetSelect = useCallback(
    (show: Show) => {
      handleLogEpisode(show)
      setLogSheetOpen(false)
    },
    [handleLogEpisode]
  )

  const handleBack = () => {
    setSelectedShow(null)
  }

  const handleTabChange = (tab: TabId) => {
    setSelectedShow(null)
    setActiveTab(tab)
  }

  const handleSignOut = async () => {
    await signOut()
    onSignOut()
  }

  const tabContent = (
    <div key={activeTab} className="animate-fade-in">
      {activeTab === "discover" && (
        <DiscoverScreen
          shows={discoverShows}
          loading={discoverLoading}
          error={discoverError}
          activeFilter={discoverFilter}
          searchQuery={discoverSearch}
          profile={profile}
          onFilterChange={setDiscoverFilter}
          onSearchChange={setDiscoverSearch}
          onShowPress={handleShowPress}
          onTrackShow={handleTrackShow}
        />
      )}
      {activeTab === "library" && (
        <LibraryScreen
          shows={filteredLibraryShows}
          stats={userStats}
          loading={libraryLoading}
          activeFilter={libraryFilter}
          searchQuery={librarySearch}
          profile={profile}
          onFilterChange={setLibraryFilter}
          onSearchChange={setLibrarySearch}
          onShowPress={handleShowPress}
        />
      )}
      {activeTab === "activity" && (
        <ActivityScreen shows={activityShows} profile={profile} />
      )}
            {activeTab === "profile" && (
              <ProfileScreen
                profile={profile}
                libraryShows={libraryShows}
                onShowPress={handleShowById}
                onEditWatchlist={() => setWatchlistSheetOpen(true)}
                onSignOut={handleSignOut}
              />
            )}
    </div>
  )

  return (
    <AppShell
      sidebar={
        <DesktopSidebar
          activeTab={activeTab}
          profile={profile}
          onTabChange={handleTabChange}
          onLogPress={() => setLogSheetOpen(true)}
        />
      }
    >
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <div
          className={`scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 lg:pb-6 ${
            selectedShow ? "hidden lg:block lg:max-w-[min(520px,42%)] lg:shrink-0 lg:border-r lg:border-rule" : ""
          }`}
        >
          {tabContent}
        </div>

        {selectedShow && (
          <div
            key={selectedShow.id}
            className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 animate-slide-in-right lg:pb-6 lg:animate-fade-in"
          >
            <ShowDetailScreen
              show={selectedShow}
              onBack={handleBack}
              onToggleLike={() => handleToggleLike(selectedShow)}
              onToggleWatchlist={() => handleToggleWatchlist(selectedShow)}
              onLogEpisode={(season, episode) =>
                handleLogEpisode(selectedShow, season, episode)
              }
              onUndoEpisode={(previousSeasonEpisodeCount) =>
                handleUndoEpisode(selectedShow, previousSeasonEpisodeCount)
              }
              onRate={(rating) => handleRateShow(selectedShow, rating)}
            />
          </div>
        )}
      </main>

      {!selectedShow && (
        <BottomNav
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onLogPress={() => setLogSheetOpen(true)}
        />
      )}

      <LogEpisodeSheet
        open={logSheetOpen}
        onClose={() => setLogSheetOpen(false)}
        onSelectShow={handleLogSheetSelect}
        watchingShows={watchingShows}
      />

      <EditWatchlistSheet
        open={watchlistSheetOpen}
        onClose={() => setWatchlistSheetOpen(false)}
        watchlistShows={watchlistShows}
        onShowPress={handleShowPress}
        onRemoveFromWatchlist={handleToggleWatchlist}
      />
    </AppShell>
  )
}
