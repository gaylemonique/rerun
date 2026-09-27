// Builds the Rerun screens as static files for the Android app, so the APK can open
// without loading the website. The website itself is unchanged: this makes a copy of the
// client code without the server parts (API routes, sign-in callback, middleware), turns it
// into a static export, and leaves the result in www-native/.
//
//   npm run build:native
//   CAPACITOR_BUNDLED=1 npx cap sync android
//   (then build the APK as usual)
import { spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const work = path.join(root, ".native-build")
const output = path.join(root, "www-native")
const apiBase = process.env.NATIVE_API_BASE ?? "https://rerun-diary.vercel.app"

const readEnvFile = () => {
  const file = path.join(root, ".env.local")
  const values = {}
  if (!existsSync(file)) return values
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^(NEXT_PUBLIC_[A-Z0-9_]+)=(.*)$/)
    if (match) values[match[1]] = match[2].replace(/^["']|["']$/g, "")
  }
  return values
}

const fileEnv = readEnvFile()
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? fileEnv.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? fileEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are required (set them or add .env.local).")
  process.exit(1)
}

rmSync(work, { recursive: true, force: true })
mkdirSync(work, { recursive: true })

const serverOnly = new Set([path.join(root, "app", "api"), path.join(root, "app", "auth")])
cpSync(path.join(root, "app"), path.join(work, "app"), {
  recursive: true,
  filter: (source) => ![...serverOnly].some((dir) => source === dir || source.startsWith(dir + path.sep)),
})
for (const dir of ["components", "lib", "public"]) {
  cpSync(path.join(root, dir), path.join(work, dir), { recursive: true })
}
for (const file of ["tsconfig.json", "postcss.config.mjs"]) {
  cpSync(path.join(root, file), path.join(work, file))
}

// The home page reads its address from the browser, since there is no server to do it.
writeFileSync(
  path.join(work, "app", "page.tsx"),
  `"use client"

import { useEffect, useState } from "react"
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow"
import { parseAppRoute, parseOnboardingRoute } from "@/lib/app-route"

export default function Home() {
  const [params, setParams] = useState<URLSearchParams | null>(null)

  useEffect(() => {
    setParams(new URLSearchParams(window.location.search))
  }, [])

  if (!params) return null

  return (
    <div className="flex h-full min-h-0 w-full max-h-full flex-1 justify-center">
      <OnboardingFlow
        initialAppRoute={parseAppRoute(params)}
        initialOnboardingRoute={parseOnboardingRoute(params)}
      />
    </div>
  )
}
`
)

writeFileSync(
  path.join(work, "next.config.ts"),
  `import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  turbopack: { root: ${JSON.stringify(root)} },
}

export default nextConfig
`
)
writeFileSync(path.join(work, "package.json"), JSON.stringify({ name: "rerun-native", private: true }, null, 2))

const build = spawnSync("npx", ["next", "build"], {
  cwd: work,
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: supabaseKey,
    NEXT_PUBLIC_API_BASE: apiBase,
  },
})
if (build.status !== 0) process.exit(build.status ?? 1)

rmSync(output, { recursive: true, force: true })
cpSync(path.join(work, "out"), output, { recursive: true })
console.log(`\nBundled app written to ${path.relative(root, output)}/ (API: ${apiBase})`)
