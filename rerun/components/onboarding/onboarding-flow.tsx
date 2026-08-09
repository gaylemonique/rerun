"use client"

import { useCallback, useEffect, useState } from "react"
import {
  bootstrapAuth,
  fetchUserProfile,
  isProfileComplete,
  signOut,
} from "@/lib/auth"
import {
  clearAppRoute,
  DEFAULT_ONBOARDING_ROUTE,
  syncOnboardingRoute,
  type AppRouteState,
  type OnboardingRouteState,
} from "@/lib/app-route"
import type { AuthMode, OnboardingStep, UserProfile } from "@/lib/types"
import { RerunApp } from "../rerun-app"
import { AppShell } from "../app-shell"
import { AuthScreen } from "./auth-screen"
import { ProfileSetupScreen } from "./profile-setup-screen"
import { WelcomeScreen } from "./welcome-screen"

type OnboardingFlowProps = {
  initialAppRoute?: AppRouteState
  initialOnboardingRoute?: OnboardingRouteState
}

export const OnboardingFlow = ({
  initialAppRoute,
  initialOnboardingRoute = DEFAULT_ONBOARDING_ROUTE,
}: OnboardingFlowProps) => {
  const [ready, setReady] = useState(false)
  const [step, setStep] = useState<OnboardingStep>(initialOnboardingRoute.step)
  const [authMode, setAuthMode] = useState<AuthMode>(initialOnboardingRoute.mode)
  const [profile, setProfile] = useState<UserProfile | null>(null)

  useEffect(() => {
    const init = async () => {
      const auth = await bootstrapAuth()
      if (auth.status === "authenticated") {
        setProfile(auth.profile)
      } else if (auth.status === "profile-setup") {
        setStep("profile-setup")
      } else if (
        initialOnboardingRoute.step === "auth" ||
        initialOnboardingRoute.step === "welcome"
      ) {
        setStep(initialOnboardingRoute.step)
      } else {
        setStep("welcome")
      }
      setReady(true)
    }

    init()
  }, [initialOnboardingRoute.step])

  const isAuthenticated = isProfileComplete(profile)

  useEffect(() => {
    if (!ready || isAuthenticated) return
    syncOnboardingRoute({ step, mode: authMode })
  }, [ready, isAuthenticated, step, authMode])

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
      clearAppRoute()
      setProfile(existing)
      return
    }

    setStep("profile-setup")
  }, [])

  const handleProfileComplete = useCallback((completed: UserProfile) => {
    clearAppRoute()
    setProfile(completed)
  }, [])

  const handleBackToWelcome = useCallback(() => {
    setStep("welcome")
  }, [])

  const handleSignOut = useCallback(async () => {
    await signOut()
    clearAppRoute()
    setProfile(null)
    setStep("welcome")
  }, [])

  if (!ready) {
    return (
      <AppShell
        sidebar={
          <aside
            className="hidden h-full w-64 shrink-0 border-r border-rule bg-bg lg:flex"
            aria-hidden="true"
          />
        }
      >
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
    return (
      <RerunApp
        profile={profile}
        initialRoute={initialAppRoute}
        onSignOut={handleSignOut}
      />
    )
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
            onModeChange={setAuthMode}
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
