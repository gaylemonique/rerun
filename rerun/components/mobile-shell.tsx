type MobileShellProps = {
  children: React.ReactNode
}

export const MobileShell = ({ children }: MobileShellProps) => {
  return (
    <div className="relative mx-auto flex h-full max-h-full min-h-0 w-full max-w-[min(100%,430px)] flex-col overflow-hidden bg-bg shadow-[0_24px_80px_rgba(0,0,0,0.35)] transition-shadow duration-500 sm:h-[min(844px,calc(100dvh-4rem))] sm:max-h-[min(844px,calc(100dvh-4rem))] sm:rounded-[2.5rem] sm:border-[8px] sm:border-chrome md:mx-0 md:h-full md:max-h-full md:max-w-none md:flex-1 md:rounded-none md:border-0 md:shadow-none">
      <div
        className="pointer-events-none absolute left-1/2 top-0 z-30 hidden h-7 w-[120px] -translate-x-1/2 rounded-b-2xl bg-chrome sm:block md:hidden"
        aria-hidden="true"
      />
      {children}
    </div>
  )
}
