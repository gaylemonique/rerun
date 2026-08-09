"use client"

import { Logo } from "../ui"

type WelcomeScreenProps = {
  onGetStarted: () => void
  onLogIn: () => void
}

const features = [
  {
    icon: "▶",
    title: "Log every episode",
    detail: "Track what you watch, season by season",
    stagger: "stagger-1",
  },
  {
    icon: "★",
    title: "Rate & review",
    detail: "Share your take on the shows you love",
    stagger: "stagger-2",
  },
  {
    icon: "◎",
    title: "Discover new series",
    detail: "Browse the catalog and build your watchlist",
    stagger: "stagger-3",
  },
] as const

export const WelcomeScreen = ({ onGetStarted, onLogIn }: WelcomeScreenProps) => {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden px-6 pb-4 pt-10 min-[480px]:pt-14 [@media(min-height:740px)]:pb-8 [@media(min-height:740px)]:pt-16">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-panel/60 animate-float-gentle"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-card/50 animate-float-gentle"
          style={{ animationDelay: "2s" }}
          aria-hidden="true"
        />

        <div className="relative shrink-0 animate-fade-in">
          <Logo size="md" />
          <h1 className="mt-6 text-balance font-[family-name:var(--font-anton)] text-[clamp(30px,8.5vw,42px)] leading-[1.05] tracking-[-0.02em] text-ink [@media(min-height:740px)]:mt-10">
            Your TV
            <br />
            diary starts
            <br />
            <span className="text-rose-deep">here.</span>
          </h1>
          <p className="mt-3 max-w-[280px] text-[14px] leading-relaxed text-muted [@media(min-height:740px)]:mt-4 [@media(min-height:740px)]:text-[15px]">
            Rerun is Letterboxd for television — log episodes, rate shows, and
            discover your next binge.
          </p>
        </div>

        <div className="relative mt-5 flex shrink-0 flex-col gap-3 [@media(min-height:740px)]:mt-8 [@media(min-height:740px)]:gap-4">
          {features.map((feature) => (
            <div
              key={feature.title}
              className={`flex items-start gap-3 animate-slide-in-left ${feature.stagger}`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-panel font-[family-name:var(--font-space-mono)] text-sm text-rose-deep shadow-sm [@media(min-height:740px)]:h-9 [@media(min-height:740px)]:w-9"
                aria-hidden="true"
              >
                {feature.icon}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{feature.title}</p>
                <p className="text-[13px] text-muted">{feature.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="safe-bottom shrink-0 animate-slide-up border-t border-rule px-6 py-4 [@media(min-height:740px)]:py-6">
        <button
          type="button"
          onClick={onGetStarted}
          aria-label="Get started"
          className="pressable w-full rounded-full bg-ink py-3.5 font-[family-name:var(--font-space-mono)] text-[12px] uppercase tracking-wider text-bg shadow-[0_4px_16px_rgba(59,44,48,0.25)] hover:bg-ink/90"
        >
          Get started
        </button>
        <button
          type="button"
          onClick={onLogIn}
          aria-label="Log in to existing account"
          className="pressable mt-2 w-full rounded-full py-2.5 text-center text-[13px] text-muted hover:text-ink [@media(min-height:740px)]:mt-3"
        >
          Already have an account?{" "}
          <span className="font-medium text-rose-deep">Log in</span>
        </button>
      </div>
    </div>
  )
}
