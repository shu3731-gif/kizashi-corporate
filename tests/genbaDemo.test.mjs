// 現場ボードの見本の画面（app/genba）の試験。架空のデータの条件・使わない語・board.css の閉じ込め
// 使い方: node --test tests/*.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { join, relative } from "node:path"
import { homedir } from "node:os"

const ROOT = fileURLToPath(new URL("..", import.meta.url))

const { buildDemo, DEMO_FEATURED_CASE, DEMO_DAYS_BEFORE, DEMO_DAYS_AFTER } = await import("../app/genba/_board/demoData.ts")
const { today, iso, addDays, parseIsoDate } = await import("../app/genba/_board/lib/dates.ts")
const { SCHEDULE_KINDS, draftOf, readDraft } = await import("../app/genba/_board/lib/schedule.ts")
const { stageOf, dueHeading, submittedHeading } = await import("../app/genba/_board/lib/stage.ts")
const { caseActual, casePlanned, delayColor } = await import("../app/genba/_board/lib/progress.ts")

// 顧客名などの禁止語は、リポジトリの外のファイル（1行1語）から読む。ファイルが無い端末では、この検査だけ飛ばす
const BANNED_FILE = join(homedir(), ".config/kizashi/genba_banned_words.txt")
const BANNED = existsSync(BANNED_FILE)
  ? readFileSync(BANNED_FILE, "utf8").split(/\r?\n/).map((w) => w.trim()).filter(Boolean)
  : null

function textFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return textFiles(path)
    return /\.(ts|tsx|mjs|js|css|json|md)$/.test(name) ? [path] : []
  })
}

// 失敗したときも語そのものは出さず、禁止語ファイルの何行目の語かだけを出す
test("禁止語が app/genba と撮影の台本に無い", {
  skip: BANNED === null && "禁止語ファイル（~/.config/kizashi/genba_banned_words.txt）が無いので、この検査は飛ばす",
}, () => {
  assert.ok(BANNED.length > 0, "禁止語ファイルが空")
  const files = [...textFiles(join(ROOT, "app/genba")), join(ROOT, "scripts/shoot-genba.mjs")]
  assert.ok(files.length > 10)
  for (const file of files) {
    const text = readFileSync(file, "utf8")
    BANNED.forEach((word, i) => {
      assert.ok(!text.includes(word), `${relative(ROOT, file)} に、禁止語ファイルの ${i + 1} 語目がある`)
    })
  }
})

// 月〜日、月末、年末、うるう年の2月末
const DAYS = [
  [2026, 12, 7], [2026, 12, 8], [2026, 12, 9], [2026, 12, 10], [2026, 12, 11], [2026, 12, 12], [2026, 12, 13],
  [2026, 11, 30], [2026, 12, 31], [2027, 1, 31], [2027, 2, 28], [2028, 2, 29],
]

for (const [y, m, d] of DAYS) {
  test(`${y}-${m}-${d} を今日にした見本のデータ`, (t) => {
    // 進み具合の予定（lib/progress.ts）は端末の今日で測るので、時計ごと合わせる
    t.mock.timers.enable({ apis: ["Date"], now: new Date(y, m - 1, d, 8, 30).getTime() })
    const now = today()
    const day = iso(now)
    const { me, members, cases, items } = buildDemo(now)
    const staff = members.filter((x) => x.is_staff)

    assert.equal(me.name, "佐伯 健一")
    assert.equal(me.role, "admin")
    assert.equal(me.is_staff, false)
    assert.deepEqual(staff.map((x) => x.short_name), ["野口", "平田", "宮本", "川端", "今井"])

    // 予定：どれも本物の入力の線（readDraft）を通り、通した値が元の予定と同じ
    const ids = new Set(items.map((i) => i.id))
    assert.equal(ids.size, items.length, "予定の ID が重なっている")
    const memberIds = new Set(members.map((x) => x.id))
    const caseIds = new Set(cases.map((c) => c.id))
    for (const item of items) {
      const read = readDraft(draftOf(item, item.on_date, me.id))
      assert.ok("input" in read, `${item.title}: ${read.error}`)
      const { id, updated_at, ...rest } = item
      assert.ok(id && updated_at)
      assert.deepEqual(read.input, rest, `${item.title} が入力の線を通すと変わる`)
      assert.ok(item.kind in SCHEDULE_KINDS)
      assert.ok(item.attendees.every((a) => memberIds.has(a)))
      assert.ok(item.case_id === null || caseIds.has(item.case_id))
    }

    // 予定の範囲は今日の前6日〜後13日。今日のほかの日曜は2件まで
    const from = iso(addDays(now, -DEMO_DAYS_BEFORE))
    const to = iso(addDays(now, DEMO_DAYS_AFTER))
    assert.equal(DEMO_DAYS_BEFORE, 6)
    assert.equal(DEMO_DAYS_AFTER, 13)
    assert.ok(items.every((i) => i.on_date >= from && i.on_date <= to))
    for (let n = -DEMO_DAYS_BEFORE; n <= DEMO_DAYS_AFTER; n++) {
      const date = addDays(now, n)
      if (n !== 0 && date.getDay() === 0) {
        assert.ok(items.filter((i) => i.on_date === iso(date)).length <= 2, `${iso(date)}（日）の予定が多い`)
      }
    }

    // 今日：8件以上、自分の分3件以上、担当5人それぞれに1件以上
    const todays = items.filter((i) => i.on_date === day)
    assert.ok(todays.length >= 8, `今日の予定 ${todays.length}件`)
    assert.ok(todays.filter((i) => i.attendees.includes(me.id)).length >= 3)
    for (const s of staff) {
      assert.ok(todays.some((i) => i.attendees.includes(s.id)), `${s.short_name} に今日の予定が無い`)
    }

    // 案件：見積中6・提出済み2・受注工事2（工期あり・なし）・工事中3
    assert.equal(new Set(cases.map((c) => c.id)).size, cases.length)
    const of = (stage) => cases.filter((c) => stageOf(c) === stage)
    assert.equal(of("quoting").length, 6)
    assert.equal(of("submitted").length, 2)
    assert.equal(of("won").length, 2)
    assert.equal(of("working").length, 3)
    assert.equal(of("completed").length + of("lost").length, 0)
    assert.deepEqual(of("won").map((c) => c.start_on !== null && c.end_on !== null).sort(), [false, true])
    assert.ok(cases.every((c) => c.address === null))
    assert.ok(cases.some((c) => c.memo))

    // 提出期限の見出しに、期限切れ・今日まで・あと1日・あと n日 がそろう
    const dues = of("quoting").map((c) => dueHeading(c.due_on, now).text)
    for (const text of ["期限切れ", "今日まで", "あと1日"]) assert.ok(dues.includes(text), `「${text}」が無い`)
    assert.ok(dues.some((text) => /^あと([2-9]|\d{2,})日$/.test(text)))

    // 提出済みは、提出から5日と18日（14日を超えた方だけ色が変わる）
    const sent = of("submitted").map((c) => submittedHeading(c.submitted_at, now))
    assert.deepEqual(sent.map((h) => h.text).sort(), ["提出から18日", "提出から5日"])
    assert.deepEqual(sent.map((h) => h.stale).sort(), [false, true])

    // 工事中：予定どおり・やや遅れ（橙）・遅れ（赤）が1件ずつ。工種は3〜5、重みの合計は1
    const working = of("working")
    const colors = working.map((c) => delayColor(caseActual(c), casePlanned(c))).sort()
    assert.deepEqual(colors, ["var(--crit)", "var(--ink)", "var(--warn)"])
    for (const c of working) {
      assert.ok(c.steps.length >= 3 && c.steps.length <= 5)
      assert.ok(Math.abs(c.steps.reduce((a, s) => a + s.weight, 0) - 1) < 1e-9, `${c.work_name} の重みの合計`)
      assert.ok(parseIsoDate(c.start_on) && parseIsoDate(c.end_on))
    }
    assert.ok(working.some((c) => c.id === DEMO_FEATURED_CASE), "紹介ページから開く案件が工事中に無い")

    // 写真は種類だけ（画像は読まない）
    assert.ok(cases.some((c) => c.files.some((f) => f.kind === "photo")))
  })
}

// ────────────────────────────────── board.css の閉じ込め

/** 選択子の並び（a, b）を、括弧の外の , で分ける */
function splitList(prelude) {
  const out = []
  let depth = 0
  let cur = ""
  for (const ch of prelude) {
    if (ch === "(") depth++
    if (ch === ")") depth--
    if (ch === "," && depth === 0) {
      out.push(cur.trim())
      cur = ""
    } else {
      cur += ch
    }
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

/** 規則の選択子をすべて取り出す。@media の中も見る。@keyframes の中は見ない。入れ子の規則は見つけたら知らせる */
function selectorsOf(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "")
  const found = []
  const nested = []
  const stack = []
  let buf = ""
  for (const ch of text) {
    if (ch === "{") {
      const prelude = buf.trim()
      buf = ""
      const parent = stack.at(-1)
      if (parent === "rule") {
        nested.push(prelude)
        stack.push("skip")
      } else if (parent === "skip") {
        stack.push("skip")
      } else if (/^@(media|supports)\b/.test(prelude)) {
        stack.push("group")
      } else if (prelude.startsWith("@")) {
        stack.push("skip")
      } else {
        found.push(...splitList(prelude))
        stack.push("rule")
      }
    } else if (ch === "}") {
      stack.pop()
      buf = ""
    } else if (ch === ";") {
      buf = ""
    } else {
      buf += ch
    }
  }
  return { found, nested }
}

test("board.css は見本の画面（.gb-app）の中だけに効く", () => {
  const css = readFileSync(join(ROOT, "app/genba/_board/board.css"), "utf8")
  const { found, nested } = selectorsOf(css)
  assert.deepEqual(nested, [], "入れ子の規則がある")
  assert.ok(found.length > 300, `選択子が少ない（${found.length}）`)
  const scoped = /^(\.gb-app(?![\w-])|html:has\(\.gb-app(?![\w-])|body:has\(\.gb-app(?![\w-]))/
  for (const selector of found) {
    assert.ok(scoped.test(selector), `閉じ込められていない選択子: ${selector}`)
  }
})

test("閉じ込めの確かめ方が、外に効く選択子を見逃さない", () => {
  const { found, nested } = selectorsOf(`
    .gb-app .a, .gb-app :is(.b,.c)::after { color: red }
    @media (max-width: 859px) { .gb-app .d { x: y } .e { x: y } }
    @keyframes k { from { a: b } to { a: b } }
    .gb-app .f { .g { x: y } }
  `)
  assert.deepEqual(found, [".gb-app .a", ".gb-app :is(.b,.c)::after", ".gb-app .d", ".e", ".gb-app .f"])
  assert.deepEqual(nested, [".g"])
})
