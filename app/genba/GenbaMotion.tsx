"use client"

import { useEffect } from "react"
import { MOTION_CLASS, READY_ATTR } from "./motion"

/**
 * 紹介ページ（/genba）の動きを動かす。描くものは無い。
 *   ヘッダー：ページの先頭（.gp-top）が画面から外れたら is-scrolled（うしろをぼかした白と細い下線に替わる）
 *   見えたら1回だけ is-in を付ける：.gp-rv（自分が現れる）、.gp-rv-group（子が順に現れる）、.gp-play（見本の動き）
 * 動きの中身は genba.css の「動き」。印（gp-motion）が無いときは is-in を付けない（最初から全部見えている）
 */
export default function GenbaMotion() {
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute(READY_ATTR, "")
    if (!("IntersectionObserver" in window)) return

    const head = document.querySelector(".genba-page .gp-head")
    const top = document.querySelector(".genba-page .gp-top")
    const headObserver = new IntersectionObserver(([entry]) => head?.classList.toggle("is-scrolled", !entry.isIntersecting))
    if (top) headObserver.observe(top)

    let seen: IntersectionObserver | null = null
    if (root.classList.contains(MOTION_CLASS)) {
      // 要素の上の端が、画面の下から 12% の線を越えたら
      seen = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add("is-in")
          observer.unobserve(entry.target)
        }
      }, { rootMargin: "0px 0px -12% 0px" })
      for (const el of document.querySelectorAll(".genba-page :is(.gp-rv, .gp-rv-group, .gp-play)")) seen.observe(el)
    }

    // 印（gp-js・gp-motion）は外さない。効くのは .genba-page の中だけなので、ほかのページへ移っても見た目は変わらない
    return () => {
      headObserver.disconnect()
      seen?.disconnect()
    }
  }, [])

  return null
}
