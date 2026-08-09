import {
  DEFAULT_PALETTE,
  isColorPalette,
  PALETTE_STORAGE_KEY,
} from "@/lib/palette"

export type Theme = "light" | "dark"

export const THEME_STORAGE_KEY = "rerun-theme"

export const themeInitScript = `(() => {
  try {
    const storedTheme = localStorage.getItem("${THEME_STORAGE_KEY}")
    const theme =
      storedTheme === "light" || storedTheme === "dark"
        ? storedTheme
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
    document.documentElement.classList.toggle("dark", theme === "dark")
    document.documentElement.style.colorScheme = theme

    const storedPalette = localStorage.getItem("${PALETTE_STORAGE_KEY}")
    const palette =
      storedPalette === "rose" ||
      storedPalette === "ink" ||
      storedPalette === "moss" ||
      storedPalette === "ember"
        ? storedPalette
        : "${DEFAULT_PALETTE}"
    document.documentElement.setAttribute("data-palette", palette)
  } catch {}
})()`

export { DEFAULT_PALETTE, isColorPalette, PALETTE_STORAGE_KEY }
