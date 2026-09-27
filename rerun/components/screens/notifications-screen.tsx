"use client"

import { useEffect, useState } from "react"
import { fetchLibraryShows } from "@/lib/tmdb/hooks"
import { fetchNotifications, markNotificationsRead } from "@/lib/notifications"
import { describeNotification } from "@/lib/notification-text"
import type { AppNotification, PublicProfile } from "@/lib/types"
import { formatReviewDate } from "@/lib/user-reviews"
import { MobileHeader } from "../mobile-header"
import { PushAlertsCard } from "../push-alerts-card"
import { ShowPoster } from "../show-poster"
import { Skeleton } from "../skeleton"
import { UserAvatar } from "../user-avatar"

type NotificationsScreenProps = {
  onBack: () => void
  onOpen: (notification: AppNotification) => void
  onOpenSettings: () => void
  onRead: () => void
}

const NotificationRow = ({
  notification,
  onOpen,
}: {
  notification: AppNotification
  onOpen: () => void
}) => {
  const { actor, show, read } = notification
  const text = describeNotification({ ...notification, actorName: actor?.displayName })

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={`pressable flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-panel/40 ${
          read ? "" : "bg-card/50"
        }`}
      >
        {notification.type === "app_update" ? (
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-panel"
          >
            <span className="grid grid-cols-3 gap-[2px]">
              {Array.from({ length: 6 }).map((_, index) => (
                <span
                  key={index}
                  className={`h-[5px] w-[5px] rounded-[1px] ${index === 4 ? "bg-rose" : "bg-olive"}`}
                />
              ))}
            </span>
          </span>
        ) : actor ? (
          <UserAvatar profile={actor as PublicProfile} size="sm" />
        ) : show ? (
          <ShowPoster show={show} size="sm" className="h-[54px] w-9" rounded="rounded" />
        ) : (
          <span aria-hidden="true" className="h-[54px] w-9 shrink-0 rounded bg-panel" />
        )}
        <span className="min-w-0 flex-1">
          <span className={`block text-[13px] leading-snug ${read ? "text-ink/80" : "font-medium text-ink"}`}>
            {!read && <span className="sr-only">Unread: </span>}
            {text}
          </span>
          {notification.body && (
            <span className="mt-0.5 block text-[12px] leading-snug text-muted">{notification.body}</span>
          )}
          <span className="mt-0.5 block font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
            {formatReviewDate(notification.createdAt)}
          </span>
        </span>
        {!read && <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-rose-deep" />}
      </button>
    </li>
  )
}

export const NotificationsScreen = ({
  onBack,
  onOpen,
  onOpenSettings,
  onRead,
}: NotificationsScreenProps) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const items = await fetchNotifications(fetchLibraryShows)
      if (cancelled) return
      setNotifications(items)
      setLoading(false)

      // Items stay highlighted while the list is open; the badge clears now.
      if (items.some((item) => !item.read) && (await markNotificationsRead())) {
        onRead()
      }
    }

    load()
    return () => {
      cancelled = true
    }
    // Load once per visit; onRead only clears the badge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex flex-col">
      <MobileHeader title="Notifications" showBack onBack={onBack} />

      <div className="flex flex-col gap-4 px-4 pb-8 pt-4 lg:px-6">
        <PushAlertsCard />

        {loading ? (
          <div className="flex flex-col gap-2" aria-label="Loading notifications">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 px-3 py-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-2.5 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <p className="rounded-xl border border-rule bg-panel/30 p-5 text-[13px] leading-relaxed text-muted">
            Nothing yet. New followers, likes on your reviews, and new episodes of shows
            you&apos;re watching or saved will show up here.
          </p>
        ) : (
          <ul className="-mx-3 flex flex-col gap-1">
            {notifications.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onOpen={() => onOpen(notification)}
              />
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          className="pressable self-start rounded-full py-2 text-[12px] text-muted underline decoration-rule underline-offset-4 hover:text-ink"
        >
          Choose what you&apos;re notified about
        </button>
      </div>
    </div>
  )
}
