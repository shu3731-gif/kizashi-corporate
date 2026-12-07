// 本物の現場ボードの「今日の予定」を写して直したもの。
// 直したのは、自分で読む・読み込み中・失敗をなくし、受け取った予定を今日に絞ることだけ
"use client";
import { Member, nameOf } from "../lib/types.ts";
import { SCHEDULE_KINDS, type ScheduleItem, personDay } from "../lib/schedule.ts";
import { clock, dayTitle, iso, today } from "../lib/dates.ts";

/**
 * TOP の「今日の予定」。今日（端末の日付）の予定を、全体か、選んだ人が行く予定だけを時刻の順に並べる。
 * 直す・消すは予定タブで（「予定を見る」）。
 */
export default function TodaySchedule({
  members, items, who, onGo,
}: {
  members: Member[];
  /** 予定。今日の分だけを出す */
  items: ScheduleItem[];
  /** 全体（null）か、見る人の ID。TOP の切り替えと同じもの */
  who: string | null;
  onGo: () => void;
}) {
  const day = iso(today());
  const list = personDay(items.filter((i) => i.on_date === day), who);

  return (
    <section className="tsec sd-today">
      <div className="tsec-h">
        <h2>今日の予定<small className="tabnum">{dayTitle(day)}</small></h2>
        <button className="link-btn" onClick={onGo}>予定を見る ›</button>
      </div>
      {list.length === 0 ? (
        <p className="empty">今日の予定はありません。</p>
      ) : (
        <div className="sd-chips">
          {list.map((i) => {
            const k = SCHEDULE_KINDS[i.kind];
            return (
              <div key={i.id} className="sd-chip" style={{ background: k.bg, color: k.fg }}>
                <b className="tabnum">{i.start_time === null ? "終日" : clock(i.start_time)}</b>
                <span>{k.label}</span>
                <b>{i.title}</b>
                {who === null && <small>{i.attendees.map((id) => nameOf(members, id)).join("・")}</small>}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
