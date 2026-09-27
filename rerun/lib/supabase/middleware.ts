import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit"

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "X-DNS-Prefetch-Control": "off",
}

// Origins of the Android app when it ships its own screens (Capacitor's local address).
const APP_ORIGINS = new Set(["https://localhost", "capacitor://localhost"])

const applyCors = (response: NextResponse, origin: string | null) => {
  if (origin && APP_ORIGINS.has(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin)
    response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS")
    response.headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type")
    response.headers.set("Access-Control-Max-Age", "86400")
    response.headers.append("Vary", "Origin")
  }
  return response
}

const applySecurityHeaders = (response: NextResponse) => {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value)
  }
  return response
}

export const updateSession = async (request: NextRequest) => {
  const pathname = request.nextUrl.pathname
  const isApi = pathname.startsWith("/api/")
  const origin = isApi ? request.headers.get("origin") : null

  if (isApi && request.method === "OPTIONS") {
    return applySecurityHeaders(applyCors(new NextResponse(null, { status: 204 }), origin))
  }

  // The notification routes are called by the database and Vercel Cron, from a few
  // shared addresses, and check a secret instead.
  const isInternal = pathname.startsWith("/api/notifications/")

  if (isApi && !isInternal) {
    const ip = getClientIp(request)
    const rateLimit = checkRateLimit(`api:${ip}`, 120, 60_000)

    if (!rateLimit.allowed) {
      const response = NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      )
      response.headers.set("Retry-After", String(rateLimit.retryAfterSeconds))
      return applySecurityHeaders(applyCors(response, origin))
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

  return applySecurityHeaders(applyCors(supabaseResponse, origin))
}
