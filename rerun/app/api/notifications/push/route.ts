import { NextRequest, NextResponse } from "next/server"
import { apiError } from "@/lib/api/require-auth"
import { hasCronSecret } from "@/lib/api/require-secret"
import { describeNotification } from "@/lib/notification-text"
import { createAdminClient } from "@/lib/supabase/admin"
import { readServiceAccount, sendPush } from "@/lib/server/fcm"
import { getTvShow } from "@/lib/tmdb/client"

// Called by the database (see supabase/migrations/*_notifications.sql) for each new
// notification of someone with the Android app, to send it to their phones.

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const TITLES = {
  new_follower: "New follower",
  review_like: "Your review got a like",
  new_episode: "New episode",
  app_update: "Rerun update",
} as const

export const POST = async (request: NextRequest) => {
  if (!hasCronSecret(request)) return apiError("Unauthorized", 401)

  const body = (await request.json().catch(() => null)) as { notification_id?: unknown } | null
  const notificationId = body?.notification_id
  if (typeof notificationId !== "string" || !UUID_PATTERN.test(notificationId)) {
    return apiError("Invalid notification", 400)
  }

  const admin = createAdminClient()
  const account = readServiceAccount()
  if (!admin || !account) return apiError("Push is not configured", 503)

  // Claim the row first so a repeated call can't send the same alert twice.
  const { data: notification } = await admin
    .from("rerun_notifications")
    .update({ pushed_at: new Date().toISOString() })
    .eq("id", notificationId)
    .is("pushed_at", null)
    .select()
    .maybeSingle()

  if (!notification) return NextResponse.json({ sent: 0 })

  const [{ data: tokens }, { data: actor }] = await Promise.all([
    admin.from("rerun_push_tokens").select("token").eq("user_id", notification.user_id),
    notification.actor_id
      ? admin
          .from("rerun_profiles")
          .select("display_name, username")
          .eq("id", notification.actor_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  if (!tokens?.length) return NextResponse.json({ sent: 0 })

  let showTitle = notification.show_title
  if (!showTitle && notification.tmdb_id) {
    showTitle = await getTvShow(notification.tmdb_id)
      .then((show) => show.name)
      .catch(() => null)
    if (showTitle) {
      await admin
        .from("rerun_notifications")
        .update({ show_title: showTitle })
        .eq("id", notification.id)
    }
  }

  const text = describeNotification({
    type: notification.type,
    season: notification.season ?? undefined,
    episode: notification.episode ?? undefined,
    episodeCount: notification.episode_count,
    showTitle: showTitle ?? undefined,
    actorName: actor?.display_name || actor?.username || undefined,
  })

  const data: Record<string, string> = {
    type: notification.type,
    notificationId: notification.id,
  }
  if (notification.tmdb_id) data.tmdbId = String(notification.tmdb_id)
  if (notification.actor_id) data.actorId = notification.actor_id
  if (notification.link_url) data.linkUrl = notification.link_url

  const isUpdate = notification.type === "app_update"
  const title = isUpdate
    ? notification.title ?? TITLES.app_update
    : notification.type === "new_episode" && showTitle
      ? showTitle
      : TITLES[notification.type]
  const pushBody = isUpdate ? notification.body ?? text : text

  const results = await Promise.all(
    tokens.map(async ({ token }) => ({
      token,
      result: await sendPush(account, token, {
        title,
        body: pushBody,
        data,
        channelId: "rerun_alerts",
      }).catch(() => "failed" as const),
    }))
  )

  const invalidTokens = results.filter((r) => r.result === "invalid-token").map((r) => r.token)
  if (invalidTokens.length) {
    await admin.from("rerun_push_tokens").delete().in("token", invalidTokens)
  }

  return NextResponse.json({ sent: results.filter((r) => r.result === "sent").length })
}
