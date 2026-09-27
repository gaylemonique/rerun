import { createSign } from "node:crypto"

// Sends phone alerts through Firebase Cloud Messaging (HTTP v1 API), signed with the
// Firebase service account in FIREBASE_SERVICE_ACCOUNT (the downloaded JSON key, as-is).

type ServiceAccount = {
  project_id: string
  client_email: string
  private_key: string
}

export type PushMessage = {
  title: string
  body: string
  data: Record<string, string>
  channelId: string
}

export type PushResult = "sent" | "invalid-token" | "failed"

const TOKEN_URL = "https://oauth2.googleapis.com/token"
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging"

let cachedAccessToken: { value: string; expiresAt: number } | null = null

export const readServiceAccount = (): ServiceAccount | null => {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as Partial<ServiceAccount>
    if (!parsed.project_id || !parsed.client_email || !parsed.private_key) return null
    return {
      project_id: parsed.project_id,
      client_email: parsed.client_email,
      // Some dashboards store the key's line breaks as the two characters "\n".
      private_key: parsed.private_key.replace(/\n/g, "\n"),
    }
  } catch {
    return null
  }
}

const getAccessToken = async (account: ServiceAccount) => {
  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) {
    return cachedAccessToken.value
  }

  const now = Math.floor(Date.now() / 1000)
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url")
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: account.client_email,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600,
  })}`
  const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key, "base64url")

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
    cache: "no-store",
  })

  if (!response.ok) throw new Error(`Firebase sign-in failed (${response.status})`)

  const { access_token, expires_in } = (await response.json()) as {
    access_token: string
    expires_in: number
  }
  cachedAccessToken = { value: access_token, expiresAt: Date.now() + expires_in * 1000 }
  return access_token
}

export const sendPush = async (
  account: ServiceAccount,
  token: string,
  message: PushMessage
): Promise<PushResult> => {
  const accessToken = await getAccessToken(account)

  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token,
          notification: { title: message.title, body: message.body },
          data: message.data,
          android: {
            // Deliver right away rather than batched, so the banner appears when it happens
            priority: "high",
            notification: {
              channel_id: message.channelId,
              icon: "ic_stat_rerun",
              color: "#A96E7B",
            },
          },
        },
      }),
      cache: "no-store",
    }
  )

  if (response.ok) return "sent"

  // The app was uninstalled or the token was replaced: stop sending to it.
  const body = (await response.json().catch(() => null)) as {
    error?: { details?: { errorCode?: string }[] }
  } | null
  const codes = body?.error?.details?.map((detail) => detail.errorCode) ?? []
  if (response.status === 404 || codes.includes("UNREGISTERED") || codes.includes("SENDER_ID_MISMATCH")) {
    return "invalid-token"
  }
  return "failed"
}
