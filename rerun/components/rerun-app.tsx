"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { signOut, getInitials } from "@/lib/auth"
import { AppShell } from "./app-shell"
import { DesktopSidebar } from "./desktop-sidebar"
import {
  DEFAULT_APP_ROUTE,
  syncAppRoute,
  type AppRouteState,
} from "@/lib/app-route"
import {
  fetchDiscoverShows,
  fetchLibraryShows,
  fetchShowDetail,
  useDebouncedValue,
} from "@/lib/tmdb/hooks"
import { OUTBOX_SYNCED_EVENT } from "@/lib/offline/events"
import { markAppReady } from "@/lib/app-ready"
import { fetchUnreadNotificationCount } from "@/lib/notifications"
import { openExternalLink } from "@/lib/open-link"
import { startPush, stopPush, type PushTapData } from "@/lib/push"
import type { AppNotification, FollowCounts, FriendsWatchingShow, GenreFilter, LibraryFilter, PublicProfile, RankedShow, Review, Show, SocialActivityItem, TabId, UserProfile } from "@/lib/types"
import {
  buildMergedUserShowState,
  computeLogEpisodeUpdate,
  computeUndoEpisodeUpdate,
  fetchUserShowStates,
  isCurrentlyWatching,
  mergeUserState,
  mergeUserStates,
  saveUserShowState,
  upsertUserShowState,
  type UserShowState,
  type UserShowStateUpdate,
} from "@/lib/user-library"
import { computeLibraryFilterCounts, computeUserStats } from "@/lib/user-stats"
import {
  fetchCommunityRanking,
  fetchNextWatchPicks,
  pickRecommendationSeeds,
  type NextWatchPick,
} from "@/lib/community"
import {
  fetchFollowCounts,
  fetchFollowingActivity,
  fetchFriendsWatching,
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
import { AppNavProvider } from "./app-nav"
import { BottomNav } from "./bottom-nav"
import { EditWatchlistSheet } from "./edit-watchlist-sheet"
import { LogEpisodeSheet } from "./log-episode-sheet"
import { ActivityScreen } from "./screens/activity-screen"
import { DiscoverScreen } from "./screens/discover-screen"
import { FindPeopleScreen } from "./screens/find-people-screen"
import { FollowListScreen } from "./screens/follow-list-screen"
import { LibraryScreen } from "./screens/library-screen"
import { NotificationsScreen } from "./screens/notifications-screen"
import { ProfileScreen } from "./screens/profile-screen"
import { PublicProfileScreen } from "./screens/public-profile-screen"
import { SettingsScreen } from "./screens/settings-screen"
import { ShowDetailScreen } from "./screens/show-detail-screen"
import { WriteReviewSheet } from "./write-review-sheet"

const filterLibraryShows = (shows: Show[], filter: LibraryFilter, query: string) => {
  let result = shows.filter(
    (s) => isCurrentlyWatching(s) || s.status === "completed" || s.liked || s.watchlist
  )

  switch (filter) {
    case "watching":
      result = result.filter((s) => isCurrentlyWatching(s))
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
  initialRoute?: AppRouteState
}

export const RerunApp = ({
  profile: initialProfile,
  onSignOut,
  initialRoute = DEFAULT_APP_ROUTE,
}: RerunAppProps) => {
  const [profile, setProfile] = useState(initialProfile)

  useEffect(() => {
    setProfile(initialProfile)
  }, [initialProfile])
  const [activeTab, setActiveTab] = useState<TabId>(initialRoute.tab)
  const tabScrollRef = useRef<HTMLDivElement>(null)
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
  const libraryDetailsRef = useRef(new Map<number, Show>())
  const [discoverError, setDiscoverError] = useState<string | null>(null)

  const [userStates, setUserStates] = useState<UserShowState[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [reviewSheet, setReviewSheet] = useState<{
    show: Show
    season?: number
    episode?: number
  } | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(
    initialRoute.overlay === "settings"
  )
  const [notificationsOpen, setNotificationsOpen] = useState(
    initialRoute.overlay === "notifications"
  )
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [viewedProfile, setViewedProfile] = useState<PublicProfile | null>(null)
  const [followList, setFollowList] = useState<{
    userId: string
    type: "followers" | "following"
  } | null>(
    initialRoute.follows
      ? {
          userId: initialRoute.userId ?? initialProfile.id,
          type: initialRoute.follows,
        }
      : null
  )
  const [routeRestored, setRouteRestored] = useState(
    !initialRoute.showId && !(initialRoute.userId && !initialRoute.follows)
  )
  const [followCounts, setFollowCounts] = useState<FollowCounts>({
    followers: 0,
    following: 0,
  })
  const [followingFeed, setFollowingFeed] = useState<SocialActivityItem[]>([])
  const [followingFeedLoading, setFollowingFeedLoading] = useState(false)
  const [statesLoaded, setStatesLoaded] = useState(false)
  const [nextWatchPicks, setNextWatchPicks] = useState<NextWatchPick[]>([])
  const [nextWatchLoading, setNextWatchLoading] = useState(false)
  const [friendsWatching, setFriendsWatching] = useState<FriendsWatchingShow[]>([])
  const [topRatedShows, setTopRatedShows] = useState<RankedShow[]>([])
  const [rankingsLoading, setRankingsLoading] = useState(true)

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

  const refreshUnreadNotifications = useCallback(() => {
    fetchUnreadNotificationCount().then(setUnreadNotifications)
  }, [])

  // Keep the bell's dot current without a live connection: check on open, when the
  // app comes back to the foreground, and every couple of minutes while it's in view.
  useEffect(() => {
    refreshUnreadNotifications()

    const handleVisibility = () => {
      if (document.visibilityState === "visible") refreshUnreadNotifications()
    }
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") refreshUnreadNotifications()
    }, 120_000)

    document.addEventListener("visibilitychange", handleVisibility)
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility)
      window.clearInterval(intervalId)
    }
  }, [profile.id, refreshUnreadNotifications])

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
      setStatesLoaded(true)
    }
    loadStates()
  }, [profile.id])

  // Other people follow and unfollow while the app is open, so recount when the
  // profile comes into view or the app returns to the foreground.
  useEffect(() => {
    if (activeTab !== "profile" || viewedProfile || followList) return
    fetchFollowCounts(profile.id).then(setFollowCounts)

    const handleVisibility = () => {
      if (document.visibilityState === "visible") refreshFollowCounts()
    }
    document.addEventListener("visibilitychange", handleVisibility)
    return () => document.removeEventListener("visibilitychange", handleVisibility)
  }, [activeTab, viewedProfile, followList, profile.id, refreshFollowCounts])

  useEffect(() => {
    const refreshAfterSync = async () => {
      const [states, userReviews] = await Promise.all([fetchUserShowStates(), fetchUserReviews()])
      setUserStates(states)
      setReviews(userReviews)
    }
    window.addEventListener(OUTBOX_SYNCED_EVENT, refreshAfterSync)
    return () => window.removeEventListener(OUTBOX_SYNCED_EVENT, refreshAfterSync)
  }, [])

  useEffect(() => {
    let cancelled = false

    // Both rails often share shows; fetch each TMDB detail once
    const showCache = new Map<number, Promise<Show[]>>()
    const fetchShowsCached = async (tmdbIds: number[]) => {
      const results = await Promise.all(
        tmdbIds.map((id) => {
          if (!showCache.has(id)) showCache.set(id, fetchLibraryShows([id]))
          return showCache.get(id)!
        })
      )
      return results.flat()
    }

    const loadRankings = async () => {
      setRankingsLoading(true)
      const [friends, topRated] = await Promise.all([
        fetchFriendsWatching(fetchShowsCached),
        fetchCommunityRanking("top_rated", fetchShowsCached),
      ])
      if (cancelled) return
      setFriendsWatching(friends)
      setTopRatedShows(topRated)
      setRankingsLoading(false)
    }

    loadRankings()
    return () => {
      cancelled = true
    }
  }, [profile.id])

  useEffect(() => {
    let cancelled = false

    const restoreRoute = async () => {
      if (initialRoute.userId && initialRoute.userId !== profile.id) {
        const publicProfile = await fetchPublicProfile(initialRoute.userId)
        if (!cancelled && publicProfile) {
          setViewedProfile(publicProfile)
        }
      }

      if (
        initialRoute.showId &&
        !initialRoute.overlay &&
        !initialRoute.follows &&
        !initialRoute.userId
      ) {
        try {
          const show = await fetchShowDetail(initialRoute.showId)
          if (!cancelled) {
            setSelectedShow(show)
          }
        } catch {
          // Keep the tab if the show fails to load.
        }
      }

      if (!cancelled) setRouteRestored(true)
    }

    restoreRoute()
    return () => {
      cancelled = true
    }
  }, [
    initialRoute.follows,
    initialRoute.overlay,
    initialRoute.showId,
    initialRoute.userId,
    profile.id,
  ])

  useEffect(() => {
    if (!routeRestored) return

    syncAppRoute({
      tab: activeTab,
      showId: selectedShow?.tmdbId ?? null,
      overlay: settingsOpen ? "settings" : notificationsOpen ? "notifications" : null,
      userId: followList?.userId ?? viewedProfile?.id ?? null,
      follows: followList?.type ?? null,
    })
  }, [
    activeTab,
    followList,
    notificationsOpen,
    routeRestored,
    selectedShow?.tmdbId,
    settingsOpen,
    viewedProfile?.id,
  ])

  useEffect(() => {
    if (activeTab !== "activity") return
    refreshFollowingFeed()
  }, [activeTab, refreshFollowingFeed])

  useEffect(() => {
    setSelectedShow((current) => {
      if (!current) return current
      return mergeUserState(current, userStates)
    })
  }, [userStates])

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

    // Show details rarely change, so a change to your shows (removing one from the
    // watchlist, a like, a logged episode) only fetches shows not seen yet.
    const loadLibrary = async () => {
      const details = libraryDetailsRef.current
      const tmdbIds = userStates.map((s) => s.tmdbId)
      const build = () =>
        mergeUserStates(
          tmdbIds.flatMap((id) => {
            const show = details.get(id)
            return show ? [show] : []
          }),
          userStates
        )

      const missing = tmdbIds.filter((id) => !details.has(id))
      if (missing.length === 0) {
        setLibraryShows(build())
        setLibraryLoading(false)
        return
      }

      if (details.size === 0) setLibraryLoading(true)
      else setLibraryShows(build())

      try {
        const shows = await fetchLibraryShows(missing)
        for (const show of shows) details.set(show.tmdbId, show)
        if (!cancelled) setLibraryShows(build())
      } catch {
        if (!cancelled) setLibraryShows(build())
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
    () => libraryShows.filter((s) => isCurrentlyWatching(s)),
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

  const recommendationSeeds = useMemo(
    () => pickRecommendationSeeds(libraryShows),
    [libraryShows]
  )
  const favoriteGenresKey = profile.favoriteGenres.join(",")
  const seedKey = `${recommendationSeeds
    .map((show) => `${show.tmdbId}:${show.rating}`)
    .join(",")}|${favoriteGenresKey}`

  useEffect(() => {
    let cancelled = false

    const loadPicks = async () => {
      setNextWatchLoading(true)
      const picks = await fetchNextWatchPicks({
        ratedShows: recommendationSeeds,
        favoriteGenres: profile.favoriteGenres,
      })
      if (cancelled) return
      setNextWatchPicks(picks)
      setNextWatchLoading(false)
    }

    loadPicks()
    return () => {
      cancelled = true
    }
    // Only re-run when top ratings or favourite genres change, not on every log
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedKey])

  // Hold the Android logo splash until the opening tab has its content. One load can start the
  // next (saved shows -> library -> next-watch picks), so wait for the flags to stay settled.
  const openingTabLoaded =
    routeRestored &&
    statesLoaded &&
    !libraryLoading &&
    (initialRoute.tab !== "discover" ||
      (!discoverLoading && !rankingsLoading && !nextWatchLoading))

  useEffect(() => {
    if (!openingTabLoaded) return
    const timer = setTimeout(markAppReady, 150)
    return () => clearTimeout(timer)
  }, [openingTabLoaded])

  // Watchlist-only shows stay so the rail's ✓ reflects taps; anything already
  // started, finished, liked or rated is dropped.
  const visibleNextWatch = useMemo(() => {
    const seenIds = new Set(
      userStates
        .filter(
          (state) =>
            state.watched ||
            state.liked ||
            (state.rating ?? 0) > 0 ||
            (state.currentEpisode ?? 0) > 0 ||
            (state.status != null && state.status !== "plan")
        )
        .map((state) => state.tmdbId)
    )

    return nextWatchPicks
      .filter((pick) => !seenIds.has(pick.show.tmdbId))
      .slice(0, 12)
      .map((pick) => ({ ...pick, show: mergeUserState(pick.show, userStates) }))
  }, [nextWatchPicks, userStates])

  const visibleFriendsWatching = useMemo(
    () => friendsWatching.map((entry) => ({ ...entry, show: mergeUserState(entry.show, userStates) })),
    [friendsWatching, userStates]
  )

  const visibleTopRatedShows = useMemo(
    () => topRatedShows.map((ranked) => ({ ...ranked, show: mergeUserState(ranked.show, userStates) })),
    [topRatedShows, userStates]
  )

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
        if (states) {
          setUserStates(states)
          return
        }

        // The save failed (for example with no connection). Put back what was saved
        // instead of leaving a change on screen that did not stick.
        const saved = prev.find((s) => s.tmdbId === show.tmdbId)
        setUserStates((current) => {
          const others = current.filter((s) => s.tmdbId !== show.tmdbId)
          return saved ? [...others, saved] : others
        })
        setSelectedShow((current) => (current?.tmdbId === show.tmdbId ? show : current))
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

      if (nextWatchlist && !isCurrentlyWatching(show) && show.status !== "completed") {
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

      // Keep any written review; only the rating changes here.
      const text = getShowReview(reviews, show.tmdbId)?.text ?? ""
      saveReview({ tmdbId: show.tmdbId, rating, text }).then((saved) => {
        if (!saved) return
        setReviews((prev) => {
          const without = prev.filter(
            (r) => !(r.tmdbId === show.tmdbId && r.season == null && r.episode == null)
          )
          return [
            { ...saved, showId: show.id, showTitle: show.title, theme: show.theme },
            ...without,
          ]
        })
      })
    },
    [reviews, persistShowUpdate]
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

      const previous = reviews.find((r) => r.id === saved.id)
      const enriched = {
        ...saved,
        likes: previous?.likes ?? 0,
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
    [reviewSheet, reviews, persistShowUpdate]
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
    // Tapping the tab you're already on, with nothing open over it, scrolls back to the top.
    if (tab === activeTab && !selectedShow && !settingsOpen && !notificationsOpen && !viewedProfile && !followList) {
      tabScrollRef.current?.scrollTo({ top: 0 })
      return
    }
    setSelectedShow(null)
    setSettingsOpen(false)
    setNotificationsOpen(false)
    setViewedProfile(null)
    setFollowList(null)
    setActiveTab(tab)
  }

  const handleOpenProfile = () => {
    setSelectedShow(null)
    setSettingsOpen(false)
    setNotificationsOpen(false)
    setViewedProfile(null)
    setFollowList(null)
    setActiveTab("profile")
  }

  const handleOpenSettings = () => {
    setSelectedShow(null)
    setViewedProfile(null)
    setFollowList(null)
    setNotificationsOpen(false)
    setSettingsOpen(true)
  }

  const handleOpenNotifications = () => {
    setSelectedShow(null)
    setViewedProfile(null)
    setFollowList(null)
    setSettingsOpen(false)
    setNotificationsOpen(true)
  }

  const handleOpenFindPeople = () => {
    setSelectedShow(null)
    setViewedProfile(null)
    setSettingsOpen(false)
    setNotificationsOpen(false)
    setFollowList(null)
    setActiveTab("people")
  }

  const handleOpenFollowList = (
    type: "followers" | "following",
    userId: string = profile.id
  ) => {
    setSelectedShow(null)
    setSettingsOpen(false)
    setNotificationsOpen(false)
    setFollowList({ userId, type })
  }

  const handleViewProfile = async (target: PublicProfile | string) => {
    setSelectedShow(null)
    setSettingsOpen(false)
    setNotificationsOpen(false)
    setFollowList(null)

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
    setSettingsOpen(false)
    setNotificationsOpen(false)
    setViewedProfile(null)
    setFollowList(null)
  }

  const handleCloseFollowList = () => {
    setFollowList(null)
  }

  const handleFollowChange = () => {
    refreshFollowCounts()
    if (activeTab === "activity") {
      refreshFollowingFeed()
    }
  }

  const openShowById = async (tmdbId: number, loaded?: Show) => {
    try {
      const show = loaded ?? (await fetchShowDetail(tmdbId))
      setSettingsOpen(false)
      setNotificationsOpen(false)
      setViewedProfile(null)
      setFollowList(null)
      handleShowPress(show)
    } catch {
      // Leave the current screen as it is if the show can't be loaded.
    }
  }

  const handleOpenNotification = (notification: AppNotification) => {
    if (notification.type === "app_update") {
      if (notification.linkUrl) openExternalLink(notification.linkUrl)
    } else if (notification.type === "new_follower" && notification.actor) {
      handleViewProfile(notification.actor.id)
    } else if (notification.tmdbId) {
      openShowById(notification.tmdbId, notification.show)
    }
  }

  const handlePushTap = (data: PushTapData) => {
    refreshUnreadNotifications()
    const tmdbId = Number(data.tmdbId)
    if (data.type === "app_update") {
      if (data.linkUrl) openExternalLink(data.linkUrl)
      else handleOpenNotifications()
    } else if (data.type === "new_follower" && data.actorId) {
      handleViewProfile(data.actorId)
    } else if (Number.isInteger(tmdbId) && tmdbId > 0) {
      openShowById(tmdbId)
    }
  }

  // The push listeners live for the whole session, so they call through a ref to
  // reach the latest handlers.
  const pushTapRef = useRef(handlePushTap)
  useEffect(() => {
    pushTapRef.current = handlePushTap
  })

  const pushHandlers = useMemo(
    () => ({
      onReceived: () => refreshUnreadNotifications(),
      onTap: (data: PushTapData) => pushTapRef.current(data),
    }),
    [refreshUnreadNotifications]
  )

  // Registers this phone for alerts when the person has already allowed them.
  useEffect(() => {
    startPush(pushHandlers)
  }, [profile.id, pushHandlers])

  const handleSignOut = async () => {
    await stopPush()
    await signOut()
    onSignOut()
  }

  const appNav = {
    openProfile: handleOpenProfile,
    openSettings: handleOpenSettings,
    openNotifications: handleOpenNotifications,
    unreadNotifications,
    enablePush: () => startPush(pushHandlers, { ask: true }),
    signOut: handleSignOut,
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
          nextWatch={visibleNextWatch}
          nextWatchLoading={!statesLoaded || libraryLoading || nextWatchLoading}
          hasNextWatchSeeds={recommendationSeeds.length > 0 || profile.favoriteGenres.length > 0}
          friendsWatching={visibleFriendsWatching}
          topRatedShows={visibleTopRatedShows}
          rankingsLoading={rankingsLoading}
        />
      )}
      {activeTab === "library" && (
        <LibraryScreen
          shows={filteredLibraryShows}
          allShows={libraryShows}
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
          onEditReview={(review, show) =>
            setReviewSheet({ show, season: review.season, episode: review.episode })
          }
        />
      )}
      {activeTab === "people" && (
        <FindPeopleScreen
          profile={profile}
          onViewProfile={handleViewProfile}
          onFollowChange={handleFollowChange}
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
          onOpenFollowList={(type) => handleOpenFollowList(type)}
          onProfileUpdate={setProfile}
        />
      )}
    </div>
  )

  const showSocialOverlay = Boolean(viewedProfile || settingsOpen || notificationsOpen || followList)

  return (
    <AppNavProvider value={appNav}>
    <AppShell
      sidebar={
        <DesktopSidebar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onLogPress={() => setLogSheetOpen(true)}
        />
      }
    >
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <div
          ref={tabScrollRef}
          className={`scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 lg:pb-6 ${
            selectedShow && !showSocialOverlay ? "hidden lg:block lg:max-w-[min(520px,42%)] lg:shrink-0 lg:border-r lg:border-rule" : ""
          } ${showSocialOverlay ? "hidden" : ""}`}
        >
          {tabContent}
        </div>

        {followList && (
          <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 animate-slide-in-right lg:pb-6">
            <FollowListScreen
              profile={profile}
              userId={followList.userId}
              type={followList.type}
              onBack={handleCloseFollowList}
              onViewProfile={handleViewProfile}
              onFollowChange={handleFollowChange}
            />
          </div>
        )}

        {settingsOpen && (
          <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 animate-slide-in-right lg:pb-6">
            <SettingsScreen
              profile={profile}
              onBack={handleCloseOverlay}
              onProfileUpdate={setProfile}
            />
          </div>
        )}

        {notificationsOpen && (
          <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 animate-slide-in-right lg:pb-6">
            <NotificationsScreen
              onBack={handleCloseOverlay}
              onOpen={handleOpenNotification}
              onOpenSettings={handleOpenSettings}
              onRead={() => setUnreadNotifications(0)}
            />
          </div>
        )}

        {/* A show opened from someone's profile covers the profile; Back returns to it */}
        {viewedProfile && !followList && (
          <div
            className={`scrollbar-hide min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24 animate-slide-in-right lg:pb-6 ${
              selectedShow ? "hidden" : ""
            }`}
          >
            <PublicProfileScreen
              profile={profile}
              viewedProfile={viewedProfile}
              isOwnProfile={viewedProfile.id === profile.id}
              onBack={handleCloseOverlay}
              onShowPress={handleShowPress}
              onFollowChange={handleFollowChange}
              onOpenFollowList={(type) => handleOpenFollowList(type, viewedProfile.id)}
            />
          </div>
        )}

        {selectedShow && !settingsOpen && !notificationsOpen && !followList && (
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
              onViewProfile={handleViewProfile}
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
    </AppNavProvider>
  )
}
