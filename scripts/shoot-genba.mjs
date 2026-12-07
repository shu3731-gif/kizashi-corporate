// 現場ボードの紹介ページ（/genba）に載せる画面の画像を撮る。見本の画面（/genba/demo）を Playwright で開いて撮り、
// WebP にして public/genba-shots/ に書き出す。幅と高さは app/genba/shots.json に書く（紹介ページの <img> が読む）
// ビルドとは別。見本の画面を変えたときだけ撮り直す
// 使い方: 開発サーバーを立ち上げてから  npm run shots:genba
//         別の場所で開いているときは      BASE_URL=http://localhost:3010 npm run shots:genba
// 「今日の予定」「見積中」「工事中」は画像にせず、紹介ページが本物の部品と同じ形で直に描く（app/genba/embeds.tsx）
import { chromium } from "playwright"
import { mkdirSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { join } from "node:path"
import { DEMO_FEATURED_CASE } from "../app/genba/_board/demoData.ts"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "")
const OUT_DIR = join(ROOT, "public/genba-shots")
const SIZES_FILE = join(ROOT, "app/genba/shots.json")

// 撮る時刻。紹介ページの文言に日付は書かないので、いつ撮り直してもよい
const NOW = new Date("2026-12-08T08:30:00+09:00")
const MAX_BYTES = 250 * 1024
const MAX_TOTAL = 1200 * 1024
const QUALITY = 0.85

/**
 * 撮るもの。scale は端末の画素の倍率。どれも2倍で撮り、そのままを 2x、半分を 1x にする
 *   画面全体：top-pc は紹介ページで画面の文字が読めるよう、狭い 1180 幅で撮る（画面の部品が相対的に大きく写る）
 *   部品だけ（element）：縦に切れないよう、画面の高さを広く取る
 *   （部品は流れる枠 .main の中にあり、枠に収まらない分は写らない。週の表は 900px の高さに収まらないので 1400px で撮る）
 *   週の表（week）：今日の列の色を抜いた表（week-pc）と、色の付いた今日の列だけ（week-today）の2枚。
 *   紹介ページは表を出したあとに今日の列を重ねて「今日の色が入る」動きを見せる。重ねる位置（表の幅に対する左端と幅の %）は shots.json の box
 */
const SHOTS = [
  { id: "top-pc", query: "?tab=top", width: 1180, height: 740, scale: 2 },
  { id: "sched-sp", query: "?tab=sched", width: 390, height: 844, scale: 2 },
  { id: "case-sp", query: `?tab=works&open=${DEMO_FEATURED_CASE}`, width: 390, height: 844, scale: 2 },
  { id: "week-pc", query: "?tab=sched&view=week", width: 1440, height: 1400, scale: 2, element: ".sd-pc .sd-table", week: true },
]
const OG = { query: "?tab=top", width: 1200, height: 630 }

// 今日の列の色（board.css の .sd-wday.today・.sd-wcell.today）を、ほかの平日の列と同じ見た目に戻す
const PLAIN_TODAY = ".sd-wday.today{background:none !important;color:#3A3A3C !important;font-weight:500 !important}.sd-wcell.today{background:none !important}"

/** PNG の幅と高さ（IHDR） */
function pngSize(buf) {
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)]
}

async function open(browser, { query, width, height, scale = 1 }) {
  const phone = width < 768
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    isMobile: phone,
    hasTouch: phone,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    colorScheme: "light",
    reducedMotion: "reduce",
  })
  // 解析の同意の帯は出さない
  await context.addInitScript(() => window.localStorage.setItem("kizashi-analytics-consent-v1", "denied"))
  const page = await context.newPage()
  await page.clock.setFixedTime(NOW)
  await page.goto(`${BASE_URL}/genba/demo${query}`)
  await page.waitForSelector(".shell")
  // 見本の帯は、紹介ページの画像には入れない。閉じたドロワー（画面の右の外）の影が右の端に写り込むのも消す
  await page.addStyleTag({ content: ".gb-band{display:none !important}.gb-app .drawer:not(.on){box-shadow:none !important}" })
  // ドロワーを開くと、中の最初のボタンにフォーカスが移る。その枠は画像に入れない
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur() })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  return { context, page }
}

/** 撮った PNG を、chromium の canvas で WebP にする（大きさを変えるときもここで縮める） */
async function toWebp(page, png, width, height) {
  const url = await page.evaluate(async ({ b64, width, height, quality }) => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d")
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(img, 0, 0, width, height)
    return canvas.toDataURL("image/webp", quality)
  }, { b64: png.toString("base64"), width, height, quality: QUALITY })
  if (!url.startsWith("data:image/webp")) throw new Error("この chromium は WebP に書き出せませんでした")
  return Buffer.from(url.slice(url.indexOf(",") + 1), "base64")
}

const browser = await chromium.launch()
try {
  const converter = await browser.newPage()
  const files = []
  const sizes = {}

  for (const shot of SHOTS) {
    const { context, page } = await open(browser, shot)
    if (shot.element) {
      const [h, room] = await page.locator(shot.element).first().evaluate((e) => [e.getBoundingClientRect().height, e.closest(".main").clientHeight])
      if (h > room) throw new Error(`${shot.id} は流れる枠（高さ ${room}px）に収まらず、下が切れます。height を広げてください`)
    }
    const shots = []
    if (shot.week) {
      // 色の付いた今日の列だけを先に撮り、表に対する位置を % で控える。そのあと色を抜いて表を撮る
      const table = page.locator(shot.element).first()
      const box = await table.evaluate((t) => {
        const r = t.getBoundingClientRect()
        const d = t.querySelector(".sd-wday.today")?.getBoundingClientRect()
        return d ? { x: d.left, y: r.top, width: d.width, height: r.height, left: (d.left - r.left) / r.width, w: d.width / r.width } : null
      })
      if (!box) throw new Error("週の表に今日の列がありません")
      shots.push({ id: "week-today", png: await page.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: box.height } }),
        box: [Number((box.left * 100).toFixed(3)), Number((box.w * 100).toFixed(3))] })
      await page.addStyleTag({ content: PLAIN_TODAY })
    }
    shots.push({
      id: shot.id,
      png: shot.element ? await page.locator(shot.element).first().screenshot() : await page.screenshot(),
    })
    await context.close()
    for (const s of shots) {
      const [w2, h2] = pngSize(s.png)
      const w1 = Math.round(w2 / 2)
      const h1 = Math.round((h2 * w1) / w2)
      files.push({ name: `${s.id}-2x.webp`, data: await toWebp(converter, s.png, w2, h2) })
      files.push({ name: `${s.id}-1x.webp`, data: await toWebp(converter, s.png, w1, h1) })
      sizes[s.id] = s.box ? { "1x": [w1, h1], "2x": [w2, h2], box: s.box } : { "1x": [w1, h1], "2x": [w2, h2] }
    }
  }

  const og = await open(browser, OG)
  files.push({ name: "og.png", data: await og.page.screenshot() })
  await og.context.close()

  // 容量の上限。超えたら書き出さない（前の画像を残す）
  const total = files.reduce((a, f) => a + f.data.length, 0)
  const over = files.filter((f) => f.data.length > MAX_BYTES)
  for (const f of files) console.log(`${f.name.padEnd(18)} ${(f.data.length / 1024).toFixed(1).padStart(7)} KB`)
  console.log(`${"合計".padEnd(16)} ${(total / 1024).toFixed(1).padStart(7)} KB`)
  if (over.length > 0 || total > MAX_TOTAL) {
    throw new Error(`容量の上限を超えました（1枚 ${MAX_BYTES / 1024}KB・合計 ${MAX_TOTAL / 1024}KB まで）。書き出していません`)
  }

  mkdirSync(OUT_DIR, { recursive: true })
  for (const f of files) writeFileSync(join(OUT_DIR, f.name), f.data)
  writeFileSync(SIZES_FILE, `${JSON.stringify(sizes, null, 2)}\n`)
  console.log(`書き出しました: public/genba-shots/（${files.length}枚）と app/genba/shots.json`)
} finally {
  await browser.close()
}
