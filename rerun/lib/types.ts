export type Genre =
  | "Drama"
  | "Comedy"
  | "Sci-Fi"
  | "Crime"
  | "Horror"
  | "Mystery"
  | "Thriller"
  | "Western"
  | "Romance"

export type PosterTheme =
  | "t1"
  | "t2"
  | "t3"
  | "t4"
  | "t5"
  | "t6"
  | "t7"
  | "t8"
  | "t9"
  | "t10"
  | "t11"
  | "t12"

export type WatchStatus = "watching" | "completed" | "plan" | "dropped"

export type Show = {
  id: string
  tmdbId: number
  title: string
  genre: Genre
  /** All matching app genres; `genre` is the primary one */
  genres?: Genre[]
  year: number
  theme: PosterTheme
  posterPath: string | null
  backdropPath?: string | null
  seasons: number
  episodes: number
  /** Episode count per season, keyed by season number (specials left out); detail only. */
  seasonEpisodeCounts?: Record<number, number>
  network: string
  creator: string
  synopsis: string
  rating: number
  avgRating: number
  liked?: boolean
  watched?: boolean
  watchlist?: boolean
  status?: WatchStatus
  currentSeason?: number
  currentEpisode?: number
  progress?: number
}

export type Review = {
  id: string
  showId: string
  tmdbId: number
  showTitle: string
  theme: PosterTheme
  rating: number
  text: string
  date: string
  likes: number
  season?: number
  episode?: number
}

export type CommunityReview = {
  id: string
  userId: string
  username: string
  displayName: string
  avatarUrl?: string
  rating: number
  text: string
  date: string
  season?: number
  episode?: number
  likeCount: number
  likedByMe: boolean
}

export type CommunityShowStats = {
  avgRating: number | null
  ratingCount: number
  trackerCount: number
}

export type RankedShow = {
  show: Show
  trackerCount: number
  ratingCount: number
  avgRating: number | null
}

export type ActivityItem = {
  id: string
  type: "logged" | "reviewed" | "liked" | "watchlist"
  showId: string
  showTitle: string
  theme: PosterTheme
  detail: string
  date: string
  rating?: number
}

export type FriendsWatchingShow = {
  show: Show
  /** Display names of followed people watching it, most recent first */
  friendNames: string[]
}

export type SocialActivityItem = ActivityItem & {
  userId: string
  username: string
  displayName: string
  updatedAt: string
}

export type PublicProfile = {
  id: string
  username: string
  displayName: string
  bio?: string
  favoriteGenres: Genre[]
  /** ISO timestamptz from rerun_profiles.created_at */
  createdAt: string
  avatarUrl?: string
  isPrivate: boolean
  followsPrivate: boolean
  /** TMDB ids picked for the Top 4, in order; undefined until the member picks. */
  topShowIds?: number[]
}

export type FollowCounts = {
  followers: number
  following: number
}

export type UserSearchResult = PublicProfile & {
  isFollowing: boolean
}

export type TabId = "discover" | "library" | "activity" | "people" | "profile"

export type LibraryFilter = "all" | "watching" | "completed" | "liked" | "watchlist"

/** Four-digit year strings (e.g. "2024") are valid discover year filters */
export type GenreFilter = "All" | Genre | `${number}`

export type UserProfile = {
  id: string
  email: string
  username: string
  displayName: string
  favoriteGenres: Genre[]
  bio?: string
  /** ISO timestamptz from rerun_profiles.created_at */
  createdAt: string
  avatarUrl?: string
  isPrivate: boolean
  followsPrivate: boolean
  /** TMDB ids picked for the Top 4, in order; undefined until the member picks. */
  topShowIds?: number[]
}

export type OnboardingStep = "welcome" | "auth" | "profile-setup"

export type AuthMode = "login" | "signup"

export type NotificationType = "new_follower" | "review_like" | "new_episode" | "app_update"

export type AppNotification = {
  id: string
  type: NotificationType
  createdAt: string
  read: boolean
  actor?: Pick<PublicProfile, "id" | "username" | "displayName" | "avatarUrl">
  tmdbId?: number
  season?: number
  episode?: number
  /** Episodes that came out together, e.g. a whole season released at once */
  episodeCount: number
  showTitle?: string
  show?: Show
  /** App update announcements carry their own wording and an optional link */
  title?: string
  body?: string
  linkUrl?: string
}

export type NotificationSettings = {
  newEpisodes: boolean
  newFollowers: boolean
  reviewLikes: boolean
  appUpdates: boolean
}
