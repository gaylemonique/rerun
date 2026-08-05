import { NextResponse } from "next/server"
import { withAuthenticatedTmdbRoute } from "@/lib/api/tmdb-route"
import { getTrendingTv } from "@/lib/tmdb/client"
import { mapTmdbShowToShow } from "@/lib/tmdb/mappers"

export const GET = async () =>
  withAuthenticatedTmdbRoute(async () => {
    const data = await getTrendingTv()
    const shows = data.results.map((show) => mapTmdbShowToShow(show))
    return NextResponse.json({ shows })
  })
