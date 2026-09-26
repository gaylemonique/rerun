import type { Metadata, Viewport } from "next"
import { Anton, Inter, Space_Mono } from "next/font/google"
import { OfflineNotice } from "@/components/offline-notice"
import { ServiceWorkerRegister } from "@/components/service-worker-register"
import { SupportWidget } from "@/components/support-widget"
import { ThemeProvider } from "@/components/theme-provider"
import { themeInitScript } from "@/lib/theme"
import "./globals.css"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
})

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
})

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "Rerun - Your TV Diary",
  description: "Log, rate, and discover shows",
  icons: {
    icon: "/favicon.ico",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9f6f4" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1517" },
  ],
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${anton.variable} ${spaceMono.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex h-dvh max-h-dvh w-full items-stretch justify-center overflow-hidden bg-chrome py-0 sm:items-center sm:py-8 md:items-stretch md:bg-bg md:py-0">
        <ThemeProvider>
          <div className="flex h-full min-h-0 w-full flex-1 flex-col">{children}</div>
          <OfflineNotice />
          <ServiceWorkerRegister />
          <SupportWidget />
        </ThemeProvider>
      </body>
    </html>
  )
}
