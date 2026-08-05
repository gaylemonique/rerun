import { NextRequest, NextResponse } from "next/server"
import { getTvShow } from "@/lib/tmdb/client"
import { mapTmdbShowToShow } from "@/lib/tmdb/mappers"

type RouteParams = {
  params: Promise<{ id: string }>
}

export const GET = async (_request: NextRequest, { params }: RouteParams) => {
  const { id } = await params
  const tmdbId = parseInt(id, 10)

  if (Number.isNaN(tmdbId)) {
    return NextResponse.json({ error: "Invalid show ID" }, { status: 400 })
  }

  try {
    const data = await getTvShow(tmdbId)
    const show = mapTmdbShowToShow(data)
    return NextResponse.json({ show })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch show"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
