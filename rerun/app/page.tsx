import { OnboardingFlow } from "@/components/onboarding/onboarding-flow"
import { parseAppRoute, parseOnboardingRoute } from "@/lib/app-route"

type HomeProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams

  return (
    <div className="flex h-full min-h-0 w-full max-h-full flex-1 justify-center">
      <OnboardingFlow
        initialAppRoute={parseAppRoute(params)}
        initialOnboardingRoute={parseOnboardingRoute(params)}
      />
    </div>
  )
}
