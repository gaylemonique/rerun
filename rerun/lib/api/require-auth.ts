import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const requireAuth = async () => {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    }
  }

  return { ok: true as const, user, supabase }
}

export const apiError = (message: string, status = 500) =>
  NextResponse.json({ error: message }, { status })
