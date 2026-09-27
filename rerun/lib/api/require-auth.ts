import { createClient as createTokenClient } from "@supabase/supabase-js"
import { headers } from "next/headers"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import type { Database } from "@/lib/supabase/database.types"

const unauthorized = () => ({
  ok: false as const,
  response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
})

export const requireAuth = async () => {
  // The Android app that carries its own screens has no cookies for this site, so it
  // sends the session token in a header instead.
  const bearer = (await headers()).get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]

  if (bearer) {
    const supabase = createTokenClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    )
    const { data: { user }, error } = await supabase.auth.getUser(bearer)
    if (error || !user) return unauthorized()
    return { ok: true as const, user, supabase }
  }

  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) return unauthorized()

  return { ok: true as const, user, supabase }
}

export const apiError = (message: string, status = 500) =>
  NextResponse.json({ error: message }, { status })
