import type { Genre, FollowCounts, FriendsWatchingShow, PublicProfile, Show, SocialActivityItem, UserSearchResult } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"
import { sanitizeSearchQuery } from "@/lib/security/validation"
import { buildActivityFeed } from "@/lib/user-stats"

type RerunProfileRow = Database["public"]["Tables"]["rerun_profiles"]["Row"]
type RerunUserShowRow = Database["public"]["Tables"]["rerun_user_shows"]["Row"]

const PUBLIC_PROFILE_COLUMNS =
  "id, username, display_name, bio, favorite_genres, avatar_url, is_private, follows_private, top_shows, created_at, updated_at"

const mapPublicProfile = (row: RerunProfileRow): PublicProfile => ({
  id: row.id,
  username: row.username ?? "",
  // Accounts that haven't finished onboarding have no display name yet.
  displayName: row.display_name || row.username || "",
  bio: row.bio ?? undefined,
  favoriteGenres: (row.favorite_genres ?? []) as Genre[],
  createdAt: row.created_at,
  avatarUrl: row.avatar_url ?? undefined,
  isPrivate: row.is_private ?? false,
  followsPrivate: row.follows_private ?? false,
  topShowIds: row.top_shows ?? undefined,
})

export const canViewProfileContent = (
  profile: Pick<PublicProfile, "id" | "isPrivate">,
  viewerId: string,
  isFollowing: boolean
) => profile.id === viewerId || !profile.isPrivate || isFollowing

export const canViewFollowList = (
  profile: Pick<PublicProfile, "id" | "followsPrivate">,
  viewerId: string
) => profile.id === viewerId || !profile.followsPrivate

const formatRelativeDate = (isoDate: string) => {
  const date = new Date(isoDate)
  const diffMs = Date.now() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays <= 0) return "Today"
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

const mergeShowRow = (show: Show, row: RerunUserShowRow): Show => ({
  ...show,
  rating: row.rating ?? show.rating,
  liked: row.liked,
  watched: row.watched,
  watchlist: row.watchlist,
  status: (row.status as Show["status"]) ?? show.status,
  currentSeason: row.current_season ?? show.currentSeason,
  currentEpisode: row.current_episode ?? show.currentEpisode,
  progress: row.progress ?? show.progress,
})

export const fetchFollowCounts = async (userId: string): Promise<FollowCounts> => {
  const supabase = createClient()

  const { data, error } = await supabase.rpc("rerun_get_follow_counts", {
    target_user_id: userId,
  })

  if (!error && data?.[0]) {
    return {
      followers: Number(data[0].followers ?? 0),
      following: Number(data[0].following ?? 0),
    }
  }

  const [followersResult, followingResult] = await Promise.all([
    supabase
      .from("rerun_follows")
      .select("*", { count: "exact", head: true })
      .eq("following_id", userId),
    supabase
      .from("rerun_follows")
      .select("*", { count: "exact", head: true })
      .eq("follower_id", userId),
  ])

  return {
    followers: followersResult.count ?? 0,
    following: followingResult.count ?? 0,
  }
}

export const fetchPublicProfile = async (userId: string): Promise<PublicProfile | null> => {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("rerun_profiles")
    .select(PUBLIC_PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle()

  if (error || !data?.username) return null
  return mapPublicProfile(data)
}

export const searchUsers = async (
  query: string,
  currentUserId: string
): Promise<UserSearchResult[]> => {
  const sanitized = sanitizeSearchQuery(query)
  if (!sanitized) return []

  const supabase = createClient()
  const pattern = `%${sanitized}%`

  const { data: profiles, error } = await supabase
    .from("rerun_profiles")
    .select(PUBLIC_PROFILE_COLUMNS)
    .neq("id", currentUserId)
    .or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
    .not("username", "is", null)
    .order("username")
    .limit(20)

  if (error || !profiles?.length) return []

  const { data: followingRows } = await supabase
    .from("rerun_follows")
    .select("following_id")
    .eq("follower_id", currentUserId)

  const followingIds = new Set((followingRows ?? []).map((row) => row.following_id))

  return profiles
    .filter((row) => row.username)
    .map((row) => ({
      ...mapPublicProfile(row),
      isFollowing: followingIds.has(row.id),
    }))
}

export const isFollowingUser = async (userId: string): Promise<boolean> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { data } = await supabase
    .from("rerun_follows")
    .select("follower_id")
    .eq("follower_id", user.id)
    .eq("following_id", userId)
    .maybeSingle()

  return Boolean(data)
}

export const followUser = async (userId: string): Promise<boolean> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.id === userId) return false

  const { error } = await supabase.from("rerun_follows").insert({
    follower_id: user.id,
    following_id: userId,
  })

  return !error
}

export const unfollowUser = async (userId: string): Promise<boolean> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { error } = await supabase
    .from("rerun_follows")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", userId)

  return !error
}

export const fetchUserPublicShows = async (
  userId: string,
  fetchShows: (tmdbIds: number[]) => Promise<Show[]>
): Promise<Show[]> => {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("rerun_user_shows")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })

  if (error || !data?.length) return []

  const tmdbIds = data.map((row) => row.tmdb_id)
  const shows = await fetchShows(tmdbIds)
  const rowByTmdbId = new Map(data.map((row) => [row.tmdb_id, row]))

  return shows.map((show) => {
    const row = rowByTmdbId.get(show.tmdbId)
    return row ? mergeShowRow(show, row) : show
  })
}

export const fetchFollowingActivity = async (
  fetchShows: (tmdbIds: number[]) => Promise<Show[]>
): Promise<SocialActivityItem[]> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: follows } = await supabase
    .from("rerun_follows")
    .select("following_id")
    .eq("follower_id", user.id)

  const followingIds = (follows ?? []).map((row) => row.following_id)
  if (!followingIds.length) return []

  const [{ data: showRows }, { data: profileRows }] = await Promise.all([
    supabase
      .from("rerun_user_shows")
      .select("*")
      .in("user_id", followingIds)
      .order("updated_at", { ascending: false })
      .limit(60),
    supabase
      .from("rerun_profiles")
      .select(PUBLIC_PROFILE_COLUMNS)
      .in("id", followingIds),
  ])

  if (!showRows?.length) return []

  const profilesById = new Map(
    (profileRows ?? [])
      .filter((row) => row.username)
      .map((row) => [row.id, mapPublicProfile(row)])
  )

  const tmdbIds = [...new Set(showRows.map((row) => row.tmdb_id))]
  const shows = await fetchShows(tmdbIds)
  const showByTmdbId = new Map(shows.map((show) => [show.tmdbId, show]))

  const items: SocialActivityItem[] = []

  for (const row of showRows) {
    const baseShow = showByTmdbId.get(row.tmdb_id)
    const profile = profilesById.get(row.user_id)
    if (!baseShow || !profile) continue

    const merged = mergeShowRow(baseShow, row)
    const feed = buildActivityFeed([merged])

    for (const item of feed) {
      items.push({
        ...item,
        userId: profile.id,
        username: profile.username,
        displayName: profile.displayName,
        date: formatRelativeDate(row.updated_at),
        updatedAt: row.updated_at,
      })
    }
  }

  return items
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 30)
}

/**
 * Shows that people the user follows are currently watching. Shows more of them
 * are watching come first; ties go to the most recently updated.
 */
export const fetchFriendsWatching = async (
  fetchShows: (tmdbIds: number[]) => Promise<Show[]>,
  limit = 15
): Promise<FriendsWatchingShow[]> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: follows } = await supabase
    .from("rerun_follows")
    .select("following_id")
    .eq("follower_id", user.id)

  const followingIds = (follows ?? []).map((row) => row.following_id)
  if (!followingIds.length) return []

  const [{ data: showRows }, { data: profileRows }] = await Promise.all([
    supabase
      .from("rerun_user_shows")
      .select("user_id, tmdb_id, updated_at")
      .in("user_id", followingIds)
      .eq("status", "watching")
      .order("updated_at", { ascending: false })
      .limit(200),
    supabase
      .from("rerun_profiles")
      .select(PUBLIC_PROFILE_COLUMNS)
      .in("id", followingIds),
  ])

  if (!showRows?.length) return []

  const profilesById = new Map(
    (profileRows ?? [])
      .filter((row) => row.username)
      .map((row) => [row.id, mapPublicProfile(row)])
  )

  // Rows arrive newest first, so each show keeps its most recent update first
  const byTmdbId = new Map<number, { friendNames: string[]; latest: string }>()
  for (const row of showRows) {
    const profile = profilesById.get(row.user_id)
    if (!profile) continue
    const entry = byTmdbId.get(row.tmdb_id)
    if (entry) entry.friendNames.push(profile.displayName)
    else byTmdbId.set(row.tmdb_id, { friendNames: [profile.displayName], latest: row.updated_at })
  }

  const ranked = [...byTmdbId.entries()]
    .sort(
      ([, a], [, b]) =>
        b.friendNames.length - a.friendNames.length || b.latest.localeCompare(a.latest)
    )
    .slice(0, limit)

  const shows = await fetchShows(ranked.map(([tmdbId]) => tmdbId))
  const showByTmdbId = new Map(shows.map((show) => [show.tmdbId, show]))

  return ranked.flatMap(([tmdbId, { friendNames }]) => {
    const show = showByTmdbId.get(tmdbId)
    return show ? [{ show, friendNames }] : []
  })
}

export const fetchFollowList = async (
  userId: string,
  type: "followers" | "following",
  currentUserId: string
): Promise<{ allowed: boolean; users: UserSearchResult[] }> => {
  const supabase = createClient()

  const { data: targetProfile } = await supabase
    .from("rerun_profiles")
    .select("id, follows_private")
    .eq("id", userId)
    .maybeSingle()

  if (!targetProfile) {
    return { allowed: false, users: [] }
  }

  const allowed = canViewFollowList(
    {
      id: targetProfile.id,
      followsPrivate: targetProfile.follows_private ?? false,
    },
    currentUserId
  )

  if (!allowed) {
    return { allowed: false, users: [] }
  }

  const { data: followRows, error } = await supabase
    .from("rerun_follows")
    .select(type === "followers" ? "follower_id" : "following_id")
    .eq(type === "followers" ? "following_id" : "follower_id", userId)
    .order("created_at", { ascending: false })
    .limit(50)

  if (error || !followRows?.length) return { allowed: true, users: [] }

  const userIds = followRows.map((row) => {
    if (type === "followers") {
      return (row as { follower_id: string }).follower_id
    }
    return (row as { following_id: string }).following_id
  })

  const [{ data: profiles }, { data: followingRows }] = await Promise.all([
    supabase
      .from("rerun_profiles")
      .select(PUBLIC_PROFILE_COLUMNS)
      .in("id", userIds),
    supabase
      .from("rerun_follows")
      .select("following_id")
      .eq("follower_id", currentUserId),
  ])

  if (!profiles?.length) return { allowed: true, users: [] }

  const followingIds = new Set((followingRows ?? []).map((row) => row.following_id))

  const profileById = new Map(
    profiles
      .filter((row) => row.username)
      .map((row) => [row.id, mapPublicProfile(row)])
  )

  return {
    allowed: true,
    users: userIds
      .map((id) => profileById.get(id))
      .filter((profile): profile is PublicProfile => Boolean(profile))
      .map((profile) => ({
        ...profile,
        isFollowing: followingIds.has(profile.id),
      })),
  }
}
