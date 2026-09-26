"use client"

import { useState } from "react"
import { logIn, signInWithGoogle, signUp } from "@/lib/auth"
import {
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
} from "@/lib/security/validation"
import type { AuthMode } from "@/lib/types"
import { AuthInput } from "./auth-input"

/** Keep only plain username characters while typing (no emails / spaces). */
const sanitizeUsernameField = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, USERNAME_MAX_LENGTH)

type AuthScreenProps = {
  initialMode?: AuthMode
  onBack: () => void
  onSuccess: (mode: AuthMode) => void | Promise<void>
  onModeChange?: (mode: AuthMode) => void
}

export const AuthScreen = ({
  initialMode = "signup",
  onBack,
  onSuccess,
  onModeChange,
}: AuthScreenProps) => {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [email, setEmail] = useState("")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const passwordsMismatch =
    mode === "signup" && confirmPassword.length > 0 && password !== confirmPassword

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    setError(null)
    setLoading(true)

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.")
      setLoading(false)
      return
    }

    const result =
      mode === "signup"
        ? await signUp(email, username, password)
        : await logIn(username, password)

    setLoading(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    await onSuccess(mode)
  }

  const handleGoogleContinue = async () => {
    setError(null)
    setGoogleLoading(true)
    const result = await signInWithGoogle()
    setGoogleLoading(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    await onSuccess("login")
  }

  const handleModeSwitch = (next: AuthMode) => {
    setMode(next)
    setError(null)
    setEmail("")
    setPassword("")
    setConfirmPassword("")
    onModeChange?.(next)
  }

  const busy = loading || googleLoading

  return (
    <div className="flex h-full min-h-0 flex-col animate-fade-in">
      <header className="header-blur flex items-center gap-3 border-b border-rule px-4 py-3 lg:px-8">
        <button
          type="button"
          aria-label="Go back"
          onClick={onBack}
          className="pressable flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-panel"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M15 18l-6-6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <h1 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink lg:text-xl">
          {mode === "signup" ? "Create account" : "Welcome back"}
        </h1>
      </header>

      <div className="scrollbar-hide flex min-h-0 flex-1 flex-col overflow-y-auto">
        <form
          noValidate
          onSubmit={handleSubmit}
          className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 py-6 lg:max-w-lg lg:px-8 lg:py-10"
        >
          <div className="flex gap-1 rounded-full bg-panel/40 p-1" role="tablist" aria-label="Account">
            {(["signup", "login"] as const).map((tab) => {
              const isActive = mode === tab
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleModeSwitch(tab)}
                  className={`pressable flex-1 rounded-full py-2.5 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider ${
                    isActive
                      ? "bg-card text-rose-deep shadow-sm"
                      : "text-muted hover:bg-panel/50"
                  }`}
                >
                  {tab === "signup" ? "Sign up" : "Log in"}
                </button>
              )
            })}
          </div>


          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleContinue}
            aria-label="Continue with Google"
            className="pressable mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-rule bg-bg py-3.5 text-[14px] font-medium text-ink hover:bg-panel/50 disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
              />
              <path
                fill="#34A853"
                d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
              />
              <path
                fill="#FBBC05"
                d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
              />
              <path
                fill="#EA4335"
                d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"
              />
            </svg>
            {googleLoading ? "Redirecting..." : "Continue with Google"}
          </button>

          <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <div className="h-px flex-1 bg-rule" />
            <span className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted">
              or
            </span>
            <div className="h-px flex-1 bg-rule" />
          </div>

          <div className="flex flex-col gap-4">
            {mode === "signup" && (
              <div className="animate-fade-in">
                <AuthInput
                  id="email"
                  name="email"
                  label="Email"
                  type="email"
                  value={email}
                  placeholder="you@example.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  onChange={setEmail}
                />
              </div>
            )}
            <AuthInput
              id="username"
              name="username"
              label="Username"
              type="text"
              value={username}
              placeholder="gabe.a"
              prefix="@"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={USERNAME_MAX_LENGTH}
              enterKeyHint="next"
              hint={
                mode === "signup"
                  ? "Letters, numbers, dots and underscores. This is how friends find you."
                  : "Use your username, not your email."
              }
              onChange={(value) => setUsername(sanitizeUsernameField(value))}
            />
            <AuthInput
              id="password"
              label="Password"
              type="password"
              value={password}
              placeholder={mode === "signup" ? `At least ${PASSWORD_MIN_LENGTH} characters` : "Your password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              enterKeyHint={mode === "signup" ? "next" : "go"}
              onChange={setPassword}
            />
            {mode === "signup" && (
              <div className="animate-fade-in">
                <AuthInput
                  id="confirm-password"
                  label="Confirm password"
                  type="password"
                  value={confirmPassword}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  enterKeyHint="go"
                  invalid={passwordsMismatch}
                  hint={passwordsMismatch ? "Passwords don't match yet." : undefined}
                  onChange={setConfirmPassword}
                />
              </div>
            )}
          </div>

          {error && (
            <p
              className="mt-4 animate-scale-in rounded-xl bg-card/80 px-4 py-2.5 text-[13px] text-rose-deep"
              role="alert"
            >
              {error}
            </p>
          )}

          <div className="mt-auto pt-8 lg:pt-10">
            <button
              type="submit"
              disabled={busy}
              className="pressable w-full rounded-full bg-olive py-3.5 font-[family-name:var(--font-space-mono)] text-[12px] uppercase tracking-wider text-cream shadow-[0_4px_16px_rgba(101,105,55,0.25)] hover:bg-olive-deep disabled:opacity-50"
            >
              {loading ? "Please wait..." : mode === "signup" ? "Create account" : "Log in"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
