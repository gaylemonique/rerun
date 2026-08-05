import type { Genre, UserProfile } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"

type RerunProfileRow = Database["public"]["Tables"]["rerun_profiles"]["Row"]

const mapProfileRow = (row: RerunProfileRow): UserProfile => ({
  id: row.id,
  email: row.email,
  username: row.username ?? "",
  displayName: row.display_name ?? "",
  favoriteGenres: (row.favorite_genres ?? []) as Genre[],
  bio: row.bio ?? undefined,
  memberSince: new Date(row.created_at).getFullYear().toString(),
  avatarUrl: row.avatar_url ?? undefined,
})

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
  return mapProfileRow(data)
}

export const signUp = async (
  email: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> => {
  const normalized = email.trim().toLowerCase()
  if (!normalized || !password) {
    return { ok: false, error: "Email and password are required." }
  }
  if (password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." }
  }

  const supabase = createClient()
  const { data, error } = await supabase.auth.signUp({
    email: normalized,
    password,
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  if (data.session) {
    return { ok: true }
  }

  const { error: loginError } = await supabase.auth.signInWithPassword({
    email: normalized,
    password,
  })

  if (loginError) {
    return { ok: false, error: loginError.message }
  }

  return { ok: true }
}

export const logIn = async (
  email: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> => {
  const normalized = email.trim().toLowerCase()
  const supabase = createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: normalized,
    password,
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  const profile = await fetchUserProfile()
  if (!isProfileComplete(profile)) {
    await signOut()
    return { ok: false, error: "No account found. Please sign up to create one." }
  }

  return { ok: true }
}

export const signOut = async () => {
  const supabase = createClient()
  // Local scope clears this browser's session. Global logout fails with 403
  // when the auth user was deleted server-side (e.g. clear-accounts script).
  await supabase.auth.signOut({ scope: "local" })
}

export const completeProfileSetup = async (data: {
  username: string
  displayName: string
  favoriteGenres: Genre[]
  bio?: string
  avatarUrl?: string
}): Promise<{ ok: true; profile: UserProfile } | { ok: false; error: string }> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user?.email) {
    return { ok: false, error: "Session expired. Please log in again." }
  }

  const username = data.username.trim().toLowerCase()
  const displayName = data.displayName.trim()

  const { data: profileRow, error } = await supabase
    .from("rerun_profiles")
    .upsert({
      id: user.id,
      email: user.email,
      username,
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

  return { ok: true, profile: mapProfileRow(profileRow) }
}

export type AuthBootstrap =
  | { status: "unauthenticated" }
  | { status: "profile-setup" }
  | { status: "authenticated"; profile: UserProfile }

export const bootstrapAuth = async (): Promise<AuthBootstrap> => {
  const supabase = createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    if (error) {
      await supabase.auth.signOut({ scope: "local" })
    }
    return { status: "unauthenticated" }
  }

  const profile = await fetchUserProfile()
  if (!isProfileComplete(profile)) {
    return { status: "profile-setup" }
  }

  return { status: "authenticated", profile }
}
