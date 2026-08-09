type AppShellProps = {
  children: React.ReactNode
  sidebar?: React.ReactNode
  variant?: "app" | "auth"
}

const phoneFrameClass =
  "max-w-[min(100%,430px)] shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:h-[min(844px,calc(100dvh-4rem))] sm:max-h-[min(844px,calc(100dvh-4rem))] sm:rounded-[2.5rem] sm:border-[8px] sm:border-chrome md:mx-0 md:h-full md:max-h-full md:max-w-none md:flex-1 md:rounded-none md:border-0 md:shadow-none"

export const AppShell = ({ children, sidebar, variant = "app" }: AppShellProps) => {
  const isAuth = variant === "auth"

  return (
    <div className="flex h-full min-h-0 w-full max-h-full lg:flex-row">
      {sidebar}

      <div
        className={`relative mx-auto flex h-full min-h-0 w-full max-h-full flex-col overflow-hidden bg-bg transition-shadow duration-500 ${phoneFrameClass}`}
      >
        {!isAuth && (
          <div
            className="pointer-events-none absolute left-1/2 top-0 z-30 hidden h-7 w-[120px] -translate-x-1/2 rounded-b-2xl bg-chrome sm:block md:hidden"
            aria-hidden="true"
          />
        )}
        {children}
      </div>
    </div>
  )
}
