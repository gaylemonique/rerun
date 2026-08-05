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
  const dotSize = size === "sm" ? "w-2 h-2" : "w-[9px] h-[9px]"

  return (
    <div
      className={`flex items-center gap-2 font-[family-name:var(--font-anton)] ${textSize} tracking-wide text-ink`}
      aria-label="Rerun"
    >
      <span className={`${dotSize} rounded-full bg-rose-deep`} aria-hidden="true" />
      RERUN
    </div>
  )
}

export const getPosterClass = (theme: PosterTheme) => themeClass[theme]

export const StarRating = ({
  rating,
  max = 5,
  size = "sm",
}: {
  rating: number
  max?: number
  size?: "sm" | "md"
}) => {
  const starSize = size === "md" ? "text-base" : "text-xs"

  return (
    <div className={`flex gap-0.5 ${starSize}`} aria-label={`${rating} out of ${max} stars`}>
      {Array.from({ length: max }).map((_, i) => {
        const filled = rating >= i + 1
        const half = !filled && rating >= i + 0.5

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
