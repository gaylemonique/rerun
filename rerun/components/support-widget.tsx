"use client"

import { useEffect } from "react"

const WIDGET_SRC = "https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js"
// Clears the mobile bottom nav; desktop has no bottom nav.
const MOBILE_Y_MARGIN = "96"
const DESKTOP_Y_MARGIN = "18"

// The nodes the widget adds to <body>, kept so later mounts reuse them.
let widgetNodes: HTMLElement[] | null = null
let loading = false
// Whether the button should show: mounted, and no sheet or dialog is open.
let wanted = false

const SHEET_SELECTOR = '[role="dialog"], [aria-modal="true"]'

const setVisible = (visible: boolean) => {
  widgetNodes?.forEach((node) => {
    node.hidden = !visible
    if (node.id === "bmc-wbtn") node.style.display = visible ? "flex" : "none"
  })
}

const loadWidget = () => {
  loading = true
  const script = document.createElement("script")
  script.src = WIDGET_SRC
  script.async = true
  Object.assign(script.dataset, {
    name: "BMC-Widget",
    cfasync: "false",
    id: "gaylemonique",
    description: "Support me on Buy me a coffee!",
    message:
      "Thank you for trying my app! Help me earn for my Google Play Developer account, if you can. <3",
    color: "#FF5F5F",
    position: "Right",
    x_margin: "18",
    y_margin: window.matchMedia("(min-width: 1024px)").matches
      ? DESKTOP_Y_MARGIN
      : MOBILE_Y_MARGIN,
  })
  // The widget builds itself on DOMContentLoaded, which fired long before this
  // screen rendered, so the event is sent again once the script has run.
  script.onload = () => {
    const before = new Set(Array.from(document.body.children))
    window.dispatchEvent(new Event("DOMContentLoaded"))
    widgetNodes = Array.from(document.body.children).filter(
      (node): node is HTMLElement => !before.has(node) && node instanceof HTMLElement
    )
    loading = false
    setVisible(wanted)
  }
  script.onerror = () => {
    loading = false
    script.remove()
  }
  document.body.appendChild(script)
}

// Floating Buy Me a Coffee button, shown on every screen. It hides while a
// sheet or dialog is open so it doesn't cover the sheet's buttons.
export const SupportWidget = () => {
  useEffect(() => {
    const update = () => {
      const next = !document.querySelector(SHEET_SELECTOR)
      if (next === wanted) return
      wanted = next
      setVisible(wanted)
    }

    wanted = !document.querySelector(SHEET_SELECTOR)
    if (widgetNodes) setVisible(wanted)
    else if (!loading) loadWidget()

    const observer = new MutationObserver(update)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["role", "aria-modal"],
    })

    return () => {
      observer.disconnect()
      wanted = false
      setVisible(false)
    }
  }, [])

  return null
}
