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
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#f9f6f4",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${anton.variable} ${spaceMono.variable} h-full`}
    >
      <body className="min-h-full flex items-start justify-center bg-[#1a1517] py-0 sm:py-8">
        {children}
      </body>
    </html>
  )
}
