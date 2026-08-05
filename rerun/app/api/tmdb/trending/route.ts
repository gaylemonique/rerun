import { NextResponse } from "next/server"
import { getTrendingTv } from "@/lib/tmdb/client"
import { mapTmdbShowToShow } from "@/lib/tmdb/mappers"

export const GET = async () => {
  try {
    const data = await getTrendingTv()
    const shows = data.results.map((show) => mapTmdbShowToShow(show))
    return NextResponse.json({ shows })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch trending shows"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
