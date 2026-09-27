import type { PluginListenerHandle } from "@capacitor/core"
import type { PushNotificationsPlugin } from "@capacitor/push-notifications"
import { createClient } from "@/lib/supabase/client"

// Phone alerts in the Android app. On the website, and in Android builds made before
// the push plugin was added, everything here quietly does nothing.

const TOKEN_KEY = "rerun-push-token"

/** Matches the channel id the server sends with each alert. */
export const PUSH_CHANNEL_ID = "rerun_alerts"

// The first channel was default importance (no pop-up banner). Android won't let an app
// raise a channel's importance later, so alerts moved to a new channel and this one goes.
const OLD_CHANNEL_IDS = ["rerun"]

export type PushStatus = "unavailable" | "prompt" | "granted" | "denied"

/** What a tapped alert carries, as set by /api/notifications/push. */
export type PushTapData = {
  type?: string
  tmdbId?: string
  actorId?: string
  linkUrl?: string
}

type PushHandlers = {
  onReceived?: () => void
  onTap?: (data: PushTapData) => void
}

let handlers: PushHandlers = {}
let listeners: Promise<PluginListenerHandle[]> | null = null

// Capacitor plugin objects answer to any property name, including `then`, so an async
// function can't return one directly: awaiting it would treat the plugin as a promise.
// It is wrapped in a plain object instead.
const loadPush = async (): Promise<{ push: PushNotificationsPlugin } | null> => {
  try {
    const { Capacitor } = await import("@capacitor/core")
    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("PushNotifications")) {
      return null
    }
    const { PushNotifications } = await import("@capacitor/push-notifications")
    return { push: PushNotifications }
  } catch {
    return null
  }
}

const readToken = () => {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

const writeToken = (token: string | null) => {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token)
    else window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage can be unavailable; the token is sent again on the next launch.
  }
}

const addListeners = (push: PushNotificationsPlugin) => {
  listeners ??= Promise.all([
    push.addListener("registration", async ({ value }) => {
      const { error } = await createClient().rpc("rerun_register_push_token", {
        push_token: value,
        push_platform: "android",
      })
      if (!error) writeToken(value)
    }),
    push.addListener("pushNotificationReceived", () => handlers.onReceived?.()),
    push.addListener("pushNotificationActionPerformed", ({ notification }) =>
      handlers.onTap?.((notification.data ?? {}) as PushTapData)
    ),
  ])
  return listeners
}

export const getPushStatus = async (): Promise<PushStatus> => {
  const plugin = await loadPush()
  if (!plugin) return "unavailable"

  try {
    const { receive } = await plugin.push.checkPermissions()
    if (receive === "granted") return "granted"
    if (receive === "denied") return "denied"
    return "prompt"
  } catch {
    return "unavailable"
  }
}

/**
 * Listens for alerts and, when the phone allows them, sends this phone's token to the
 * server. Pass `ask` only when the person tapped a button to turn alerts on.
 */
export const startPush = async (
  nextHandlers: PushHandlers,
  { ask = false }: { ask?: boolean } = {}
): Promise<PushStatus> => {
  handlers = nextHandlers

  const plugin = await loadPush()
  if (!plugin) return "unavailable"
  const { push } = plugin

  // Listen first, so a tap that opened the app is not missed.
  await addListeners(push)

  let { receive } = await push.checkPermissions()
  if (receive !== "granted" && receive !== "denied" && ask) {
    receive = (await push.requestPermissions()).receive
  }
  if (receive !== "granted") return receive === "denied" ? "denied" : "prompt"

  await push.createChannel({
    id: PUSH_CHANNEL_ID,
    name: "Rerun",
    description: "New episodes, new followers and likes on your reviews",
    // High importance: shows a banner at the top of the screen
    importance: 4,
  })
  await Promise.all(
    OLD_CHANNEL_IDS.map((id) => push.deleteChannel({ id }).catch(() => undefined))
  )
  await push.register()
  return "granted"
}

/** Stops alerts for the signed-in account on this phone. Call before signing out. */
export const stopPush = async () => {
  handlers = {}
  const token = readToken()
  if (!token) return

  await createClient().rpc("rerun_unregister_push_token", { push_token: token })
  writeToken(null)
}
