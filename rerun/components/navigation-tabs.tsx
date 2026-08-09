import type { ReactNode } from "react"
import type { TabId } from "@/lib/types"

export type NavTab = {
  id: TabId
  label: string
  /** Shorter label for cramped mobile bottom nav */
  shortLabel?: string
  icon: (active: boolean) => ReactNode
}

export const navTabs: NavTab[] = [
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
    label: "My Shows",
    shortLabel: "Shows",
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
    id: "people",
    label: "People",
    icon: (active) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle
          cx="9"
          cy="8"
          r="3.2"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.6}
        />
        <path
          d="M3.5 19c0-2.8 2.5-5 5.5-5s5.5 2.2 5.5 5"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.6}
          strokeLinecap="round"
        />
        <circle
          cx="17"
          cy="9"
          r="2.4"
          stroke="currentColor"
          strokeWidth={active ? 2.2 : 1.6}
        />
        <path
          d="M14.2 19c.4-2 2-3.5 4.3-3.5 1.2 0 2.3.4 3 .1"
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
