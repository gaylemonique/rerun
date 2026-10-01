// Records the live app, signed in, while driving it with touch gestures like a person would.
//
//   node capture/record.mjs            → build/capture/{welcome,main}/ frames + events.json
//
// Frames come from Chrome's screencast (a frame whenever the screen changes) with wall-clock
// timestamps. Every tap, drag, keystroke and chapter mark is logged with the same clock, so
// the editor (src/timeline.js) can line the finger, captions and sounds up with the picture.
// Library, review and Top 4 changes are real; run capture/restore.mjs afterwards.
import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { launch, PHONE } from "./browser.mjs"
import { APP, openSession } from "./session.mjs"

const KEYBOARD_H = 262 // Android keyboard height in CSS px; the app's viewport shrinks by this much
const REVIEW = "Okay, I'm hooked. Episode 4, right now."

const now = () => Date.now() / 1000

const recorder = async (ctx, page, name) => {
  const dir = `build/capture/${name}`
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const cdp = await ctx.newCDPSession(page)
  const frames = []
  const events = []
  cdp.on("Page.screencastFrame", (f) => {
    const i = frames.length
    writeFileSync(`${dir}/f${String(i).padStart(5, "0")}.jpg`, Buffer.from(f.data, "base64"))
    frames.push({ i, t: f.metadata.timestamp, w: f.metadata.deviceWidth, h: f.metadata.deviceHeight })
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {})
  })
  const touch = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, radiusX: 12, radiusY: 12 }] })
  const log = (e) => { events.push(e); return e }
  const wait = (ms) => page.waitForTimeout(ms)

  const center = async (target, dx = 0, dy = 0) => {
    const loc = typeof target === "string" ? page.locator(target).filter({ visible: true }).first() : target
    await loc.waitFor({ state: "visible", timeout: 30000 })
    const b = await loc.boundingBox()
    return [b.x + b.width / 2 + dx, b.y + b.height / 2 + dy]
  }

  const api = {
    cdp,
    events,
    mark: (chapter) => log({ type: "mark", chapter, t: now() }),
    wait,
    async tap(target, { label, dx = 0, dy = 0, hold = 80, after = 450 } = {}) {
      const [x, y] = Array.isArray(target) ? target : await center(target, dx, dy)
      log({ type: "tap", t: now(), x, y, label: label ?? String(target) })
      await touch("touchStart", x, y)
      await wait(hold)
      await touch("touchEnd")
      await wait(after)
    },
    // Finger drag. fling: keep speed to the end so the page carries on scrolling.
    async drag([x0, y0], [x1, y1], { ms = 380, fling = false, after = 500 } = {}) {
      const steps = Math.max(6, Math.round(ms / 16))
      const t0 = now()
      await touch("touchStart", x0, y0)
      for (let i = 1; i <= steps; i++) {
        const p = i / steps
        const e = fling ? p * p * (2 - p) * 0.5 + p * 0.5 : p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
        await touch("touchMove", x0 + (x1 - x0) * e, y0 + (y1 - y0) * e)
        await wait(16)
      }
      if (!fling) { await touch("touchMove", x1, y1); await wait(60) }
      await touch("touchEnd")
      log({ type: "drag", t0, t1: now(), from: [x0, y0], to: [x1, y1] })
      await wait(after)
    },
    // Wait out loading (skeletons) and mark the stretch so the editor cuts it, the way a
    // warm phone would show the screen already loaded.
    async settle({ timeout = 15000, after = 250 } = {}) {
      const t0 = now()
      await page.waitForFunction(() => ![...document.querySelectorAll(".animate-shimmer, .animate-pulse")].some((el) => el.getClientRects().length), null, { timeout }).catch(() => {})
      await wait(150)
      const t1 = now()
      if (t1 - t0 > 0.35) log({ type: "cut", t0: t0 + 0.12, t1 })
      await wait(after)
    },
    async keyboard(up) {
      log({ type: "kb", t: now(), up })
      await page.setViewportSize({ width: 390, height: up ? 810 - KEYBOARD_H : 810 })
      await wait(320)
    },
    async type(text, delay = 75) {
      for (const ch of text) {
        log({ type: "key", t: now(), ch })
        await page.keyboard.type(ch)
        await wait(delay)
      }
    },
    async start() {
      await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 780, maxHeight: 1620, everyNthFrame: 1 })
      await wait(300)
    },
    async stop() {
      await wait(400)
      await cdp.send("Page.stopScreencast")
      writeFileSync(`${dir}/events.json`, JSON.stringify({ frames, events, keyboardHeight: KEYBOARD_H }, null, 1))
      console.log(`${name}: ${frames.length} frames, ${events.length} events, ${(frames.at(-1).t - frames[0].t).toFixed(1)}s`)
    },
  }
  return api
}

/* ── Clip 1: the welcome screen, signed out ── */
{
  const browser = await launch()
  const ctx = await browser.newContext({ ...PHONE, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  await page.goto(APP, { waitUntil: "load" })
  await page.waitForFunction(() => /already have an account/i.test(document.body.innerText), null, { timeout: 90000 })
  await page.waitForTimeout(2500)
  const r = await recorder(ctx, page, "welcome")
  await r.start()
  r.mark("pilot")
  // The entrance is pure CSS and built to be replayed (the Android splash does the same).
  await page.evaluate(() => document.getAnimations().forEach((a) => { a.cancel(); a.play() }))
  await r.wait(2200)
  await r.tap('button:has-text("Get started")', { after: 700 })
  await r.stop()
  await browser.close()
}

/* ── Clip 2: the app, signed in ── */
const { browser, ctx, page } = await openSession({ dpr: 2 })
const $ = (sel) => page.locator(sel).filter({ visible: true }).first()
// An episode row's Log button (not the header's "Log next episode" or the nav's "Log episode")
const EP_LOG = 'button[aria-label^="Log "]:not([aria-label="Log next episode"]):not([aria-label="Log episode"])'

// Search results come back with seasons/episodes = 0 (and network/creator "Unknown"), and the
// app then marks a show "Completed" on its first logged episode (a bug, tracked separately).
// For the recording, fill in the real values from the show's detail so logging works as intended.
// Catalog reads (TMDB) are served from a cache after their first load, like a warm CDN, so
// re-fetches after each logged episode don't flash a loading skeleton on camera.
const cache = new Map()
const fetchCatalog = async (route, key) => {
  const res = await route.fetch({ timeout: 20000 })
  if (!res.ok()) return { res }
  const json = await res.json()
  if (new URL(key).pathname === "/api/tmdb/search") {
    const show = (json.shows ?? []).find((s) => /^severance$/i.test(s.title))
    if (show && !(show.episodes > 0)) {
      const detail = await ctx.request.get(new URL(`/api/tmdb/show/${show.tmdbId}`, APP).href, { timeout: 20000 })
      if (detail.ok()) {
        const full = (await detail.json()).show
        Object.assign(show, { seasons: full.seasons, episodes: full.episodes, network: full.network, creator: full.creator })
      }
    }
  }
  cache.set(key, json)
  return { json }
}
await ctx.route((url) => url.pathname.startsWith("/api/tmdb/"), async (route) => {
  const key = route.request().url()
  try {
    if (route.request().method() !== "GET") return await route.continue()
    if (!cache.has(key)) {
      const { res } = await fetchCatalog(route, key)
      if (res) return await route.fulfill({ response: res })
    }
    await route.fulfill({ status: 200, contentType: "application/json", json: cache.get(key) })
  } catch (e) {
    // Keep errors short: Playwright's messages include request headers (the session cookie).
    console.log(`catalog request failed: ${new URL(key).pathname} (${e.name})`)
    await route.abort().catch(() => {})
  }
})
// The app allows 120 API calls a minute per IP; count them so a take never runs out.
let apiCalls = 0
page.on("request", (r) => { if (r.url().includes("/api/")) apiCalls++ })

// Warm-up pass: load everything once so nothing is still loading on camera.
await page.waitForTimeout(6000)
await $('input[aria-label="Search"]').fill("severance")
await $('article[aria-label^="Severance"]').waitFor({ timeout: 30000 })
await $('article[aria-label^="Severance"]').click()
await $(EP_LOG).waitFor({ timeout: 30000 })
await page.waitForTimeout(2500)
await $('button[aria-label="Go back"]').click()
await $('input[aria-label="Search"]').fill("")
for (const tab of ["My Shows", "Activity", "Discover"]) {
  await page.getByRole("button", { name: tab, exact: true }).filter({ visible: true }).first().click()
  await page.waitForTimeout(3500)
}
console.log(`warm-up used ${apiCalls} API calls; waiting for the rate limit window to reset`)
await page.waitForTimeout(65000)
apiCalls = 0

const r = await recorder(ctx, page, "main")
await r.start()

// S1E02 Discover: swipe a rail, add a show, scroll to friends and top rated
r.mark("discover")
await r.wait(600)
const railBox = await $('section[aria-label="For your next watch"] ul').boundingBox()
const railY = railBox.y + railBox.height * 0.55
await r.drag([330, railY], [70, railY], { ms: 420, after: 650 })
const addBtns = page.locator('section[aria-label="For your next watch"] button[aria-label^="Add "]').filter({ visible: true })
let added = false
for (let i = 0; i < (await addBtns.count()) && !added; i++) {
  const b = await addBtns.nth(i).boundingBox()
  if (b && b.x > 120 && b.x + b.width < 380) { await r.tap(addBtns.nth(i), { label: "add to watchlist", after: 700 }); added = true }
}
await r.drag([210, 660], [210, 250], { ms: 260, fling: true, after: 1300 })

// S1E03 Search
r.mark("search")
await r.tap('input[aria-label="Search"]', { after: 150 })
await r.keyboard(true)
await r.type("severance", 85)
await $('article[aria-label^="Severance"]').waitFor({ timeout: 30000 })
await r.wait(700)
await r.keyboard(false)
await r.wait(250)
await r.tap('article[aria-label^="Severance"]', { after: 100 })
await $(EP_LOG).waitFor({ timeout: 30000 })
await r.settle({ after: 100 })

// S1E04 Rate
r.mark("rate")
await r.wait(900)
await r.tap('[role="radiogroup"] [aria-label="5 stars"]', { after: 650 })
await r.tap('button[aria-label="Like show"]', { after: 750 })

// S1E05 Log
r.mark("log")
const firstLog = await $(EP_LOG).boundingBox()
const scrollBy = Math.min(firstLog.y - 300, 620)
await r.drag([220, 690], [220, 690 - scrollBy], { ms: 520, after: 500 })
for (let i = 0; i < 3; i++) {
  await r.tap(EP_LOG, { label: `log episode ${i + 1}`, after: 520 })
}

// S1E06 Review
r.mark("review")
await r.tap(page.locator('button[aria-label^="Review "]').filter({ visible: true }).nth(2), { label: "review episode 3", after: 550 })
await r.tap('[role="dialog"] [aria-label="5 stars"]', { after: 450 })
await r.tap("#review-text", { after: 100 })
await r.keyboard(true)
await r.type(REVIEW, 62)
await r.wait(350)
await r.keyboard(false)
await r.tap('button[aria-label="Save review"]', { after: 900 })

// S1E07 Quick log from the Log button
r.mark("quicklog")
await r.tap('button[aria-label="Go back"]', { after: 650 })
await r.tap('button[aria-label="Log episode"]', { after: 700 })
await r.tap('[role="dialog"][aria-label="Log episode"] button:has-text("Severance")', { label: "quick log", after: 900 })

// S1E08 Friends: activity, following, notifications
r.mark("friends")
await r.tap('button[aria-label="Activity"]', { after: 100 })
await r.settle({ after: 900 })
await r.tap('button:has-text("Following")', { after: 100 })
await r.settle({ after: 1300 })
await r.tap('button[aria-label^="Notifications"]', { after: 100 })
await r.settle({ after: 1300 })
await r.tap('button[aria-label="Go back"]', { after: 500 })

// S1E09 Library
r.mark("library")
await r.tap('button[aria-label="My Shows"]', { after: 100 })
await r.settle({ after: 1100 })
await r.tap('[role="tab"]:has-text("Watching")', { after: 1000 })
await r.tap('[role="tab"]:has-text("All")', { after: 700 })

// S1E10 Profile and Top 4
r.mark("profile")
await r.tap('button[aria-label="Account menu"]', { after: 450 })
await r.tap('[role="menuitem"][aria-label="Go to profile"]', { after: 100 })
await r.settle({ after: 900 })
await r.tap('button[aria-label="Edit top 4 shows"]', { after: 700 })
for (let i = 0; i < 4; i++) {
  await r.tap('[role="dialog"] button[aria-label$="to your top 4"][aria-label^="Add "]', { label: `top 4 #${i + 1}`, after: 380 })
}
await r.wait(300)
await r.tap('[role="dialog"] button[aria-label="Close"]', { after: 900 })

// S1E11 Make it yours: palettes and dark mode
r.mark("yours")
await r.tap('button[aria-label="Account menu"]', { after: 450 })
if (!(await $('[role="menuitem"][aria-label="Go to settings"]').isVisible())) {
  await r.tap('button[aria-label="Account menu"]', { label: "account menu (again)", after: 450 })
}
await r.tap('[role="menuitem"][aria-label="Go to settings"]', { after: 1000 })
for (const p of ["Ink", "Moss", "Ember"]) await r.tap(`[role="radio"][aria-label="${p} palette"]`, { after: 650 })
await r.tap('[role="radio"][aria-label="Rose palette"]', { after: 600 })
await r.tap('button[aria-label="Go back"]', { after: 700 })
await r.tap('button[aria-label="Switch to dark mode"]', { after: 1400 })
r.mark("end")
console.log(`take used ${apiCalls} API calls`)
await r.stop()
await browser.close()
