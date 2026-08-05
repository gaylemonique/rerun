import { NextRequest, NextResponse } from "next/server"
import { getTvSeason } from "@/lib/tmdb/client"
import { mapTmdbEpisode } from "@/lib/tmdb/mappers"

type RouteParams = {
  params: Promise<{ id: string; seasonNumber: string }>
}

export const GET = async (_request: NextRequest, { params }: RouteParams) => {
  const { id, seasonNumber } = await params
  const tmdbId = parseInt(id, 10)
  const season = parseInt(seasonNumber, 10)

  if (Number.isNaN(tmdbId) || Number.isNaN(season)) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 })
  }

  try {
    const data = await getTvSeason(tmdbId, season)
    const episodes = data.episodes.map((ep) => mapTmdbEpisode(ep))
    return NextResponse.json({ episodes })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch episodes"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
