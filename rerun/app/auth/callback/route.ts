import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

const popupHtml = (ok: boolean, error?: string) => {
  const payload = JSON.stringify({
    type: "rerun-oauth-complete",
    ok,
    error: error ?? null,
  })

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Rerun</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        font-family: system-ui, sans-serif;
        background: #f7f1ef;
        color: #3b2c30;
      }
      p { font-size: 14px; opacity: 0.7; }
    </style>
  </head>
  <body>
    <p>${ok ? "Signed in. You can close this window." : "Sign-in failed. You can close this window."}</p>
    <script>
      (function () {
        var payload = ${payload}
        try {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(payload, window.location.origin)
          }
        } catch (e) {}
        window.close()
      })()
    </script>
  </body>
</html>`
}

export const GET = async (request: Request) => {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const isPopup = searchParams.get("popup") === "1"
  const nextParam = searchParams.get("next")
  const next = nextParam?.startsWith("/") ? nextParam : "/"

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      if (isPopup) {
        return new NextResponse(popupHtml(true), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
          },
        })
      }

      const forwardedHost = request.headers.get("x-forwarded-host")
      const isLocalEnv = process.env.NODE_ENV === "development"

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${next}`)
      }

      if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${next}`)
      }

      return NextResponse.redirect(`${origin}${next}`)
    }

    if (isPopup) {
      return new NextResponse(popupHtml(false, error.message), {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      })
    }
  }

  if (isPopup) {
    return new NextResponse(popupHtml(false, "Google sign-in failed."), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    })
  }

  return NextResponse.redirect(`${origin}/?auth_error=google`)
}
