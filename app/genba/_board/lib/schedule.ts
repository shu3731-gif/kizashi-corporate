// 本物の現場ボードの同じ役目のファイルを写したもの（コードはそのまま、コメントは一部を省いた）。直すときは本物を直してから写し直す
// 拡張子つきで読むのは、試験が素の node でこのファイルを直接読むため（node は拡張子を補わない）
import type { Case, Member } from "./types.ts";
import { isAssignable } from "./types.ts";
import { iso, parseIsoDate, weekOf } from "./dates.ts";
import { stageOf } from "./stage.ts";

/**
 * 予定の形と、画面が使う純粋関数。
 *
 * 試験は素の node で型を外してこのファイルを直接読むので、読み込むのは依存の無い lib/types.ts・lib/dates.ts・lib/stage.ts だけ。
 */

/**
 * 予定の種類。この並びが表示の並び。
 * 色はデモ（現地調査・乗込み・完了検査・打合せ）の値。デモに無い「その他」は灰色。
 * short は週の表（案B）のマスに出す短い名前。
 */
export const SCHEDULE_KINDS = {
  survey: { label: "現地調査", short: "現調", bg: "#DCEBFF", fg: "#0B4A8F", edge: "#3D7FD1" },
  kickoff: { label: "乗込み", short: "乗込み", bg: "#FFE8D1", fg: "#8A4300", edge: "#D9822B" },
  inspection: { label: "完了検査・立会い", short: "検査", bg: "#E8E3FF", fg: "#3F2E9E", edge: "#7A68D8" },
  meeting: { label: "打合せ・提出", short: "打合せ", bg: "#DDF2EA", fg: "#145C45", edge: "#3A9C78" },
  other: { label: "その他", short: "その他", bg: "#EFEFF4", fg: "#3A3A3C", edge: "#AEAEB2" },
} as const;
export type ScheduleKind = keyof typeof SCHEDULE_KINDS;

/**
 * 予定1件。
 * 時刻は "HH:MM"。両方 null で終日、終わりだけ null で終わり未定。
 * updated_at は読んだ文字列のまま持つ。
 */
export interface ScheduleItem {
  id: string;
  on_date: string;            // YYYY-MM-DD
  start_time: string | null;
  end_time: string | null;
  kind: ScheduleKind;
  title: string;              // 行き先・用件
  note: string | null;
  case_id: string | null;
  attendees: string[];        // 行く人の社員ID
  updated_at: string;
}

/** 入れる・直すときに画面から渡す値 */
export type ScheduleInput = Omit<ScheduleItem, "id" | "updated_at">;

/** 入れる・直すフォームの値。時刻は文字列（空は未入力）、種類は選ぶまで null */
export interface ScheduleDraft {
  on_date: string;
  all_day: boolean;
  start_time: string;
  end_time: string;
  kind: ScheduleKind | null;
  title: string;
  note: string;
  case_id: string | null;
  attendees: string[];
}

const OPEN_START = "09:00";
const OPEN_END = "10:00";

/** 新規は item が null。日付＝day、行く人＝自分、種類は選ばない、9:00〜10:00。直すときは item から */
export function draftOf(item: ScheduleItem | null, day: string, meId: string): ScheduleDraft {
  if (!item) {
    return {
      on_date: day, all_day: false, start_time: OPEN_START, end_time: OPEN_END,
      kind: null, title: "", note: "", case_id: null, attendees: [meId],
    };
  }
  const allDay = item.start_time === null;
  return {
    on_date: item.on_date,
    all_day: allDay,
    // 終日のときは、終日を外したときの初期値を入れておく。終わり未定は空
    start_time: item.start_time ?? OPEN_START,
    end_time: allDay ? OPEN_END : item.end_time ?? "",
    kind: item.kind,
    title: item.title,
    note: item.note ?? "",
    case_id: item.case_id,
    attendees: [...item.attendees],
  };
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const TITLE_MAX = 60;
const NOTE_MAX = 500;
const ATTENDEES_MAX = 20;

/** 文字数は、1文字を1つと数える（絵文字などの2単位の文字も1） */
const lengthOf = (s: string) => Array.from(s).length;

/**
 * フォームの値を、送る値にする。通らなければ理由（そのまま画面に出す）。
 * 送る値は前後の空白を落とし、空のメモは null、終日なら時刻は両方 null、終わりが空なら終わり未定。
 * 題名の空白は JS の trim で落とすので、全角空白だけの題名はここで断る。
 */
export function readDraft(d: ScheduleDraft): { input: ScheduleInput } | { error: string } {
  const day = parseIsoDate(d.on_date);
  if (!day || iso(day) !== d.on_date) return { error: "日付を入れてください。" };
  if (d.kind === null) return { error: "種類を選んでください。" };

  const title = d.title.trim();
  if (lengthOf(title) < 1) return { error: "行き先・用件を入れてください。" };
  if (lengthOf(title) > TITLE_MAX) return { error: `行き先・用件は${TITLE_MAX}字までです。` };
  const note = d.note.trim();
  if (lengthOf(note) > NOTE_MAX) return { error: `メモは${NOTE_MAX}字までです。` };

  if (!d.all_day) {
    if (!TIME.test(d.start_time)) return { error: "開始の時刻を入れてください。" };
    if (d.end_time !== "" && !(TIME.test(d.end_time) && d.end_time > d.start_time)) {
      return { error: "終わりの時刻は、開始より後にしてください。" };
    }
  }

  if (d.attendees.length < 1) return { error: "行く人を1人以上選んでください。" };
  if (d.attendees.length > ATTENDEES_MAX) return { error: `行く人は${ATTENDEES_MAX}人までです。` };

  return {
    input: {
      on_date: d.on_date,
      start_time: d.all_day ? null : d.start_time,
      end_time: d.all_day || d.end_time === "" ? null : d.end_time,
      kind: d.kind,
      title,
      note: note === "" ? null : note,
      case_id: d.case_id,
      attendees: [...d.attendees],
    },
  };
}

/** 案件を選んだとき、題名に自動で入れる値。物件名、無ければ工事名称 */
export function titleOf(c: Pick<Case, "property" | "work_name">): string {
  return c.property?.trim() || c.work_name;
}

/**
 * 案件を選び直したときの題名。auto は、このフォームで最後に自動で入れた題名（まだ入れていなければ null）。
 * 題名が空か auto のままなら、選んだ案件の titleOf に入れ替える。案件なしに戻したら空に戻す（自動で入れた物件名を、案件なしの予定に残さない）。
 * 人が打ち直した題名（空でも auto でもない）は触らず、auto も前のまま返す。
 * 直す画面を開いた時点の題名は auto に数えない（保存済みの題名は人が決めたものとして触らない）。
 */
export function pickTitle(
  title: string,
  auto: string | null,
  c: Pick<Case, "property" | "work_name"> | null,
): { title: string; auto: string | null } {
  if (title.trim() !== "" && title !== auto) return { title, auto };
  if (!c) return { title: "", auto: null };
  const next = titleOf(c);
  return { title: next, auto: next };
}

// ────────────────────────────────── 並べる

const compare = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);

/** 終日 → 開始 → 終了（未定は後ろ）→ 題名。時刻は "HH:MM" なので文字のまま比べられる */
function inOrder(a: ScheduleItem, b: ScheduleItem): number {
  const start = compare(a.start_time ?? "", b.start_time ?? ""); // 終日は "" で先頭
  if (start !== 0) return start;
  if ((a.end_time === null) !== (b.end_time === null)) return a.end_time === null ? 1 : -1;
  return compare(a.end_time ?? "", b.end_time ?? "") || compare(a.title, b.title);
}

/** 案C と TOP 用。who が行く予定だけ（null なら全部）を、見る順に並べる。元の配列は書き換えない */
export function personDay(items: ScheduleItem[], who: string | null): ScheduleItem[] {
  return items.filter((i) => who === null || i.attendees.includes(who)).sort(inOrder);
}

// ────────────────────────────────── 案A（1日の時間割）

/** その日いる工事を決めるのに使う、案件の欄 */
type OnSite = Pick<Case, "assignee_id" | "quote_status" | "work_status" | "start_on" | "end_on">;

/**
 * その日いる工事（常駐の現場）。受注工事・工事中で、着工日〜完工予定日にその日が入る案件を、担当者ごとに分ける。
 * 担当が決まっていない案件は null の組。cases の順を保つ。
 */
export function bandsOn<T extends OnSite>(cases: T[], day: string): Map<string | null, T[]> {
  const out = new Map<string | null, T[]>();
  for (const c of cases) {
    const stage = stageOf(c);
    if (stage !== "won" && stage !== "working") continue;
    if (c.start_on === null || c.end_on === null || c.start_on > day || day > c.end_on) continue;
    const list = out.get(c.assignee_id);
    if (list) list.push(c);
    else out.set(c.assignee_id, [c]);
  }
  return out;
}

/**
 * 案A の列。担当に選べる人に、その日に予定か工事がある人を足す（今は選べない人でも、その日に何かあれば出す）。
 * 並びは名簿の順。items・bands はその日の分。
 */
export function columnsOf(members: Member[], items: ScheduleItem[], bands: ReadonlyMap<string | null, unknown>): Member[] {
  const busy = new Set(items.flatMap((i) => i.attendees));
  for (const id of bands.keys()) if (id !== null) busy.add(id);
  return members.filter((m) => isAssignable(m) || busy.has(m.id));
}

const MIN_LENGTH = 45;  // 短い予定でも、この分（分）の高さで見せる
const OPEN_LENGTH = 60; // 終わり未定の予定の高さ
const DAY_END = 24 * 60;

const minutesOf = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/**
 * 時刻つきの予定が、時間割の上で占める範囲（0時からの分）。終わり未定は60分、短くても45分に揃える。
 * 24時を越える分は切り、切っても45分が残るよう始まりを上へずらす（23:59 開始の終わり未定も、列の内側に押せる高さで出す）。
 */
function spanOf(startTime: string, endTime: string | null): { start: number; end: number } {
  const start = minutesOf(startTime);
  const length = endTime === null ? OPEN_LENGTH : Math.max(minutesOf(endTime) - start, MIN_LENGTH);
  if (start + length <= DAY_END) return { start, end: start + length };
  return { start: Math.min(start, DAY_END - MIN_LENGTH), end: DAY_END };
}

/** 時間割に出す時刻の範囲（時）。既定は7〜19時で、外れる予定があれば広げる。spanOf が24時で切るので0〜24時に収まる */
export function hourRange(items: ScheduleItem[]): { from: number; to: number } {
  let from = 7;
  let to = 19;
  for (const i of items) {
    if (i.start_time === null) continue;
    const { start, end } = spanOf(i.start_time, i.end_time);
    from = Math.min(from, Math.floor(start / 60));
    to = Math.max(to, Math.ceil(end / 60));
  }
  return { from, to };
}

/**
 * 時間割の1つの枠。start・end は0時からの分（見た目の長さ。spanOf の範囲で、24時を越えない）、col 番目の列 / cols 列。
 * 同じ items の hourRange の内側に必ず収まる（どちらも spanOf で測る）
 */
export interface Block {
  item: ScheduleItem;
  start: number;
  end: number;
  col: number;
  cols: number;
}

/**
 * 1人の1日の時間割。終日の予定と、時刻つきの予定の枠に分ける。
 * 重なりは見た目の長さ（spanOf）で判定する。接するだけ（終わり＝次の開始）は重ならない。
 * 重なりでつながる枠は1つのまとまりとし、まとまりの列の数を cols にそろえる。各枠は、空いている列のいちばん左に入れる。
 */
export function layoutDay(items: ScheduleItem[], memberId: string): { allDay: ScheduleItem[]; blocks: Block[] } {
  const mine = personDay(items, memberId);
  const blocks: Block[] = [];
  let group: Block[] = [];
  let ends: number[] = []; // まとまりの中の、列ごとの終わり
  const closeGroup = () => {
    for (const b of group) b.cols = ends.length;
    group = [];
    ends = [];
  };
  for (const item of mine) {
    if (item.start_time === null) continue;
    const { start, end } = spanOf(item.start_time, item.end_time);
    // どの列の終わりも start 以前なら、前のまとまりとは重ならない
    if (ends.every((e) => e <= start)) closeGroup();
    const free = ends.findIndex((e) => e <= start);
    const col = free < 0 ? ends.length : free;
    ends[col] = end;
    const block = { item, start, end, col, cols: 0 };
    group.push(block);
    blocks.push(block);
  }
  closeGroup();
  return { allDay: mine.filter((i) => i.start_time === null), blocks };
}

// ────────────────────────────────── 案B（1週間の表）

/** 週の表に並べる日数（月曜から数える）。7＝月〜日、6＝月〜土。変えるときはこの1行だけ */
export const WEEK_DAYS = 7;

/** day を含む週のうち、週の表に並べる日（月曜から count 日）。読めない日付は空 */
export function weekDays(day: string, count: number = WEEK_DAYS): string[] {
  return weekOf(day).slice(0, count);
}

/** 週の表の1マス。works はその人がその日いる工事（bandsOn と同じ決まり）、items はその人が行く予定（personDay の並び） */
export interface WeekCell<T> {
  day: string;
  works: T[];
  items: ScheduleItem[];
}

/**
 * 案B の表。行は人で、決まりは columnsOf と同じ（担当に選べる人に、並べる日のどれかに予定か工事がある人を足す。名簿の順）。
 * マスは days の順。free は担当が決まっていない工事のうち、並べる日のどれかにいるもの（cases の順、同じ工事は1つ）と、いる日（days の順）。
 * items は days の外の日の予定を含んでいてよい（外の日の分は、行にもマスにも数えない）。
 */
export function layoutWeek<T extends OnSite>(
  members: Member[],
  cases: T[],
  items: ScheduleItem[],
  days: string[],
): { rows: { member: Member; cells: WeekCell<T>[] }[]; free: { work: T; days: string[] }[] } {
  const bands = days.map((d) => bandsOn(cases, d));
  const itemsOn = days.map((d) => items.filter((i) => i.on_date === d));
  const people = columnsOf(members, itemsOn.flat(), new Map(bands.flatMap((b) => [...b])));
  return {
    rows: people.map((member) => ({
      member,
      cells: days.map((day, i) => ({ day, works: bands[i].get(member.id) ?? [], items: personDay(itemsOn[i], member.id) })),
    })),
    free: cases.flatMap((c) => {
      const on = days.filter((_, i) => (bands[i].get(null) ?? []).includes(c));
      return on.length > 0 ? [{ work: c, days: on }] : [];
    }),
  };
}
