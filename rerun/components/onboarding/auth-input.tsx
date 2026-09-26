"use client"

import { useState } from "react"

type AuthInputProps = {
  id: string
  label: string
  type?: string
  name?: string
  value: string
  placeholder?: string
  autoComplete?: string
  maxLength?: number
  /** Visual handle prefix (e.g. "@") — not submitted as part of the value. */
  prefix?: string
  spellCheck?: boolean
  autoCapitalize?: "none" | "sentences" | "words" | "characters"
  autoCorrect?: "on" | "off"
  enterKeyHint?: "next" | "go" | "done"
  /** Short line under the field. Shown in rose-deep with an icon when `invalid`. */
  hint?: string
  invalid?: boolean
  onChange: (value: string) => void
}

export const AuthInput = ({
  id,
  label,
  type = "text",
  name,
  value,
  placeholder,
  autoComplete,
  maxLength,
  prefix,
  spellCheck,
  autoCapitalize,
  autoCorrect,
  enterKeyHint,
  hint,
  invalid = false,
  onChange,
}: AuthInputProps) => {
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === "password"
  const hintId = hint ? `${id}-hint` : undefined

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted"
      >
        {label}
      </label>
      <div
        className={`flex w-full items-center rounded-xl border bg-bg focus-within:border-rose focus-within:shadow-[0_0_0_3px_rgba(206,143,158,0.15)] ${
          invalid ? "border-rose-deep" : "border-rule"
        } ${prefix ? "gap-0.5 pl-4" : ""}`}
      >
        {prefix ? (
          <span className="select-none text-[15px] text-muted" aria-hidden="true">
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          name={name ?? id}
          type={isPassword && revealed ? "text" : type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          spellCheck={spellCheck}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          enterKeyHint={enterKeyHint}
          aria-invalid={invalid || undefined}
          aria-describedby={hintId}
          onChange={(e) => onChange(e.target.value)}
          className={`min-w-0 flex-1 bg-transparent py-3 text-[15px] text-ink placeholder:text-muted/60 outline-none ${
            prefix ? "pl-0.5" : "pl-4"
          } ${isPassword ? "pr-1" : "pr-4"}`}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-pressed={revealed}
            aria-controls={id}
            className="shrink-0 rounded-full px-4 py-3 font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted hover:text-ink"
          >
            {revealed ? "Hide" : "Show"}
          </button>
        ) : null}
      </div>
      {hint ? (
        <p
          id={hintId}
          className={`mt-1.5 flex items-center gap-1.5 text-[12px] ${
            invalid ? "text-rose-deep" : "text-muted"
          }`}
        >
          {invalid ? (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
              <circle cx="6" cy="6" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M6 3.25v3.5M6 8.5v.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          ) : null}
          {hint}
        </p>
      ) : null}
    </div>
  )
}
