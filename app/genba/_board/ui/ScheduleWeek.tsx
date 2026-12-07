// 本物の現場ボードの画面の部品を写したもの。変えたのは読み込み先だけ
"use client";
import { Fragment } from "react";
import { Case, Member } from "../lib/types.ts";
import { SCHEDULE_KINDS, type ScheduleItem, layoutWeek } from "../lib/schedule.ts";
import { WEEKDAYS, clock } from "../lib/dates.ts";
import type { DayNote } from "./Schedule";

/** 名前の列の幅と、曜日の列の最小の幅。狭い画面では、表の中だけ横に動かして見る */
const NAME_W = 88;
const DAY_MIN = 120;

/**
 * 予定の1週間（案B・パソコン）。行は人、列は曜日（days。月曜から）。並べ方は lib/schedule.ts の layoutWeek が決める。
 * マスの中は、上から「その日いる工事」、その日の予定（時刻の順。終日は先頭）。予定を押すと onOpen。
 * items は days の外の日を含んでいてよい（入れ物は月〜日を読む）。
 */
export default function ScheduleWeek({
  members, cases, items, days, today, note, onOpen,
}: {
  members: Member[];
  cases: Case[];
  items: ScheduleItem[];
  days: string[];
  /** 端末の今日（YYYY-MM-DD）。その列に印を付ける */
  today: string;
  note: DayNote;
  onOpen: (item: ScheduleItem) => void;
}) {
  if (note) {
    return (
      <div className="sched">
        <p className="sched-empty" style={note.error ? { color: "var(--crit)" } : undefined}>{note.text}</p>
      </div>
    );
  }

  const { rows, free } = layoutWeek(members, cases, items, days);
  // 列の見出しと印。days は月曜から（weekDays）なので、i 番目の曜日は (i + 1) % 7
  const cols = days.map((d, i) => {
    const wd = (i + 1) % 7;
    return { day: d, label: `${Number(d.slice(8))}（${WEEKDAYS[wd]}）`, tone: d === today ? "today" : wd === 0 || wd === 6 ? "we" : "" };
  });
  const any = items.some((i) => days.includes(i.on_date));

  return (
    <>
      {free.length > 0 && (
        <div className="sd-free">
          担当が決まっていない工事
          {free.map(({ work, days: on }) => (
            <span key={work.id} className="sd-band">
              {work.work_name}（{on.length === days.length ? "この週ずっと" : on.map((d) => WEEKDAYS[(days.indexOf(d) + 1) % 7]).join("・")}）
            </span>
          ))}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="sched">
          <p className="sched-empty">担当に出す社員がいません。社員の「担当に出す」を確かめてください。</p>
        </div>
      ) : (
        <div className="sd-table">
          <div
            className="sd-grid"
            style={{
              gridTemplateColumns: `${NAME_W}px repeat(${cols.length}, minmax(${DAY_MIN}px, 1fr))`,
              minWidth: NAME_W + cols.length * DAY_MIN,
            }}
          >
            <div className="sd-corner" />
            {cols.map((c) => <div key={c.day} className={`sd-wday tabnum ${c.tone}`}>{c.label}</div>)}

            {rows.map(({ member, cells }) => (
              <Fragment key={member.id}>
                <div className="sd-wname">{member.short_name}</div>
                {cells.map((cell, i) => (
                  <div key={cell.day} className={`sd-wcell ${cols[i].tone}`}>
                    {cell.works.map((c) => <span key={c.id} className="sd-band" title={c.work_name}>{c.work_name}</span>)}
                    {cell.items.map((it) => {
                      const k = SCHEDULE_KINDS[it.kind];
                      const time = it.start_time === null ? "終日" : clock(it.start_time);
                      return (
                        <button key={it.id} className="sd-witem" style={{ background: k.bg, color: k.fg, boxShadow: `inset 3px 0 0 ${k.edge}` }}
                          title={`${time}　${k.label}　${it.title}`} onClick={() => onOpen(it)}>
                          <span><b className="tabnum">{time}</b>　{k.short}</span>
                          <span>{it.title}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      )}

      <div className="legend">
        {Object.values(SCHEDULE_KINDS).map((k) => (
          <div key={k.label}><span className="lg" style={{ background: k.bg, boxShadow: `inset 0 0 0 1px ${k.edge}` }} />{k.label}</div>
        ))}
        <div><span className="lg sd-lg-band" />その日いる工事（受注工事・工事中）</div>
      </div>
      {!any && <p className="sched-note">この週の予定はまだありません。</p>}
    </>
  );
}
