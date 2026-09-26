export const WRITE_BLOCKED_EVENT = "rerun:write-blocked"

/** Tell the UI a change could not be sent because there is no connection. */
export const emitWriteBlocked = () => {
  if (typeof window === "undefined") return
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
