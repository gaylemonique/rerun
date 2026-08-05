"use client"

import { getInitials } from "@/lib/auth"
import { navTabs } from "@/components/navigation-tabs"
import type { TabId, UserProfile } from "@/lib/types"
import { Logo } from "./ui"

type DesktopSidebarProps = {
  activeTab: TabId
  profile: UserProfile
  onTabChange: (tab: TabId) => void
  onLogPress: () => void
}

export const DesktopSidebar = ({
  activeTab,
  profile,
  onTabChange,
  onLogPress,
}: DesktopSidebarProps) => {
  const initials = getInitials(profile)

  return (
    <aside className="hidden h-full w-64 shrink-0 flex-col border-r border-rule bg-bg lg:flex">
      <div className="flex items-center justify-between px-6 py-5">
        <Logo />
        <div
          className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-rose bg-panel font-[family-name:var(--font-space-mono)] text-[11px] font-bold text-rose-deep"
          aria-label={`Profile: ${profile.displayName}`}
        >
          {initials}
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Main navigation">
        {navTabs.map((tab) => {
          const isActive = activeTab === tab.id

          return (
            <button
              key={tab.id}
              type="button"
              aria-label={tab.label}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onTabChange(tab.id)}
              className={`pressable flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? "bg-card text-rose-deep shadow-[0_2px_8px_rgba(169,110,123,0.12)]"
                  : "text-muted hover:bg-panel/60 hover:text-ink"
              }`}
            >
              <span className={isActive ? "scale-105" : ""}>{tab.icon(isActive)}</span>
              <span className="font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider">
                {tab.label}
              </span>
            </button>
          )
        })}
      </nav>

      <div className="border-t border-rule px-4 py-5">
        <button
          type="button"
          aria-label="Log episode"
          onClick={onLogPress}
          className="pressable flex w-full items-center justify-center gap-2 rounded-full bg-olive px-4 py-3 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-bg shadow-[0_4px_16px_rgba(101,105,55,0.25)] hover:bg-olive-deep hover:shadow-[0_6px_20px_rgba(101,105,55,0.35)]"
        >
          <span className="text-lg font-light leading-none">+</span>
          Log episode
        </button>
      </div>
    </aside>
  )
}
