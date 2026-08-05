import type { Metadata, Viewport } from "next"
import { Anton, Inter, Space_Mono } from "next/font/google"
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
  title: "Rerun — Track TV like Letterboxd",
  description: "Log, rate, and discover TV shows",
  icons: {
    icon: "/favicon.ico",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f9f6f4",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${anton.variable} ${spaceMono.variable} h-full`}
    >
      <body className="flex h-dvh w-full items-stretch justify-center overflow-hidden bg-[#1a1517] py-0 sm:items-center sm:py-8 lg:items-stretch lg:bg-bg lg:py-0">
        {children}
      </body>
    </html>
  )
}
