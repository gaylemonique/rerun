"use client"

import { useEffect } from "react"

// Hand the service worker the files this page already loaded, so the next launch works
// offline even though the very first visit was not yet controlled by the worker.
const sharePageFiles = (worker: ServiceWorker) => {
  const urls = performance
    .getEntriesByType("resource")
    .map((entry) => entry.name)
    .filter((name) => name.includes("/_next/static/"))
  worker.postMessage({ type: "CACHE_URLS", urls: [...urls, window.location.href] })
}

export const ServiceWorkerRegister = () => {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return

    const register = async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/" })
        const registration = await navigator.serviceWorker.ready
        if (registration.active) sharePageFiles(registration.active)
      } catch {
        // Offline support is optional; the app works the same without it.
      }
    }

    if (document.readyState === "complete") {
      void register()
      return
    }
    window.addEventListener("load", register, { once: true })
    return () => window.removeEventListener("load", register)
  }, [])

  return null
}
