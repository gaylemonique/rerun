type AppShellProps = {
  children: React.ReactNode
  sidebar?: React.ReactNode
  variant?: "app" | "auth"
}

export const AppShell = ({ children, sidebar, variant = "app" }: AppShellProps) => {
  const isAuth = variant === "auth"

  return (
    <div className="flex h-full min-h-0 w-full max-h-full lg:flex-row">
      {sidebar}

      <div
        className={`relative mx-auto flex h-full min-h-0 w-full max-h-full flex-col overflow-hidden bg-bg transition-shadow duration-500 ${
          isAuth
            ? "max-w-[min(100%,430px)] shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:h-[min(844px,calc(100dvh-4rem))] sm:max-h-[min(844px,calc(100dvh-4rem))] sm:rounded-[2.5rem] sm:border-[8px] sm:border-chrome lg:mx-auto lg:h-full lg:max-h-full lg:max-w-lg lg:rounded-3xl lg:border lg:border-rule lg:shadow-[0_8px_40px_rgba(59,44,48,0.08)]"
            : "max-w-[min(100%,430px)] shadow-[0_24px_80px_rgba(0,0,0,0.35)] sm:h-[min(844px,calc(100dvh-4rem))] sm:max-h-[min(844px,calc(100dvh-4rem))] sm:rounded-[2.5rem] sm:border-[8px] sm:border-chrome lg:mx-0 lg:h-full lg:max-h-full lg:max-w-none lg:flex-1 lg:rounded-none lg:border-0 lg:shadow-none"
        }`}
      >
        {!isAuth && (
          <div
            className="pointer-events-none absolute left-1/2 top-0 z-30 hidden h-7 w-[120px] -translate-x-1/2 rounded-b-2xl bg-chrome sm:block lg:hidden"
            aria-hidden="true"
          />
        )}
        {children}
      </div>
    </div>
  )
}
