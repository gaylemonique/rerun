// Rerun service worker: keeps the app shell, static files, show data and posters so the
// app can open with no connection. User data is not stored here; the app keeps its own
// per-user copy and wipes it on sign-out.
const VERSION = "v2"
const SHELL = `rerun-sw-shell-${VERSION}`
const STATIC = `rerun-sw-static-${VERSION}`
const API = `rerun-sw-api-${VERSION}`
const IMAGES = `rerun-sw-images-${VERSION}`
const CURRENT = [SHELL, STATIC, API, IMAGES]
const IMAGE_LIMIT = 250
const API_LIMIT = 150
const NETWORK_TIMEOUT_MS = 4000

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(["/offline.html"]))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names
          .filter((name) => name.startsWith("rerun-sw-") && !CURRENT.includes(name))
          .map((name) => caches.delete(name))
      )
      await self.clients.claim()
    })()
  )
})

const withTimeout = (promise, ms) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      }
    )
  })

const trim = async (cache, limit) => {
  const keys = await cache.keys()
  if (keys.length <= limit) return
  await Promise.all(keys.slice(0, keys.length - limit).map((key) => cache.delete(key)))
}

const handleNavigation = async (request) => {
  const cache = await caches.open(SHELL)
  try {
    const response = await withTimeout(fetch(request), NETWORK_TIMEOUT_MS)
    if (response.ok && response.type === "basic" && !response.redirected) {
      const url = new URL(request.url)
      cache.put(request, response.clone())
      if (url.pathname === "/" && !url.search) cache.put("/", response.clone())
    }
    return response
  } catch {
    return (
      (await cache.match(request)) ||
      (await cache.match("/")) ||
      (await cache.match("/offline.html")) ||
      Response.error()
    )
  }
}

const cacheFirst = async (cacheName, request, limit) => {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(request)
  if (hit) return hit
  const response = await fetch(request)
  if (response.ok) {
    await cache.put(request, response.clone())
    if (limit) trim(cache, limit)
  }
  return response
}

const networkFirst = async (cacheName, request, limit) => {
  const cache = await caches.open(cacheName)
  try {
    const response = await withTimeout(fetch(request), NETWORK_TIMEOUT_MS)
    if (response.ok) {
      await cache.put(request, response.clone())
      if (limit) trim(cache, limit)
    }
    return response
  } catch (error) {
    const hit = await cache.match(request)
    if (hit) return hit
    throw error
  }
}

// Posters and avatars come from other origins. Fetching them with CORS gives a readable
// response, so it is cached at its real size instead of as an opaque one.
const cacheFirstImage = async (request) => {
  const cache = await caches.open(IMAGES)
  const cors = new Request(request.url, { mode: "cors", credentials: "omit" })
  const hit = await cache.match(cors)
  if (hit) return hit
  try {
    const response = await fetch(cors)
    if (response.ok) {
      await cache.put(cors, response.clone())
      trim(cache, IMAGE_LIMIT)
    }
    return response
  } catch {
    return fetch(request)
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return
  const url = new URL(request.url)
  const sameOrigin = url.origin === self.location.origin

  if (request.mode === "navigate") {
    const skip = url.pathname.startsWith("/auth") || url.pathname.startsWith("/api")
    if (sameOrigin && !skip) event.respondWith(handleNavigation(request))
    return
  }

  // The shows API can live on another origin when the app carries its own screens.
  if (url.pathname.startsWith("/api/tmdb/")) {
    event.respondWith(networkFirst(API, request, API_LIMIT))
    return
  }

  if (sameOrigin) {
    if (url.pathname.startsWith("/_next/static/")) {
      event.respondWith(cacheFirst(STATIC, request))
    } else if (url.pathname.startsWith("/_next/image")) {
      event.respondWith(cacheFirst(IMAGES, request, IMAGE_LIMIT))
    } else if (/\.(png|svg|ico|webp)$/.test(url.pathname)) {
      event.respondWith(cacheFirst(STATIC, request))
    }
    return
  }

  const isPoster = url.hostname === "image.tmdb.org"
  const isAvatar =
    url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/storage/v1/object/public/")
  if (isPoster || isAvatar) event.respondWith(cacheFirstImage(request))
})

const cacheUrls = async (urls) => {
  const shell = await caches.open(SHELL)
  const statics = await caches.open(STATIC)

  await Promise.all(
    urls.map(async (value) => {
      try {
        const url = new URL(value, self.location.origin)
        if (url.origin !== self.location.origin) return
        const isStatic = url.pathname.startsWith("/_next/static/")
        const isPage = url.pathname === "/"
        if (!isStatic && !isPage) return
        const cache = isStatic ? statics : shell
        if (await cache.match(url.href)) return
        const response = await fetch(url.href, { credentials: "same-origin" })
        if (response.ok && response.type === "basic" && !response.redirected) {
          await cache.put(url.href, response)
        }
      } catch {
        // Skip files that cannot be fetched right now.
      }
    })
  )
}

self.addEventListener("message", (event) => {
  if (!event.data || event.data.type !== "CACHE_URLS") return
  event.waitUntil(cacheUrls(event.data.urls || []))
})
