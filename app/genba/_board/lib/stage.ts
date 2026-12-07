// 本物の現場ボードの同じ役目のファイルを写したもの（コードはそのまま、コメントは一部を省いた）。直すときは本物を直してから写し直す
// 拡張子つきで読むのは、試験が素の node でこのファイルを直接読むため（node は拡張子を補わない）
import type { Case, QuoteStatus, WorkStatus } from "./types.ts";
import { dayDiff, parseIsoDate } from "./dates.ts";

/**
 * 案件の段階と、段階を動かすボタンの決まり。
 * 段階は持たず、quote_status・work_status の組から決める。許される11通りの組は、6つの段階のどれか1つに必ず入る。
 * 前へ・戻すで書く値もここに1か所だけ置く。画面（一覧の行・案件画面）は呼ぶだけ。
 *
 * 試験は素の node で型を外してこのファイルを直接読むので、読み込むのは依存の無い lib/types.ts（型だけ）と lib/dates.ts だけ。
 */

/**
 * 案件の段階。
 *   quoting    見積中（見積中の6つ × none）
 *   submitted  提出済み・受注待ち
 *   won        受注工事（着工前）
 *   working    工事中
 *   completed  竣工済み（決着）
 *   lost       失注（決着）
 */
export type Stage = "quoting" | "submitted" | "won" | "working" | "completed" | "lost";

/** 段階の名前。取り消しの帯「『工事名』を〇〇へ移しました」にも使う */
export const STAGE_NAME: Record<Stage, string> = {
  quoting: "見積中", submitted: "提出済み・受注待ち", won: "受注工事", working: "工事中", completed: "竣工済み", lost: "失注",
};

/** 見積中の6つ */
export const QUOTING_STATUSES = [
  "requested", "survey", "quoting", "maker_wait", "ready", "requote",
] as const satisfies readonly QuoteStatus[];
/** 見積中の細かい状態。この中で動かしても段階は変わらない（案件画面のチップ） */
export type QuotingStatus = (typeof QUOTING_STATUSES)[number];

type Status = Pick<Case, "quote_status" | "work_status">;

const WON_STAGE: Record<WorkStatus, Stage> = { none: "won", in_progress: "working", done: "completed" };

export function stageOf(c: Status): Stage {
  switch (c.quote_status) {
    case "submitted":
      return "submitted";
    case "won":
      return WON_STAGE[c.work_status];
    case "lost":
      return "lost";
    default:
      return "quoting";
  }
}

/** 決着した段階か（closed_at が入っている案件と同じ） */
export function isClosedStage(s: Stage): boolean {
  return s === "completed" || s === "lost";
}

/** ボタン1回で書く値。1回に動かすのは、どちらか1列だけ */
export type StatusPatch =
  | { quote_status: QuoteStatus; work_status?: never }
  | { work_status: WorkStatus; quote_status?: never };

/** 書く列。StatusPatch はどちらか1列だけを持つ */
export function statusFieldOf(p: StatusPatch): "quote_status" | "work_status" {
  return p.quote_status !== undefined ? "quote_status" : "work_status";
}

/**
 * 段階を動かすボタン1つ。
 *   to     押したあとの段階
 *   patch  書く値
 *   undo   押す前に戻す値（同じ列の、押す前の値）。取り消しの帯の「元に戻す」が書く
 *   minor  案件画面に小さく出すだけで、一覧の行には出さない
 */
export type Move = { label: string; to: Stage; patch: StatusPatch; undo: StatusPatch; minor: boolean };

type Button = { label: string; patch: StatusPatch; minor?: true };

const FORWARD: Record<Stage, readonly Button[]> = {
  quoting: [
    { label: "提出完了", patch: { quote_status: "submitted" } },
    { label: "失注にする", patch: { quote_status: "lost" }, minor: true },
  ],
  submitted: [
    { label: "受注", patch: { quote_status: "won" } },
    { label: "失注", patch: { quote_status: "lost" } },
  ],
  won: [{ label: "着工", patch: { work_status: "in_progress" } }],
  working: [{ label: "竣工", patch: { work_status: "done" } }],
  completed: [],
  lost: [],
};

/** 戻すボタン（案件画面だけ）。段階ごとに1つまで。失注だけは案件によって変わる（backOf） */
const BACK: Record<Stage, Button | null> = {
  quoting: null,
  submitted: { label: "見積中に戻す", patch: { quote_status: "ready" } },
  won: { label: "受注を取り消す", patch: { quote_status: "submitted" } },
  working: { label: "着工前に戻す", patch: { work_status: "none" } },
  completed: { label: "工事中に戻す", patch: { work_status: "in_progress" } },
  lost: { label: "提出済みに戻す", patch: { quote_status: "submitted" } },
};

/** 見積中から失注にした案件（提出日が無い）は、出していないので提出済みではなく見積中に戻す */
const BACK_UNSENT_LOST: Button = { label: "見積中に戻す", patch: { quote_status: "ready" } };

function moveOf(c: Status, b: Button): Move {
  const undo: StatusPatch =
    b.patch.quote_status !== undefined ? { quote_status: c.quote_status } : { work_status: c.work_status };
  return { label: b.label, to: stageOf({ ...c, ...b.patch }), patch: b.patch, undo, minor: b.minor === true };
}

/**
 * 着工できるか。受注工事で、工期（着工日・完工予定日）が決まっていること。
 * 工期が無ければ、着工の代わりに「工期・工程を決める」を出す。工種は無くてよい（短期の工事）。
 */
export function canStart(c: Status & Pick<Case, "start_on" | "end_on">): boolean {
  return stageOf(c) === "won" && c.start_on !== null && c.end_on !== null;
}

/** 前へ進めるボタン。受注工事の着工は、工期が決まっているときだけ出す */
export function forwardOf(c: Status & Pick<Case, "start_on" | "end_on">): Move[] {
  const stage = stageOf(c);
  if (stage === "won" && !canStart(c)) return [];
  return FORWARD[stage].map((b) => moveOf(c, b));
}

/**
 * 戻すボタン。見積中には無い。失注は、提出日（submitted_at）が無ければ見積中に戻す。
 * 提出日は見積中から提出済みに入ったときに入るので、無い失注は一度も出していない。
 */
export function backOf(c: Status & Pick<Case, "submitted_at">): Move | null {
  const stage = stageOf(c);
  const b = stage === "lost" && c.submitted_at === null ? BACK_UNSENT_LOST : BACK[stage];
  return b ? moveOf(c, b) : null;
}

// ────────────────────────────────── 一覧の見出し

/** 提出からこの日数を超えたら、受注待ちの行の色を変える */
export const SUBMITTED_ALERT_DAYS = 14;

/**
 * 提出期限の見出し。today はその端末の今日の0時（lib/dates.ts の today()）。
 *   unset   期限が無い（期限未設定）
 *   over    期限を過ぎた（期限切れ）
 *   today   今日が期限（今日まで）
 *   soon    明日が期限（あと1日）
 *   normal  それより先（あと n日）
 */
export type DueTone = "unset" | "over" | "today" | "soon" | "normal";

export function dueHeading(due: string | null, today: Date): { text: string; tone: DueTone } {
  const d = parseIsoDate(due);
  if (!d) return { text: "期限未設定", tone: "unset" };
  const left = dayDiff(today, d);
  if (left < 0) return { text: "期限切れ", tone: "over" };
  if (left === 0) return { text: "今日まで", tone: "today" };
  return { text: `あと${left}日`, tone: left === 1 ? "soon" : "normal" };
}

/**
 * 提出からの日数の見出し。日数はその端末の日付で数える（提出した日が0日）。
 * 提出日が分からないときは「提出日 不明」で、色は変えない。
 * stale は SUBMITTED_ALERT_DAYS を超えたか。端末の時計が遅れて提出が未来に見えるときは0日に寄せる。
 */
export function submittedHeading(submittedAt: string | null, today: Date): { text: string; stale: boolean } {
  const at = submittedAt ? new Date(submittedAt) : null;
  if (!at || isNaN(at.getTime())) return { text: "提出日 不明", stale: false };
  at.setHours(0, 0, 0, 0);
  const days = Math.max(0, dayDiff(at, today));
  return { text: `提出から${days}日`, stale: days > SUBMITTED_ALERT_DAYS };
}

// ────────────────────────────────── 一覧の並び

/** 小さい順。値が無い（null）ものは最後。同じなら 0（sort は安定なので元の並びが残る） */
function earlier(x: number | null, y: number | null): number {
  if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
  return x - y;
}

/** 提出期限の近い順（TOP・見積一覧の「見積中」）。期限が無い・読めない案件は最後 */
export function compareDue(a: Pick<Case, "due_on">, b: Pick<Case, "due_on">): number {
  return earlier(parseIsoDate(a.due_on)?.getTime() ?? null, parseIsoDate(b.due_on)?.getTime() ?? null);
}

/** 提出の古い順（見積一覧の「提出済み・受注待ち」）。提出日が分からない案件は最後 */
export function compareSubmitted(a: Pick<Case, "submitted_at">, b: Pick<Case, "submitted_at">): number {
  const ms = (iso: string | null) => {
    const t = iso ? new Date(iso).getTime() : NaN;
    return isNaN(t) ? null : t;
  };
  return earlier(ms(a.submitted_at), ms(b.submitted_at));
}
