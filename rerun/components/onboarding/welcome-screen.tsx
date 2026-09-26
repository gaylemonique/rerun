"use client"

import { Logo } from "../ui"

type WelcomeScreenProps = {
  onGetStarted: () => void
  onLogIn: () => void
}

const features = [
  {
    title: "Log every episode",
    detail: "Track what you watch, season by season",
    stagger: "stagger-1",
  },
  {
    title: "Rate & review",
    detail: "Share your take on the shows you love",
    stagger: "stagger-2",
  },
  {
    title: "Discover new series",
    detail: "Browse the catalog and build your watchlist",
    stagger: "stagger-3",
  },
] as const

export const WelcomeScreen = ({ onGetStarted, onLogIn }: WelcomeScreenProps) => {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden lg:flex-row">
      <div className="scrollbar-hide flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-6 pt-10 min-[480px]:pt-14 lg:px-12 lg:py-16 xl:px-20">
        <div className="shrink-0 animate-fade-in">
          <Logo size="md" />
        </div>

        {/* Headline and features read as one block, centred in the space left over. */}
        <div className="my-auto pt-8 lg:max-w-xl lg:pt-0">
          <h1 className="animate-fade-in text-balance font-[family-name:var(--font-anton)] text-[clamp(30px,8.5vw,42px)] leading-[1.05] tracking-[-0.02em] text-ink lg:text-[clamp(42px,4.5vw,56px)]">
            Your TV
            <br />
            diary starts
            <br />
            <span className="text-rose-deep">here.</span>
          </h1>

          <ul className="mt-8 border-b border-rule lg:mt-12 lg:max-w-md">
            {features.map((feature) => (
              <li
                key={feature.title}
                className={`border-t border-rule py-3.5 animate-slide-in-left ${feature.stagger}`}
              >
                <p className="text-[15px] font-medium text-ink">{feature.title}</p>
                <p className="mt-0.5 text-[13px] text-muted lg:text-[14px]">{feature.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="safe-bottom shrink-0 animate-slide-up border-t border-rule px-6 py-4 lg:flex lg:w-[min(100%,420px)] lg:shrink-0 lg:flex-col lg:justify-center lg:border-l lg:border-t-0 lg:bg-panel/20 lg:px-10 lg:py-16 [@media(min-height:740px)]:py-6 lg:[@media(min-height:740px)]:py-16">
        <div className="hidden lg:mb-8 lg:block">
          <p className="font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-muted">
            Start your diary
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-ink">
            Create an account to log episodes, rate shows, and follow friends.
          </p>
        </div>
        <button
          type="button"
          onClick={onGetStarted}
          className="pressable w-full rounded-full bg-ink py-3.5 font-[family-name:var(--font-space-mono)] text-[12px] uppercase tracking-wider text-bg shadow-[0_4px_16px_rgba(59,44,48,0.25)] hover:bg-ink/90"
        >
          Get started
        </button>
        <button
          type="button"
          onClick={onLogIn}
          className="pressable mt-2 w-full rounded-full py-3 text-center text-[13px] text-muted hover:text-ink lg:mt-3 [@media(min-height:740px)]:mt-3"
        >
          Already have an account?{" "}
          <span className="font-medium text-rose-deep">Log in</span>
        </button>
      </div>
    </div>
  )
}
