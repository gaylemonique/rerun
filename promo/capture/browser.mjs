// Launches Chromium for capturing the live app. In the sandbox, HTTPS goes through a proxy
// that re-signs traffic with its own CA; Chromium is told to trust exactly that CA (by its
// public-key pin) rather than turning certificate checks off.
import { chromium } from "playwright"
import { execSync } from "node:child_process"
import { existsSync } from "node:fs"

const PROXY_CA = "/root/.ccr/agent-proxy-ca.crt"

export const PHONE = {
  viewport: { width: 390, height: 810 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36",
}

export const launch = () => {
  const args = []
  if (existsSync(PROXY_CA)) {
    const spki = execSync(
      `openssl x509 -in ${PROXY_CA} -pubkey -noout | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | base64`,
    ).toString().trim()
    args.push(`--ignore-certificate-errors-spki-list=${spki}`)
  }
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined
  return chromium.launch({ args, proxy })
}
