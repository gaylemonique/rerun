import { NextRequest, NextResponse } from "next/server"
import { withAuthenticatedTmdbRoute } from "@/lib/api/tmdb-route"
import { currentYearFilter, discoverFilterOptions } from "@/lib/constants"
import { discoverTv } from "@/lib/tmdb/client"
import { mapGenreFilterToTmdbId } from "@/lib/tmdb/genres"
import { mapTmdbShowToShow } from "@/lib/tmdb/mappers"
import type { GenreFilter } from "@/lib/types"

const allowedFilters = new Set(discoverFilterOptions.map((option) => option.value))

export const GET = async (request: NextRequest) =>
  withAuthenticatedTmdbRoute(async () => {
    const rawFilter = request.nextUrl.searchParams.get("filter") ?? "All"
    const filter = allowedFilters.has(rawFilter as GenreFilter)
      ? (rawFilter as GenreFilter)
      : "All"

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
  })
