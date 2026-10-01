// A signed-in phone-sized browser session on the live app, plus the Supabase request
// headers the app itself uses, so backups and restores act as the same account.
import { launch, PHONE } from "./browser.mjs"
import { existsSync } from "node:fs"

export const APP = "https://rerun-diary.vercel.app/"
const STATE = "build/auth-state.json"

export const openSession = async ({ dpr = 2, freshLogin = false } = {}) => {
  const browser = await launch()
  const ctx = await browser.newContext({
    ...PHONE,
    deviceScaleFactor: dpr,
    storageState: !freshLogin && existsSync(STATE) ? STATE : undefined,
    // The app's service worker would answer fetches itself and hide them from page.route.
    serviceWorkers: "block",
  })
  const page = await ctx.newPage()
  const sb = {}
  page.on("request", (r) => {
    const u = r.url()
    if (u.includes(".supabase.co/rest/v1/") && r.headers().authorization) {
      sb.base = u.slice(0, u.indexOf("/rest/v1/") + 9)
      sb.headers = { apikey: r.headers().apikey, authorization: r.headers().authorization }
    }
  })
  await page.goto(APP, { waitUntil: "load" })
  await page.waitForFunction(() => /already have an account|Discover/i.test(document.body.innerText), null, { timeout: 90000 })
  if (/already have an account/i.test(await page.evaluate(() => document.body.innerText))) {
    await page.waitForTimeout(1500)
    await page.getByRole("button", { name: /Log in/ }).first().click()
    await page.getByPlaceholder("gabe.a").fill(process.env.RERUN_LOGIN)
    await page.getByPlaceholder("Your password").fill(process.env.RERUN_PASSWORD)
    await page.locator('button[type="submit"]').click()
  }
  await page.getByRole("button", { name: "Discover", exact: true }).first().waitFor({ timeout: 60000 })
  await ctx.storageState({ path: STATE })
  for (let i = 0; i < 60 && !sb.headers; i++) await page.waitForTimeout(500)
  const jwt = sb.headers.authorization.split(" ")[1]
  sb.userId = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString()).sub
  return { browser, ctx, page, sb }
}

// Thin REST helper over the app's own Supabase session.
export const rest = (ctx, sb) => async (method, path, body) => {
  const res = await ctx.request.fetch(sb.base + path, {
    method,
    headers: { ...sb.headers, "content-type": "application/json", prefer: "return=representation" },
    data: body,
  })
  if (!res.ok()) throw new Error(`${method} ${path} → ${res.status()} ${await res.text()}`)
  const text = await res.text()
  return text ? JSON.parse(text) : null
}
