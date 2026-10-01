// Saves the account's library and reviews to build/backup.json before recording.
import { writeFileSync, existsSync } from "node:fs"
import { openSession, rest } from "./session.mjs"

if (existsSync("build/backup.json") && !process.argv.includes("--force")) {
  console.log("build/backup.json already exists; pass --force to overwrite")
  process.exit(0)
}
const { browser, ctx, sb } = await openSession()
const api = rest(ctx, sb)
const shows = await api("GET", `rerun_user_shows?user_id=eq.${sb.userId}&select=*`)
const reviews = await api("GET", `rerun_reviews?user_id=eq.${sb.userId}&select=*`)
const [profile] = await api("GET", `rerun_profiles?id=eq.${sb.userId}&select=top_shows`)
writeFileSync("build/backup.json", JSON.stringify({ takenAt: new Date().toISOString(), userId: sb.userId, shows, reviews, topShows: profile?.top_shows ?? null }, null, 1))
console.log(`backed up ${shows.length} library rows and ${reviews.length} reviews`)
await browser.close()
