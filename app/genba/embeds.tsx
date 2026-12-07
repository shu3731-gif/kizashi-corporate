import { type CSSProperties, Fragment } from "react"
import { type Case, QUOTE_LABEL, nameOf } from "./_board/lib/types.ts"
import { SCHEDULE_KINDS, personDay } from "./_board/lib/schedule.ts"
import { clock, dayTitle, iso, today } from "./_board/lib/dates.ts"
import { caseActual, casePlanned, delayColor, periodOf, photoCount, urgency } from "./_board/lib/progress.ts"
import { compareDue, dueHeading, isClosedStage, stageOf } from "./_board/lib/stage.ts"
import { buildDemo } from "./_board/demoData.ts"
import "./embed.css"

/*
 * 紹介ページ（/genba）に直に描く、見本の画面の TOP の一部（読むだけ。押せるものは無い）。
 * 形とクラス名は本物の TOP（_board/ui/TodaySchedule.tsx・Top.tsx）と同じ。見た目は embed.css（.gb-embed の中だけに効く）。
 * 変えたのは、見出しを h2 から p にしたこと（紹介ページの見出しの並びに入れない）、ボタンを押せない span にしたこと、
 * 字を語の切れ目でしか折らないこと、工事中の線を動かせるよう2枚に分けたこと（灰の線の上に、遅れの色の線を重ねる）。
 * 動き（gp-play）は genba.css の「動き」。
 *
 * サーバー部品で、書き出しのときに1回だけ描く（ブラウザでは描き直さない）。日付は撮影と同じ見本日 2026-12-08（火）で固定。
 * 工期の予定の進みと急かす文言は、本物の関数（lib/progress.ts）がその時の今日で数えるので、同じ並びのデータを
 * 書き出しの日の今日で作り直して数える（日数の差しか見ないので、見本日で数えたのと同じ値になる）。
 */
const SAMPLE_DAY = new Date(2026, 11, 8)
const SAMPLE_ISO = iso(SAMPLE_DAY)
const SAMPLE = buildDemo(SAMPLE_DAY)
const OPEN = SAMPLE.cases.filter((c) => !isClosedStage(stageOf(c)))
const LIVE = new Map(buildDemo(today()).cases.map((c) => [c.id, c]))
const live = (c: Case) => LIVE.get(c.id) ?? c

/** 子の順番（genba.css の動きが、これで少しずつずらす） */
const order = (i: number) => ({ "--i": i }) as CSSProperties

/** 語の切れ目でだけ折る。区切るのは、空白・「（」の前・「・」の後だけ（その間では改行しない） */
function Words({ text }: { text: string }) {
  return text.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {word.split(/(?=（)|(?<=・)/).map((part, j) => <span key={j} className="gp-ph">{part}</span>)}
    </Fragment>
  ))
}

/** TOP の「今日の予定」（全体） */
export function TodayEmbed() {
  const list = personDay(SAMPLE.items.filter((i) => i.on_date === SAMPLE_ISO), null)
  return (
    <div className="gb-embed gp-play gp-play-today" role="img" aria-label="今日の予定（見本）。時刻の順に、予定の種類ごとの色の札が並んでいる">
      <div className="tsec sd-today">
        <div className="tsec-h">
          <p className="tsec-t">今日の予定<small className="tabnum">{dayTitle(SAMPLE_ISO)}</small></p>
          <span className="link-btn">予定を見る ›</span>
        </div>
        <div className="sd-chips">
          {list.map((i, n) => {
            const k = SCHEDULE_KINDS[i.kind]
            return (
              <div key={i.id} className="sd-chip" style={{ background: k.bg, color: k.fg, ...order(n) }}>
                <b className="tabnum">{i.start_time === null ? "終日" : clock(i.start_time)}</b>
                <span>{k.label}</span>
                <b><Words text={i.title} /></b>
                <small><Words text={i.attendees.map((id) => nameOf(SAMPLE.members, id)).join("・")} /></small>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** TOP の「見積中（提出期限が近い順）」 */
export function QuotesEmbed() {
  const quotes = OPEN.filter((c) => stageOf(c) === "quoting").sort(compareDue)
  return (
    <div className="gb-embed gp-play gp-play-quotes" role="img" aria-label="見積中の一覧（見本）。期限切れ・今日まで・あと1日などの札が、提出期限の近い順に並んでいる">
      <div className="tsec">
        <div className="tsec-h">
          <span className="tsec-tag tsec-quote">見積</span>
          <p className="tsec-t"><span className="gp-ph">見積中</span><span className="gp-ph tsec-sub">（提出期限が近い順）</span></p>
          <span className="link-btn">見積一覧へ ›</span>
        </div>
        {quotes.map((c, n) => {
          const d = dueHeading(c.due_on, SAMPLE_DAY)
          return (
            <div key={c.id} className="trow" style={order(n)}>
              <span className={`due due-${d.tone}`}>{d.text}</span>
              <span className="rname">
                {c.property && <span className="prop"><Words text={c.property} /></span>}
                <b><Words text={c.work_name} /></b>
                <small><Words text={[c.client, QUOTE_LABEL[c.quote_status]].filter(Boolean).join("・")} /></small>
              </span>
              <span className="rwho">{nameOf(SAMPLE.members, c.assignee_id)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** TOP の「工事中」。遅れている現場は、灰の線（bar-fill）の上に遅れの色の線（bar-tone）を重ねる */
export function WorksEmbed() {
  const works = OPEN.filter((c) => stageOf(c) === "working")
  return (
    <div className="gb-embed gp-play gp-play-works" role="img" aria-label="工事中の一覧（見本）。現場ごとに進み具合の線があり、遅れている現場は線が橙や赤になっている">
      <div className="tsec">
        <div className="tsec-h">
          <span className="tsec-tag tsec-work">工事</span>
          <p className="tsec-t">工事中</p>
          <span className="link-btn">工事一覧へ ›</span>
        </div>
        {works.map((c, n) => {
          const a = caseActual(c)
          const p = casePlanned(live(c))
          const color = delayColor(a, p)
          const late = color !== "var(--ink)"
          const u = urgency(live(c))
          const steps = c.steps.length
          const period = periodOf(c)
          const note = [steps > 0 ? `工程 ${c.steps.filter((s) => s.actual >= 100).length}/${steps}` : null, `写真 ${photoCount(c)}枚`]
            .filter(Boolean).join("・")
          return (
            <div key={c.id} className="trow trow-work" style={order(n)}>
              <span className="rname">
                {c.property && <span className="prop"><Words text={c.property} /></span>}
                <span className="twork-h">
                  <b><Words text={c.work_name} /></b>
                  <span className="rwho">{nameOf(SAMPLE.members, c.assignee_id)}</span>
                </span>
              </span>
              {(period || steps > 0) && (
                <span className="twork-line">
                  <span className="tabnum">{period}</span>
                  {steps > 0 && (
                    <>
                      <span className="bar">
                        <i className="bar-fill" style={{ width: `${a}%`, background: late ? "var(--faint)" : color }} />
                        {late && <i className="bar-tone" style={{ width: `${a}%`, background: color }} />}
                        {p !== null && <span className="plan" style={{ left: `${p}%` }} />}
                      </span>
                      <b className="tabnum bar-num" style={{ color }}>{a}%</b>
                    </>
                  )}
                </span>
              )}
              <span className="twork-note">
                <span>{note}</span>
                {u.text && <span className="urge" style={{ color: u.color }}>{u.text}</span>}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
