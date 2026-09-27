import type { AuthMode, OnboardingStep, TabId } from "@/lib/types"

export type AppOverlay = "settings" | "notifications"

export type AppRouteState = {
  tab: TabId
  showId: number | null
  overlay: AppOverlay | null
  userId: string | null
  follows: "followers" | "following" | null
}

export type OnboardingRouteState = {
  step: OnboardingStep
  mode: AuthMode
}

export const DEFAULT_APP_ROUTE: AppRouteState = {
  tab: "discover",
  showId: null,
  overlay: null,
  userId: null,
  follows: null,
}

export const DEFAULT_ONBOARDING_ROUTE: OnboardingRouteState = {
  step: "welcome",
  mode: "signup",
}

const TAB_IDS: readonly TabId[] = [
  "discover",
  "library",
  "activity",
  "people",
  "profile",
]
const OVERLAYS: readonly AppOverlay[] = ["settings", "notifications"]
const FOLLOW_TYPES = ["followers", "following"] as const
const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  "welcome",
  "auth",
  "profile-setup",
]
const AUTH_MODES: readonly AuthMode[] = ["login", "signup"]

const firstParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

const isTabId = (value: string | undefined): value is TabId =>
  Boolean(value && TAB_IDS.includes(value as TabId))

const isOverlay = (value: string | undefined): value is AppOverlay =>
  Boolean(value && OVERLAYS.includes(value as AppOverlay))

const isFollowType = (
  value: string | undefined
): value is "followers" | "following" =>
  Boolean(value && FOLLOW_TYPES.includes(value as "followers" | "following"))

const isOnboardingStep = (value: string | undefined): value is OnboardingStep =>
  Boolean(value && ONBOARDING_STEPS.includes(value as OnboardingStep))

const isAuthMode = (value: string | undefined): value is AuthMode =>
  Boolean(value && AUTH_MODES.includes(value as AuthMode))

export const parseAppRoute = (
  params: Record<string, string | string[] | undefined> | URLSearchParams
): AppRouteState => {
  const get = (key: string) => {
    if (params instanceof URLSearchParams) return params.get(key) ?? undefined
    return firstParam(params[key])
  }

  const tabParam = get("tab")
  const showParam = get("show")
  const overlayParam = get("overlay")
  const userParam = get("user")
  const followsParam = get("follows")

  const showId = showParam ? Number.parseInt(showParam, 10) : NaN

  // Back-compat: older links used ?overlay=find-people
  const legacyFindPeople = overlayParam === "find-people"

  return {
    tab: legacyFindPeople
      ? "people"
      : isTabId(tabParam)
        ? tabParam
        : DEFAULT_APP_ROUTE.tab,
    showId: Number.isFinite(showId) && showId > 0 ? showId : null,
    overlay: isOverlay(overlayParam) ? overlayParam : null,
    userId: userParam?.trim() ? userParam.trim() : null,
    follows: isFollowType(followsParam) ? followsParam : null,
  }
}

export const parseOnboardingRoute = (
  params: Record<string, string | string[] | undefined> | URLSearchParams
): OnboardingRouteState => {
  const get = (key: string) => {
    if (params instanceof URLSearchParams) return params.get(key) ?? undefined
    return firstParam(params[key])
  }

  const stepParam = get("step")
  const modeParam = get("mode")

  return {
    step: isOnboardingStep(stepParam) ? stepParam : DEFAULT_ONBOARDING_ROUTE.step,
    mode: isAuthMode(modeParam) ? modeParam : DEFAULT_ONBOARDING_ROUTE.mode,
  }
}

export const buildAppSearchParams = (state: AppRouteState) => {
  const params = new URLSearchParams()

  if (state.tab !== "discover" || state.showId || state.overlay || state.userId || state.follows) {
    params.set("tab", state.tab)
  }

  if (state.overlay) {
    params.set("overlay", state.overlay)
  } else if (state.follows) {
    params.set("follows", state.follows)
    if (state.userId) params.set("user", state.userId)
  } else if (state.userId) {
    params.set("user", state.userId)
  } else if (state.showId) {
    params.set("show", String(state.showId))
  }

  return params
}

export const buildOnboardingSearchParams = (state: OnboardingRouteState) => {
  const params = new URLSearchParams()

  if (state.step !== "welcome") {
    params.set("step", state.step)
  }

  if (state.step === "auth" && state.mode !== "signup") {
    params.set("mode", state.mode)
  }

  return params
}

const writeUrl = (params: URLSearchParams) => {
  if (typeof window === "undefined") return

  const query = params.toString()
  const nextUrl = query ? `/?${query}` : "/"
  const currentUrl = `${window.location.pathname}${window.location.search}`

  if (currentUrl === nextUrl) return
  window.history.replaceState(window.history.state, "", nextUrl)
}

export const syncAppRoute = (state: AppRouteState) => {
  writeUrl(buildAppSearchParams(state))
}

export const syncOnboardingRoute = (state: OnboardingRouteState) => {
  writeUrl(buildOnboardingSearchParams(state))
}

export const clearAppRoute = () => {
  writeUrl(new URLSearchParams())
}
