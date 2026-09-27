import { createClient } from "@/lib/supabase/client"
import { sendReview } from "@/lib/user-reviews"
import {
  OUTBOX_SYNCED_EVENT,
  SYNC_FAILED_EVENT,
  isDeviceOffline,
  isNetworkFailure,
  quietly,
} from "./events"
import { pendingCountAll, readOutbox, removeReview, removeShowState } from "./outbox"

const RETRY_INTERVAL_MS = 20_000

let running = false

/**
 * Send everything that was saved while offline. Stops quietly if the connection drops
 * again, and drops a change the server refuses so it cannot block the ones behind it.
 */
export const flushOutbox = async () => {
  if (running || isDeviceOffline() || pendingCountAll() === 0) return
  running = true

  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const outbox = readOutbox(user.id)
    let sent = 0
    let refused = 0

    for (const row of Object.values(outbox.showStates)) {
      const { error } = await quietly(async () =>
        supabase.from("rerun_user_shows").upsert(row, { onConflict: "user_id,tmdb_id" })
      )
      if (!error) {
        removeShowState(user.id, row.tmdb_id)
        sent++
      } else if (isNetworkFailure(error)) {
        break
      } else {
        console.error("Dropping a change the server refused:", error.message)
        removeShowState(user.id, row.tmdb_id)
        refused++
      }
    }

    for (const [key, review] of Object.entries(outbox.reviews)) {
      const result = await quietly(() => sendReview(user.id, review))
      if (result.review) {
        removeReview(user.id, key)
        sent++
      } else if (isNetworkFailure(result.error)) {
        break
      } else {
        console.error("Dropping a review the server refused")
        removeReview(user.id, key)
        refused++
      }
    }

    if (sent > 0) window.dispatchEvent(new Event(OUTBOX_SYNCED_EVENT))
    if (refused > 0) window.dispatchEvent(new CustomEvent(SYNC_FAILED_EVENT, { detail: { count: refused } }))
  } finally {
    running = false
  }
}

/** Try to send waiting changes when the app opens, when the connection returns, and on a timer. */
export const startOutboxSync = () => {
  const run = () => void flushOutbox()
  const onVisible = () => {
    if (document.visibilityState === "visible") run()
  }

  run()
  window.addEventListener("online", run)
  document.addEventListener("visibilitychange", onVisible)
  const timer = setInterval(run, RETRY_INTERVAL_MS)

  return () => {
    window.removeEventListener("online", run)
    document.removeEventListener("visibilitychange", onVisible)
    clearInterval(timer)
  }
}
