import { NextRequest, NextResponse } from "next/server"
import { withAuthenticatedTmdbRoute } from "@/lib/api/tmdb-route"
import { getTvRecommendations } from "@/lib/tmdb/client"
import { mapTmdbShowToShow } from "@/lib/tmdb/mappers"

type RouteParams = {
  params: Promise<{ id: string }>
}

const MAX_TMDB_ID = 2_000_000

export const GET = async (_request: NextRequest, { params }: RouteParams) =>
  withAuthenticatedTmdbRoute(async () => {
    const { id } = await params
    const tmdbId = parseInt(id, 10)

    if (Number.isNaN(tmdbId) || tmdbId < 1 || tmdbId > MAX_TMDB_ID) {
      return NextResponse.json({ error: "Invalid show ID" }, { status: 400 })
    }

    const data = await getTvRecommendations(tmdbId)
    const shows = data.results.map((show) => mapTmdbShowToShow(show))
    return NextResponse.json({ shows })
  })
