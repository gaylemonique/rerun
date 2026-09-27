"use client"

import { createContext, useContext } from "react"
import type { PushStatus } from "@/lib/push"

type AppNavValue = {
  openProfile: () => void
  openSettings: () => void
  openNotifications: () => void
  unreadNotifications: number
  /** Asks the phone for permission and starts phone alerts */
  enablePush: () => Promise<PushStatus>
  signOut: () => void
}

const AppNavContext = createContext<AppNavValue | null>(null)

type AppNavProviderProps = {
  children: React.ReactNode
  value: AppNavValue
}

export const AppNavProvider = ({ children, value }: AppNavProviderProps) => (
  <AppNavContext.Provider value={value}>{children}</AppNavContext.Provider>
)

export const useAppNav = () => useContext(AppNavContext)
