import { NextRequest, NextResponse } from "next/server"
import { apiError } from "@/lib/api/require-auth"
import { hasCronSecret } from "@/lib/api/require-secret"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Database } from "@/lib/supabase/database.types"
import { getTvSeason, getTvShow } from "@/lib/tmdb/client"

// Runs once a day (vercel.json). For every show someone is watching or has on their
// watchlist, asks TMDB for its latest episode and, if it came out today or yesterday,
// adds a notification for each of those people who hasn't logged it yet.

export const maxDuration = 300

type NotificationInsert = Database["public"]["Tables"]["rerun_notifications"]["Insert"]

type Tracker = {
  user_id: string
  tmdb_id: number
  current_season: number | null
  current_episode: number | null
}

const PAGE_SIZE = 1000
const TMDB_CONCURRENCY = 6

const isoDate = (date: Date) => date.toISOString().slice(0, 10)

const mapWithConcurrency = async <T, R>(items: T[], limit: number, run: (item: T) => Promise<R>) => {
  const results: R[] = []
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++]
      results.push(await run(item))
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

export const GET = async (request: NextRequest) => {
  if (!hasCronSecret(request)) return apiError("Unauthorized", 401)

  const admin = createAdminClient()
  if (!admin) return apiError("Notifications are not configured", 503)

  const trackers: Tracker[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await admin
      .from("rerun_user_shows")
      .select("user_id, tmdb_id, status, watchlist, current_season, current_episode")
      .or("status.eq.watching,status.eq.plan,watchlist.eq.true")
      .order("id")
      .range(from, from + PAGE_SIZE - 1)

    if (error) return apiError("Could not read tracked shows")
    trackers.push(...(data ?? []).filter((row) => row.status !== "dropped"))
    if (!data || data.length < PAGE_SIZE) break
  }

  const { data: optedOut } = await admin
    .from("rerun_notification_settings")
    .select("user_id")
    .eq("new_episodes", false)
  const optedOutIds = new Set((optedOut ?? []).map((row) => row.user_id))

  const trackersByShow = new Map<number, Tracker[]>()
  for (const tracker of trackers) {
    if (optedOutIds.has(tracker.user_id)) continue
    const list = trackersByShow.get(tracker.tmdb_id) ?? []
    list.push(tracker)
    trackersByShow.set(tracker.tmdb_id, list)
  }

  const today = new Date()
  const recentDates = new Set([isoDate(today), isoDate(new Date(today.getTime() - 86_400_000))])

  const perShow = await mapWithConcurrency([...trackersByShow], TMDB_CONCURRENCY, async ([tmdbId, showTrackers]) => {
    try {
      const show = await getTvShow(tmdbId)
      const latest = show.last_episode_to_air
      if (!latest?.air_date || !recentDates.has(latest.air_date) || latest.season_number < 1) return []

      // Streaming services often release several episodes on one day; count them.
      const season = await getTvSeason(tmdbId, latest.season_number).catch(() => null)
      const releasedTogether = (season?.episodes ?? []).filter((ep) => ep.air_date === latest.air_date)
      const firstEpisode = releasedTogether.length
        ? Math.min(...releasedTogether.map((ep) => ep.episode_number))
        : latest.episode_number
      const episodeCount = Math.max(releasedTogether.length, 1)

      return showTrackers
        .filter(
          (tracker) =>
            (tracker.current_season ?? 0) < latest.season_number ||
            ((tracker.current_season ?? 0) === latest.season_number &&
              (tracker.current_episode ?? 0) < latest.episode_number)
        )
        .map(
          (tracker): NotificationInsert => ({
            user_id: tracker.user_id,
            type: "new_episode",
            dedupe_key: `episode:${tmdbId}:${latest.season_number}:${latest.episode_number}`,
            tmdb_id: tmdbId,
            season: latest.season_number,
            episode: firstEpisode,
            episode_count: episodeCount,
            show_title: show.name,
          })
        )
    } catch {
      return []
    }
  })

  const notifications = perShow.flat()
  for (let i = 0; i < notifications.length; i += 500) {
    await admin
      .from("rerun_notifications")
      .upsert(notifications.slice(i, i + 500), {
        onConflict: "user_id,dedupe_key",
        ignoreDuplicates: true,
      })
  }

  return NextResponse.json({ showsChecked: trackersByShow.size, notified: notifications.length })
}
