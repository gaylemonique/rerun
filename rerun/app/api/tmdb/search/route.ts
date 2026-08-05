import { NextRequest, NextResponse } from "next/server"
import { searchTv } from "@/lib/tmdb/client"
import { mapTmdbShowToShow } from "@/lib/tmdb/mappers"

export const GET = async (request: NextRequest) => {
  const query = request.nextUrl.searchParams.get("q")?.trim()

  if (!query) {
    return NextResponse.json({ shows: [] })
  }

  try {
    const data = await searchTv(query)
    const shows = data.results.map((show) => mapTmdbShowToShow(show))
    return NextResponse.json({ shows })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to search shows"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
