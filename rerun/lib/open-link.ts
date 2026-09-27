/**
 * Opens a web link outside the app: the in-app browser sheet on Android, a new tab on
 * the website. Only https links are opened.
 */
export const openExternalLink = async (url: string) => {
  if (!url.startsWith("https://")) return

  try {
    const { Capacitor } = await import("@capacitor/core")
    if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Browser")) {
      const { Browser } = await import("@capacitor/browser")
      await Browser.open({ url })
      return
    }
  } catch {
    // Fall through to a new tab.
  }

  window.open(url, "_blank", "noopener,noreferrer")
}
