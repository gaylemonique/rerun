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
  onChange: (value: string) => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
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
  onChange,
  onKeyDown,
}: AuthInputProps) => {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-wider text-muted"
      >
        {label}
      </label>
      <div
        className={`pressable flex w-full items-center rounded-xl border border-rule bg-bg focus-within:border-rose focus-within:shadow-[0_0_0_3px_rgba(206,143,158,0.15)] ${
          prefix ? "gap-0.5 pl-4" : ""
        }`}
      >
        {prefix ? (
          <span className="select-none text-[15px] text-muted" aria-hidden="true">
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          name={name ?? id}
          type={type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          spellCheck={spellCheck}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          className={`w-full bg-transparent py-3 text-[15px] text-ink placeholder:text-muted/60 outline-none ${
            prefix ? "pr-4 pl-0.5" : "px-4"
          }`}
        />
      </div>
    </div>
  )
}
