import { NextResponse } from "next/server"
import { apiError, requireAuth } from "@/lib/api/require-auth"

export const withAuthenticatedTmdbRoute = async (
  handler: () => Promise<NextResponse>
) => {
  const auth = await requireAuth()
  if (!auth.ok) {
    return auth.response
  }

  try {
    return await handler()
  } catch {
    return apiError("Request failed")
  }
}
