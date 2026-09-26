import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit"

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(self \"https://www.buymeacoffee.com\" \"https://buymeacoffee.com\")",
  "X-DNS-Prefetch-Control": "off",
}

const applySecurityHeaders = (response: NextResponse) => {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value)
  }
  return response
}

export const updateSession = async (request: NextRequest) => {
  const pathname = request.nextUrl.pathname

  if (pathname.startsWith("/api/")) {
    const ip = getClientIp(request)
    const rateLimit = checkRateLimit(`api:${ip}`, 120, 60_000)

    if (!rateLimit.allowed) {
      const response = NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      )
      response.headers.set("Retry-After", String(rateLimit.retryAfterSeconds))
      return applySecurityHeaders(response)
    }
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  await supabase.auth.getUser()

  return applySecurityHeaders(supabaseResponse)
}
