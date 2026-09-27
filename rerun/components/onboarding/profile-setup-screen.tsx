"use client"

import { useEffect, useState } from "react"
import {
  completeProfileSetup,
  fetchUserProfile,
  getClaimedUsername,
  suggestUsernameFromAuthEmail,
} from "@/lib/auth"
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  USERNAME_MAX_LENGTH,
  validateBio,
  validateDisplayName,
  validateUsername,
} from "@/lib/security/validation"
import { createClient } from "@/lib/supabase/client"
import type { Genre, UserProfile } from "@/lib/types"
import { AvatarPicker } from "../avatar-picker"
import { GenrePicker } from "../genre-picker"
import { AuthInput } from "./auth-input"

/** Keep only plain username characters while typing (no emails / spaces). */
const sanitizeUsernameField = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, USERNAME_MAX_LENGTH)

type ProfileSetupScreenProps = {
  onComplete: (profile: UserProfile) => void
}

export const ProfileSetupScreen = ({ onComplete }: ProfileSetupScreenProps) => {
  const [step, setStep] = useState<1 | 2>(1)
  const [username, setUsername] = useState("")
  const [usernameLocked, setUsernameLocked] = useState(false)
  const [displayName, setDisplayName] = useState("")
  const [bio, setBio] = useState("")
  const [favoriteGenres, setFavoriteGenres] = useState<Genre[]>([])
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>()
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const load = async () => {
      const existing = await fetchUserProfile()
      const claimedUsername = existing?.username || (await getClaimedUsername()) || ""
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      const meta = user?.user_metadata ?? {}

      // Google signups get a username generated for them; only lock one the user chose.
      if (claimedUsername && typeof meta.username === "string" && meta.username) {
        setUsername(claimedUsername)
        setUsernameLocked(true)
      } else if (claimedUsername) {
        setUsername(claimedUsername)
        setUsernameLocked(false)
      } else {
        setUsername(suggestUsernameFromAuthEmail(user?.email))
        setUsernameLocked(false)
      }

      if (existing?.displayName) {
        setDisplayName(existing.displayName)
      } else {
        const googleName =
          (typeof meta.full_name === "string" && meta.full_name) ||
          (typeof meta.name === "string" && meta.name) ||
          ""
        setDisplayName(googleName)
      }

      if (existing?.bio) {
        setBio(existing.bio)
      }

      if (existing?.avatarUrl) {
        setAvatarUrl(existing.avatarUrl)
      } else {
        const googleAvatar =
          (typeof meta.avatar_url === "string" && meta.avatar_url) ||
          (typeof meta.picture === "string" && meta.picture) ||
          undefined
        if (googleAvatar) setAvatarUrl(googleAvatar)
      }

      setReady(true)
    }

    load()
  }, [])

  const handleNext = () => {
    setError(null)

    if (!usernameLocked) {
      const usernameError = validateUsername(username)
      if (usernameError) {
        setError(usernameError)
        return
      }
    } else if (!username) {
      setError("Username missing. Please sign up again.")
      return
    }

    const displayNameError = validateDisplayName(displayName)
    if (displayNameError) {
      setError(displayNameError)
      return
    }

    const bioError = validateBio(bio)
    if (bioError) {
      setError(bioError)
      return
    }

    setStep(2)
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (step === 1) handleNext()
    else if (!loading) handleComplete()
  }

  const handleComplete = async () => {
    setError(null)

    if (favoriteGenres.length === 0) {
      setError("Pick at least one favorite genre.")
      return
    }

    setLoading(true)
    const result = await completeProfileSetup({
      username: usernameLocked ? undefined : username.trim().toLowerCase(),
      displayName: displayName.trim(),
      favoriteGenres,
      bio,
      avatarUrl,
    })
    setLoading(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    onComplete(result.profile)
  }

  if (!ready) {
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center gap-3 animate-fade-in">
        <div className="h-8 w-8 animate-pulse-soft rounded-full bg-rose" aria-hidden="true" />
        <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-widest text-muted">
          Loading
        </p>
      </div>
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex h-full min-h-0 flex-col animate-fade-in">
      <header className="header-blur border-b border-rule px-6 py-5 lg:px-8">
        <div className="mx-auto w-full max-w-md lg:max-w-lg">
          <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-widest text-muted">
            Step {step} of 2
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-anton)] text-[clamp(24px,6vw,28px)] leading-tight tracking-wide text-ink lg:text-[32px]">
            {step === 1 ? "Set up your profile" : "What do you watch?"}
          </h1>
          <p className="mt-2 text-[13px] text-muted lg:text-[14px]">
            {step === 1
              ? "This is how you'll appear on Rerun."
              : "Pick the genres you watch most. They'll show on your profile."}
          </p>

          <div className="mt-4 flex gap-2" aria-hidden="true">
            <div
              className={`h-1 flex-1 rounded-full transition-all duration-500 ${
                step >= 1 ? "bg-rose-deep" : "bg-rule"
              }`}
            />
            <div
              className={`h-1 flex-1 rounded-full transition-all duration-500 ${
                step >= 2 ? "bg-rose-deep" : "bg-rule"
              }`}
            />
          </div>
        </div>
      </header>

      <div className="scrollbar-hide flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 py-6 lg:max-w-lg lg:px-8 lg:py-10">
          {step === 1 ? (
            <div className="animate-slide-in-right">
              <div className="flex justify-center pb-6">
                <AvatarPicker
                  profile={{
                    id: "setup",
                    email: "",
                    username,
                    displayName: displayName.trim() || "?",
                    favoriteGenres: [],
                    createdAt: new Date().toISOString(),
                    avatarUrl,
                    isPrivate: false,
                    followsPrivate: false,
                  }}
                  size="lg"
                  editable
                  persistProfile={false}
                  onAvatarChange={(url) => {
                    setAvatarUrl(url)
                    setAvatarError(null)
                  }}
                  onError={setAvatarError}
                />
              </div>

              {avatarError && (
                <p className="mb-4 text-center text-[13px] text-rose-deep" role="alert">
                  {avatarError}
                </p>
              )}

              <div className="flex flex-col gap-4">
                {usernameLocked ? (
                  <div>
                    <p className="mb-1.5 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
                      Username
                    </p>
                    <p
                      className="rounded-xl border border-rule bg-panel/40 px-4 py-3 text-[15px] text-ink"
                      aria-label={`Username ${username}`}
                    >
                      @{username || "…"}
                    </p>
                  </div>
                ) : (
                  <AuthInput
                    id="username"
                    name="username"
                    label="Username"
                    value={username}
                    placeholder="gabe.a"
                    prefix="@"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={USERNAME_MAX_LENGTH}
                    enterKeyHint="next"
                    hint="Letters, numbers, dots and underscores."
                    onChange={(value) => setUsername(sanitizeUsernameField(value))}
                  />
                )}
                <AuthInput
                  id="display-name"
                  label="Display name"
                  value={displayName}
                  placeholder="Gabe Alvarez"
                  autoComplete="name"
                  maxLength={DISPLAY_NAME_MAX_LENGTH}
                  enterKeyHint="next"
                  onChange={setDisplayName}
                />
                <div>
                  <label
                    htmlFor="bio"
                    className="mb-1.5 block font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted"
                  >
                    Bio <span className="normal-case tracking-normal">(optional)</span>
                  </label>
                  <textarea
                    id="bio"
                    value={bio}
                    placeholder="What are you watching lately?"
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={BIO_MAX_LENGTH}
                    rows={3}
                    aria-describedby="bio-count"
                    className="w-full resize-none rounded-xl border border-rule bg-bg px-4 py-3 text-[15px] text-ink placeholder:text-muted/60 outline-none focus:border-rose focus:shadow-[0_0_0_3px_rgba(206,143,158,0.15)]"
                  />
                  <p
                    id="bio-count"
                    className="mt-1.5 text-right font-[family-name:var(--font-space-mono)] text-[10px] text-muted"
                  >
                    {bio.length}/{BIO_MAX_LENGTH}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="animate-slide-in-right">
              <GenrePicker selected={favoriteGenres} onChange={setFavoriteGenres} />
              <p className="mt-4 text-[13px] text-muted" aria-live="polite">
                {favoriteGenres.length === 0
                  ? "Pick at least one. You can change these on your profile later."
                  : `${favoriteGenres.length} picked. You can change these on your profile later.`}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="safe-bottom border-t border-rule px-6 py-5 lg:px-8">
        <div className="mx-auto w-full max-w-md lg:max-w-lg">
          {/* Sits by the button so it's visible no matter how far the form is scrolled. */}
          {error && (
            <p
              className="mb-3 animate-scale-in rounded-xl bg-card/80 px-4 py-2.5 text-[13px] text-rose-deep"
              role="alert"
            >
              {error}
            </p>
          )}
          {step === 1 ? (
            <button
              type="submit"
              className="pressable w-full rounded-full bg-ink py-3.5 font-[family-name:var(--font-space-mono)] text-[12px] uppercase tracking-wider text-bg shadow-[0_4px_16px_rgba(59,44,48,0.2)] hover:bg-ink/90"
            >
              Continue
            </button>
          ) : (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  setStep(1)
                }}
                className="pressable flex-1 rounded-full border border-rule py-3.5 font-[family-name:var(--font-space-mono)] text-[12px] uppercase tracking-wider text-muted hover:border-rose/30 hover:bg-panel/40"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="pressable flex-[2] rounded-full bg-olive py-3.5 font-[family-name:var(--font-space-mono)] text-[12px] uppercase tracking-wider text-cream shadow-[0_4px_16px_rgba(101,105,55,0.25)] hover:bg-olive-deep disabled:opacity-50"
              >
                {loading ? "Saving..." : "Start watching"}
              </button>
            </div>
          )}
        </div>
      </div>
    </form>
  )
}
