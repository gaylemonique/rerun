import type { User } from "@supabase/supabase-js"
import { emitWriteBlocked, isNetworkFailure } from "./events"
import { clearOutbox } from "./outbox"

// Copies of the signed-in user's own data, so Rerun can still show it with no connection.
// The cache is keyed by user id and wiped on sign-out.
const CACHE_NAME = "rerun-data-v1"
const LAST_USER_KEY = "rerun:last-user"
const USER_SAVE_INTERVAL_MS = 60_000

let lastUserSavedAt = 0

const readSubject = (headers: Headers) => {
  const token = headers.get("authorization")?.replace(/^Bearer\s+/i, "")
  if (!token) return "anon"
  try {
    const payload = token.split(".")[1]
    const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as {
      sub?: string
      role?: string
    }
    return claims.role === "authenticated" && claims.sub ? claims.sub : "anon"
  } catch {
    return "anon"
  }
}

const describeRequest = (input: RequestInfo | URL, init?: RequestInit) => {
  const url =
    typeof input === "string" ? input : input instanceof URL ? input.href : input.url
  const method = (
    init?.method ?? (typeof input === "object" && "method" in input ? input.method : "GET")
  ).toUpperCase()
  const headers = new Headers(
    init?.headers ?? (typeof input === "object" && "headers" in input ? input.headers : undefined)
  )
  const body = typeof init?.body === "string" ? init.body : ""
  return { url, method, headers, body }
}

const cacheKey = (subject: string, url: string, headers: Headers, body: string) => {
  const parts = [headers.get("accept") ?? "", headers.get("range") ?? "", body]
  return new Request(
    `https://rerun-offline.invalid/${subject}/${encodeURIComponent(url)}?k=${encodeURIComponent(parts.join("|"))}`
  )
}

const cachesAvailable = () => typeof caches !== "undefined"

const store = async (key: Request, response: Response) => {
  try {
    if (!cachesAvailable()) return
    const cache = await caches.open(CACHE_NAME)
    await cache.put(key, response)
  } catch {
    // A full or blocked cache must never break a request.
  }
}

const lookup = async (key: Request) => {
  try {
    if (!cachesAvailable()) return undefined
    const cache = await caches.open(CACHE_NAME)
    return await cache.match(key)
  } catch {
    return undefined
  }
}

const isRestUrl = (url: string) => url.includes("/rest/v1/")

// The follow-count lookups are POST requests that only read data.
const isReadOnlyRpc = (url: string) => /\/rest\/v1\/rpc\/rerun_get_/.test(url)

/**
 * A fetch for the Supabase client. Reads are copied into the cache when they succeed and
 * served from it when the network is down. Writes are never queued; if they cannot be sent
 * the UI is told so it can say the change was not saved.
 */
export const offlineAwareFetch: typeof fetch = async (input, init) => {
  const { url, method, headers, body } = describeRequest(input, init)

  if (!isRestUrl(url)) return fetch(input, init)

  const isRead = method === "GET" || (method === "POST" && isReadOnlyRpc(url))

  if (!isRead) {
    try {
      return await fetch(input, init)
    } catch (error) {
      if (isNetworkFailure(error)) emitWriteBlocked()
      throw error
    }
  }

  const key = cacheKey(readSubject(headers), url, headers, body)

  try {
    const response = await fetch(input, init)
    if (response.ok) void store(key, response.clone())
    return response
  } catch (error) {
    if (!isNetworkFailure(error)) throw error
    const cached = await lookup(key)
    if (cached) return cached
    throw error
  }
}

export const rememberUser = (user: User) => {
  const now = Date.now()
  if (now - lastUserSavedAt < USER_SAVE_INTERVAL_MS) return
  lastUserSavedAt = now
  try {
    localStorage.setItem(LAST_USER_KEY, JSON.stringify(user))
  } catch {
    // Storage may be full or blocked.
  }
}

export const recallUser = (): User | null => {
  try {
    const raw = localStorage.getItem(LAST_USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export const clearOfflineData = async () => {
  lastUserSavedAt = 0
  clearOutbox()
  try {
    localStorage.removeItem(LAST_USER_KEY)
  } catch {
    // Nothing to clear.
  }
  try {
    if (cachesAvailable()) await caches.delete(CACHE_NAME)
  } catch {
    // Nothing to clear.
  }
}
