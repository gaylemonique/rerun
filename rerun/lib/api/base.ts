import { createClient } from "@/lib/supabase/client"

// The website calls its own /api routes. The Android app that ships its screens inside
// the APK has no server of its own, so it sets NEXT_PUBLIC_API_BASE to the live site and
// signs each request with the user's session token instead of a cookie.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? ""

export const apiFetch = async (path: string, init: RequestInit = {}) => {
  if (!API_BASE) return fetch(path, init)

  const { data } = await createClient().auth.getSession()
  const headers = new Headers(init.headers)
  if (data.session?.access_token) {
    headers.set("Authorization", `Bearer ${data.session.access_token}`)
  }

  return fetch(`${API_BASE}${path}`, { ...init, headers })
}
