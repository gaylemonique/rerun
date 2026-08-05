import { createClient } from "@supabase/supabase-js"

if (process.env.ALLOW_CLEAR_ACCOUNTS !== "true") {
  console.error("Refusing to run: set ALLOW_CLEAR_ACCOUNTS=true in .env.local to confirm.")
  process.exit(1)
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
  process.exit(1)
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const clearAccounts = async () => {
  const { error: showsError } = await supabase.from("rerun_user_shows").delete().neq("id", "00000000-0000-0000-0000-000000000000")
  if (showsError && showsError.code !== "PGRST205") {
    console.error("rerun_user_shows:", showsError.message)
  }

  const { error: profilesError } = await supabase.from("rerun_profiles").delete().neq("id", "00000000-0000-0000-0000-000000000000")
  if (profilesError && profilesError.code !== "PGRST205") {
    console.error("rerun_profiles:", profilesError.message)
  }

  let page = 1
  let deleted = 0

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 100 })
    if (error) {
      console.error("listUsers:", error.message)
      process.exit(1)
    }

    if (!data.users.length) break

    for (const user of data.users) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
      if (deleteError) {
        console.error(`delete ${user.email}:`, deleteError.message)
      } else {
        deleted++
        console.log(`deleted ${user.email}`)
      }
    }

    if (data.users.length < 100) break
    page++
  }

  console.log(`Done. Removed ${deleted} auth user(s).`)
}

clearAccounts()
