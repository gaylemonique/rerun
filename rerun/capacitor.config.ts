import type { CapacitorConfig } from "@capacitor/cli"

const config: CapacitorConfig = {
  appId: "com.gaylemonique.rerun",
  appName: "Rerun",
  webDir: "www",
  server: {
    url: "https://rerun-diary.vercel.app",
    cleartext: false,
  },
}

export default config
