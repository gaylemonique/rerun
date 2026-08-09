"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import {
  DEFAULT_PALETTE,
  isColorPalette,
  PALETTE_STORAGE_KEY,
  type ColorPalette,
} from "@/lib/palette"
import { THEME_STORAGE_KEY, type Theme } from "@/lib/theme"

type ThemeContextValue = {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  palette: ColorPalette
  setPalette: (palette: ColorPalette) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

const getSystemTheme = (): Theme => {
  if (typeof window === "undefined") return "light"
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

const applyTheme = (theme: Theme) => {
  const root = document.documentElement
  root.classList.toggle("dark", theme === "dark")
  root.style.colorScheme = theme
}

const applyPalette = (palette: ColorPalette) => {
  document.documentElement.setAttribute("data-palette", palette)
}

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof document === "undefined") return "light"
    return document.documentElement.classList.contains("dark") ? "dark" : "light"
  })
  const [palette, setPaletteState] = useState<ColorPalette>(() => {
    if (typeof document === "undefined") return DEFAULT_PALETTE
    const current = document.documentElement.getAttribute("data-palette")
    return isColorPalette(current) ? current : DEFAULT_PALETTE
  })

  useEffect(() => {
    const storedTheme = localStorage.getItem(THEME_STORAGE_KEY)
    const initialTheme =
      storedTheme === "light" || storedTheme === "dark" ? storedTheme : getSystemTheme()
    setThemeState(initialTheme)
    applyTheme(initialTheme)

    const storedPalette = localStorage.getItem(PALETTE_STORAGE_KEY)
    const initialPalette = isColorPalette(storedPalette) ? storedPalette : DEFAULT_PALETTE
    setPaletteState(initialPalette)
    applyPalette(initialPalette)
  }, [])

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    localStorage.setItem(THEME_STORAGE_KEY, next)
    applyTheme(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next: Theme = current === "dark" ? "light" : "dark"
      localStorage.setItem(THEME_STORAGE_KEY, next)
      applyTheme(next)
      return next
    })
  }, [])

  const setPalette = useCallback((next: ColorPalette) => {
    setPaletteState(next)
    localStorage.setItem(PALETTE_STORAGE_KEY, next)
    applyPalette(next)
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, palette, setPalette }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider")
  }
  return context
}

export type { Theme, ColorPalette }
