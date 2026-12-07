// 本物の現場ボードの予定の入力画面を写して直したもの。直したのは、行き先の入力例を架空の現場名にしたことと、
// 見出しにドロワーの名前の id を付けたことだけ
"use client";
import { useState } from "react";
import { DRAWER_TITLE_ID } from "./Shell";
import { Case, Member, isAssignable, unassignableLabel } from "../lib/types.ts";
import {
  SCHEDULE_KINDS, type ScheduleDraft, type ScheduleInput, type ScheduleItem, type ScheduleKind, draftOf, pickTitle, readDraft,
} from "../lib/schedule.ts";
import { STAGE_NAME, stageOf } from "../lib/stage.ts";

const KINDS = Object.keys(SCHEDULE_KINDS) as ScheduleKind[];

/** 案件の選択肢の名前（物件名　工事名称（段階）） */
function caseLabel(c: Case): string {
  return `${c.property ? `${c.property}　` : ""}${c.work_name}（${STAGE_NAME[stageOf(c)]}）`;
}

/**
 * 予定を入れる・直す・消す。ドロワーに載せる（呼ぶ側が key に予定の ID か "new" を付けて、開くたびに作り直す）。
 * 入力の線は lib/schedule.ts の readDraft。通らないあいだはボタンを止め、理由をボタンに出す。
 * 保存・削除の結末は DemoApp.tsx が持つ。
 */
export default function ScheduleForm({
  item, day, me, members, cases, busy, onCancel, onSave, onRemove,
}: {
  item: ScheduleItem | null; // null なら新しく入れる
  /** 新しく入れるときの日付の初期値 */
  day: string;
  me: Member;
  members: Member[];
  /** 結びつけられる案件（ボードに載っている案件） */
  cases: Case[];
  busy: boolean;
  onCancel: () => void;
  onSave: (input: ScheduleInput) => void;
  onRemove: () => void;
}) {
  const [first] = useState(() => draftOf(item, day, me.id));
  const [d, setD] = useState<ScheduleDraft>(first);
  // 案件を選んで最後に自動で入れた題名（入れていなければ null）。選び直したときに入れ替えてよいかを pickTitle が決める
  const [autoTitle, setAutoTitle] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const read = readDraft(d);

  // 行く人の候補は、担当に選べる人と、開いたときの行く人（今は選べない人でも、外すまでは残す）
  const candidates = members.filter((m) => isAssignable(m) || first.attendees.includes(m.id));
  // 結びつけていた案件がボードに無い（決着した・削除された・見られない）ときも、選択肢に残す
  const lostCase = first.case_id !== null && !cases.some((c) => c.id === first.case_id) ? first.case_id : null;

  /** 案件を選ぶ。題名が空か自動で入れたままなら、その案件の物件名（無ければ工事名称）に入れ替える（pickTitle） */
  function pickCase(id: string) {
    const next = pickTitle(d.title, autoTitle, cases.find((x) => x.id === id) ?? null);
    setD({ ...d, case_id: id || null, title: next.title });
    setAutoTitle(next.auto);
  }

  function toggleAttendee(id: string) {
    setD({ ...d, attendees: d.attendees.includes(id) ? d.attendees.filter((x) => x !== id) : [...d.attendees, id] });
  }

  return (
    <div className="d-pad sd-form">
      <button className="d-close" onClick={onCancel}>‹ 閉じる</button>

      <h2 className="up-h" id={DRAWER_TITLE_ID}>{item ? "予定を直す" : "予定を入れる"}</h2>

      <div className="form">
        <div className="fl">
          <label>種類</label>
          <div className="sd-kinds">
            {KINDS.map((k) => {
              const v = SCHEDULE_KINDS[k];
              const on = d.kind === k;
              return (
                <button key={k} className={`sd-kind ${on ? "on" : ""}`} aria-pressed={on}
                  style={on ? { background: v.bg, color: v.fg, borderColor: v.edge } : undefined}
                  onClick={() => setD({ ...d, kind: k })}>
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="fl">
          <label htmlFor="sf-case">案件</label>
          <select id="sf-case" value={d.case_id ?? ""} onChange={(e) => pickCase(e.target.value)}>
            <option value="">案件なし（社内の予定など）</option>
            {lostCase && <option value={lostCase}>（終わった・見られない案件）</option>}
            {cases.map((c) => <option key={c.id} value={c.id}>{caseLabel(c)}</option>)}
          </select>
        </div>

        <div className="fl">
          <label htmlFor="sf-title">行き先・用件</label>
          <input id="sf-title" type="text" value={d.title} placeholder="例：花見台 共同住宅"
            onChange={(e) => setD({ ...d, title: e.target.value })} />
        </div>

        <div className="fl">
          <label htmlFor="sf-date">日付</label>
          <input id="sf-date" type="date" value={d.on_date} onChange={(e) => setD({ ...d, on_date: e.target.value })} />
        </div>

        <div className="fl">
          <button className="sd-switch" role="switch" aria-checked={d.all_day} onClick={() => setD({ ...d, all_day: !d.all_day })}>
            <span className={`sw ${d.all_day ? "on" : ""}`}><i /></span>
            終日
          </button>
          {!d.all_day && (
            <>
              <div className="date-two" style={{ marginTop: 8 }}>
                <div className="fl">
                  <label htmlFor="sf-start">開始</label>
                  <input id="sf-start" type="time" value={d.start_time} onChange={(e) => setD({ ...d, start_time: e.target.value })} />
                </div>
                <div className="fl">
                  <label htmlFor="sf-end">終わり</label>
                  <input id="sf-end" type="time" value={d.end_time} onChange={(e) => setD({ ...d, end_time: e.target.value })} />
                </div>
              </div>
              <p className="file-note">
                {d.end_time === "" ? "終わりは未定です。" : "終わりを空にすると「終わり未定」になります。"}
                {d.end_time !== "" && (
                  <button className="link-btn" style={{ marginLeft: 8 }} onClick={() => setD({ ...d, end_time: "" })}>
                    終わりを未定にする
                  </button>
                )}
              </p>
            </>
          )}
        </div>

        <div className="fl">
          <label>行く人</label>
          <div className="chips">
            {candidates.map((m) => {
              const off = unassignableLabel(m);
              return (
                <button key={m.id} className={`chip ${d.attendees.includes(m.id) ? "on" : ""}`}
                  aria-pressed={d.attendees.includes(m.id)} onClick={() => toggleAttendee(m.id)}>
                  {m.short_name}{m.id === me.id ? "（自分）" : ""}{off ? `（${off}）` : ""}
                </button>
              );
            })}
          </div>
        </div>

        <div className="fl">
          <label htmlFor="sf-note">メモ（任意）</label>
          <textarea id="sf-note" rows={3} value={d.note} placeholder="鍵の受け取り、持ち物など"
            onChange={(e) => setD({ ...d, note: e.target.value })} />
        </div>
      </div>

      {/* 消すかを確かめているあいだは保存しない（1度に1つだけ決めてもらう） */}
      <button className="primary" style={{ marginTop: 18 }} disabled={busy || confirmDel || "error" in read}
        onClick={() => { if ("input" in read) onSave(read.input); }}>
        {busy && !confirmDel ? "保存しています…" : "error" in read ? read.error : item ? "保存する" : "予定に入れる"}
      </button>
      <button className="sec" style={{ marginTop: 10 }} onClick={onCancel}>キャンセル</button>

      {item && (
        <div className="danger-zone">
          {confirmDel ? (
            <>
              <p className="modal-b" style={{ marginBottom: 14 }}>「{item.title}」の予定を消します。消した予定は元に戻せません。</p>
              <button className="danger-btn" disabled={busy} onClick={onRemove}>{busy ? "消しています…" : "消す"}</button>
              <button className="sec" style={{ marginTop: 10 }} onClick={() => setConfirmDel(false)}>やめる</button>
            </>
          ) : (
            <button className="danger-link" onClick={() => setConfirmDel(true)}>この予定を消す</button>
          )}
        </div>
      )}
    </div>
  );
}
