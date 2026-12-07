// 本物の現場ボードの同じ役目のファイルを写したもの（コードはそのまま、コメントは一部を省いた）。直すときは本物を直してから写し直す
/** 日付まわり。固定値を置かず、常に実際の今日を基準にする。 */

const DAY = 86400000;

/** 今日（時刻を切り落とした Date） */
export function today(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** YYYY-MM-DD */
export function iso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 今日から n 日後の YYYY-MM-DD */
export function isoFromToday(n: number): string {
  return iso(addDays(today(), n));
}

/**
 * YYYY-MM-DD をその土地の0時として読む。
 * new Date("2026-09-15") は世界標準時の0時になり、国によって1日ずれるため使わない。
 */
export function parseIsoDate(s?: string | null): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d.getTime()) ? null : d;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** from から to まで何日か */
export function dayDiff(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY);
}

/** 今週の月曜（スケジュール表示の左端） */
export function thisMonday(): Date {
  const d = today();
  const wd = d.getDay(); // 0=日
  return addDays(d, wd === 0 ? -6 : 1 - wd);
}

export const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** 予定の日付の見出し（例：10月14日（水））。読めない日付は空 */
export function dayTitle(day: string): string {
  const d = parseIsoDate(day);
  return d ? `${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS[d.getDay()]}）` : "";
}

/** 期間の見出し（例：10月12日〜18日。月をまたぐと 10月26日〜11月1日）。読めない日付は空 */
export function spanTitle(from: string, to: string): string {
  const a = parseIsoDate(from);
  const b = parseIsoDate(to);
  if (!a || !b) return "";
  const sameMonth = a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  const end = sameMonth ? `${b.getDate()}日` : `${b.getMonth() + 1}月${b.getDate()}日`;
  return `${a.getMonth() + 1}月${a.getDate()}日〜${end}`;
}

/** YYYY-MM-DD の n 日後（負なら前）。読めない日付はそのまま返す */
export function shiftDay(day: string, n: number): string {
  const d = parseIsoDate(day);
  return d ? iso(addDays(d, n)) : day;
}

/** その日を含む週の月曜から日曜まで（YYYY-MM-DD の7日分）。読めない日付は空 */
export function weekOf(day: string): string[] {
  const d = parseIsoDate(day);
  if (!d) return [];
  const monday = addDays(d, d.getDay() === 0 ? -6 : 1 - d.getDay());
  return Array.from({ length: 7 }, (_, i) => iso(addDays(monday, i)));
}

/** 予定の時刻 "HH:MM" を、先頭の0を落として出す（09:00 → 9:00） */
export function clock(t: string): string {
  return t.startsWith("0") ? t.slice(1) : t;
}

/** M/D 表記 */
export function md(d: Date): string {
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

/** 日時を M/D HH:MM で出す（その端末の時刻）。無ければ空 */
export function when(at: string | null): string {
  if (!at) return "";
  const d = new Date(at);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${md(d)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/**
 * 日時の日付 YYYY-MM-DD（その端末の時刻）。無ければ空。
 * 日時は世界標準時で届くので、先頭10文字を切ると、日本の朝9時より前は前日になる。
 */
export function dayOf(at: string | null): string {
  return at ? iso(new Date(at)) : "";
}

/** 今日から見て due まで何日か。不正な日付は null */
export function daysUntil(due?: string | null): number | null {
  const d = parseIsoDate(due);
  return d ? dayDiff(today(), d) : null;
}
