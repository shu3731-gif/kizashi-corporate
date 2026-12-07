// 本物の現場ボードの工事一覧を写して直したもの。直したのは「竣工済み」のタブと、それを開く仕組みをなくすことだけ
"use client";
import { useState } from "react";
import { Case, Member, nameOf, ofWho } from "../lib/types.ts";
import { caseActual, casePlanned, delayColor, periodOf, photoCount, stepPlanned, urgency } from "../lib/progress.ts";
import { type Move, canStart, forwardOf, stageOf } from "../lib/stage.ts";
import WhoSwitch, { type Who } from "./WhoSwitch";

export type WorksPart = "won" | "working";

/**
 * 工事一覧。「受注工事」（着工前）「工事中」。
 * 受注工事は着工（工期が決まっていなければ「工期・工程を決める」）、工事中は竣工。書く値は lib/stage.ts の前へが持っている。
 * 写真は枚数だけ、原価は出さない。
 */
export default function Works({
  members, cases, who, busy, initialPart, onOpen, onPlan, onMove,
}: {
  members: Member[];
  cases: Case[];
  who: Who;
  busy: boolean;
  /** 開いたときの段階。開いたあとの切り替えはこの中で持つ */
  initialPart: WorksPart;
  onOpen: (id: string) => void;
  onPlan: (id: string) => void;
  onMove: (c: Case, m: Move) => void;
}) {
  const [part, setPart] = useState<WorksPart>(initialPart);
  const mine = ofWho(cases, who.id);
  const won = mine.filter((c) => stageOf(c) === "won");
  const working = mine.filter((c) => stageOf(c) === "working");

  const TABS: { key: WorksPart; label: string; n: number | null }[] = [
    { key: "won", label: "受注工事", n: won.length },
    { key: "working", label: "工事中", n: working.length },
  ];

  function card(c: Case) {
    const beforeStart = stageOf(c) === "won";
    const moves = forwardOf(c).filter((m) => !m.minor);
    const period = periodOf(c);
    const a = caseActual(c);
    const p = casePlanned(c);
    const color = delayColor(a, p);
    const u = urgency(c);
    return (
      <article key={c.id} className="wcard">
        <div className="wcard-head">
          <button className="wcard-open" onClick={() => onOpen(c.id)}>
            {c.property && <span className="prop">{c.property}</span>}
            <b>{c.work_name}</b>
            <small>{[c.client, `担当 ${nameOf(members, c.assignee_id)}`].filter(Boolean).join("・")}</small>
          </button>
          <div className="ract">
            {moves.map((m) => (
              <button key={m.label} className={`rbtn rbtn-${m.to}`} disabled={busy} onClick={() => onMove(c, m)}>
                {m.label}
              </button>
            ))}
            {beforeStart && !canStart(c) && (
              <button className="rbtn rbtn-plan" disabled={busy} onClick={() => onPlan(c.id)}>工期・工程を決める</button>
            )}
          </div>
        </div>

        <div className="wcard-line">
          <span className="tabnum">{period && `工期 ${period}${beforeStart ? "（予定）" : ""}`}</span>
          {u.text && <span className="state" style={{ color: u.color }}>{u.text}</span>}
          {c.steps.length > 0 && <b className="tabnum" style={{ color }}>{a}%</b>}
        </div>
        {c.steps.length > 0 && (
          <div className="bar">
            <i style={{ width: `${a}%`, background: color }} />
            {p !== null && <span className="plan" style={{ left: `${p}%` }} />}
          </div>
        )}

        {c.steps.length > 0 && (
          <div className="wsteps">
            {c.steps.map((s, i) => {
              const sc = delayColor(s.actual, stepPlanned(c, i));
              return (
                <div key={s.id} className="wstep">
                  <span title={s.name}>{s.name}</span>
                  <span className="bar"><i style={{ width: `${s.actual}%`, background: sc }} /></span>
                  <span className="tabnum">{s.actual}%</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="wcard-foot">写真 {photoCount(c)}枚</div>
      </article>
    );
  }

  const list = part === "won" ? won : working;

  return (
    <>
      <div className="board-top">
        <div>
          <div className="h">工事一覧</div>
        </div>
        <div className="head-r">
          <WhoSwitch who={who} />
        </div>
      </div>

      <div className="ptabs" role="tablist" aria-label="工事の段階">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={part === t.key}
            className={`subtab ${part === t.key ? "on" : ""}`} onClick={() => setPart(t.key)}>
            {t.label}{t.n !== null && <span className="tabnum">{t.n}</span>}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="empty-list">{part === "won" ? "着工前の受注工事はありません。" : "工事中の現場はありません。"}</p>
      ) : (
        <div className="wgrid">{list.map(card)}</div>
      )}
    </>
  );
}
