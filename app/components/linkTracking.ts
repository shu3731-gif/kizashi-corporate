// 営業のご案内に載せたリンク（?c=<No.>-<署名>）の閲覧を、受け口（Google Apps Script）へ送る
// サイトでは c の形だけを確かめる。署名の照合は受け口で行う（鍵はサイトに置かない）
// c は描画より前に LINK_CODE_SCRIPT が URL から外す（Clarity や画面の部品が URL を読むころには残っていない）
// 受け口の URL が空のあいだは何も送らない
// sessionStorage はタブごとなので、別のタブで開き直すと c は引き継がない（仕様）

export const VIEW_LOG_URL = "https://script.google.com/macros/s/AKfycbySdMwh6A4YOMd3I-_ImmhH7q2WZ7XEn1T2PAsT17VAfR3cZXM8Mtp3U885brXtNYDQ/exec"

export const C_PATTERN = /^\d{1,6}-[a-z0-9]{6}$/
const C_STORAGE_KEY = "kizashi-link-c-v2"
// LINK_CODE_SCRIPT が sessionStorage に書けなかったときに c を置いていく場所。readLinkCode が読んだら消す
const C_HANDOFF_KEY = "__kizashiLinkC"
const SENT_STORAGE_PREFIX = "kizashi-link-sent-v2:"
const TRACKED_PATHS = ["/", "/genba", "/genba/demo"] as const
const SP_QUERY = "(max-width: 767px)"

export type LinkEvent = "view" | "demo" | "cta"
export type TrackedPath = (typeof TRACKED_PATHS)[number]

// sessionStorage が使えないとき（設定で止めている等）は、このタブの間だけここに持つ
let memoryCode = ""
const memorySent = new Set<string>()

function storage(): Storage | null {
  try {
    const store = window.sessionStorage
    const probe = `${C_STORAGE_KEY}:probe`
    store.setItem(probe, "1")
    store.removeItem(probe)
    return store
  } catch {
    return null
  }
}

// 末尾の / や .html を外して、受け口が受ける3つの形にそろえる。それ以外は null
export function trackedPath(pathname: string): TrackedPath | null {
  const normalized = pathname.replace(/\.html$/, "").replace(/\/+$/, "") || "/"
  return (TRACKED_PATHS as readonly string[]).includes(normalized) ? (normalized as TrackedPath) : null
}

// app/layout.tsx の <head> の先頭に置く、描画前のスクリプト。URL の c を読み、正しい形なら sessionStorage へ移し
// （書けなければ window[C_HANDOFF_KEY] に置き）、URL から外す（形が違っても URL からは外す）。
// 中身は上の定数だけで組んだ固定の文字列。URL から来た値を HTML に書き込まない
export const LINK_CODE_SCRIPT = `(function(){try{var u=new URL(window.location.href),c=u.searchParams.get("c");if(c===null)return;if(${C_PATTERN}.test(c)){try{window.sessionStorage.setItem(${JSON.stringify(C_STORAGE_KEY)},c)}catch(e){window[${JSON.stringify(C_HANDOFF_KEY)}]=c}}u.searchParams.delete("c");window.history.replaceState(window.history.state,"",u.pathname+u.search+u.hash)}catch(e){}})()`

// LINK_CODE_SCRIPT が残した c を返す。URL には触らない（c を外すのは LINK_CODE_SCRIPT だけ）
export function readLinkCode(): string {
  const w = window as unknown as Record<string, unknown>
  const handed = w[C_HANDOFF_KEY]
  if (handed !== undefined) {
    delete w[C_HANDOFF_KEY]
    if (typeof handed === "string" && C_PATTERN.test(handed)) memoryCode = handed
  }
  const store = storage()
  const saved = store ? store.getItem(C_STORAGE_KEY) ?? "" : memoryCode
  return C_PATTERN.test(saved) ? saved : ""
}

// Cookie を付けずに送る（sendBeacon は Cookie を付けるので使わない）。keepalive でページを離れても届くようにする
export function sendInit(body: string): RequestInit {
  return {
    method: "POST",
    mode: "no-cors",
    credentials: "omit",
    keepalive: true,
    headers: { "Content-Type": "text/plain" },
    body,
  }
}

// 同じ c・ev・p は、このタブで1回だけ送る
export function sendLinkEvent(c: string, ev: LinkEvent, p: TrackedPath) {
  if (!VIEW_LOG_URL || !C_PATTERN.test(c)) return
  const store = storage()
  const sentKey = `${SENT_STORAGE_PREFIX}${c}:${ev}:${p}`
  if (store?.getItem(sentKey) || memorySent.has(sentKey)) return
  memorySent.add(sentKey)
  store?.setItem(sentKey, "1")

  const dev = window.matchMedia(SP_QUERY).matches ? "sp" : "pc"
  const body = JSON.stringify({ c, ev, p, dev })
  try {
    fetch(VIEW_LOG_URL, sendInit(body)).catch(() => {})
  } catch {
    // 送れなくても画面の動きは変えない
  }
}
