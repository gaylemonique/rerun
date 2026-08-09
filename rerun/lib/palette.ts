export type ColorPalette = "rose" | "ink" | "moss" | "ember"

export const PALETTE_STORAGE_KEY = "rerun-palette"
export const DEFAULT_PALETTE: ColorPalette = "rose"

export type ColorPaletteOption = {
  id: ColorPalette
  label: string
  description: string
  swatches: [string, string, string]
}

export const colorPalettes: ColorPaletteOption[] = [
  {
    id: "rose",
    label: "Rose",
    description: "Warm blush and olive",
    swatches: ["#ce8f9e", "#818455", "#eacfd9"],
  },
  {
    id: "ink",
    label: "Ink",
    description: "Cool steel and slate",
    swatches: ["#6b8cae", "#5a6b7a", "#d4dde8"],
  },
  {
    id: "moss",
    label: "Moss",
    description: "Soft green and stone",
    swatches: ["#6d8f71", "#a89060", "#d8e2d4"],
  },
  {
    id: "ember",
    label: "Ember",
    description: "Clay accents on cool gray",
    swatches: ["#c4715a", "#5c6b7a", "#e4d6d0"],
  },
]

export const isColorPalette = (value: string | null): value is ColorPalette =>
  value === "rose" || value === "ink" || value === "moss" || value === "ember"
