"use client"

import Image from "next/image"
import type { Show } from "@/lib/types"
import { getPosterUrl } from "@/lib/tmdb/images"
import { getPosterClass } from "./ui"

type ShowPosterProps = {
  show: Pick<Show, "title" | "theme" | "posterPath">
  className?: string
  size?: "sm" | "md" | "lg"
  rounded?: string
  priority?: boolean
}

const sizeMap = {
  sm: "w185",
  md: "w342",
  lg: "w500",
} as const

const dimensionMap = {
  sm: { width: 92, height: 138 },
  md: { width: 171, height: 256 },
  lg: { width: 250, height: 375 },
} as const

const hasExplicitSize = (className: string) =>
  /\b[hw]-(?!full)\S+/.test(className)

export const ShowPoster = ({
  show,
  className = "",
  size = "md",
  rounded = "rounded-md",
  priority = false,
}: ShowPosterProps) => {
  const posterUrl = getPosterUrl(show.posterPath, sizeMap[size])
  const { width, height } = dimensionMap[size]
  const fixedSize = hasExplicitSize(className)
  const containerClass = `block shrink-0 overflow-hidden ${rounded} ${className}`

  if (!posterUrl) {
    return (
      <div
        className={`${containerClass} ${fixedSize ? "" : "aspect-[2/3]"} ${getPosterClass(show.theme)}`}
        aria-label={show.title}
      />
    )
  }

  if (fixedSize) {
    return (
      <div className={`${containerClass} relative bg-panel`}>
        <Image
          src={posterUrl}
          alt={show.title}
          fill
          priority={priority}
          sizes="80px"
          className="object-cover"
        />
      </div>
    )
  }

  return (
    <div className={`${containerClass} relative aspect-[2/3] bg-panel`}>
      <Image
        src={posterUrl}
        alt={show.title}
        width={width}
        height={height}
        priority={priority}
        sizes="(max-width: 390px) 45vw, 200px"
        className="h-full w-full object-cover"
      />
    </div>
  )
}
