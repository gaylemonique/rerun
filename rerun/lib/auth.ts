import type { Genre, UserProfile } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"
import { clearOfflineData } from "@/lib/offline/data-cache"
import { flushOutbox } from "@/lib/offline/sync"
import { isDeviceOffline, isNetworkFailure } from "@/lib/offline/events"
import {
  normalizeUsernameInput,
  validateBio,
  validateDisplayName,
  validateEmail,
  validatePassword,
  validateUsername,
} from "@/lib/security/validation"

type RerunProfileRow = Database["public"]["Tables"]["rerun_profiles"]["Row"]

/** Legacy synthetic domain used before real-email signup. */
const AUTH_EMAIL_DOMAIN = "users.rerun.local"

const normalizeUsername = normalizeUsernameInput
const normalizeEmail = (email: string) => email.trim().toLowerCase()

/** @deprecated Prefer real emails; kept for legacy account helpers. */
export const usernameToAuthEmail = (username: string) =>
  `${normalizeUsername(username)}@${AUTH_EMAIL_DOMAIN}`

/** Prefer a real username handle over any auth email local-part. */
export const suggestUsernameFromAuthEmail = (email?: string | null) => {
  if (!email) return ""
  const normalized = email.trim().toLowerCase()
  const suffix = `@${AUTH_EMAIL_DOMAIN}`
  if (normalized.endsWith(suffix)) {
    return normalized.slice(0, -suffix.length)
  }
  const local = normalized.split("@")[0] ?? ""
  return local.replace(/[^a-z0-9._]/g, "").slice(0, 30)
}

const mapProfileRow = (row: RerunProfileRow, email: string): UserProfile => ({
  id: row.id,
  email,
  username: row.username ?? "",
  displayName: row.display_name ?? "",
  favoriteGenres: (row.favorite_genres ?? []) as Genre[],
  bio: row.bio ?? undefined,
  createdAt: row.created_at,
  avatarUrl: row.avatar_url ?? undefined,
  isPrivate: row.is_private ?? false,
  followsPrivate: row.follows_private ?? false,
  topShowIds: row.top_shows ?? undefined,
})

const getUsernameFromUser = (user: {
  email?: string | null
  user_metadata?: Record<string, unknown>
}) => {
  const fromMeta = user.user_metadata?.username
  if (typeof fromMeta === "string" && fromMeta.trim()) {
    return normalizeUsername(fromMeta)
  }

  const email = user.email ?? ""
  const suffix = `@${AUTH_EMAIL_DOMAIN}`
  if (email.endsWith(suffix)) {
    return email.slice(0, -suffix.length)
  }

  return null
}

export const getClaimedUsername = async (): Promise<string | null> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from("rerun_profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle()

  if (data?.username) return data.username
  return getUsernameFromUser(user)
}

const isUsernameTakenError = (message: string) => {
  const lower = message.toLowerCase()
  return (
    lower.includes("already registered") ||
    lower.includes("already been registered") ||
    lower.includes("user already exists")
  )
}

export const getInitials = (profile: UserProfile) => {
  const parts = profile.displayName.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return profile.displayName.slice(0, 2).toUpperCase()
}

export const isProfileComplete = (profile: UserProfile | null): profile is UserProfile =>
  Boolean(profile?.username && profile?.displayName && profile.favoriteGenres.length > 0)

export const fetchUserProfile = async (): Promise<UserProfile | null> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from("rerun_profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle()

  if (error || !data) return null
  return mapProfileRow(data, user.email ?? "")
}

const claimUsername = async (userId: string, username: string) => {
  const supabase = createClient()
  const { error } = await supabase.from("rerun_profiles").upsert({
    id: userId,
    username,
  })

  if (error) {
    if (error.code === "23505") {
      return { ok: false as const, error: "That username is already taken." }
    }
    return { ok: false as const, error: error.message }
  }

  return { ok: true as const }
}

const isUsernameAvailable = async (username: string) => {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("rerun_is_username_available", {
    p_username: username,
  })

  if (error) {
    return { ok: false as const, error: error.message }
  }

  return { ok: true as const, available: Boolean(data) }
}

export const signUp = async (
  email: string,
  username: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> => {
  const emailError = validateEmail(email)
  if (emailError) {
    return { ok: false, error: emailError }
  }

  const usernameError = validateUsername(username)
  if (usernameError) {
    return { ok: false, error: usernameError }
  }

  const passwordError = validatePassword(password)
  if (passwordError) {
    return { ok: false, error: passwordError }
  }

  const normalizedEmail = normalizeEmail(email)
  if (normalizedEmail.endsWith(`@${AUTH_EMAIL_DOMAIN}`)) {
    return { ok: false, error: "Enter a valid email address." }
  }

  const normalized = normalizeUsername(username)
  const availability = await isUsernameAvailable(normalized)
  if (!availability.ok) {
    return { ok: false, error: availability.error }
  }
  if (!availability.available) {
    return { ok: false, error: "That username is already taken." }
  }

  const supabase = createClient()
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: { username: normalized },
    },
  })

  if (error) {
    if (isUsernameTakenError(error.message)) {
      return { ok: false, error: "An account with that email already exists." }
    }
    return { ok: false, error: error.message }
  }

  if (!data.session || !data.user) {
    return {
      ok: false,
      error: "Could not create your account. Please try again.",
    }
  }

  const claimed = await claimUsername(data.user.id, normalized)
  if (!claimed.ok) {
    await supabase.auth.signOut({ scope: "local" })
    return claimed
  }

  return { ok: true }
}

export const logIn = async (
  username: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> => {
  const usernameError = validateUsername(username)
  if (usernameError) {
    return { ok: false, error: usernameError }
  }

  if (!password) {
    return { ok: false, error: "Password is required." }
  }

  const normalized = normalizeUsername(username)
  const supabase = createClient()

  const { data: loginEmail, error: lookupError } = await supabase.rpc(
    "rerun_login_email_for_username",
    { p_username: normalized }
  )

  if (lookupError) {
    return { ok: false, error: "Could not log in. Please try again." }
  }

  const email =
    (typeof loginEmail === "string" && loginEmail.trim()) ||
    usernameToAuthEmail(normalized)

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { ok: false, error: "Invalid username or password." }
  }

  return { ok: true }
}

export const signOut = async () => {
  const supabase = createClient()
  // Local scope clears this browser's session. Global logout fails with 403
  // when the auth user was deleted server-side (e.g. clear-accounts script).
  // Changes made offline are wiped with the rest of the local copy, so send them first.
  await Promise.race([flushOutbox().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 4000))])
  await supabase.auth.signOut({ scope: "local" })
  await clearOfflineData()
}

const GOOGLE_OAUTH_POPUP_MESSAGE = "rerun-oauth-complete"

type GoogleSignInResult = { ok: true } | { ok: false; error: string }

/** Deep link the Android app registers in AndroidManifest.xml. Must also be allowed in Supabase Auth redirect URLs. */
const NATIVE_OAUTH_REDIRECT = "com.gaylemonique.rerun://auth/callback"

/**
 * Google refuses OAuth inside embedded WebViews, and a popup opened from the
 * Capacitor WebView lands in Chrome with its own cookie jar. On native, run the
 * flow in a Custom Tab and return to the app through a deep link, then finish
 * the PKCE exchange here so the session lives in the app's WebView.
 */
const signInWithGoogleNative = async (): Promise<GoogleSignInResult> => {
  const [{ App }, { Browser }] = await Promise.all([
    import("@capacitor/app"),
    import("@capacitor/browser"),
  ])
  const supabase = createClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: NATIVE_OAUTH_REDIRECT,
      skipBrowserRedirect: true,
      queryParams: {
        prompt: "select_account",
      },
    },
  })

  if (error || !data.url) {
    return { ok: false, error: error?.message ?? "Could not start Google sign-in." }
  }

  return await new Promise<GoogleSignInResult>((resolve) => {
    let settled = false
    const listeners: { remove: () => Promise<void> }[] = []

    const finish = (result: GoogleSignInResult) => {
      if (settled) return
      settled = true
      listeners.forEach((listener) => void listener.remove())
      void Browser.close().catch(() => {})
      resolve(result)
    }

    const handleUrl = async (url: string) => {
      if (!url.startsWith(NATIVE_OAUTH_REDIRECT)) return
      const params = new URL(url).searchParams
      const code = params.get("code")

      if (!code) {
        finish({
          ok: false,
          error: params.get("error_description") ?? "Google sign-in failed.",
        })
        return
      }

      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
      finish(exchangeError ? { ok: false, error: exchangeError.message } : { ok: true })
    }

    void (async () => {
      listeners.push(
        await App.addListener("appUrlOpen", ({ url }) => void handleUrl(url)),
        // Fires when the user closes the Custom Tab; give a pending deep link a moment to land first.
        await Browser.addListener("browserFinished", () => {
          window.setTimeout(() => finish({ ok: false, error: "Google sign-in was cancelled." }), 1500)
        })
      )
      await Browser.open({ url: data.url, presentationStyle: "popover" })
    })().catch(() => finish({ ok: false, error: "Could not open Google sign-in." }))
  })
}

export const signInWithGoogle = async (): Promise<GoogleSignInResult> => {
  const { Capacitor } = await import("@capacitor/core")
  if (Capacitor.isNativePlatform()) {
    return signInWithGoogleNative()
  }

  const supabase = createClient()
  const redirectTo = `${window.location.origin}/auth/callback?popup=1`

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {
        prompt: "select_account",
      },
    },
  })

  if (error || !data.url) {
    return { ok: false, error: error?.message ?? "Could not start Google sign-in." }
  }

  const width = 500
  const height = 650
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2)
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2)
  const popup = window.open(
    data.url,
    "rerun-google-oauth",
    `popup=yes,width=${width},height=${height},left=${left},top=${top}`
  )

  if (!popup) {
    return {
      ok: false,
      error: "Popup blocked. Allow popups for this site and try again.",
    }
  }

  popup.focus()

  return await new Promise((resolve) => {
    let settled = false

    const finish = (result: GoogleSignInResult) => {
      if (settled) return
      settled = true
      window.removeEventListener("message", handleMessage)
      window.clearInterval(pollId)
      window.clearTimeout(timeoutId)
      if (!popup.closed) {
        popup.close()
      }
      resolve(result)
    }

    const handleMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      if (!event.data || event.data.type !== GOOGLE_OAUTH_POPUP_MESSAGE) return

      if (!event.data.ok) {
        finish({
          ok: false,
          error: typeof event.data.error === "string"
            ? event.data.error
            : "Google sign-in failed.",
        })
        return
      }

      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError || !user) {
        finish({
          ok: false,
          error: "Signed in, but session was not found. Please try again.",
        })
        return
      }

      finish({ ok: true })
    }

    window.addEventListener("message", handleMessage)

    const pollId = window.setInterval(() => {
      if (!popup.closed) return

      window.setTimeout(async () => {
        if (settled) return
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          finish({ ok: true })
          return
        }
        finish({ ok: false, error: "Google sign-in was cancelled." })
      }, 500)
    }, 400)

    const timeoutId = window.setTimeout(() => {
      finish({ ok: false, error: "Google sign-in timed out. Please try again." })
    }, 120_000)
  })
}

export const changeUsername = async (
  username: string
): Promise<{ ok: true; username: string } | { ok: false; error: string }> => {
  const usernameError = validateUsername(username)
  if (usernameError) {
    return { ok: false, error: usernameError }
  }

  const normalized = normalizeUsername(username)
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: "Session expired. Please log in again." }
  }

  const current = await getClaimedUsername()
  if (current === normalized) {
    return { ok: true, username: normalized }
  }

  const { data, error } = await supabase.rpc("rerun_change_username", {
    p_username: normalized,
  })

  if (error) {
    const message = error.message || "Could not update username."
    if (message.toLowerCase().includes("already taken")) {
      return { ok: false, error: "That username is already taken." }
    }
    return { ok: false, error: message }
  }

  return { ok: true, username: (data as string) || normalized }
}

export const updateBio = async (
  bio: string
): Promise<{ ok: true; bio?: string } | { ok: false; error: string }> => {
  const bioError = validateBio(bio)
  if (bioError) {
    return { ok: false, error: bioError }
  }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: "Session expired. Please log in again." }
  }

  const trimmed = bio.trim()
  const { error } = await supabase
    .from("rerun_profiles")
    .update({ bio: trimmed || null })
    .eq("id", user.id)

  if (error) {
    return { ok: false, error: error.message || "Could not update bio." }
  }

  return { ok: true, bio: trimmed || undefined }
}

export const updateFavoriteGenres = async (
  genres: Genre[]
): Promise<{ ok: true; favoriteGenres: Genre[] } | { ok: false; error: string }> => {
  if (genres.length === 0) {
    return { ok: false, error: "Pick at least one genre." }
  }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: "Session expired. Please log in again." }
  }

  const unique = Array.from(new Set(genres))
  const { error } = await supabase
    .from("rerun_profiles")
    .update({ favorite_genres: unique })
    .eq("id", user.id)

  if (error) {
    return { ok: false, error: error.message || "Could not update genres." }
  }

  return { ok: true, favoriteGenres: unique }
}

export const updateTopShows = async (tmdbIds: number[]): Promise<boolean> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false

  const { error } = await supabase
    .from("rerun_profiles")
    .update({ top_shows: tmdbIds.slice(0, 4) })
    .eq("id", user.id)

  return !error
}

export const updatePrivacySettings = async (settings: {
  isPrivate: boolean
  followsPrivate: boolean
}): Promise<
  | { ok: true; isPrivate: boolean; followsPrivate: boolean }
  | { ok: false; error: string }
> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: "Session expired. Please log in again." }
  }

  const { error } = await supabase
    .from("rerun_profiles")
    .update({
      is_private: settings.isPrivate,
      follows_private: settings.followsPrivate,
    })
    .eq("id", user.id)

  if (error) {
    return { ok: false, error: error.message || "Could not update privacy settings." }
  }

  return {
    ok: true,
    isPrivate: settings.isPrivate,
    followsPrivate: settings.followsPrivate,
  }
}

export const completeProfileSetup = async (data: {
  username?: string
  displayName: string
  favoriteGenres: Genre[]
  bio?: string
  avatarUrl?: string
}): Promise<{ ok: true; profile: UserProfile } | { ok: false; error: string }> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { ok: false, error: "Session expired. Please log in again." }
  }

  const displayNameError = validateDisplayName(data.displayName)
  if (displayNameError) {
    return { ok: false, error: displayNameError }
  }

  const bioError = validateBio(data.bio)
  if (bioError) {
    return { ok: false, error: bioError }
  }

  const { data: existing } = await supabase
    .from("rerun_profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle()

  const username =
    (data.username ? normalizeUsername(data.username) : null) ??
    existing?.username ??
    getUsernameFromUser(user)

  if (!username) {
    return { ok: false, error: "Choose a username." }
  }

  const usernameError = validateUsername(username)
  if (usernameError) {
    return { ok: false, error: usernameError }
  }

  const normalizedUsername = normalizeUsername(username)
  const displayName = data.displayName.trim()

  if (!existing?.username || existing.username !== normalizedUsername) {
    const availability = await isUsernameAvailable(normalizedUsername)
    if (!availability.ok) {
      return { ok: false, error: availability.error }
    }
    if (!availability.available && existing?.username !== normalizedUsername) {
      return { ok: false, error: "That username is already taken." }
    }
  }

  const { data: profileRow, error } = await supabase
    .from("rerun_profiles")
    .upsert({
      id: user.id,
      username: normalizedUsername,
      display_name: displayName,
      bio: data.bio?.trim() || null,
      favorite_genres: data.favoriteGenres,
      avatar_url: data.avatarUrl ?? null,
    })
    .select("*")
    .single()

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "That username is already taken." }
    }
    return { ok: false, error: error.message }
  }

  await supabase.auth.updateUser({
    data: { username: normalizedUsername },
  })

  return { ok: true, profile: mapProfileRow(profileRow, user.email ?? "") }
}

export type AuthBootstrap =
  | { status: "unauthenticated" }
  | { status: "profile-setup" }
  | { status: "authenticated"; profile: UserProfile }

export const bootstrapAuth = async (): Promise<AuthBootstrap> => {
  const supabase = createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    // Being offline is not the same as being signed out, so keep the session.
    if (error && !isNetworkFailure(error) && !isDeviceOffline()) {
      await supabase.auth.signOut({ scope: "local" })
    }
    return { status: "unauthenticated" }
  }

  const profile = await fetchUserProfile()
  if (!isProfileComplete(profile)) {
    return { status: "profile-setup" }
  }

  return { status: "authenticated", profile: profile! }
}
