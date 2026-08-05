import type { Review, Show } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"
import { validateReviewText } from "@/lib/security/validation"

type RerunReviewRow = Database["public"]["Tables"]["rerun_reviews"]["Row"]

export type ReviewInput = {
  tmdbId: number
  rating: number
  text: string
  season?: number
  episode?: number
}

const mapRow = (row: RerunReviewRow, show?: Pick<Show, "id" | "title" | "theme">): Review => ({
  id: row.id,
  showId: show?.id ?? `tmdb-${row.tmdb_id}`,
  tmdbId: row.tmdb_id,
  showTitle: show?.title ?? "",
  theme: show?.theme ?? "t1",
  rating: Number(row.rating),
  text: row.text,
  date: row.updated_at,
  likes: 0,
  season: row.season ?? undefined,
  episode: row.episode ?? undefined,
})

export const formatReviewDate = (isoDate: string) => {
  const date = new Date(isoDate)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Just now"
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

export const getReviewLabel = (review: Pick<Review, "season" | "episode">) => {
  if (review.season && review.episode) {
    return `S${review.season}E${review.episode}`
  }
  return "Show review"
}

export const fetchUserReviews = async (): Promise<Review[]> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from("rerun_reviews")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })

  if (error || !data) return []
  return data.map((row) => mapRow(row))
}

export const saveReview = async (input: ReviewInput): Promise<Review | null> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || input.rating < 1 || input.rating > 5) return null

  const textError = validateReviewText(input.text)
  if (textError) return null

  const isEpisodeReview = input.season != null && input.episode != null

  const payload = {
    user_id: user.id,
    tmdb_id: input.tmdbId,
    season: isEpisodeReview ? input.season : null,
    episode: isEpisodeReview ? input.episode : null,
    rating: input.rating,
    text: input.text.trim(),
  }

  if (isEpisodeReview) {
    const { data: existing } = await supabase
      .from("rerun_reviews")
      .select("id")
      .eq("user_id", user.id)
      .eq("tmdb_id", input.tmdbId)
      .eq("season", input.season!)
      .eq("episode", input.episode!)
      .maybeSingle()

    if (existing) {
      const { data, error } = await supabase
        .from("rerun_reviews")
        .update({ rating: payload.rating, text: payload.text })
        .eq("id", existing.id)
        .select()
        .single()

      if (error || !data) return null
      return mapRow(data)
    }
  } else {
    const { data: existing } = await supabase
      .from("rerun_reviews")
      .select("id")
      .eq("user_id", user.id)
      .eq("tmdb_id", input.tmdbId)
      .is("season", null)
      .is("episode", null)
      .maybeSingle()

    if (existing) {
      const { data, error } = await supabase
        .from("rerun_reviews")
        .update({ rating: payload.rating, text: payload.text })
        .eq("id", existing.id)
        .select()
        .single()

      if (error || !data) return null
      return mapRow(data)
    }
  }

  const { data, error } = await supabase
    .from("rerun_reviews")
    .insert(payload)
    .select()
    .single()

  if (error || !data) {
    console.error("Failed to save review:", error?.message)
    return null
  }

  return mapRow(data)
}

export const deleteReview = async (reviewId: string): Promise<boolean> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { error } = await supabase
    .from("rerun_reviews")
    .delete()
    .eq("id", reviewId)
    .eq("user_id", user.id)

  if (error) {
    console.error("Failed to delete review:", error.message)
    return false
  }

  return true
}

export const mergeReviewsWithShows = (reviews: Review[], shows: Show[]): Review[] =>
  reviews.map((review) => {
    const show = shows.find((s) => s.tmdbId === review.tmdbId)
    if (!show) return review
    return {
      ...review,
      showId: show.id,
      showTitle: show.title,
      theme: show.theme,
    }
  })

export const getShowReviews = (reviews: Review[], tmdbId: number) =>
  reviews.filter((r) => r.tmdbId === tmdbId)

export const getEpisodeReview = (
  reviews: Review[],
  tmdbId: number,
  season: number,
  episode: number
) =>
  reviews.find(
    (r) => r.tmdbId === tmdbId && r.season === season && r.episode === episode
  )

export const getShowReview = (reviews: Review[], tmdbId: number) =>
  reviews.find((r) => r.tmdbId === tmdbId && r.season == null && r.episode == null)
