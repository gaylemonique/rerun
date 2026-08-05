"use client"

import { useState } from "react"
import { logIn, signUp } from "@/lib/auth"
import { PASSWORD_MIN_LENGTH } from "@/lib/security/validation"
import type { AuthMode } from "@/lib/types"
import { AuthInput } from "./auth-input"

type AuthScreenProps = {
  initialMode?: AuthMode
  onBack: () => void
  onSuccess: (mode: AuthMode) => void | Promise<void>
}

export const AuthScreen = ({
  initialMode = "signup",
  onBack,
  onSuccess,
}: AuthScreenProps) => {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setError(null)
    setNotice(null)
    setLoading(true)

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.")
      setLoading(false)
      return
    }

    const result =
      mode === "signup"
        ? await signUp(email, password)
        : await logIn(email, password)

    setLoading(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    if (mode === "signup" && "needsEmailConfirmation" in result && result.needsEmailConfirmation) {
      setNotice("Check your email to confirm your account, then log in.")
      handleModeSwitch("login")
      return
    }

    await onSuccess(mode)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSubmit()
  }

  const handleModeSwitch = (next: AuthMode) => {
    setMode(next)
    setError(null)
    setNotice(null)
    setPassword("")
    setConfirmPassword("")
  }

  return (
    <div className="flex h-full min-h-0 flex-col animate-fade-in">
      <header className="header-blur flex items-center gap-3 border-b border-rule px-4 py-3">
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
        <h1 className="font-[family-name:var(--font-anton)] text-lg tracking-wide text-ink">
          {mode === "signup" ? "Create account" : "Welcome back"}
        </h1>
      </header>

      <div className="flex gap-1 border-b border-rule px-4 py-3" role="tablist">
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

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-6">
        <p className="animate-fade-in text-[13px] leading-relaxed text-muted">
          {mode === "signup"
            ? "Join Rerun and start building your TV diary."
            : "Log in to pick up where you left off."}
        </p>

        <div className="mt-6 flex flex-col gap-4">
          <AuthInput
            id="email"
            label="Email"
            type="email"
            value={email}
            placeholder="you@example.com"
            autoComplete="email"
            onChange={setEmail}
            onKeyDown={handleKeyDown}
          />
          <AuthInput
            id="password"
            label="Password"
            type="password"
            value={password}
            placeholder={mode === "signup" ? `At least ${PASSWORD_MIN_LENGTH} characters` : "Your password"}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            onChange={setPassword}
            onKeyDown={handleKeyDown}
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
                onChange={setConfirmPassword}
                onKeyDown={handleKeyDown}
              />
            </div>
          )}
        </div>

        {notice && (
          <p
            className="mt-4 animate-scale-in rounded-xl bg-olive/10 px-4 py-2.5 text-[13px] text-olive-deep"
            role="status"
          >
            {notice}
          </p>
        )}

        {error && (
          <p
            className="mt-4 animate-scale-in rounded-xl bg-card/80 px-4 py-2.5 text-[13px] text-rose-deep"
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="mt-auto pt-8">
          <button
            type="button"
            disabled={loading}
            onClick={handleSubmit}
            className="pressable w-full rounded-full bg-olive py-3.5 font-[family-name:var(--font-space-mono)] text-[12px] uppercase tracking-wider text-bg shadow-[0_4px_16px_rgba(101,105,55,0.25)] hover:bg-olive-deep disabled:opacity-50"
          >
            {loading ? "Please wait..." : mode === "signup" ? "Create account" : "Log in"}
          </button>
        </div>
      </div>
    </div>
  )
}
