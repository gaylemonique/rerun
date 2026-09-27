"use client"

import { useEffect, useState } from "react"
import type { EpisodeDisplay } from "@/lib/tmdb/mappers"
import type { Show } from "@/lib/types"
import { apiFetch } from "@/lib/api/base"

export const fetchDiscoverShows = async (
  filter: string,
  query: string
): Promise<Show[]> => {
  if (query.trim()) {
    const res = await apiFetch(`/api/tmdb/search?q=${encodeURIComponent(query.trim())}`)
    if (!res.ok) throw new Error("Search failed")
    const data = await res.json()
    return data.shows ?? []
  }

  if (filter !== "All") {
    const res = await apiFetch(`/api/tmdb/discover?filter=${encodeURIComponent(filter)}`)
    if (!res.ok) throw new Error("Discover failed")
    const data = await res.json()
    return data.shows ?? []
  }

  const res = await apiFetch("/api/tmdb/trending")
  if (!res.ok) throw new Error("Trending failed")
  const data = await res.json()
  return data.shows ?? []
}

export const fetchShowDetail = async (tmdbId: number): Promise<Show> => {
  const res = await apiFetch(`/api/tmdb/show/${tmdbId}`)
  if (!res.ok) throw new Error("Show fetch failed")
  const data = await res.json()
  return data.show
}

export const fetchShowEpisodes = async (
  tmdbId: number,
  seasonNumber: number
): Promise<EpisodeDisplay[]> => {
  const res = await apiFetch(`/api/tmdb/show/${tmdbId}/season/${seasonNumber}`)
  if (!res.ok) throw new Error("Episodes fetch failed")
  const data = await res.json()
  return data.episodes ?? []
}

export const fetchLibraryShows = async (tmdbIds: number[]): Promise<Show[]> => {
  const results = await Promise.all(
    tmdbIds.map(async (id) => {
      try {
        return await fetchShowDetail(id)
      } catch {
        return null
      }
    })
  )
  return results.filter((show): show is Show => show !== null)
}

export const useDebouncedValue = <T,>(value: T, delay = 400): T => {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
