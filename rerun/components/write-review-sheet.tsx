"use client"

import { useEffect, useState } from "react"
import type { Review, Show } from "@/lib/types"
import { REVIEW_TEXT_MAX_LENGTH } from "@/lib/security/validation"
import { StarRating } from "./ui"

type WriteReviewSheetProps = {
  open: boolean
  show: Show | null
  season?: number
  episode?: number
  existingReview?: Review | null
  onClose: () => void
  onSave: (rating: number, text: string) => void
  onDelete?: () => void
}

export const WriteReviewSheet = ({
  open,
  show,
  season,
  episode,
  existingReview,
  onClose,
  onSave,
  onDelete,
}: WriteReviewSheetProps) => {
  const [mounted, setMounted] = useState(open)
  const [visible, setVisible] = useState(false)
  const [rating, setRating] = useState(0)
  const [text, setText] = useState("")

  const isEpisodeReview = season != null && episode != null
  const title = isEpisodeReview
    ? `Review S${season}E${episode}`
    : show
      ? `Review ${show.title}`
      : "Write a review"

  useEffect(() => {
    if (open) {
      setMounted(true)
      setRating(existingReview?.rating ?? 0)
      setText(existingReview?.text ?? "")
      const frame = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(frame)
    }

    setVisible(false)
    const timer = setTimeout(() => setMounted(false), 280)
    return () => clearTimeout(timer)
  }, [open, existingReview])

  if (!mounted || !show) return null

  const handleSave = () => {
    if (rating < 1) return
    onSave(rating, text)
    onClose()
  }

  const handleDelete = () => {
    onDelete?.()
    onClose()
  }

  const canSave = rating >= 1

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col justify-end lg:items-center lg:justify-center lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className={`pressable absolute inset-0 bg-ink/40 ${
          visible ? "animate-fade-in" : "animate-fade-out"
        }`}
      />

      <div
        className={`relative max-h-[min(85dvh,560px)] w-full overflow-hidden rounded-t-2xl bg-bg shadow-[0_-8px_32px_rgba(59,44,48,0.12)] lg:max-w-md lg:rounded-2xl lg:shadow-[0_16px_48px_rgba(59,44,48,0.18)] ${
          visible ? "animate-slide-up lg:animate-scale-in" : "animate-slide-down lg:animate-fade-out"
        }`}
      >
        <div className="flex justify-center pt-3 lg:hidden" aria-hidden="true">
          <div className="sheet-handle" />
        </div>

        <div className="flex items-center justify-between border-b border-rule px-4 pb-4 pt-1">
          <h2 className="truncate pr-4 font-[family-name:var(--font-anton)] text-xl tracking-wide text-ink">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-panel"
          >
            ✕
          </button>
        </div>

        <div className="scrollbar-hide max-h-[min(65dvh,440px)] overflow-y-auto px-4 py-4">
          <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
            Your rating
          </p>
          <div className="mt-2 flex items-center gap-2">
            <StarRating
              rating={rating}
              size="md"
              interactive
              onChange={setRating}
            />
            {rating > 0 && (
              <span className="text-sm font-medium text-ink">{rating}</span>
            )}
          </div>

          <label
            htmlFor="review-text"
            className="mt-5 block font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted"
          >
            Your thoughts
          </label>
          <textarea
            id="review-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={REVIEW_TEXT_MAX_LENGTH}
            placeholder={
              isEpisodeReview
                ? "What did you think of this episode?"
                : "Share your take on this show..."
            }
            rows={5}
            className="mt-2 w-full resize-none rounded-xl border border-rule bg-panel/30 px-3 py-2.5 text-[13px] leading-relaxed text-ink placeholder:text-muted/60 focus:border-rose/40 focus:outline-none focus:ring-1 focus:ring-rose/20"
          />
        </div>

        <div className="flex gap-2 border-t border-rule px-4 py-4">
          {existingReview && onDelete && (
            <button
              type="button"
              aria-label="Delete review"
              onClick={handleDelete}
              className="pressable rounded-full border border-rule px-4 py-2.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-muted hover:border-rose/30 hover:text-rose-deep"
            >
              Delete
            </button>
          )}
          <button
            type="button"
            aria-label="Save review"
            disabled={!canSave}
            onClick={handleSave}
            className="pressable flex-1 rounded-full bg-ink py-2.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-bg shadow-[0_2px_8px_rgba(59,44,48,0.2)] hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {existingReview ? "Update review" : "Post review"}
          </button>
        </div>
      </div>
    </div>
  )
}
