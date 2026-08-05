import Image from "next/image"
import type { PosterTheme } from "@/lib/types"

const themeClass: Record<PosterTheme, string> = {
  t1: "poster-t1",
  t2: "poster-t2",
  t3: "poster-t3",
  t4: "poster-t4",
  t5: "poster-t5",
  t6: "poster-t6",
  t7: "poster-t7",
  t8: "poster-t8",
  t9: "poster-t9",
  t10: "poster-t10",
  t11: "poster-t11",
  t12: "poster-t12",
}

type LogoProps = {
  size?: "sm" | "md"
}

export const Logo = ({ size = "md" }: LogoProps) => {
  const textSize = size === "sm" ? "text-lg" : "text-[22px]"
  const iconSize = size === "sm" ? 24 : 32

  return (
    <div
      className={`flex items-center gap-2 font-[family-name:var(--font-anton)] ${textSize} tracking-wide text-ink`}
      aria-label="Rerun"
    >
      <Image
        src="/logo.png"
        alt=""
        width={iconSize}
        height={iconSize}
        className="shrink-0"
        aria-hidden="true"
        priority
      />
      RERUN
    </div>
  )
}

export const getPosterClass = (theme: PosterTheme) => themeClass[theme]

export const StarRating = ({
  rating,
  max = 5,
  size = "sm",
  interactive = false,
  onChange,
}: {
  rating: number
  max?: number
  size?: "sm" | "md"
  interactive?: boolean
  onChange?: (rating: number) => void
}) => {
  const starSize = size === "md" ? "text-base" : "text-xs"

  const handleStarClick = (value: number) => {
    if (!interactive || !onChange) return
    onChange(rating === value ? 0 : value)
  }

  const handleStarKeyDown = (event: React.KeyboardEvent, value: number) => {
    if (!interactive || !onChange) return
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      handleStarClick(value)
    }
  }

  return (
    <div
      className={`flex gap-0.5 ${starSize}`}
      aria-label={`${rating} out of ${max} stars`}
      role={interactive ? "radiogroup" : undefined}
    >
      {Array.from({ length: max }).map((_, i) => {
        const value = i + 1
        const filled = rating >= value
        const half = !filled && rating >= value - 0.5

        if (interactive) {
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={filled}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              onClick={() => handleStarClick(value)}
              onKeyDown={(event) => handleStarKeyDown(event, value)}
              className={`pressable leading-none ${
                filled
                  ? "text-rose-deep"
                  : half
                    ? "text-rose-deep/60"
                    : "text-rule hover:text-rose/70"
              }`}
            >
              ★
            </button>
          )
        }

        return (
          <span
            key={i}
            className={
              filled
                ? "text-rose-deep"
                : half
                  ? "text-rose-deep/60"
                  : "text-rule"
            }
            aria-hidden="true"
          >
            ★
          </span>
        )
      })}
    </div>
  )
}
