import type { CapacitorConfig } from "@capacitor/cli"

// Two ways to build the Android app:
//  - default: the app opens the live website, so screen changes arrive without a new APK
//  - CAPACITOR_BUNDLED=1: the app carries its own screens (built by npm run build:native)
//    and opens with no connection, but needs a new APK for every screen change
const bundled = process.env.CAPACITOR_BUNDLED === "1"

const config: CapacitorConfig = {
  appId: "com.gaylemonique.rerun",
  appName: "Rerun",
  webDir: bundled ? "www-native" : "www",
  server: bundled
    ? { androidScheme: "https" }
    : {
        url: "https://rerun-diary.vercel.app",
        cleartext: false,
        // Shown by the Android app when the site cannot be reached, for example with no connection.
        errorPath: "offline.html",
      },
}

export default config
