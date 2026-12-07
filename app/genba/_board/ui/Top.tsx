// 本物の現場ボードの TOP を写して直したもの。直したのは、version と「＋ 見積依頼を登録」をなくし、今日の予定に予定（items）を渡すことだけ
"use client";
import { Case, Member, QUOTE_LABEL, nameOf, ofWho } from "../lib/types.ts";
import { caseActual, casePlanned, delayColor, periodOf, photoCount, urgency } from "../lib/progress.ts";
import { compareDue, dueHeading, stageOf } from "../lib/stage.ts";
import { today } from "../lib/dates.ts";
import type { ScheduleItem } from "../lib/schedule.ts";
import type { Tab } from "./Shell";
import WhoSwitch, { type Who } from "./WhoSwitch";
import type { WorksPart } from "./Works";
import TodaySchedule from "./TodaySchedule";

/** 最初に開く画面。今日の予定と、見積中（提出期限の近い順）・工事中を、全体か担当者ごとに並べる */
export default function Top({
  members, cases, items, who, onOpen, onGo,
}: {
  members: Member[];
  cases: Case[];
  /** 予定（今日の予定がその日の分を絞る） */
  items: ScheduleItem[];
  who: Who;
  onOpen: (id: string) => void;
  /** 行き先のタブ。工事一覧は、最初に開く段階も渡す（見積一覧は見積中から始まる） */
  onGo: (tab: Tab, worksPart?: WorksPart) => void;
}) {
  const mine = ofWho(cases, who.id);
  const quotes = mine.filter((c) => stageOf(c) === "quoting").sort(compareDue);
  const works = mine.filter((c) => stageOf(c) === "working");
  const now = today();

  return (
    <>
      <div className="board-top">
        <div>
          <div className="h">いまの案件</div>
        </div>
        <div className="head-r">
          <WhoSwitch who={who} />
        </div>
      </div>

      <TodaySchedule members={members} items={items} who={who.id} onGo={() => onGo("sched")} />

      <div className="tgrid">
        <section className="tsec">
          <div className="tsec-h">
            <span className="tsec-tag tsec-quote">見積</span>
            <h2>見積中（提出期限が近い順）</h2>
            <button className="link-btn" onClick={() => onGo("quotes")}>見積一覧へ ›</button>
          </div>
          {quotes.length === 0 && <p className="empty">見積中の案件はありません。</p>}
          {quotes.map((c) => {
            const d = dueHeading(c.due_on, now);
            return (
              <button key={c.id} className="trow" onClick={() => onOpen(c.id)}>
                <span className={`due due-${d.tone}`}>{d.text}</span>
                <span className="rname">
                  {c.property && <span className="prop">{c.property}</span>}
                  <b>{c.work_name}</b>
                  <small>{[c.client, QUOTE_LABEL[c.quote_status]].filter(Boolean).join("・")}</small>
                </span>
                <span className="rwho">{nameOf(members, c.assignee_id)}</span>
              </button>
            );
          })}
        </section>

        <section className="tsec">
          <div className="tsec-h">
            <span className="tsec-tag tsec-work">工事</span>
            <h2>工事中</h2>
            <button className="link-btn" onClick={() => onGo("works", "working")}>工事一覧へ ›</button>
          </div>
          {works.length === 0 && <p className="empty">工事中の現場はありません。</p>}
          {works.map((c) => {
            const a = caseActual(c);
            const p = casePlanned(c);
            const color = delayColor(a, p);
            const u = urgency(c);
            const steps = c.steps.length;
            const period = periodOf(c);
            const note = [steps > 0 ? `工程 ${c.steps.filter((s) => s.actual >= 100).length}/${steps}` : null, `写真 ${photoCount(c)}枚`]
              .filter(Boolean).join("・");
            return (
              <button key={c.id} className="trow trow-work" onClick={() => onOpen(c.id)}>
                <span className="rname">
                  {c.property && <span className="prop">{c.property}</span>}
                  <span className="twork-h">
                    <b>{c.work_name}</b>
                    <span className="rwho">{nameOf(members, c.assignee_id)}</span>
                  </span>
                </span>
                {(period || steps > 0) && (
                  <span className="twork-line">
                    <span className="tabnum">{period}</span>
                    {steps > 0 && (
                      <>
                        <span className="bar">
                          <i style={{ width: `${a}%`, background: color }} />
                          {p !== null && <span className="plan" style={{ left: `${p}%` }} />}
                        </span>
                        <b className="tabnum" style={{ color }}>{a}%</b>
                      </>
                    )}
                  </span>
                )}
                <span className="twork-note">
                  <span>{note}</span>
                  {u.text && <span style={{ color: u.color }}>{u.text}</span>}
                </span>
              </button>
            );
          })}
        </section>
      </div>
    </>
  );
}
