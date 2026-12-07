// 本物の現場ボードの画面の部品を写したもの。変えたのは読み込み先だけ
"use client";
import { useState } from "react";
import { Case, Member, nameOf } from "../lib/types.ts";
import { SCHEDULE_KINDS, type ScheduleItem, bandsOn, columnsOf, personDay } from "../lib/schedule.ts";
import { WEEKDAYS, clock, dayTitle, weekOf } from "../lib/dates.ts";
import type { DayNote } from "./Schedule";

/**
 * 予定の1日（案C・スマホ）。自分（最初）／全員／ほかの人を選び、その人の工事と予定を時刻の順に並べる。
 * 週の帯で同じ週の別の日へ移る（日付を持つのは入れ物の Schedule.tsx）。右下の ＋ で入れる。
 */
export default function ScheduleList({
  me, members, cases, items, day, today, note, onDay, onOpen, onAdd,
}: {
  me: Member;
  members: Member[];
  cases: Case[];
  items: ScheduleItem[];
  day: string;
  /** 端末の今日（YYYY-MM-DD）。週の帯で印を付ける */
  today: string;
  note: DayNote;
  onDay: (day: string) => void;
  onOpen: (item: ScheduleItem) => void;
  onAdd: () => void;
}) {
  // 見る人。null は全員
  const [pick, setPick] = useState<string | null>(me.id);
  const bands = bandsOn(cases, day);
  // ほかの人は、担当に出す人と、その日に予定か工事がある人（時間割の列と同じ）
  const people = columnsOf(members, items, bands).filter((m) => m.id !== me.id);
  // 選んでいた人が並びから外れたら（別の日に移った、など）自分に戻す
  const who = pick === null || pick === me.id || people.some((m) => m.id === pick) ? pick : me.id;
  const works = who === null ? [...bands.values()].flat() : bands.get(who) ?? [];
  const list = personDay(items, who);

  return (
    <div>
      <div className="whosw sd-who" role="group" aria-label="表示する人">
        <button className={who === me.id ? "on" : ""} aria-pressed={who === me.id} onClick={() => setPick(me.id)}>自分</button>
        <button className={who === null ? "on" : ""} aria-pressed={who === null} onClick={() => setPick(null)}>全員</button>
        {people.map((m) => (
          <button key={m.id} className={who === m.id ? "on" : ""} aria-pressed={who === m.id} onClick={() => setPick(m.id)}>
            {m.short_name}
          </button>
        ))}
      </div>

      <div className="sd-week" role="group" aria-label="同じ週の日を選ぶ">
        {weekOf(day).map((d, i) => (
          <button key={d} className={`${d === day ? "on" : ""} ${d === today ? "today" : ""}`}
            aria-pressed={d === day} aria-label={dayTitle(d)} onClick={() => onDay(d)}>
            <small>{WEEKDAYS[(i + 1) % 7]}</small>
            <b className="tabnum">{Number(d.slice(8))}</b>
          </button>
        ))}
      </div>

      {note ? (
        <p className="sched-empty" style={note.error ? { color: "var(--crit)" } : undefined}>{note.text}</p>
      ) : (
        <>
          {works.length > 0 && (
            <div className="sd-works">
              {works.map((c) => (
                <div key={c.id} className="sd-band">
                  {c.work_name}{who === null ? `（${nameOf(members, c.assignee_id)}）` : ""}
                </div>
              ))}
            </div>
          )}

          {list.length === 0 ? (
            <p className="sched-empty">
              {who === null ? "この日の予定はありません。" : `${who === me.id ? "自分" : `${nameOf(members, who)} さん`}の予定はありません。`}
            </p>
          ) : (
            <div className="sd-list">
              {list.map((i) => {
                const k = SCHEDULE_KINDS[i.kind];
                // 見ている人だけが行く予定なら、名前は出さない
                const names = i.attendees.length === 1 && i.attendees[0] === who
                  ? "" : i.attendees.map((id) => nameOf(members, id)).join("・");
                return (
                  <button key={i.id} className="sd-row" onClick={() => onOpen(i)}>
                    <span className="sd-time tabnum">
                      {i.start_time === null ? (
                        <b>終日</b>
                      ) : (
                        <>
                          <b>{clock(i.start_time)}</b>
                          <small>{i.end_time === null ? "未定" : clock(i.end_time)}</small>
                        </>
                      )}
                    </span>
                    <span className="sd-card" style={{ boxShadow: `inset 3px 0 0 ${k.edge}` }}>
                      <span className="sd-card-h">
                        <span className="sd-tag" style={{ background: k.bg, color: k.fg }}>{k.label}</span>
                        {names && <small>{names}</small>}
                      </span>
                      <b>{i.title}</b>
                      {i.note && <small>{i.note}</small>}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      <button className="sd-fab" onClick={onAdd}>＋ 予定を入れる</button>
    </div>
  );
}
