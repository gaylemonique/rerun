import type { CapacitorConfig } from "@capacitor/cli"

const config: CapacitorConfig = {
  appId: "com.gaylemonique.rerun",
  appName: "Rerun",
  webDir: "www",
  server: {
    url: "https://rerun-diary.vercel.app",
    // Shown by the Android app when the site cannot be reached, for example with no connection.
    errorPath: "offline.html",
    cleartext: false,
  },
}

export default config
