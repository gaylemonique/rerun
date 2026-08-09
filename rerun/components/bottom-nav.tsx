"use client"

import { navTabs } from "@/components/navigation-tabs"
import type { TabId } from "@/lib/types"

type BottomNavProps = {
  activeTab: TabId
  onTabChange: (tab: TabId) => void
  onLogPress: () => void
}

const PlusIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 5v14M5 12h14"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
)

const TabButton = ({
  tab,
  isActive,
  onTabChange,
}: {
  tab: (typeof navTabs)[number]
  isActive: boolean
  onTabChange: (tab: TabId) => void
}) => {
  const label = tab.shortLabel ?? tab.label

  return (
    <button
      type="button"
      aria-label={tab.label}
      aria-current={isActive ? "page" : undefined}
      onClick={() => onTabChange(tab.id)}
      className={`pressable group relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-1.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-deep ${
        isActive ? "text-rose-deep" : "text-muted hover:text-ink"
      }`}
    >
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl transition-[background-color,box-shadow,color] duration-150 ${
          isActive
            ? "bg-card shadow-[0_2px_8px_rgba(169,110,123,0.14)]"
            : "bg-transparent group-hover:bg-panel/50"
        }`}
      >
        {tab.icon(isActive)}
      </span>
      <span className="max-w-full truncate font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider">
        {label}
      </span>
    </button>
  )
}

export const BottomNav = ({ activeTab, onTabChange, onLogPress }: BottomNavProps) => {
  const mobileTabs = navTabs.filter((tab) => tab.id !== "profile")

  return (
    <nav
      className="safe-bottom absolute bottom-0 left-0 right-0 z-20 border-t border-rule header-blur lg:hidden"
      aria-label="Main navigation"
    >
      <div className="flex items-end px-1.5 pb-1 pt-1">
        {mobileTabs.slice(0, 2).map((tab) => (
          <TabButton
            key={tab.id}
            tab={tab}
            isActive={activeTab === tab.id}
            onTabChange={onTabChange}
          />
        ))}

        <div className="flex w-[3.75rem] shrink-0 flex-col items-center justify-end pb-1">
          <button
            type="button"
            aria-label="Log episode"
            onClick={onLogPress}
            className="pressable flex h-12 w-12 -translate-y-2 items-center justify-center rounded-full bg-olive text-cream shadow-[0_4px_14px_rgba(101,105,55,0.32)] ring-[3px] ring-bg transition-[box-shadow,background-color] duration-150 hover:bg-olive-deep hover:shadow-[0_6px_18px_rgba(101,105,55,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive"
          >
            <PlusIcon />
          </button>
          <span className="mt-0.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-olive-deep">
            Log
          </span>
        </div>

        {mobileTabs.slice(2).map((tab) => (
          <TabButton
            key={tab.id}
            tab={tab}
            isActive={activeTab === tab.id}
            onTabChange={onTabChange}
          />
        ))}
      </div>
    </nav>
  )
}
