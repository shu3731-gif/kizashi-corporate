// 本物の現場ボードの画面の部品を写したもの。変えたのは読み込み先だけ
"use client";
import { useMemo, useState } from "react";
import { Case, Member, isAssignable, nameOf } from "../lib/types.ts";
import { WEEKDAYS, addDays, dayDiff, md, parseIsoDate, thisMonday, today } from "../lib/dates.ts";
import { statusLabel } from "../lib/progress.ts";

/**
 * 予定タブの「工期」。誰がどの現場にいるかを、案件そのものの日付から作る（見出しは入れ物の Schedule.tsx が出す）。
 *   - 施工：着工日〜完工予定日（受注した案件。着工前でも出す）
 *   - 仮予定：受注前の案件に工期が入っているとき（枠線）
 *   - 見積：提出期限の1日（回答待ちを除く見積中の案件）
 */

type Span = 3 | 7 | 14 | 31;
const SPANS: [Span, string][] = [[3, "3日"], [7, "1週"], [14, "2週"], [31, "1ヶ月"]];

type Bar = { start: number; end: number; label: string; kind: "fill" | "outline"; title: string };
type Row = { key: string; label: string; sub?: string; bars: Bar[] };

function barsOf(c: Case, who: string, base: Date, span: number, axis: "person" | "site"): Bar[] {
  const out: Bar[] = [];
  const won = c.quote_status === "won";
  const s = parseIsoDate(c.start_on);
  const e = parseIsoDate(c.end_on);
  if (s && e && e >= s) {
    const a = dayDiff(base, s);
    const b = dayDiff(base, e);
    if (b >= 0 && a <= span - 1) {
      out.push({
        start: Math.max(0, a), end: Math.min(span - 1, b),
        label: axis === "person"
          ? (won ? c.work_name : `仮 ${c.work_name}`)
          : (won ? who : `仮予定 ${who}`),
        kind: won ? "fill" : "outline",
        title: `${c.work_name}　${won ? statusLabel(c) : "受注前の仮予定"}　${md(s)}〜${md(e)}　担当 ${who}`,
      });
    }
  }
  const d = parseIsoDate(c.due_on);
  if (!won && c.quote_status !== "submitted" && d) {
    const x = dayDiff(base, d);
    if (x >= 0 && x <= span - 1) {
      out.push({
        start: x, end: x,
        label: axis === "person" ? `期限 ${c.work_name}` : `提出期限 ${who}`,
        kind: "outline",
        title: `${c.work_name}　見積の提出期限 ${md(d)}　担当 ${who}`,
      });
    }
  }
  return out;
}

export default function SchedulePeriod({ cases, members }: { cases: Case[]; members: Member[] }) {
  const [axis, setAxis] = useState<"person" | "site">("person");
  const [span, setSpan] = useState<Span>(7);
  const base = useMemo(() => thisMonday(), []);
  const todayOffset = dayDiff(base, today());

  const rows: Row[] = useMemo(() => {
    if (axis === "person") {
      // 選べる人に加えて、ボードの案件を今担当している人も並べる（選べなくなっても担当の案件を消さない）
      const assigned = new Set(cases.map((c) => c.assignee_id));
      return members.filter((m) => isAssignable(m) || assigned.has(m.id)).map((m) => {
        const bars = cases
          .filter((c) => c.assignee_id === m.id)
          .flatMap((c) => barsOf(c, m.short_name, base, span, "person"));
        return { key: m.id, label: m.short_name, sub: m.title ?? undefined, bars };
      });
    }
    return cases
      .map((c) => ({ c, bars: barsOf(c, nameOf(members, c.assignee_id), base, span, "site") }))
      .filter((x) => x.bars.length > 0)
      .map(({ c, bars }) => ({ key: c.id, label: c.work_name, sub: c.client ?? undefined, bars }));
  }, [axis, cases, members, base, span]);

  const anyBar = rows.some((r) => r.bars.length > 0);
  const dense = span === 31;
  const labW = axis === "person" ? 76 : 150;
  const cellW = dense ? 26 : span === 3 ? 96 : 40;
  const gc = `${labW}px repeat(${span}, minmax(${cellW}px, 1fr))`;
  const minW = labW + span * cellW + 24;

  function barLabel(b: Bar) {
    if (!dense) return b.label;
    const days = b.end - b.start + 1;
    if (days >= 5) return b.label;
    if (days >= 3) return b.label.slice(0, 2);
    return b.label.slice(0, 1);
  }

  return (
    <>
      <div className="schead">
        <div className="subtabs">
          <button className={`subtab ${axis === "person" ? "on" : ""}`} onClick={() => setAxis("person")}>担当者ごと</button>
          <button className={`subtab ${axis === "site" ? "on" : ""}`} onClick={() => setAxis("site")}>現場ごと</button>
        </div>
        <div className="wk">
          {SPANS.map(([v, label]) => (
            <button key={v} className={span === v ? "on" : ""} onClick={() => setSpan(v)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="sched">
        {rows.length === 0 ? (
          <p className="sched-empty">
            この期間に予定の入った現場はありません。受注した案件に着工日と完工予定日を入れるか、見積中の案件に提出期限を入れると、ここに表示されます。
          </p>
        ) : (
          <div style={{ minWidth: minW }}>
            <div className="grid-h" style={{ gridTemplateColumns: gc }}>
              <div />
              {Array.from({ length: span }, (_, i) => {
                const d = addDays(base, i);
                const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                const weekStart = i > 0 && d.getDay() === 1;
                return (
                  <div
                    key={i}
                    className={`dcell ${isWeekend ? "we" : ""} ${i === todayOffset ? "today" : ""}`}
                    style={weekStart ? { borderLeft: "1px solid var(--line2)" } : undefined}
                  >
                    {!dense && <div className="wd">{WEEKDAYS[d.getDay()]}</div>}
                    <div className="dd tabnum" style={dense ? { fontSize: 11, marginTop: 0 } : undefined}>
                      {(dense && d.getDate() === 1) || i === 0 ? md(d) : d.getDate()}
                    </div>
                  </div>
                );
              })}
            </div>

            {rows.map((r) => (
              <div key={r.key} className="grid-r" style={{ gridTemplateColumns: gc, gridAutoFlow: "row dense" }}>
                <div className="rowlab">
                  <span>
                    {r.label}
                    {r.sub ? <small>{r.sub}</small> : null}
                  </span>
                </div>
                {r.bars.map((b, bi) => (
                  <div
                    key={bi}
                    className={`seg-bar ${b.kind}`}
                    title={b.title}
                    style={{
                      gridColumn: `${b.start + 2} / ${b.end + 3}`,
                      height: dense ? 22 : 28,
                      paddingLeft: dense ? 6 : 12,
                    }}
                  >
                    <span style={dense ? { fontSize: 11 } : undefined}>{barLabel(b)}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="legend">
        <div><span className="lg fill" />施工（着工日〜完工予定日）</div>
        <div><span className="lg" style={{ border: "1.5px solid var(--ink)" }} />受注前の仮予定（工期を入れた案件）</div>
        <div><span className="lg" style={{ border: "1.5px solid var(--ink)" }} />見積の提出期限</div>
      </div>
      <p className="sched-note">
        {anyBar || rows.length === 0 ? "" : "この期間には、どの担当者にも予定が入っていません。"}
        予定は案件の日付（着工日・完工予定日・提出期限）から自動で作っています。
      </p>
    </>
  );
}
