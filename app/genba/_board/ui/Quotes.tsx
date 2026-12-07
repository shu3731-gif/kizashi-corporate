// 本物の現場ボードの見積一覧を写して直したもの。直したのは「＋ 見積依頼を登録」をなくすことだけ（busy は呼ぶ側がいつも false を渡す）
"use client";
import { useState } from "react";
import { Case, Member, QUOTE_LABEL, nameOf, ofWho } from "../lib/types.ts";
import { yen } from "../lib/progress.ts";
import { type Move, compareDue, compareSubmitted, dueHeading, forwardOf, stageOf, submittedHeading } from "../lib/stage.ts";
import { md, parseIsoDate, today } from "../lib/dates.ts";
import WhoSwitch, { type Who } from "./WhoSwitch";

type Part = "open" | "sent";

const WEEKDAY = ["日", "月", "火", "水", "木", "金", "土"];

/** 10/12（月）。読めない日付は空 */
function dayText(iso: string | null): string {
  const d = parseIsoDate(iso);
  return d ? `${md(d)}（${WEEKDAY[d.getDay()]}）` : "";
}

/** 9/26 提出。提出日が分からなければ空 */
function sentOn(iso: string | null): string {
  const d = iso ? new Date(iso) : null;
  return d && !isNaN(d.getTime()) ? `${md(d)} 提出` : "";
}

/**
 * 見積一覧。「見積中」（提出期限の近い順）と「提出済み・受注待ち」（提出の古い順）。
 * 行のボタンは lib/stage.ts の前へ（小さく出すだけのものは除く）。押したあとの扱いは onMove（DemoApp.tsx）が決める。
 */
export default function Quotes({
  members, cases, who, busy, onOpen, onMove,
}: {
  members: Member[];
  cases: Case[];
  who: Who;
  busy: boolean;
  onOpen: (id: string) => void;
  onMove: (c: Case, m: Move) => void;
}) {
  const [part, setPart] = useState<Part>("open");
  const mine = ofWho(cases, who.id);
  const open = mine.filter((c) => stageOf(c) === "quoting").sort(compareDue);
  const sent = mine.filter((c) => stageOf(c) === "submitted").sort(compareSubmitted);
  const now = today();

  const TABS: { key: Part; label: string; n: number }[] = [
    { key: "open", label: "見積中", n: open.length },
    { key: "sent", label: "提出済み・受注待ち", n: sent.length },
  ];

  /**
   * 1行。左の見出し（badge と date）、工事名、右の担当と添え書き（aside）、行のボタン。
   * ボタンは Move が書く値を持っているので、ここは押したことを知らせるだけ。
   */
  function row(c: Case, badge: { cls: string; text: string }, date: string, aside: string) {
    return (
      <div key={c.id} className="rrow">
        <button className="rmain" onClick={() => onOpen(c.id)}>
          <span className="rdue">
            <span className={`due ${badge.cls}`}>{badge.text}</span>
            <small className="tabnum">{date}</small>
          </span>
          <span className="rname">
            {c.property && <span className="prop">{c.property}</span>}
            <b>{c.work_name}</b>
            <small>{c.client}</small>
          </span>
          <span className="rside">
            <span className="rwho">{nameOf(members, c.assignee_id)}</span>
            <small className="tabnum">{aside}</small>
          </span>
        </button>
        <div className="ract">
          {forwardOf(c).filter((m) => !m.minor).map((m) => (
            <button key={m.label} className={`rbtn rbtn-${m.to}`} disabled={busy} onClick={() => onMove(c, m)}>
              {m.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="board-top">
        <div>
          <div className="h">見積一覧</div>
        </div>
        <div className="head-r">
          <WhoSwitch who={who} />
        </div>
      </div>

      <div className="ptabs" role="tablist" aria-label="見積の段階">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={part === t.key}
            className={`subtab ${part === t.key ? "on" : ""}`} onClick={() => setPart(t.key)}>
            {t.label}<span className="tabnum">{t.n}</span>
          </button>
        ))}
      </div>

      <div className="rows">
        {part === "open" ? (
          open.length === 0 ? <p className="empty">見積中の案件はありません。</p> : open.map((c) => {
            const d = dueHeading(c.due_on, now);
            return row(c, { cls: `due-${d.tone}`, text: d.text }, dayText(c.due_on), QUOTE_LABEL[c.quote_status]);
          })
        ) : (
          sent.length === 0 ? <p className="empty">提出済みで、返事待ちの案件はありません。</p> : sent.map((c) => {
            const h = submittedHeading(c.submitted_at, now);
            return row(c, { cls: h.stale ? "due-stale" : "due-normal", text: h.text }, sentOn(c.submitted_at), yen(c.amount_yen));
          })
        )}
      </div>
    </>
  );
}
