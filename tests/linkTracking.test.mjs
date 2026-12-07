// app/components/linkTracking.ts の試験（ブラウザの代わりに window を偽物にする）
// 使い方: node --test tests/
import test from "node:test"
import assert from "node:assert/strict"

const { C_PATTERN, LINK_CODE_SCRIPT, VIEW_LOG_URL, readLinkCode, sendInit, sendLinkEvent, trackedPath } = await import("../app/components/linkTracking.ts")

// app/layout.tsx の <head> で描画前に走るスクリプトを、偽物の window の上で走らせる
const runHeadScript = new Function(LINK_CODE_SCRIPT)

function fakeStorage() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  }
}

function fakeWindow(href, { storage = fakeStorage() } = {}) {
  const win = {
    location: { href },
    replaced: 0,
    history: {
      state: null,
      replaceState(_state, _title, url) {
        win.replaced += 1
        win.location.href = new URL(url, win.location.href).href
      },
    },
    matchMedia: () => ({ matches: false }),
  }
  Object.defineProperty(win, "sessionStorage", {
    get() {
      if (storage === "blocked") throw new Error("SecurityError")
      return storage
    },
  })
  globalThis.window = win
  return win
}

test("c は <No.>-<英小文字と数字6字> だけ", () => {
  assert.ok(C_PATTERN.test("1234-k3f9ab"))
  assert.ok(!C_PATTERN.test("1234"))
  assert.ok(!C_PATTERN.test("1234-K3F9AB"))
  assert.ok(!C_PATTERN.test("1234567-k3f9ab"))
  assert.ok(!C_PATTERN.test("1234-k3f9a"))
  assert.ok(!C_PATTERN.test("1234-k3f9ab<"))
})

test("描画前のスクリプトは、形の確かめに C_PATTERN をそのまま使い、URL から来た値を含まない固定の文字列", () => {
  assert.ok(LINK_CODE_SCRIPT.includes(String(C_PATTERN)))
  assert.ok(!LINK_CODE_SCRIPT.includes("1234-"))
  assert.ok(!/<\/script/i.test(LINK_CODE_SCRIPT))
})

test("正しい c は描画前に残して URL から外す。ほかのクエリと # は残す", () => {
  const win = fakeWindow("https://kizashiatelier.com/genba?x=1&c=1234-k3f9ab#top")
  runHeadScript()
  assert.equal(win.location.href, "https://kizashiatelier.com/genba?x=1#top")
  assert.equal(readLinkCode(), "1234-k3f9ab")
  // 次のページでは URL に c が無くても、残した c を使う。c が無ければ URL には触らない
  win.location.href = "https://kizashiatelier.com/genba/demo"
  runHeadScript()
  assert.equal(win.replaced, 1)
  assert.equal(readLinkCode(), "1234-k3f9ab")
})

test("形が違う c は使わないが、URL からは外す", () => {
  const win = fakeWindow("https://kizashiatelier.com/genba?c=1234")
  runHeadScript()
  assert.equal(win.location.href, "https://kizashiatelier.com/genba")
  assert.equal(readLinkCode(), "")
})

test("sessionStorage が使えなくても、URL の c を使う（このタブのメモリに置く）", () => {
  const win = fakeWindow("https://kizashiatelier.com/genba?c=77-abc123", { storage: "blocked" })
  runHeadScript()
  assert.equal(win.location.href, "https://kizashiatelier.com/genba")
  assert.equal(readLinkCode(), "77-abc123")
  // 置いていった場所は読んだら消す。同じタブで画面を移っても、メモリの c を使う
  assert.equal(Object.keys(win).some((k) => k.startsWith("__kizashi")), false)
  assert.equal(readLinkCode(), "77-abc123")
})

test("読む側は URL に触らない（c を外すのは描画前のスクリプトだけ）", () => {
  const win = fakeWindow("https://kizashiatelier.com/genba?c=5-zzz999")
  readLinkCode()
  assert.equal(win.replaced, 0)
  assert.equal(win.location.href, "https://kizashiatelier.com/genba?c=5-zzz999")
})

test("受け口の URL が空のあいだは送らない", () => {
  fakeWindow("https://kizashiatelier.com/genba")
  let sent = 0
  globalThis.fetch = async () => { sent += 1 }
  sendLinkEvent("1234-k3f9ab", "view", "/genba")
  if (!VIEW_LOG_URL) assert.equal(sent, 0)
})

test("パスは / ・ /genba ・ /genba/demo の3つにそろえる", () => {
  assert.equal(trackedPath("/genba/"), "/genba")
  assert.equal(trackedPath("/genba.html"), "/genba")
  assert.equal(trackedPath("/genba/demo"), "/genba/demo")
  assert.equal(trackedPath(""), "/")
  assert.equal(trackedPath("/privacy"), null)
})

test("送るときは Cookie を付けない（credentials: omit）・keepalive・no-cors", () => {
  const init = sendInit('{"c":"1-abc123"}')
  assert.equal(init.credentials, "omit")
  assert.equal(init.keepalive, true)
  assert.equal(init.mode, "no-cors")
  assert.equal(init.method, "POST")
})
