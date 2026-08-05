import { NextRequest, NextResponse } from "next/server"
import { withAuthenticatedTmdbRoute } from "@/lib/api/tmdb-route"
import { searchTv } from "@/lib/tmdb/client"
import { mapTmdbShowToShow } from "@/lib/tmdb/mappers"
import { sanitizeSearchQuery } from "@/lib/security/validation"

const MAX_QUERY_LENGTH = 100

export const GET = async (request: NextRequest) =>
  withAuthenticatedTmdbRoute(async () => {
    const rawQuery = request.nextUrl.searchParams.get("q")?.trim() ?? ""
    const query = sanitizeSearchQuery(rawQuery).slice(0, MAX_QUERY_LENGTH)

    if (!query) {
      return NextResponse.json({ shows: [] })
    }

    const data = await searchTv(query)
    const shows = data.results.map((show) => mapTmdbShowToShow(show))
    return NextResponse.json({ shows })
  })
