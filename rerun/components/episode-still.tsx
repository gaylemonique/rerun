"use client"

import Image from "next/image"
import type { PosterTheme } from "@/lib/types"
import { getStillUrl } from "@/lib/tmdb/images"
import { getPosterClass } from "./ui"

type EpisodeStillProps = {
  title: string
  stillPath: string | null
  theme?: PosterTheme
  className?: string
}

export const EpisodeStill = ({
  title,
  stillPath,
  theme = "t1",
  className = "h-12 w-[72px] shrink-0",
}: EpisodeStillProps) => {
  const stillUrl = getStillUrl(stillPath)

  if (!stillUrl) {
    return (
      <div
        className={`overflow-hidden rounded ${getPosterClass(theme)} ${className}`}
        aria-hidden="true"
      />
    )
  }

  return (
    <div className={`relative overflow-hidden rounded bg-panel ${className}`}>
      <Image
        src={stillUrl}
        alt=""
        width={72}
        height={48}
        className="h-full w-full object-cover"
        sizes="72px"
      />
    </div>
  )
}
