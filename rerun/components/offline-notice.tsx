"use client"

import { useEffect, useState } from "react"
import {
  OUTBOX_CHANGED_EVENT,
  OUTBOX_SYNCED_EVENT,
  SYNC_FAILED_EVENT,
  WRITE_BLOCKED_EVENT,
} from "@/lib/offline/events"
import { pendingCountAll } from "@/lib/offline/outbox"

const NOTICE_MS = 4000

type Flash = "blocked" | "synced" | "refused" | null

const plural = (count: number) => `${count} change${count === 1 ? "" : "s"}`

export const OfflineNotice = () => {
  const [online, setOnline] = useState(true)
  const [pending, setPending] = useState(0)
  const [flash, setFlash] = useState<Flash>(null)

  useEffect(() => {
    const syncOnline = () => setOnline(navigator.onLine)
    const syncPending = () => setPending(pendingCountAll())
    syncOnline()
    syncPending()
    window.addEventListener("online", syncOnline)
    window.addEventListener("offline", syncOnline)

    let timer: ReturnType<typeof setTimeout> | undefined
    const show = (kind: Flash) => () => {
      setFlash(kind)
      clearTimeout(timer)
      timer = setTimeout(() => setFlash(null), NOTICE_MS)
    }
    const onBlocked = show("blocked")
    const onSynced = show("synced")
    const onRefused = show("refused")
    const onChanged = (event: Event) => {
      const count = (event as CustomEvent<{ count: number }>).detail?.count
      setPending(typeof count === "number" ? count : pendingCountAll())
    }

    window.addEventListener(WRITE_BLOCKED_EVENT, onBlocked)
    window.addEventListener(OUTBOX_SYNCED_EVENT, onSynced)
    window.addEventListener(SYNC_FAILED_EVENT, onRefused)
    window.addEventListener(OUTBOX_CHANGED_EVENT, onChanged)

    return () => {
      window.removeEventListener("online", syncOnline)
      window.removeEventListener("offline", syncOnline)
      window.removeEventListener(WRITE_BLOCKED_EVENT, onBlocked)
      window.removeEventListener(OUTBOX_SYNCED_EVENT, onSynced)
      window.removeEventListener(SYNC_FAILED_EVENT, onRefused)
      window.removeEventListener(OUTBOX_CHANGED_EVENT, onChanged)
      clearTimeout(timer)
    }
  }, [])

  let message: string | null = null
  if (flash === "blocked") {
    message = "No connection. That change needs a connection."
  } else if (flash === "refused") {
    message = "One change couldn't be saved."
  } else if (pending > 0) {
    message = online
      ? `Syncing ${plural(pending)}…`
      : `You're offline. ${plural(pending)} will sync when you're back.`
  } else if (flash === "synced") {
    message = "All changes synced."
  } else if (!online) {
    message = "You're offline. Changes you make will sync later."
  }

  if (!message) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-[60] flex justify-center px-4"
    >
      <p className="rounded-full bg-ink px-4 py-2 text-center font-[family-name:var(--font-space-mono)] text-[10px] uppercase leading-snug tracking-widest text-bg shadow-lg">
        {message}
      </p>
    </div>
  )
}
