import { createBrowserClient } from "@supabase/ssr"
import type { Database } from "@/lib/supabase/database.types"
import {
  clearOfflineData,
  offlineAwareFetch,
  recallUser,
  rememberUser,
} from "@/lib/offline/data-cache"
import { isDeviceOffline, isNetworkFailure } from "@/lib/offline/events"

type BrowserClient = ReturnType<typeof createBrowserClient<Database>>

const prepared = new WeakSet<object>()

// Every screen asks Supabase who the user is. With no connection that call fails, which
// would look like being signed out, so fall back to the last user seen while online.
const prepareForOffline = (client: BrowserClient) => {
  const getUser = client.auth.getUser.bind(client.auth)

  client.auth.getUser = (async (jwt?: string) => {
    const result = await getUser(jwt)
    if (jwt) return result

    if (result.data.user) {
      rememberUser(result.data.user)
      return result
    }

    if (result.error && (isNetworkFailure(result.error) || isDeviceOffline())) {
      const cached = recallUser()
      if (cached) return { data: { user: cached }, error: null }
    }

    return result
  }) as typeof client.auth.getUser

  client.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") void clearOfflineData()
  })
}

export const createClient = () => {
  const client = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { global: { fetch: offlineAwareFetch } }
  )

  if (!prepared.has(client)) {
    prepared.add(client)
    prepareForOffline(client)
  }

  return client
}
