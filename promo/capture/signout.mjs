// Ends the capture browser's session (revokes its refresh token) and deletes the saved state.
// Only this browser's session: the account stays signed in on your own devices.
import { rmSync } from "node:fs"
import { openSession } from "./session.mjs"

const { browser, ctx, sb } = await openSession()
const auth = sb.base.replace("/rest/v1/", "/auth/v1/")
const res = await ctx.request.post(`${auth}logout?scope=local`, { headers: sb.headers })
console.log(`sign out: ${res.status()}`)
await browser.close()
rmSync("build/auth-state.json", { force: true })
