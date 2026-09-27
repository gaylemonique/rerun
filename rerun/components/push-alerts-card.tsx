"use client"

import { useEffect, useState } from "react"
import { getPushStatus, type PushStatus } from "@/lib/push"
import { useAppNav } from "./app-nav"

type PushAlertsCardProps = {
  /** Also say so when alerts are already on (Settings); the list hides the card then. */
  showWhenOn?: boolean
  className?: string
}

/** Asks the Android app for permission to show phone alerts. Renders nothing on the website. */
export const PushAlertsCard = ({ showWhenOn = false, className = "" }: PushAlertsCardProps) => {
  const appNav = useAppNav()
  const [status, setStatus] = useState<PushStatus>("unavailable")
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    let cancelled = false
    getPushStatus().then((next) => {
      if (!cancelled) setStatus(next)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (status === "unavailable" || !appNav) return null
  if (status === "granted" && !showWhenOn) return null

  const handleEnable = async () => {
    setAsking(true)
    setStatus(await appNav.enablePush())
    setAsking(false)
  }

  return (
    <div className={`rounded-xl border border-rule px-4 py-3 ${className}`}>
      <p className="text-[14px] font-medium text-ink">Phone alerts</p>
      {status === "granted" && (
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted" role="status">
          On. Rerun sends an alert to this phone for everything turned on below.
        </p>
      )}
      {status === "denied" && (
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
          Off. To get alerts, allow notifications for Rerun in your phone&apos;s settings.
        </p>
      )}
      {status === "prompt" && (
        <>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
            Get an alert on this phone when something new shows up here.
          </p>
          <button
            type="button"
            onClick={handleEnable}
            disabled={asking}
            className="pressable mt-3 rounded-full bg-olive px-4 py-2 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-cream hover:bg-olive-deep disabled:opacity-50"
          >
            {asking ? "Turning on..." : "Turn on phone alerts"}
          </button>
        </>
      )}
    </div>
  )
}
