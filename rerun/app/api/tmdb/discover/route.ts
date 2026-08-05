import { NextRequest, NextResponse } from "next/server"
import { currentYearFilter } from "@/lib/constants"
import { discoverTv } from "@/lib/tmdb/client"
import { mapGenreFilterToTmdbId } from "@/lib/tmdb/genres"
import { mapTmdbShowToShow } from "@/lib/tmdb/mappers"
import type { GenreFilter } from "@/lib/types"

export const GET = async (request: NextRequest) => {
  const filter = (request.nextUrl.searchParams.get("filter") ?? "All") as GenreFilter

  try {
    const params: Record<string, string | number | undefined> = {}

    const genreId = mapGenreFilterToTmdbId(filter)
    if (genreId) {
      params.with_genres = genreId
    }

    if (filter === currentYearFilter) {
      params.first_air_date_year = Number(currentYearFilter)
    }

    const data = await discoverTv(params)
    const shows = data.results.map((show) => mapTmdbShowToShow(show))
    return NextResponse.json({ shows })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to discover shows"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
