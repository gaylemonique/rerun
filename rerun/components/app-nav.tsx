"use client"

import { createContext, useContext } from "react"

type AppNavValue = {
  openProfile: () => void
  openSettings: () => void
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
