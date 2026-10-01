// Puts the account's library and reviews back to build/backup.json after recording.
import { readFileSync } from "node:fs"
import { openSession, rest } from "./session.mjs"

const backup = JSON.parse(readFileSync("build/backup.json", "utf8"))
const { browser, ctx, sb } = await openSession()
if (sb.userId !== backup.userId) throw new Error("signed in as a different account than the backup")
const api = rest(ctx, sb)

const shows = await api("GET", `rerun_user_shows?user_id=eq.${sb.userId}&select=*`)
const keep = new Set(backup.shows.map((r) => r.tmdb_id))
for (const row of shows.filter((r) => !keep.has(r.tmdb_id))) await api("DELETE", `rerun_user_shows?id=eq.${row.id}`)
if (backup.shows.length) {
  await ctx.request.fetch(`${sb.base}rerun_user_shows?on_conflict=user_id,tmdb_id`, {
    method: "POST",
    headers: { ...sb.headers, "content-type": "application/json", prefer: "resolution=merge-duplicates" },
    data: backup.shows,
  }).then(async (r) => { if (!r.ok()) throw new Error(`restore shows → ${r.status()} ${await r.text()}`) })
}

const reviews = await api("GET", `rerun_reviews?user_id=eq.${sb.userId}&select=id`)
const keepReviews = new Set(backup.reviews.map((r) => r.id))
for (const r of reviews.filter((r) => !keepReviews.has(r.id))) await api("DELETE", `rerun_reviews?id=eq.${r.id}`)
if (backup.reviews.length) {
  await ctx.request.fetch(`${sb.base}rerun_reviews?on_conflict=id`, {
    method: "POST",
    headers: { ...sb.headers, "content-type": "application/json", prefer: "resolution=merge-duplicates" },
    data: backup.reviews,
  })
}

if ("topShows" in backup) await api("PATCH", `rerun_profiles?id=eq.${sb.userId}`, { top_shows: backup.topShows })

const after = await api("GET", `rerun_user_shows?user_id=eq.${sb.userId}&select=*`)
const afterReviews = await api("GET", `rerun_reviews?user_id=eq.${sb.userId}&select=id`)
const same = JSON.stringify(after.map((r) => [r.tmdb_id, r.status, r.liked, r.watched, r.watchlist, r.rating, r.current_season, r.current_episode, r.progress]).sort())
  === JSON.stringify(backup.shows.map((r) => [r.tmdb_id, r.status, r.liked, r.watched, r.watchlist, r.rating, r.current_season, r.current_episode, r.progress]).sort())
const [profile] = await api("GET", `rerun_profiles?id=eq.${sb.userId}&select=top_shows`)
console.log(`top 4: ${JSON.stringify(profile.top_shows)} (backup ${JSON.stringify(backup.topShows)})`)
console.log(`library: ${after.length} rows (${same ? "matches backup" : "DIFFERS from backup"}), reviews: ${afterReviews.length}`)
await browser.close()
