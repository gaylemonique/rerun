"use client"

import { useEffect, useState } from "react"
import { WRITE_BLOCKED_EVENT } from "@/lib/offline/events"

const NOTICE_MS = 4000

export const OfflineNotice = () => {
  const [online, setOnline] = useState(true)
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine)
    sync()
    window.addEventListener("online", sync)
    window.addEventListener("offline", sync)

    let timer: ReturnType<typeof setTimeout> | undefined
    const onBlocked = () => {
      setBlocked(true)
      clearTimeout(timer)
      timer = setTimeout(() => setBlocked(false), NOTICE_MS)
    }
    window.addEventListener(WRITE_BLOCKED_EVENT, onBlocked)

    return () => {
      window.removeEventListener("online", sync)
      window.removeEventListener("offline", sync)
      window.removeEventListener(WRITE_BLOCKED_EVENT, onBlocked)
      clearTimeout(timer)
    }
  }, [])

  if (online && !blocked) return null

  const message = blocked
    ? "No connection. That change wasn't saved."
    : "You're offline. Showing what you've already opened."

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
