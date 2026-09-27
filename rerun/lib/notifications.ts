import type { AppNotification, NotificationSettings, Show } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  newEpisodes: true,
  newFollowers: true,
  reviewLikes: true,
  appUpdates: true,
}

export const fetchNotifications = async (
  fetchShows: (tmdbIds: number[]) => Promise<Show[]>
): Promise<AppNotification[]> => {
  const supabase = createClient()

  const { data: rows, error } = await supabase
    .from("rerun_notifications")
    .select("id, type, actor_id, tmdb_id, season, episode, episode_count, show_title, title, body, link_url, created_at, read_at")
    .order("created_at", { ascending: false })
    .limit(50)

  if (error || !rows?.length) return []

  const actorIds = [...new Set(rows.flatMap((row) => (row.actor_id ? [row.actor_id] : [])))]
  const tmdbIds = [...new Set(rows.flatMap((row) => (row.tmdb_id ? [row.tmdb_id] : [])))]

  const [{ data: profiles }, shows] = await Promise.all([
    actorIds.length
      ? supabase
          .from("rerun_profiles")
          .select("id, username, display_name, avatar_url")
          .in("id", actorIds)
      : Promise.resolve({ data: [] }),
    tmdbIds.length ? fetchShows(tmdbIds).catch(() => [] as Show[]) : Promise.resolve([] as Show[]),
  ])

  const profileById = new Map((profiles ?? []).map((row) => [row.id, row]))
  const showByTmdbId = new Map(shows.map((show) => [show.tmdbId, show]))

  return rows.flatMap((row): AppNotification[] => {
    const actorRow = row.actor_id ? profileById.get(row.actor_id) : undefined
    // Someone whose profile can't be shown (no username) is skipped.
    const needsActor = row.type === "new_follower" || row.type === "review_like"
    if (needsActor && !actorRow?.username) return []

    const show = row.tmdb_id ? showByTmdbId.get(row.tmdb_id) : undefined

    return [
      {
        id: row.id,
        type: row.type,
        createdAt: row.created_at,
        read: row.read_at != null,
        actor: actorRow
          ? {
              id: actorRow.id,
              username: actorRow.username ?? "",
              // Accounts that haven't finished onboarding have no display name yet.
              displayName: actorRow.display_name || actorRow.username || "",
              avatarUrl: actorRow.avatar_url ?? undefined,
            }
          : undefined,
        tmdbId: row.tmdb_id ?? undefined,
        season: row.season ?? undefined,
        episode: row.episode ?? undefined,
        episodeCount: row.episode_count,
        showTitle: show?.title ?? row.show_title ?? undefined,
        show,
        title: row.title ?? undefined,
        body: row.body ?? undefined,
        linkUrl: row.link_url ?? undefined,
      },
    ]
  })
}

export const fetchUnreadNotificationCount = async (): Promise<number> => {
  const supabase = createClient()
  const { count, error } = await supabase
    .from("rerun_notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null)

  return error ? 0 : count ?? 0
}

export const markNotificationsRead = async (): Promise<boolean> => {
  const supabase = createClient()
  const { error } = await supabase.rpc("rerun_mark_notifications_read")
  return !error
}

export const fetchNotificationSettings = async (userId: string): Promise<NotificationSettings> => {
  const supabase = createClient()
  const { data } = await supabase
    .from("rerun_notification_settings")
    .select("new_episodes, new_followers, review_likes, app_updates")
    .eq("user_id", userId)
    .maybeSingle()

  if (!data) return DEFAULT_NOTIFICATION_SETTINGS

  return {
    newEpisodes: data.new_episodes,
    newFollowers: data.new_followers,
    reviewLikes: data.review_likes,
    appUpdates: data.app_updates,
  }
}

export const saveNotificationSettings = async (
  userId: string,
  settings: NotificationSettings
): Promise<boolean> => {
  const supabase = createClient()
  const { error } = await supabase.from("rerun_notification_settings").upsert({
    user_id: userId,
    new_episodes: settings.newEpisodes,
    new_followers: settings.newFollowers,
    review_likes: settings.reviewLikes,
    app_updates: settings.appUpdates,
  })
  return !error
}
