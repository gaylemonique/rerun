"use client"

import { useEffect, useRef, useState } from "react"
import type { UserProfile } from "@/lib/types"
import { UserAvatar } from "./user-avatar"

type ProfileMenuProps = {
  profile: UserProfile
  onOpenProfile: () => void
  onOpenSettings: () => void
  onSignOut: () => void
}

export const ProfileMenu = ({
  profile,
  onOpenProfile,
  onOpenSettings,
  onSignOut,
}: ProfileMenuProps) => {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open])

  const handleToggle = () => setOpen((current) => !current)

  const handleOpenProfile = () => {
    setOpen(false)
    onOpenProfile()
  }

  const handleOpenSettings = () => {
    setOpen(false)
    onOpenSettings()
  }

  const handleSignOut = () => {
    setOpen(false)
    onSignOut()
  }

  const handleMenuKeyDown = (event: React.KeyboardEvent, action: () => void) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      action()
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={handleToggle}
        className="pressable rounded-full outline-none focus-visible:ring-2 focus-visible:ring-rose/40"
      >
        <UserAvatar
          profile={profile}
          size="sm"
          className="transition-transform duration-200 hover:scale-105"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-full z-50 mt-2 min-w-[168px] overflow-hidden rounded-xl border border-rule bg-bg py-1 shadow-[0_12px_40px_rgba(59,44,48,0.16)] animate-fade-in"
        >
          <button
            type="button"
            role="menuitem"
            tabIndex={0}
            aria-label="Go to profile"
            onClick={handleOpenProfile}
            onKeyDown={(event) => handleMenuKeyDown(event, handleOpenProfile)}
            className="pressable flex w-full items-center px-3.5 py-2.5 text-left font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-ink hover:bg-panel"
          >
            Profile
          </button>
          <button
            type="button"
            role="menuitem"
            tabIndex={0}
            aria-label="Go to settings"
            onClick={handleOpenSettings}
            onKeyDown={(event) => handleMenuKeyDown(event, handleOpenSettings)}
            className="pressable flex w-full items-center px-3.5 py-2.5 text-left font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-ink hover:bg-panel"
          >
            Settings
          </button>
          <div className="my-1 border-t border-rule" role="separator" />
          <button
            type="button"
            role="menuitem"
            tabIndex={0}
            aria-label="Sign out"
            onClick={handleSignOut}
            onKeyDown={(event) => handleMenuKeyDown(event, handleSignOut)}
            className="pressable flex w-full items-center px-3.5 py-2.5 text-left font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-rose-deep hover:bg-panel"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
