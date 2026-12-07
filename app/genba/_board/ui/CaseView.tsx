// 本物の現場ボードの案件のドロワーから、見本で読む部分と動かせる部分だけを、同じクラス名で書き直したもの。
// 無いもの：案件情報の編集・削除、書類と写真の追加・削除、原価と「工事｜原価」の切り替え、写真の拡大、メモの自動保存、見積書の添付の案内文
"use client";
import { useState } from "react";
import { Case, CaseFile, Member } from "../lib/types.ts";
import {
  amountWithTax, caseActual, casePlanned, delayColor, pillClass, stateWord, statusLabel, stepPlanned, urgency, yen,
} from "../lib/progress.ts";
import {
  type QuotingStatus, type Stage, type StatusPatch, QUOTING_STATUSES, backOf, canStart, forwardOf, isClosedStage, stageOf,
} from "../lib/stage.ts";
import { dayOf } from "../lib/dates.ts";
import Settle from "./Settle";
import { DRAWER_TITLE_ID } from "./Shell";

/**
 * 見積中の細かい状態（並びは lib/stage.ts の QUOTING_STATUSES）。段階は動かさない。
 * 提出完了・受注・失注は段階を動かすので、下のボタンに分けてある。
 */
const QUOTE_CHIPS: Record<QuotingStatus, string> = {
  requested: "受付", survey: "現調待ち", quoting: "見積作成中", maker_wait: "メーカー回答待ち", ready: "提出待ち", requote: "再見積",
};

/** 段階ごとの欄の見出し */
const STAGE_TITLE: Record<Stage, string> = {
  quoting: "いまの状態", submitted: "提出済み・受注待ち", won: "受注工事（着工前）", working: "工事中",
  completed: "竣工した案件", lost: "失注した案件",
};

/** 段階ごとの欄の説明。見積中は状態のチップの下に別に出すので無い */
function stageNote(c: Case, stage: Stage, total: number): string | null {
  const frozen = "竣工にすると、この案件は読むだけになります。";
  switch (stage) {
    case "quoting":
      return null;
    case "submitted":
      return "失注にすると、この案件は「過去の案件」に移ります。";
    case "won":
      if (!canStart(c)) return "工期を決めると着工できます。見積書から工種を作れます。短期の工事は工種なしでも進められます。";
      return `工期が決まっています（${c.steps.length > 0 ? `工種 ${c.steps.length}件` : "工種なし"}）。着工を押すと工事中に移ります。`;
    case "working":
      if (c.steps.length === 0) return `工種を分けていないため、着工と竣工だけで管理しています。${frozen}`;
      if (total < 100) return `工種の進みが100%でなくても竣工にできます。${frozen}`;
      return `すべての工種が完了しています。${frozen}`;
    case "completed":
    case "lost":
      return "終わった案件は読むだけです。直すときは、下のボタンで段階を戻してください。";
  }
}

export default function CaseView({
  c, members, onClose, onSetStep, onSetQuoteStatus, onMove, onPlan,
}: {
  c: Case;
  members: Member[];
  onClose: () => void;
  onSetStep: (caseId: string, stepId: string, actual: number) => void;
  /** 見積中の細かい状態のチップだけ。段階を動かすのは onMove */
  onSetQuoteStatus: (id: string, s: QuotingStatus) => void;
  /** 段階を動かす（前へ・戻す）。書く値は lib/stage.ts の forwardOf・backOf が決める */
  onMove: (patch: StatusPatch) => void;
  /** 工期・工程を決める（見本では、省いていることを伝えるだけ） */
  onPlan: () => void;
}) {
  // 選んでいる工種。値を入れても開いたまま（本物と同じ）
  const [selected, setSelected] = useState<string | null>(null);

  const stage = stageOf(c);
  const forward = forwardOf(c);
  const main = forward.filter((m) => !m.minor);
  const minor = forward.filter((m) => m.minor);
  const back = backOf(c);
  const startable = canStart(c);
  const closedStage = isClosedStage(stage);
  const showProgress = c.work_status === "in_progress" && c.steps.length > 0;
  const total = caseActual(c);
  const note = stageNote(c, stage, total);
  const plan = casePlanned(c);
  const cc = delayColor(total, plan);
  const u = urgency(c);
  const docs = c.files.filter((f) => f.kind !== "photo");
  const photos = c.files.filter((f) => f.kind === "photo");
  const period = c.start_on || c.end_on ? `${c.start_on ?? "未定"} 〜 ${c.end_on ?? "未定"}` : null;
  const assignee = members.find((m) => m.id === c.assignee_id)?.short_name ?? "未定";

  /** 書類を足した日と人 */
  function addedLine(f: CaseFile): string {
    return `${dayOf(f.added_at)}　${members.find((m) => m.id === f.added_by)?.short_name ?? ""}`;
  }

  return (
    <Settle className="d-pad">
      <button className="d-close" onClick={onClose}>‹ 閉じる</button>

      <div className="d-hero">
        <div className="d-hero-top">
          <span className={`stat-pill ${pillClass(c)}`}>{statusLabel(c)}</span>
          {u.text && <span className="state" style={{ color: u.color }}>{u.text}</span>}
        </div>
        <h2 className="d-title" id={DRAWER_TITLE_ID}>{c.work_name}</h2>
        <div className="d-meta">
          {c.client ?? "発注元 未設定"}{c.contact ? `　担当 ${c.contact}` : ""}　／　自社 {assignee}
        </div>

        {showProgress && (
          <>
            <div className="d-pct">
              <div className="n tabnum" style={{ color: cc }}>{total}<span style={{ fontSize: 20 }}>%</span></div>
              <div className="rr">
                {plan === null ? (
                  <div style={{ color: "var(--muted)" }}>予定 未設定</div>
                ) : (
                  <>
                    <div style={{ color: "var(--muted)" }}>予定 {plan}%</div>
                    <div style={{ color: stateWord(total, plan)[1] }}>{stateWord(total, plan)[0]}</div>
                  </>
                )}
              </div>
            </div>
            <div className="bar" style={{ marginTop: 16 }}>
              <i style={{ width: `${total}%`, background: cc }} />
              {plan !== null && <span className="plan" style={{ left: `${plan}%` }} />}
            </div>
          </>
        )}
      </div>

      <div className="kv-head">
        <span className="kt-lab" style={{ marginBottom: 0 }}>案件情報</span>
      </div>
      <div className="kv">
        {c.property && <div className="kv-row"><span className="k">物件名</span><span className="v">{c.property}</span></div>}
        {c.address && <div className="kv-row"><span className="k">現場住所</span><span className="v">{c.address}</span></div>}
        {c.due_on && <div className="kv-row"><span className="k">提出期限</span><span className="v tabnum">{c.due_on}</span></div>}
        {period && <div className="kv-row"><span className="k">工期</span><span className="v tabnum">{period}</span></div>}
        {c.amount_yen !== null && (
          <div className="kv-row">
            <span className="k">金額（税抜）</span>
            <span className="v tabnum">{yen(c.amount_yen)}<small className="tax">　税込 {yen(amountWithTax(c))}</small></span>
          </div>
        )}
        {c.content && <div className="kv-row col"><span className="k">工事内容</span><p className="v-body">{c.content}</p></div>}
        {!c.property && !c.address && !c.due_on && !period && c.amount_yen === null && !c.content && (
          <div className="kv-row"><span className="k" style={{ color: "var(--muted)" }}>まだ情報がありません。</span></div>
        )}
      </div>

      {/* ── 段階（前へ・戻す。書く値は lib/stage.ts） ── */}
      <div className="act">
        <div className="act-t">{STAGE_TITLE[stage]}</div>

        {stage === "quoting" && (
          <div className="chips">
            {QUOTING_STATUSES.map((s) => (
              <button key={s} className={`chip ${c.quote_status === s ? "on" : ""}`} onClick={() => onSetQuoteStatus(c.id, s)}>
                {QUOTE_CHIPS[s]}
              </button>
            ))}
          </div>
        )}

        {main.length > 0 && (
          <div className={main.length > 1 ? "two" : undefined} style={stage === "quoting" ? { marginTop: 16 } : undefined}>
            {main.map((m, i) => (
              <button key={m.label} className={i === 0 ? "primary" : "sec"} onClick={() => onMove(m.patch)}>
                {m.label}
              </button>
            ))}
          </div>
        )}

        {/* 着工の前に工期を決める。工期があっても、工種を作り直せるよう出しておく */}
        {stage === "won" && (
          <button className={startable ? "sec" : "primary"} style={startable ? { marginTop: 10 } : undefined} onClick={onPlan}>
            {startable ? "工期・工程を決め直す" : "工期・工程を決める"}
          </button>
        )}

        {note && <p className="act-n">{note}</p>}

        {/* 決着した案件は、戻すボタンが主な操作 */}
        {closedStage && back && (
          <button className="sec" style={{ marginTop: 14 }} onClick={() => onMove(back.patch)}>
            {back.label}
          </button>
        )}
        {!closedStage && (minor.length > 0 || back) && (
          <div className="act-links">
            {[...minor, ...(back ? [back] : [])].map((m) => (
              <button key={m.label} className="link-btn" onClick={() => onMove(m.patch)}>{m.label}</button>
            ))}
          </div>
        )}
      </div>

      {/* ── 工種進捗 ── */}
      {showProgress && (
        <div className="kt">
          <div className="kt-lab" style={{ marginBottom: 8 }}>工種ごとの進捗</div>
          <p className="step-note" style={plan === null ? { color: "var(--warn)" } : undefined}>
            {plan === null
              ? "工期が未設定のため、予定と比べられません。案件情報の編集から入れてください。"
              : "縦の線は予定の位置です。"}
          </p>
          {c.steps.map((s, i) => {
            const planned = stepPlanned(c, i);
            const scc = delayColor(s.actual, planned);
            const isSel = selected === s.id;
            return (
              <div key={s.id} className={`step ${isSel ? "sel" : ""}`} onClick={() => setSelected(isSel ? null : s.id)}>
                <div className="step-h">
                  <span>{s.name}</span>
                  <span className="tabnum" style={{ color: s.actual >= 100 ? "var(--muted)" : scc }}>
                    {s.actual >= 100 ? "完了" : s.actual}
                  </span>
                </div>
                <div className="bar" style={{ marginTop: 0 }}>
                  <i style={{ width: `${s.actual}%`, background: s.actual >= 100 ? "var(--ink)" : scc }} />
                  {planned !== null && planned < 100 && <span className="plan" style={{ left: `${planned}%` }} />}
                </div>
                {isSel && (
                  <div className="seg" onClick={(e) => e.stopPropagation()}>
                    {[["25", 25], ["50", 50], ["75", 75], ["完了", 100]].map(([lab, v]) => (
                      <button key={String(v)} className={s.actual === v ? "on" : ""}
                        onClick={() => onSetStep(c.id, s.id, v as number)}>{lab}</button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── 書類（名前だけ） ── */}
      <div className="kt">
        <div className="kt-lab">書類</div>
        {docs.length === 0 && <p className="empty">まだ添付されていません</p>}
        {docs.map((f) => (
          <div key={f.id} className="frow">
            <span className={`fkind k-${f.kind}`}>{f.kind === "request" ? "依頼書" : f.kind === "quote" ? "見積書" : "その他"}</span>
            <div className="fname">{f.original_name}<small>{addedLine(f)}</small></div>
          </div>
        ))}
      </div>

      {/* ── 写真（見本では画像を読まず、灰色の箱だけ） ── */}
      {photos.length > 0 && (
        <div className="kt">
          <div className="kt-lab">写真　{photos.length}枚</div>
          <div className="thumbs">
            {photos.map((f) => <div key={f.id} className="ph">見本</div>)}
          </div>
        </div>
      )}

      {/* ── 引き継ぎメモ（読むだけ） ── */}
      <div className="kt">
        <div className="kt-lab">引き継ぎメモ</div>
        <p className="v-body" style={{ whiteSpace: "pre-wrap" }}>
          {c.memo?.trim() ? c.memo : "メモはありません。"}
        </p>
      </div>
    </Settle>
  );
}
