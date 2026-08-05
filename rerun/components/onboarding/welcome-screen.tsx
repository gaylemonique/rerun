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
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-6 pb-8 pt-16">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-panel/60 animate-float-gentle"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-card/50 animate-float-gentle"
          style={{ animationDelay: "2s" }}
          aria-hidden="true"
        />

        <div className="relative animate-fade-in">
          <Logo size="md" />
          <h1 className="mt-10 font-[family-name:var(--font-anton)] text-[clamp(34px,10vw,42px)] leading-[1.05] tracking-wide text-ink">
            Your TV
            <br />
            diary starts
            <br />
            <span className="text-rose-deep">here.</span>
          </h1>
          <p className="mt-4 max-w-[280px] text-[15px] leading-relaxed text-muted">
            Rerun is Letterboxd for television — log episodes, rate shows, and
            discover your next binge.
          </p>
        </div>

        <div className="relative mt-8 flex flex-col gap-4">
          {features.map((feature) => (
            <div
              key={feature.title}
              className={`flex items-start gap-3 animate-slide-in-left ${feature.stagger}`}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-panel font-[family-name:var(--font-space-mono)] text-sm text-rose-deep shadow-sm"
                aria-hidden="true"
              >
                {feature.icon}
              </span>
              <div>
                <p className="text-sm font-medium text-ink">{feature.title}</p>
                <p className="text-[13px] text-muted">{feature.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="animate-slide-up border-t border-rule px-6 py-6">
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
          className="pressable mt-3 w-full rounded-full py-2.5 text-center text-[13px] text-muted hover:text-ink"
        >
          Already have an account?{" "}
          <span className="font-medium text-rose-deep">Log in</span>
        </button>
      </div>
    </div>
  )
}
