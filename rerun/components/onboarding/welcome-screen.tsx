"use client"

import Image from "next/image"
import type { CSSProperties } from "react"

type WelcomeScreenProps = {
  onGetStarted: () => void
  onLogIn: () => void
}

const features = [
  {
    title: "Log every episode",
    detail: "Track what you watch, season by season",
  },
  {
    title: "Rate & review",
    detail: "Share your take on the shows you love",
  },
  {
    title: "Discover new series",
    detail: "Browse the catalog and build your watchlist",
  },
] as const

// One timeline for the whole entrance, in ms. It is all CSS so the Android splash
// can replay it (MainActivity restarts finished animations as the splash leaves).
const WORDMARK = "RERUN"
const TYPE_START = 280
const TYPE_STEP = 105
const TYPE_END = TYPE_START + WORDMARK.length * TYPE_STEP
const HEADLINE_START = TYPE_END + 60
const HEADLINE_STEP = 90
const HEADLINE_LINES = ["Your TV", "diary starts", "here."]
const FEATURES_START = HEADLINE_START + HEADLINE_LINES.length * HEADLINE_STEP + 60
const FEATURES_STEP = 70
const ACTIONS_START = HEADLINE_START + 120

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties

const TypedWordmark = () => (
  <div
    className="flex items-center gap-2 font-[family-name:var(--font-anton)] text-[22px] tracking-wide text-ink"
    role="img"
    aria-label="Rerun"
  >
    <Image
      src="/logo.png"
      alt=""
      width={32}
      height={32}
      className="welcome-logo-pop shrink-0"
      style={delay(0)}
      aria-hidden="true"
      preload
    />
    <span className="flex items-center" aria-hidden="true">
      {WORDMARK.split("").map((letter, index) => (
        <span
          key={index}
          className="welcome-type-letter"
          style={delay(TYPE_START + index * TYPE_STEP)}
        >
          {letter}
        </span>
      ))}
      <span className="welcome-type-caret" style={delay(TYPE_START - 120)} />
    </span>
  </div>
)

export const WelcomeScreen = ({ onGetStarted, onLogIn }: WelcomeScreenProps) => {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden lg:flex-row">
      <div className="scrollbar-hide flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-6 pt-10 min-[480px]:pt-14 lg:px-12 lg:py-16 xl:px-20">
        <div className="shrink-0">
          <TypedWordmark />
        </div>

        {/* Headline and features read as one block, centred in the space left over. */}
        <div className="my-auto pt-8 lg:max-w-xl lg:pt-0">
          <h1 className="font-[family-name:var(--font-anton)] text-[clamp(30px,8.5vw,42px)] leading-[1.05] tracking-[-0.02em] text-ink lg:text-[clamp(42px,4.5vw,56px)]">
            {HEADLINE_LINES.map((line, index) => (
              <span key={line} className="welcome-line">
                <span
                  className={`welcome-line-inner ${index === HEADLINE_LINES.length - 1 ? "text-rose-deep" : ""}`}
                  style={delay(HEADLINE_START + index * HEADLINE_STEP)}
                >
                  {line}
                </span>
              </span>
            ))}
          </h1>

          <ul className="mt-8 lg:mt-12 lg:max-w-md">
            {features.map((feature, index) => (
              <li
                key={feature.title}
                className="welcome-feature border-t border-rule py-3.5 last:border-b"
                style={delay(FEATURES_START + index * FEATURES_STEP)}
              >
                <p className="text-[15px] font-medium text-ink">{feature.title}</p>
                <p className="mt-0.5 text-[13px] text-muted lg:text-[14px]">{feature.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div
        style={delay(ACTIONS_START)}
        className="welcome-actions safe-bottom shrink-0 border-t border-rule px-6 py-4 lg:flex lg:w-[min(100%,420px)] lg:shrink-0 lg:flex-col lg:justify-center lg:border-l lg:border-t-0 lg:bg-panel/20 lg:px-10 lg:py-16 [@media(min-height:740px)]:py-6 lg:[@media(min-height:740px)]:py-16"
      >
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
