"use client"

import type { TabId } from "@/lib/types"

type BottomNavProps = {
  activeTab: TabId
  onTabChange: (tab: TabId) => void
  onLogPress: () => void
}

const tabs: { id: TabId; label: string; icon: (active: boolean) => React.ReactNode }[] = [
  {
    id: "discover",
    label: "Discover",
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.6}
        />
        <path
          d="M12 3v3M12 18v3M3 12h3M18 12h3"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "library",
    label: "Shows",
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect
          x="3"
          y="4"
          width="7"
          height="16"
          rx="1.5"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.6}
        />
        <rect
          x="14"
          y="4"
          width="7"
          height="16"
          rx="1.5"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.6}
        />
      </svg>
    ),
  },
  {
    id: "activity",
    label: "Activity",
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 6h16M4 12h10M4 18h14"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.6}
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "profile",
    label: "Profile",
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle
          cx="12"
          cy="8"
          r="4"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.6}
        />
        <path
          d="M5 20c0-3.3 3.1-6 7-6s7 2.7 7 6"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.6}
          strokeLinecap="round"
        />
      </svg>
    ),
  },
]

const TabButton = ({
  tab,
  isActive,
  onTabChange,
}: {
  tab: (typeof tabs)[number]
  isActive: boolean
  onTabChange: (tab: TabId) => void
}) => (
  <button
    type="button"
    aria-label={tab.label}
    aria-current={isActive ? "page" : undefined}
    onClick={() => onTabChange(tab.id)}
    className={`pressable relative flex flex-1 flex-col items-center gap-0.5 py-2 ${
      isActive ? "text-rose-deep" : "text-muted"
    }`}
  >
    <span
      className={`transition-transform duration-200 ${
        isActive ? "scale-110" : "scale-100"
      }`}
    >
      {tab.icon(isActive)}
    </span>
    <span className="font-[family-name:var(--font-space-mono)] text-[9px] uppercase tracking-wider">
      {tab.label}
    </span>
    {isActive && (
      <span
        className="absolute -bottom-0.5 h-0.5 w-5 rounded-full bg-rose-deep animate-scale-in"
        aria-hidden="true"
      />
    )}
  </button>
)

export const BottomNav = ({ activeTab, onTabChange, onLogPress }: BottomNavProps) => {
  return (
    <nav
      className="safe-bottom absolute bottom-0 left-0 right-0 z-20 border-t border-rule header-blur"
      aria-label="Main navigation"
    >
      <div className="relative flex items-stretch px-2 pb-1 pt-1.5">
        {tabs.slice(0, 2).map((tab) => (
          <TabButton
            key={tab.id}
            tab={tab}
            isActive={activeTab === tab.id}
            onTabChange={onTabChange}
          />
        ))}

        <div className="flex w-16 items-center justify-center">
          <button
            type="button"
            aria-label="Log episode"
            onClick={onLogPress}
            className="pressable flex h-12 w-12 -translate-y-3 items-center justify-center rounded-full bg-olive text-xl font-light text-bg shadow-[0_4px_16px_rgba(101,105,55,0.35)] hover:shadow-[0_6px_20px_rgba(101,105,55,0.45)] active:scale-95"
          >
            +
          </button>
        </div>

        {tabs.slice(2).map((tab) => (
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
