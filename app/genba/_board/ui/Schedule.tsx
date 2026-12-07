// 本物の現場ボードの予定の画面を写して直したもの。直したのは、自分で読むのをやめて受け取った予定を期間で絞ること（読み込み中・失敗が無いので note はいつも null）と、最初に開く表示（initialView）を足したことだけ
"use client";
import { useState } from "react";
import { Case, Member } from "../lib/types.ts";
import { type ScheduleItem, weekDays } from "../lib/schedule.ts";
import { dayTitle, iso, shiftDay, spanTitle, today, weekOf } from "../lib/dates.ts";
import SchedulePeriod from "./SchedulePeriod";
import ScheduleDay from "./ScheduleDay";
import ScheduleWeek from "./ScheduleWeek";
import ScheduleList from "./ScheduleList";

export type View = "day" | "week" | "period";

/** 予定を表や一覧の代わりに出す一言（読み込み中・読めなかった）。読めていれば null（見本ではいつも null） */
export type DayNote = { text: string; error: boolean } | null;

/** 日付の送り。‹ › で前後の日（週）へ、「今日」で今日を含むところへ */
function DateNav({
  unit, title, atToday, onStep, onToday,
}: {
  unit: "日" | "週";
  title: string;
  /** もう今日（今週）を見ている */
  atToday: boolean;
  onStep: (dir: -1 | 1) => void;
  onToday: () => void;
}) {
  return (
    <div className="sd-nav">
      <button className="sd-step" aria-label={`前の${unit}`} onClick={() => onStep(-1)}>‹</button>
      {/* 週の見出しは月をまたぐと長くなるので、送っても ‹ › が動かない幅を取る */}
      <h2 className={`tabnum ${unit === "週" ? "sd-span" : ""}`}>{title}</h2>
      <button className="sd-step" aria-label={`次の${unit}`} onClick={() => onStep(1)}>›</button>
      <button className="ghost-btn" disabled={atToday} onClick={onToday}>今日</button>
    </div>
  );
}

/**
 * 予定タブの入れ物。「1日」（最初に開く）「週」「工期」を切り替える。週はパソコンだけ（スマホでは切り替えを出さない）。
 * 1日はその日、週はその週（月〜日）の予定を、受け取った予定から絞る。
 * 1日は、パソコンでは時間割（ScheduleDay）、スマホでは一覧（ScheduleList）に同じ予定を渡す。
 * 週は、パソコンでは週の表（ScheduleWeek）。週のままスマホの幅に縮んだら、その日の分だけを1日の一覧に渡す。
 * どちらを出すかは CSS（859px）で決める。
 * 書き込みは DemoApp.tsx が持つ。ここは入れる・直す画面を開いてもらうだけ。
 */
export default function Schedule({
  me, members, cases, items: all, initialView, onAdd, onOpen,
}: {
  me: Member;
  members: Member[];
  cases: Case[];
  /** 予定（見ている範囲の分を絞って出す） */
  items: ScheduleItem[];
  /** 開いたときの表示。開いたあとの切り替えはこの中で持つ */
  initialView: View;
  /** 予定を入れる画面を開く。日付の初期値は、いま見ている日 */
  onAdd: (day: string) => void;
  onOpen: (item: ScheduleItem) => void;
}) {
  const [view, setView] = useState<View>(initialView);
  // 読む範囲を決める表示。「工期」は予定を読まないので、直前の1日／週の範囲を保つ（工期を挟んで戻っても読み直さない）
  const [listView, setListView] = useState<"day" | "week">(initialView === "week" ? "week" : "day");
  function show(v: View) {
    setView(v);
    if (v !== "period") setListView(v);
  }
  // 「今日」は端末の日付。週を見ているあいだも、スマホの一覧のために日を持つ（週は day を含む週）
  const [day, setDay] = useState(() => iso(today()));
  const now = iso(today());

  // 週は、並べる日（weekDays）が月〜土でも月〜日を読む。スマホの一覧は日曜にも移れるので、day がいつも範囲に入る
  const week = weekOf(day);
  const days = weekDays(day);
  const [from, to] = listView === "week" ? [week[0], week[week.length - 1]] : [day, day];

  const note: DayNote = null;
  const items = all.filter((i) => i.on_date >= from && i.on_date <= to);
  const dayItems = items.filter((i) => i.on_date === day);

  const dayNav = (
    <DateNav unit="日" title={dayTitle(day)} atToday={day === now}
      onStep={(dir) => setDay(shiftDay(day, dir))} onToday={() => setDay(now)} />
  );

  return (
    <>
      <div className="board-top">
        <div>
          <div className="h">誰がどの現場にいるか</div>
        </div>
        {/* スマホの1日（週のまま縮んだときも）は、一覧の右下の ＋ から入れる */}
        <div className={`head-r ${view !== "period" ? "sd-pc" : ""}`}>
          <button className="ghost-btn" onClick={() => onAdd(day)}>＋ 予定を入れる</button>
        </div>
      </div>

      <div className="ptabs">
        {/* 週のままスマホの幅に縮んだときは1日の一覧を出すので、スマホでは「1日」を選んだ見た目にする */}
        <button className={`subtab ${view === "day" ? "on" : view === "week" ? "sd-sp-on" : ""}`} onClick={() => show("day")}>1日</button>
        <button className={`subtab sd-pc ${view === "week" ? "on" : ""}`} onClick={() => show("week")}>週</button>
        <button className={`subtab ${view === "period" ? "on" : ""}`} onClick={() => show("period")}>工期</button>
      </div>

      {view === "period" ? (
        <SchedulePeriod cases={cases} members={members} />
      ) : (
        <>
          {view === "day" ? dayNav : (
            <>
              <div className="sd-pc">
                <DateNav unit="週" title={spanTitle(days[0], days[days.length - 1])} atToday={week[0] === weekOf(now)[0]}
                  onStep={(dir) => setDay(shiftDay(day, dir * 7))} onToday={() => setDay(now)} />
              </div>
              <div className="sd-sp">{dayNav}</div>
            </>
          )}
          <div className="sd-pc">
            {view === "day" ? (
              <ScheduleDay members={members} cases={cases} items={dayItems} day={day} note={note} onOpen={onOpen} />
            ) : (
              <ScheduleWeek members={members} cases={cases} items={items} days={days} today={now} note={note} onOpen={onOpen} />
            )}
          </div>
          <div className="sd-sp">
            <ScheduleList
              me={me} members={members} cases={cases} items={dayItems} day={day} today={now} note={note}
              onDay={setDay} onOpen={onOpen} onAdd={() => onAdd(day)}
            />
          </div>
        </>
      )}
    </>
  );
}
