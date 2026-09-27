"use client"

import type { ReactNode } from "react"
import type { UserProfile } from "@/lib/types"
import { useAppNav } from "./app-nav"
import { NotificationBell } from "./notification-bell"
import { ProfileMenu } from "./profile-menu"
import { ThemeToggle } from "./theme-toggle"
import { UserAvatar } from "./user-avatar"
import { Logo } from "./ui"

type MobileHeaderProps = {
  profile?: UserProfile
  title?: string
  subtitle?: string
  showBack?: boolean
  onBack?: () => void
  headerRight?: ReactNode
  showSearch?: boolean
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchAutoFocus?: boolean
}

export const MobileHeader = ({
  profile,
  title,
  subtitle,
  showBack = false,
  onBack,
  headerRight,
  showSearch = false,
  searchPlaceholder = "Search...",
  searchValue = "",
  onSearchChange,
  searchAutoFocus = false,
}: MobileHeaderProps) => {
  const appNav = useAppNav()

  const searchField = showSearch ? (
    <div className="animate-fade-in relative z-10 px-4 pb-4 lg:px-6">
      <div className="relative">
        <svg
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M20 20l-3-3"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <input
          type="search"
          aria-label="Search"
          placeholder={searchPlaceholder}
          value={searchValue}
          autoFocus={searchAutoFocus}
          onChange={(e) => onSearchChange?.(e.target.value)}
          className="pressable w-full rounded-[20px] border border-transparent bg-panel py-2.5 pl-10 pr-4 text-[13px] text-ink placeholder:text-muted outline-none focus:border-rose/40 focus:bg-bg focus:shadow-[0_0_0_3px_rgba(206,143,158,0.15)]"
        />
      </div>
    </div>
  ) : null

  if (showBack) {
    return (
      <header className="sticky top-0 z-10 border-b border-rule header-blur">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            type="button"
            aria-label="Go back"
            onClick={onBack}
            className="pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink hover:bg-panel"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M15 18l-6-6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <div className="min-w-0 flex-1 animate-slide-in-left">
            <h1 className="truncate font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
              {title}
            </h1>
            {subtitle && (
              <p className="truncate text-xs text-muted">{subtitle}</p>
            )}
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
        {searchField}
      </header>
    )
  }

  const avatarFallback = (
    <div
      className="flex h-9 w-9 items-center justify-center rounded-full border border-rose bg-panel font-[family-name:var(--font-space-mono)] text-xs font-bold text-rose-deep"
      aria-hidden="true"
    >
      GA
    </div>
  )

  const headerActions = (
    <div className="flex shrink-0 items-center gap-1.5">
      {profile && appNav && (
        <NotificationBell
          unreadCount={appNav.unreadNotifications}
          onClick={appNav.openNotifications}
        />
      )}
      <ThemeToggle />
      {profile ? (
        <>
          {appNav ? (
            <ProfileMenu
              profile={profile}
              onOpenProfile={appNav.openProfile}
              onOpenSettings={appNav.openSettings}
              onSignOut={appNav.signOut}
            />
          ) : (
            <UserAvatar
              profile={profile}
              size="sm"
              className="transition-transform duration-200 hover:scale-105"
            />
          )}
        </>
      ) : (
        avatarFallback
      )}
    </div>
  )

  return (
    <header className="sticky top-0 z-30 border-b border-rule header-blur">
      <div className="px-4 py-3.5 lg:hidden">
        <Logo size="sm" />
      </div>

      {title && (
        <div className="animate-fade-in relative z-20 flex items-start justify-between gap-3 px-4 pb-4 lg:px-6 lg:pt-5">
          <div className="min-w-0 flex-1">
            <h1 className="font-[family-name:var(--font-anton)] text-[clamp(26px,7vw,32px)] leading-none tracking-wide text-ink lg:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-[13px] leading-snug text-muted">{subtitle}</p>
            )}
          </div>
          {headerActions}
        </div>
      )}

      {!title && (
        <div className="relative z-20 flex justify-end px-4 pb-3.5 lg:px-6 lg:pt-5 lg:pb-4">
          {headerActions}
        </div>
      )}

      {searchField}
    </header>
  )
}
