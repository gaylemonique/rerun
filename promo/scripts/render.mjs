// Renders index.html frame by frame and pipes the frames into ffmpeg.
//   node scripts/render.mjs                 → out/rerun-promo.mp4 (with soundtrack if out/soundtrack.wav exists)
//   node scripts/render.mjs --stills 3,9.5  → out/stills/*.png at those times
//   node scripts/render.mjs --sfx           → build/sfx.json (sound cues for the soundtrack)
import { chromium } from "playwright"
import { spawn } from "node:child_process"
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join } from "node:path"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const value = (name) => args[args.indexOf(name) + 1]
const FPS = Number(flag("--fps") ? value("--fps") : 30)

// Served over local HTTP (not file://) so the page can read pixels from the recorded frames.
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2" }
const server = createServer((req, res) => {
  const path = join(root, decodeURIComponent(new URL(req.url, "http://x").pathname))
  if (!path.startsWith(root) || !existsSync(path) || statSync(path).isDirectory()) { res.writeHead(404).end(); return }
  res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" })
  createReadStream(path).pipe(res)
}).listen(0, "127.0.0.1")
await new Promise((r) => server.once("listening", r))
const url = `http://127.0.0.1:${server.address().port}/index.html`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
page.on("pageerror", (e) => console.error("page error:", e.message))
page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()))
await page.goto(url)
await page.evaluate(() => window.ready)

if (flag("--sfx")) {
  mkdirSync(resolve(root, "build"), { recursive: true })
  const sfx = await page.evaluate(() => window.SFX)
  writeFileSync(resolve(root, "build/sfx.json"), JSON.stringify(sfx, null, 1))
  console.log(`wrote ${sfx.cues.length} sound cues`)
  console.log(JSON.stringify(await page.evaluate(() => window.EDIT)))
} else if (flag("--stills")) {
  const dir = resolve(root, "out/stills")
  mkdirSync(dir, { recursive: true })
  for (const t of value("--stills").split(",").map(Number)) {
    await page.evaluate((t) => window.seek(t), t)
    await page.screenshot({ path: `${dir}/t${t.toFixed(2)}.png` })
  }
  console.log(`stills in ${dir}`)
} else {
  const duration = await page.evaluate(() => window.DURATION)
  const frames = Math.round(duration * FPS)
  const out = resolve(root, value("--out") ?? "out/rerun-promo.mp4")
  const audio = resolve(root, "build/soundtrack.wav")
  const withAudio = existsSync(audio) && !flag("--mute")
  mkdirSync(dirname(out), { recursive: true })
  const ff = spawn("ffmpeg", [
    "-y", "-loglevel", "error",
    "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-",
    ...(withAudio ? ["-i", audio, "-c:a", "aac", "-b:a", "192k", "-shortest"] : []),
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
    "-movflags", "+faststart", out,
  ], { stdio: ["pipe", "inherit", "inherit"] })
  const started = Date.now()
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.seek(t), f / FPS)
    const png = await page.screenshot({ type: "png" })
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once("drain", r))
    if (f % FPS === 0) process.stdout.write(`\r${(f / FPS).toFixed(0)}s / ${duration}s  (${((Date.now() - started) / 1000).toFixed(0)}s elapsed)`)
  }
  ff.stdin.end()
  await new Promise((r) => ff.on("close", r))
  console.log(`\nwrote ${out}`)
}
await browser.close()
server.close()
