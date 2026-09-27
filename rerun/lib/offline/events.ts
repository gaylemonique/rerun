export const WRITE_BLOCKED_EVENT = "rerun:write-blocked"
export const OUTBOX_CHANGED_EVENT = "rerun:outbox-changed"
export const OUTBOX_SYNCED_EVENT = "rerun:outbox-synced"
export const SYNC_FAILED_EVENT = "rerun:sync-failed"

let quietWrites = 0

/**
 * Run a write that is allowed to wait in the outbox. While it runs, a failed request is
 * not announced as "not saved", because the change is kept and will be sent later.
 */
export const quietly = async <T>(work: () => Promise<T>): Promise<T> => {
  quietWrites++
  try {
    return await work()
  } finally {
    quietWrites--
  }
}

/** Tell the UI a change could not be sent because there is no connection. */
export const emitWriteBlocked = () => {
  if (typeof window === "undefined" || quietWrites > 0) return
  window.dispatchEvent(new Event(WRITE_BLOCKED_EVENT))
}

export const isDeviceOffline = () =>
  typeof navigator !== "undefined" && navigator.onLine === false

/** True for "could not reach the server" errors, as opposed to errors the server sent back. */
export const isNetworkFailure = (error: unknown) => {
  if (!error) return false
  if (error instanceof TypeError) return true
  const { name, status, message } = error as {
    name?: string
    status?: number
    message?: string
  }
  return (
    name === "AuthRetryableFetchError" ||
    status === 0 ||
    /failed to fetch|network ?error|load failed|networkerror/i.test(message ?? "")
  )
}
