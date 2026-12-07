"use client"

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react"
import Link from "next/link"
import { CLARITY_CONSENT_KEY, discardPendingClarityEvents, initializeClarity } from "./clarity"

type Consent = "pending" | "granted" | "denied"

const CONSENT_EVENT = "kizashi:analytics-consent"
// 帯が出ている間だけ、帯の高さを <html> に置く。帯に隠れたくない画面（現場ボードの見本）が読む
const CONSENT_HEIGHT_VAR = "--consent-band-h"

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback)
  window.addEventListener(CONSENT_EVENT, callback)
  return () => {
    window.removeEventListener("storage", callback)
    window.removeEventListener(CONSENT_EVENT, callback)
  }
}

function getConsent(): Consent {
  const saved = window.localStorage.getItem(CLARITY_CONSENT_KEY)
  return saved === "granted" || saved === "denied" ? saved : "pending"
}

export default function ClarityAnalytics() {
  const consent = useSyncExternalStore(subscribe, getConsent, () => null)
  const bandRef = useRef<HTMLElement>(null)

  // 描く前に1回入れ、折り返しで高さが変わるたびに入れ直す。帯が消えたら外す
  useLayoutEffect(() => {
    const band = bandRef.current
    if (!band) return
    const root = document.documentElement
    const publish = () => root.style.setProperty(CONSENT_HEIGHT_VAR, `${band.offsetHeight}px`)
    publish()
    const observer = new ResizeObserver(publish)
    observer.observe(band)
    return () => {
      observer.disconnect()
      root.style.removeProperty(CONSENT_HEIGHT_VAR)
    }
  }, [consent])

  useEffect(() => {
    if (consent === "granted") {
      initializeClarity()
    } else if (consent === "denied") {
      discardPendingClarityEvents()
    }
  }, [consent])

  if (consent !== "pending") return null

  const grant = () => {
    window.localStorage.setItem(CLARITY_CONSENT_KEY, "granted")
    initializeClarity()
    window.dispatchEvent(new Event(CONSENT_EVENT))
  }

  const deny = () => {
    window.localStorage.setItem(CLARITY_CONSENT_KEY, "denied")
    discardPendingClarityEvents()
    window.dispatchEvent(new Event(CONSENT_EVENT))
  }

  return (
    <aside ref={bandRef} className="analytics-consent" aria-label="アクセス解析の設定">
      <div>
        <p>サイト改善のため、匿名の利用状況を計測します。</p>
        <span>
          フォームの入力内容は記録しません。 <Link href="/privacy">詳細</Link>
          {"　"}<span className="analytics-consent-note">ご案内メールのリンクからの閲覧記録は別です（<Link href="/privacy#link-tracking">詳細</Link>）</span>
        </span>
      </div>
      <div className="analytics-consent-actions">
        <button type="button" onClick={deny}>許可しない</button>
        <button className="consent-primary" type="button" onClick={grant}>許可する</button>
      </div>
    </aside>
  )
}
