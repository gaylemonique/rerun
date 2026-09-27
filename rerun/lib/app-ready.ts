// The Android app keeps its logo splash up until <html data-app-ready> is set (see MainActivity.java),
// so people go straight from the logo to a screen that has its content.
export const markAppReady = () => {
  document.documentElement.dataset.appReady = "true"
}
