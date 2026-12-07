// 本物の現場ボードの同じ役目のファイルを写したもの（コードはそのまま、コメントは一部を省いた）。直すときは本物を直してから写し直す
// 拡張子つきで読むのは、試験が素の node でこのファイルを直接読むため（node は拡張子を補わない）
import type { Case, CaseStep } from "./types.ts";
import { QUOTE_LABEL, WORK_LABEL } from "./types.ts";
import { daysUntil, md, parseIsoDate, today } from "./dates.ts";
import { submittedHeading } from "./stage.ts";

const DAY = 86400000;

export function caseActual(c: Case): number {
  if (c.steps.length === 0) return 0;
  return Math.round(c.steps.reduce((a, s) => a + s.weight * s.actual, 0));
}

/**
 * 工期（着工日〜完工予定日。完工予定日も工事をする日に含める）のうち、
 * 今日の0時までに過ぎた割合 0..1。工期が無い・逆転しているときは null。
 */
export function elapsedRatio(c: Case): number | null {
  const s = parseIsoDate(c.start_on);
  const e = parseIsoDate(c.end_on);
  if (!s || !e || e < s) return null;
  const r = (today().getTime() - s.getTime()) / (e.getTime() + DAY - s.getTime());
  return Math.min(1, Math.max(0, r));
}

/**
 * 工種 i が今日までに進んでいるべき割合 0..100（丸める前）。
 * 工種を並び順に行うとみなし、工期を金額の比率で割り振る。
 */
function plannedAt(steps: CaseStep[], i: number, r: number): number {
  const total = steps.reduce((a, x) => a + x.weight, 0);
  if (total <= 0) return r * 100;
  const before = steps.slice(0, i).reduce((a, x) => a + x.weight, 0) / total;
  const w = steps[i].weight / total;
  if (w <= 0) return r >= before ? 100 : 0;
  return Math.min(1, Math.max(0, (r - before) / w)) * 100;
}

/** 工種ごとの予定 0..100。工期が無ければ null（予定と比べられない） */
export function stepPlanned(c: Case, i: number): number | null {
  const r = elapsedRatio(c);
  if (r === null || !c.steps[i]) return null;
  return Math.round(plannedAt(c.steps, i, r));
}

/** 案件全体の予定 0..100。工期か工種が無ければ null */
export function casePlanned(c: Case): number | null {
  const r = elapsedRatio(c);
  if (r === null || c.steps.length === 0) return null;
  return Math.round(c.steps.reduce((a, s, i) => a + s.weight * plannedAt(c.steps, i, r), 0));
}

// 遅れ度合いで色を返す（正常=黒 / 10-25%=オレンジ / 25%超=赤）。予定が無ければ判定しない
export function delayColor(actual: number, planned: number | null): string {
  if (planned === null) return "var(--ink)";
  const d = planned - actual;
  if (actual >= 100 || d <= 10) return "var(--ink)";
  if (d <= 25) return "var(--warn)";
  return "var(--crit)";
}
export function stateWord(actual: number, planned: number): [string, string] {
  const d = planned - actual;
  if (actual >= 100) return ["完了間近", "var(--muted)"];
  if (d <= 10) return ["予定どおり", "var(--muted)"];
  if (d <= 25) return [`${d}% 遅れ`, "var(--warn)"];
  return [`${d}% 遅れ`, "var(--crit)"];
}

/** 状態の表示名。施工が始まっていれば施工の状態を出す */
export function statusLabel(c: Case): string {
  return c.work_status === "none" ? QUOTE_LABEL[c.quote_status] : WORK_LABEL[c.work_status];
}

/** 状態の色分けに使う class。board.css の .s-… に対応する */
export function pillClass(c: Case): string {
  return c.work_status === "none" ? `s-${c.quote_status}` : `s-${c.work_status}`;
}

export type Urgency = { text: string; color: string };

/** 案件の要対応度。急かす文言と色を返す。急かす必要が無ければ文言は空 */
export function urgency(c: Case): Urgency {
  // 決着した案件（失注・竣工）は読むだけで開くので、急がせる文言は出さない。受注の判定より先に見る（竣工済みも quote_status は won）
  if (c.quote_status === "lost" || c.work_status === "done") {
    return { text: "", color: "var(--muted)" };
  }
  if (c.work_status === "in_progress") {
    const left = daysUntil(c.end_on);
    if (left === null || elapsedRatio(c) === null) {
      return { text: "工期未設定", color: "var(--warn)" };
    }
    const actual = caseActual(c);
    if (left < 0 && actual < 100) {
      return { text: `完工予定日を${-left}日超過`, color: "var(--crit)" };
    }
    const plan = casePlanned(c);
    if (plan === null) {
      return { text: `完工予定まであと${left}日`, color: "var(--muted)" };
    }
    const gap = plan - actual;
    if (gap > 25) return { text: `${gap}% 遅れ`, color: "var(--crit)" };
    if (gap > 10) return { text: `${gap}% 遅れ`, color: "var(--warn)" };
    return { text: "予定どおり", color: "var(--muted)" };
  }
  // 受注して、まだ着工していない。施工の遅れはまだ測れないので、急かさない
  if (c.quote_status === "won") {
    const d = daysUntil(c.start_on);
    if (d === null) return { text: "工期未設定", color: "var(--warn)" };
    if (d < 0) return { text: "着工日を過ぎています", color: "var(--warn)" };
    return { text: `着工まであと${d}日`, color: "var(--muted)" };
  }
  // 提出から SUBMITTED_ALERT_DAYS を超えたら色を変える（提出日が分からなければ変えない）
  if (c.quote_status === "submitted") {
    const h = submittedHeading(c.submitted_at, today());
    return { text: h.text, color: h.stale ? "var(--warn)" : "var(--muted)" };
  }
  const d = daysUntil(c.due_on);
  if (d === null) return { text: "期限未設定", color: "var(--warn)" };
  if (d < 0) return { text: `期限 ${-d}日超過`, color: "var(--crit)" };
  if (d <= 3) return { text: `提出期限 あと${d}日`, color: "var(--crit)" };
  if (d <= 7) return { text: `提出期限 あと${d}日`, color: "var(--warn)" };
  return { text: `提出期限 あと${d}日`, color: "var(--muted)" };
}

/** 工期の表示 9/1〜11/30。着工日か完工予定日のどちらかが無ければ null */
export function periodOf(c: Pick<Case, "start_on" | "end_on">): string | null {
  const s = parseIsoDate(c.start_on);
  const e = parseIsoDate(c.end_on);
  return s && e ? `${md(s)}〜${md(e)}` : null;
}

/** 写真の枚数 */
export function photoCount(c: Pick<Case, "files">): number {
  return c.files.filter((f) => f.kind === "photo").length;
}

/** 見積書が添付されているか（提出待ちへ進める条件） */
export function hasQuoteFile(c: Case): boolean {
  return c.files.some((f) => f.kind === "quote");
}

/** 税込の金額。表示のときだけ使う（保存は税抜） */
export function amountWithTax(c: Case): number | null {
  return c.amount_yen === null ? null : Math.round(c.amount_yen * (1 + c.tax_rate));
}

export function yen(n: number | null): string {
  return n === null ? "" : `¥${n.toLocaleString()}`;
}
