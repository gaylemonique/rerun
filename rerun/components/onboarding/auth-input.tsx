type AuthInputProps = {
  id: string
  label: string
  type?: string
  value: string
  placeholder?: string
  autoComplete?: string
  maxLength?: number
  onChange: (value: string) => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
}

export const AuthInput = ({
  id,
  label,
  type = "text",
  value,
  placeholder,
  autoComplete,
  maxLength,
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
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        className="pressable w-full rounded-xl border border-rule bg-bg px-4 py-3 text-[15px] text-ink placeholder:text-muted/60 outline-none focus:border-rose focus:shadow-[0_0_0_3px_rgba(206,143,158,0.15)]"
      />
    </div>
  )
}
