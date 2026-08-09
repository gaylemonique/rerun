"use client"

import { navTabs } from "@/components/navigation-tabs"
import type { TabId } from "@/lib/types"

type BottomNavProps = {
  activeTab: TabId
  onTabChange: (tab: TabId) => void
  onLogPress: () => void
}

const TabButton = ({
  tab,
  isActive,
  onTabChange,
}: {
  tab: (typeof navTabs)[number]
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
      className="safe-bottom absolute bottom-0 left-0 right-0 z-20 border-t border-rule header-blur lg:hidden"
      aria-label="Main navigation"
    >
      <div className="relative flex items-stretch px-2 pb-1 pt-1.5">
        {navTabs.slice(0, 2).map((tab) => (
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
            className="pressable flex h-12 w-12 -translate-y-3 items-center justify-center rounded-full bg-olive text-xl font-light text-cream shadow-[0_4px_16px_rgba(101,105,55,0.35)] hover:shadow-[0_6px_20px_rgba(101,105,55,0.45)] active:scale-95"
          >
            +
          </button>
        </div>

        {navTabs.slice(2).map((tab) => (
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
