export type Genre =
  | "Drama"
  | "Comedy"
  | "Sci-Fi"
  | "Crime"
  | "Horror"
  | "Mystery"
  | "Thriller"
  | "Western"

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
  year: number
  theme: PosterTheme
  posterPath: string | null
  backdropPath?: string | null
  seasons: number
  episodes: number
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
  showTitle: string
  theme: PosterTheme
  rating: number
  text: string
  date: string
  likes: number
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

export type TabId = "discover" | "library" | "activity" | "profile"

export type LibraryFilter = "all" | "watching" | "completed" | "liked" | "watchlist"

export type GenreFilter = "All" | Genre | "2025"

export type UserProfile = {
  id: string
  email: string
  username: string
  displayName: string
  favoriteGenres: Genre[]
  bio?: string
  memberSince: string
}

export type OnboardingStep = "welcome" | "auth" | "profile-setup"

export type AuthMode = "login" | "signup"
