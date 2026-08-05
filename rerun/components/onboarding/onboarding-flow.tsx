"use client"

import { useCallback, useEffect, useState } from "react"
import {
  bootstrapAuth,
  fetchUserProfile,
  isProfileComplete,
  signOut,
} from "@/lib/auth"
import type { AuthMode, OnboardingStep, UserProfile } from "@/lib/types"
import { RerunApp } from "../rerun-app"
import { AppShell } from "../app-shell"
import { AuthScreen } from "./auth-screen"
import { ProfileSetupScreen } from "./profile-setup-screen"
import { WelcomeScreen } from "./welcome-screen"

export const OnboardingFlow = () => {
  const [ready, setReady] = useState(false)
  const [step, setStep] = useState<OnboardingStep>("welcome")
  const [authMode, setAuthMode] = useState<AuthMode>("signup")
  const [profile, setProfile] = useState<UserProfile | null>(null)

  useEffect(() => {
    const init = async () => {
      const auth = await bootstrapAuth()
      if (auth.status === "authenticated") {
        setProfile(auth.profile)
      } else if (auth.status === "profile-setup") {
        setStep("profile-setup")
      } else {
        setStep("welcome")
      }
      setReady(true)
    }

    init()
  }, [])

  const isAuthenticated = isProfileComplete(profile)

  const handleGetStarted = useCallback(() => {
    setAuthMode("signup")
    setStep("auth")
  }, [])

  const handleLogIn = useCallback(() => {
    setAuthMode("login")
    setStep("auth")
  }, [])

  const handleAuthSuccess = useCallback(async (mode: AuthMode) => {
    if (mode === "signup") {
      setStep("profile-setup")
      return
    }

    const existing = await fetchUserProfile()
    if (isProfileComplete(existing)) {
      setProfile(existing)
      return
    }

    setStep("profile-setup")
  }, [])

  const handleProfileComplete = useCallback((completed: UserProfile) => {
    setProfile(completed)
  }, [])

  const handleBackToWelcome = useCallback(() => {
    setStep("welcome")
  }, [])

  const handleSignOut = useCallback(async () => {
    await signOut()
    setProfile(null)
    setStep("welcome")
  }, [])

  if (!ready) {
    return (
      <AppShell variant="auth">
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <div className="h-8 w-8 animate-pulse-soft rounded-full bg-rose" aria-hidden="true" />
          <p className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-widest text-muted">
            Loading
          </p>
        </div>
      </AppShell>
    )
  }

  if (isAuthenticated && profile) {
    return <RerunApp profile={profile} onSignOut={handleSignOut} />
  }

  return (
    <AppShell variant="auth">
      {step === "welcome" && (
        <div key="welcome" className="flex h-full min-h-0 flex-col animate-fade-in">
          <WelcomeScreen onGetStarted={handleGetStarted} onLogIn={handleLogIn} />
        </div>
      )}
      {step === "auth" && (
        <div key="auth" className="flex h-full min-h-0 flex-col">
          <AuthScreen
            initialMode={authMode}
            onBack={handleBackToWelcome}
            onSuccess={handleAuthSuccess}
          />
        </div>
      )}
      {step === "profile-setup" && (
        <div key="profile-setup" className="flex h-full min-h-0 flex-col">
          <ProfileSetupScreen onComplete={handleProfileComplete} />
        </div>
      )}
    </AppShell>
  )
}
