"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { trackClarityEvent } from "./clarity"
import { readLinkCode, sendLinkEvent, trackedPath } from "./linkTracking"

const VISIBLE_MS = 3000
const TICK_MS = 250

// c は描画前に app/layout.tsx の LINK_CODE_SCRIPT が URL から外して残している。ここはそれを読んで送るだけ
export default function LinkBeacon() {
  const pathname = usePathname()

  useEffect(() => {
    const c = readLinkCode()
    const p = trackedPath(window.location.pathname)
    if (p === "/genba" || p === "/genba/demo") trackClarityEvent("genba_page", { lp: "genba" })
    if (!c || !p) return

    // 画面に出ていた時間の合計が3秒になったら1回送る
    let visibleMs = 0
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      if (document.visibilityState === "visible") visibleMs += now - last
      last = now
      if (visibleMs < VISIBLE_MS) return
      sendLinkEvent(c, "view", p)
      if (p === "/genba/demo") sendLinkEvent(c, "demo", p)
      window.clearInterval(timer)
    }, TICK_MS)

    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest("a, [data-cta]") : null
      if (!target) return
      const href = target.getAttribute("href") ?? ""
      if (target.hasAttribute("data-cta") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        sendLinkEvent(c, "cta", p)
      }
    }
    document.addEventListener("click", onClick, true)

    return () => {
      window.clearInterval(timer)
      document.removeEventListener("click", onClick, true)
    }
  }, [pathname])

  return null
}
