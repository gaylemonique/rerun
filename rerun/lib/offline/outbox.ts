import { OUTBOX_CHANGED_EVENT } from "./events"

// Changes made with no connection wait here, per user, until they can be sent.
// Only the latest change per show (or per review) is kept, since each one replaces the last.
const PREFIX = "rerun:outbox:v1:"

export type PendingShowState = {
  user_id: string
  tmdb_id: number
  rating: number | null
  liked: boolean
  watched: boolean
  watchlist: boolean
  status: string | null
  current_season: number | null
  current_episode: number | null
  progress: number | null
}

export type PendingReview = {
  tmdbId: number
  rating: number
  text: string
  season?: number
  episode?: number
  queuedAt: string
}

export type Outbox = {
  showStates: Record<string, PendingShowState>
  reviews: Record<string, PendingReview>
}

const emptyOutbox = (): Outbox => ({ showStates: {}, reviews: {} })

export const reviewKey = (review: Pick<PendingReview, "tmdbId" | "season" | "episode">) =>
  `${review.tmdbId}:${review.season ?? ""}:${review.episode ?? ""}`

const storageKey = (userId: string) => `${PREFIX}${userId}`

export const readOutbox = (userId: string): Outbox => {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return emptyOutbox()
    const parsed = JSON.parse(raw) as Partial<Outbox>
    return { showStates: parsed.showStates ?? {}, reviews: parsed.reviews ?? {} }
  } catch {
    return emptyOutbox()
  }
}

const countOf = (outbox: Outbox) =>
  Object.keys(outbox.showStates).length + Object.keys(outbox.reviews).length

/** How many changes are waiting, across everyone who has used this device. */
export const pendingCountAll = () => {
  try {
    let total = 0
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(PREFIX)) continue
      total += countOf(readOutbox(key.slice(PREFIX.length)))
    }
    return total
  } catch {
    return 0
  }
}

const notify = () => {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(OUTBOX_CHANGED_EVENT, { detail: { count: pendingCountAll() } }))
}

/** Returns false when the change could not be stored, so callers can treat it as not saved. */
const write = (userId: string, outbox: Outbox) => {
  try {
    if (countOf(outbox) === 0) {
      localStorage.removeItem(storageKey(userId))
    } else {
      localStorage.setItem(storageKey(userId), JSON.stringify(outbox))
    }
    notify()
    return true
  } catch {
    return false
  }
}

export const queueShowState = (userId: string, row: PendingShowState) => {
  const outbox = readOutbox(userId)
  outbox.showStates[String(row.tmdb_id)] = row
  return write(userId, outbox)
}

export const removeShowState = (userId: string, tmdbId: number) => {
  const outbox = readOutbox(userId)
  if (!(String(tmdbId) in outbox.showStates)) return
  delete outbox.showStates[String(tmdbId)]
  write(userId, outbox)
}

export const queueReview = (userId: string, review: PendingReview) => {
  const outbox = readOutbox(userId)
  outbox.reviews[reviewKey(review)] = review
  return write(userId, outbox)
}

export const removeReview = (userId: string, key: string) => {
  const outbox = readOutbox(userId)
  if (!(key in outbox.reviews)) return
  delete outbox.reviews[key]
  write(userId, outbox)
}

export const clearOutbox = () => {
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(PREFIX)) keys.push(key)
    }
    keys.forEach((key) => localStorage.removeItem(key))
    notify()
  } catch {
    // Nothing to clear.
  }
}
