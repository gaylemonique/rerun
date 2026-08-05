"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { signOut, getInitials } from "@/lib/auth"
import { AppShell } from "./app-shell"
import { DesktopSidebar } from "./desktop-sidebar"
import {
  fetchDiscoverShows,
  fetchLibraryShows,
  useDebouncedValue,
} from "@/lib/tmdb/hooks"
import type { FollowCounts, GenreFilter, LibraryFilter, PublicProfile, Review, Show, SocialActivityItem, TabId, UserProfile } from "@/lib/types"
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
import { computeLibraryFilterCounts, computeUserStats } from "@/lib/user-stats"
import {
  fetchFollowCounts,
  fetchFollowingActivity,
  fetchPublicProfile,
} from "@/lib/social"
import {
  deleteReview,
  fetchUserReviews,
  getEpisodeReview,
  getShowReview,
  mergeReviewsWithShows,
  saveReview,
} from "@/lib/user-reviews"
import { BottomNav } from "./bottom-nav"
import { EditWatchlistSheet } from "./edit-watchlist-sheet"
import { LogEpisodeSheet } from "./log-episode-sheet"
import { ActivityScreen } from "./screens/activity-screen"
import { DiscoverScreen } from "./screens/discover-screen"
import { FindPeopleScreen } from "./screens/find-people-screen"
import { LibraryScreen } from "./screens/library-screen"
import { ProfileScreen } from "./screens/profile-screen"
import { PublicProfileScreen } from "./screens/public-profile-screen"
import { ShowDetailScreen } from "./screens/show-detail-screen"
import { WriteReviewSheet } from "./write-review-sheet"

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

export const RerunApp = ({ profile: initialProfile, onSignOut }: RerunAppProps) => {
  const [profile, setProfile] = useState(initialProfile)

  useEffect(() => {
    setProfile(initialProfile)
  }, [initialProfile])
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
  const [reviews, setReviews] = useState<Review[]>([])
  const [reviewSheet, setReviewSheet] = useState<{
    show: Show
    season?: number
    episode?: number
  } | null>(null)
  const [findPeopleOpen, setFindPeopleOpen] = useState(false)
  const [viewedProfile, setViewedProfile] = useState<PublicProfile | null>(null)
  const [followCounts, setFollowCounts] = useState<FollowCounts>({
    followers: 0,
    following: 0,
  })
  const [followingFeed, setFollowingFeed] = useState<SocialActivityItem[]>([])
  const [followingFeedLoading, setFollowingFeedLoading] = useState(false)

  const debouncedSearch = useDebouncedValue(discoverSearch)

  const refreshFollowCounts = useCallback(async () => {
    const counts = await fetchFollowCounts(profile.id)
    setFollowCounts(counts)
  }, [profile.id])

  const refreshFollowingFeed = useCallback(async () => {
    setFollowingFeedLoading(true)
    const feed = await fetchFollowingActivity(fetchLibraryShows)
    setFollowingFeed(feed)
    setFollowingFeedLoading(false)
  }, [])

  useEffect(() => {
    const loadStates = async () => {
      const [states, userReviews, counts] = await Promise.all([
        fetchUserShowStates(),
        fetchUserReviews(),
        fetchFollowCounts(profile.id),
      ])
      setUserStates(states)
      setReviews(userReviews)
      setFollowCounts(counts)
    }
    loadStates()
  }, [profile.id])

  useEffect(() => {
    if (activeTab !== "activity") return
    refreshFollowingFeed()
  }, [activeTab, refreshFollowingFeed])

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

  const mergedReviews = useMemo(
    () => mergeReviewsWithShows(reviews, libraryShows),
    [reviews, libraryShows]
  )

  const userStats = useMemo(
    () => computeUserStats(libraryShows, mergedReviews),
    [libraryShows, mergedReviews]
  )

  const libraryFilterCounts = useMemo(
    () => computeLibraryFilterCounts(libraryShows),
    [libraryShows]
  )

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

      if (rating === 0) {
        setReviews((prev) => {
          const existing = getShowReview(prev, show.tmdbId)
          if (existing) deleteReview(existing.id)
          return prev.filter(
            (r) => !(r.tmdbId === show.tmdbId && r.season == null && r.episode == null)
          )
        })
        return
      }

      saveReview({ tmdbId: show.tmdbId, rating, text: "" }).then((saved) => {
        if (!saved) return
        setReviews((prev) => {
          const existing = getShowReview(prev, show.tmdbId)
          const text = existing?.text ?? ""
          const without = prev.filter(
            (r) => !(r.tmdbId === show.tmdbId && r.season == null && r.episode == null)
          )
          return [
            { ...saved, text, showId: show.id, showTitle: show.title, theme: show.theme },
            ...without,
          ]
        })
      })
    },
    [persistShowUpdate]
  )

  const handleOpenShowReview = useCallback((show: Show) => {
    setReviewSheet({ show })
  }, [])

  const handleOpenEpisodeReview = useCallback((show: Show, season: number, episode: number) => {
    setReviewSheet({ show, season, episode })
  }, [])

  const handleSaveReview = useCallback(
    async (rating: number, text: string) => {
      if (!reviewSheet) return

      const { show, season, episode } = reviewSheet
      const saved = await saveReview({
        tmdbId: show.tmdbId,
        rating,
        text,
        season,
        episode,
      })

      if (!saved) return

      const enriched = {
        ...saved,
        showId: show.id,
        showTitle: show.title,
        theme: show.theme,
      }

      setReviews((prev) => {
        const without = prev.filter((r) => {
          if (r.tmdbId !== show.tmdbId) return true
          if (season != null && episode != null) {
            return !(r.season === season && r.episode === episode)
          }
          return !(r.season == null && r.episode == null)
        })
        return [enriched, ...without]
      })

      if (season == null && episode == null) {
        persistShowUpdate(show, { rating })
      }
    },
    [reviewSheet, persistShowUpdate]
  )

  const handleDeleteReview = useCallback(async () => {
    if (!reviewSheet) return

    const { show, season, episode } = reviewSheet
    const existing =
      season != null && episode != null
        ? getEpisodeReview(reviews, show.tmdbId, season, episode)
        : getShowReview(reviews, show.tmdbId)

    if (!existing) return

    const deleted = await deleteReview(existing.id)
    if (!deleted) return

    setReviews((prev) => prev.filter((r) => r.id !== existing.id))

    if (season == null && episode == null) {
      persistShowUpdate(show, { rating: 0 })
    }
  }, [reviewSheet, reviews, persistShowUpdate])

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
    setFindPeopleOpen(false)
    setViewedProfile(null)
    setActiveTab(tab)
  }

  const handleOpenFindPeople = () => {
    setSelectedShow(null)
    setViewedProfile(null)
    setFindPeopleOpen(true)
  }

  const handleViewProfile = async (target: PublicProfile | string) => {
    setSelectedShow(null)
    setFindPeopleOpen(false)

    if (typeof target === "string") {
      if (target === profile.id) {
        setViewedProfile(null)
        setActiveTab("profile")
        return
      }
      const publicProfile = await fetchPublicProfile(target)
      if (!publicProfile) return
      setViewedProfile(publicProfile)
      return
    }

    if (target.id === profile.id) {
      setViewedProfile(null)
      setActiveTab("profile")
      return
    }

    setViewedProfile(target)
  }

  const handleCloseOverlay = () => {
    setFindPeopleOpen(false)
    setViewedProfile(null)
  }

  const handleFollowChange = () => {
    refreshFollowCounts()
    if (activeTab === "activity") {
      refreshFollowingFeed()
    }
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
          filterCounts={libraryFilterCounts}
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
        <ActivityScreen
          shows={activityShows}
          reviews={mergedReviews}
          profile={profile}
          followingFeed={followingFeed}
          followingLoading={followingFeedLoading}
          onFindPeople={handleOpenFindPeople}
          onViewProfile={handleViewProfile}
        />
      )}
      {activeTab === "profile" && (
        <ProfileScreen
          profile={profile}
          libraryShows={libraryShows}
          reviews={mergedReviews}
          followCounts={followCounts}
          onShowPress={handleShowById}
          onEditWatchlist={() => setWatchlistSheetOpen(true)}
          onFindPeople={handleOpenFindPeople}
          onSignOut={handleSignOut}
          onProfileUpdate={setProfile}
        />
      )}
    </div>
  )

  const showSocialOverlay = findPeopleOpen || viewedProfile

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
            selectedShow && !showSocialOverlay ? "hidden lg:block lg:max-w-[min(520px,42%)] lg:shrink-0 lg:border-r lg:border-rule" : ""
          } ${showSocialOverlay ? "hidden" : ""}`}
        >
          {tabContent}
        </div>

        {findPeopleOpen && (
          <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 animate-slide-in-right lg:pb-6">
            <FindPeopleScreen
              profile={profile}
              onBack={handleCloseOverlay}
              onViewProfile={handleViewProfile}
            />
          </div>
        )}

        {viewedProfile && (
          <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 animate-slide-in-right lg:pb-6">
            <PublicProfileScreen
              profile={profile}
              viewedProfile={viewedProfile}
              isOwnProfile={viewedProfile.id === profile.id}
              onBack={handleCloseOverlay}
              onShowPress={handleShowPress}
              onFollowChange={handleFollowChange}
            />
          </div>
        )}

        {selectedShow && !showSocialOverlay && (
          <div
            key={selectedShow.id}
            className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 animate-slide-in-right lg:pb-6 lg:animate-fade-in"
          >
            <ShowDetailScreen
              show={selectedShow}
              reviews={reviews.filter((r) => r.tmdbId === selectedShow.tmdbId)}
              userInitials={getInitials(profile)}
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
              onWriteReview={() => handleOpenShowReview(selectedShow)}
              onWriteEpisodeReview={(season, episode) =>
                handleOpenEpisodeReview(selectedShow, season, episode)
              }
            />
          </div>
        )}
      </main>

      {!selectedShow && !showSocialOverlay && (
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

      <WriteReviewSheet
        open={reviewSheet !== null}
        show={reviewSheet?.show ?? null}
        season={reviewSheet?.season}
        episode={reviewSheet?.episode}
        existingReview={
          reviewSheet
            ? reviewSheet.season != null && reviewSheet.episode != null
              ? getEpisodeReview(
                  reviews,
                  reviewSheet.show.tmdbId,
                  reviewSheet.season,
                  reviewSheet.episode
                )
              : getShowReview(reviews, reviewSheet.show.tmdbId)
            : null
        }
        onClose={() => setReviewSheet(null)}
        onSave={handleSaveReview}
        onDelete={handleDeleteReview}
      />
    </AppShell>
  )
}
