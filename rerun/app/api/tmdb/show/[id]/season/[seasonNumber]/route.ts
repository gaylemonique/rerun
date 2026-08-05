import { NextRequest, NextResponse } from "next/server"
import { withAuthenticatedTmdbRoute } from "@/lib/api/tmdb-route"
import { getTvSeason } from "@/lib/tmdb/client"
import { mapTmdbEpisode } from "@/lib/tmdb/mappers"

type RouteParams = {
  params: Promise<{ id: string; seasonNumber: string }>
}

const MAX_TMDB_ID = 2_000_000
const MAX_SEASON = 200

export const GET = async (_request: NextRequest, { params }: RouteParams) =>
  withAuthenticatedTmdbRoute(async () => {
    const { id, seasonNumber } = await params
    const tmdbId = parseInt(id, 10)
    const season = parseInt(seasonNumber, 10)

    if (
      Number.isNaN(tmdbId) ||
      Number.isNaN(season) ||
      tmdbId < 1 ||
      tmdbId > MAX_TMDB_ID ||
      season < 0 ||
      season > MAX_SEASON
    ) {
      return NextResponse.json({ error: "Invalid parameters" }, { status: 400 })
    }

    const data = await getTvSeason(tmdbId, season)
    const episodes = data.episodes.map((ep) => mapTmdbEpisode(ep))
    return NextResponse.json({ episodes })
  })
