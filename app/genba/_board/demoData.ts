/**
 * 見本の画面の架空のデータ。会社名・人名・現場名はすべて架空。
 * 形は本物の型のまま（lib/types.ts・lib/schedule.ts）。日付は buildDemo に渡した「今日」から数える。
 * 試験（tests/genbaDemo.test.mjs）が素の node でこのファイルを直接読むので、読み込むのは ./lib の中だけ。
 */
import type { Case, CaseFile, CaseStep, Member, QuoteStatus, WorkStatus } from "./lib/types.ts";
import type { ScheduleItem, ScheduleKind } from "./lib/schedule.ts";
import { addDays, iso } from "./lib/dates.ts";

export type DemoData = { me: Member; members: Member[]; cases: Case[]; items: ScheduleItem[] };

/** 紹介ページの「1つの現場のことが、1か所に。」から開く工事中の案件 */
export const DEMO_FEATURED_CASE = "kitahama";

const ME = "m-saeki";
const NOGUCHI = "m-noguchi";
const HIRATA = "m-hirata";
const MIYAMOTO = "m-miyamoto";
const KAWABATA = "m-kawabata";
const IMAI = "m-imai";

function member(id: string, name: string, title: string, role: Member["role"], is_staff: boolean): Member {
  return { id, email: "", name, short_name: name.split(" ")[0], title, role, active: true, is_staff };
}

const MEMBERS: Member[] = [
  member(ME, "佐伯 健一", "代表取締役", "admin", false),
  member(NOGUCHI, "野口 修", "工事部", "member", true),
  member(HIRATA, "平田 慎也", "工事部", "member", true),
  member(MIYAMOTO, "宮本 由紀", "見積・事務", "member", true),
  member(KAWABATA, "川端 拓也", "職長", "member", true),
  member(IMAI, "今井 翔", "職人", "member", true),
];

/** 今日から n 日目の、その土地の時刻（ISO 文字列） */
function at(today: Date, n: number, hour: number, minute = 0): string {
  const d = addDays(today, n);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

type FileRow = [kind: CaseFile["kind"], name: string, by: string, daysAgo: number];

type CaseRow = {
  id: string;
  work_name: string;
  property: string;
  client: string;
  contact: string | null;
  content: string | null;
  assignee: string;
  quote: QuoteStatus;
  work: WorkStatus;
  due: number | null;
  start: number | null;
  end: number | null;
  submitted: number | null;
  amount: number | null;
  memo: string | null;
  steps: [name: string, weight: number, actual: number][];
  files: FileRow[];
  photos: number;
};

const CASES: CaseRow[] = [
  // 見積中（提出期限の近い順に、期限切れ・今日まで・あと1日・あと3日・あと5日・あと9日）
  {
    id: "wakakusa", work_name: "外階段 防錆塗装", property: "若草ハイツ", client: "若草ハイツ管理組合", contact: "理事長",
    content: "外階段2か所（各3階分）のケレンと防錆塗装。手すりの交換は別見積。", assignee: MIYAMOTO,
    quote: "maker_wait", work: "none", due: -1, start: null, end: null, submitted: null, amount: null,
    memo: "塗料の色は管理組合で決定済み（こげ茶）。メーカーに在庫を確認中。", steps: [],
    files: [["request", "見積依頼書_若草ハイツ外階段.pdf", MIYAMOTO, 9]], photos: 2,
  },
  {
    id: "higashimachi", work_name: "トイレ改修（2フロア）", property: "東町第2ビル", client: "東町ビル管理株式会社", contact: "施設担当",
    content: "2階・3階の男女トイレ。便器・床・壁の改修。", assignee: HIRATA,
    quote: "quoting", work: "none", due: 0, start: null, end: null, submitted: null, amount: null,
    memo: "便器の型番はメーカー回答待ち。2階は既存の配管を使う前提で見積。", steps: [],
    files: [["request", "見積依頼書_東町第2ビル.pdf", HIRATA, 12]], photos: 4,
  },
  {
    id: "cut-haru", work_name: "店舗 内装改装", property: "理容室 カット・ハル", client: "カット・ハル", contact: "オーナー様",
    content: "待合スペースの床・壁・照明の改装。営業しながら2日ずつ進める。", assignee: MIYAMOTO,
    quote: "ready", work: "none", due: 1, start: null, end: null, submitted: null, amount: null,
    memo: null, steps: [],
    files: [["request", "見積依頼書_カット・ハル.pdf", MIYAMOTO, 14], ["quote", "見積書_カット・ハル店舗改装.pdf", MIYAMOTO, 1]], photos: 3,
  },
  {
    id: "hanamidai", work_name: "共用廊下 床シート張替え", property: "花見台 共同住宅", client: "花見台住宅管理株式会社", contact: null,
    content: "1〜4階の共用廊下。既存シートの撤去と長尺シートの張替え。", assignee: NOGUCHI,
    quote: "survey", work: "none", due: 3, start: null, end: null, submitted: null, amount: null,
    memo: null, steps: [], files: [["request", "見積依頼書_花見台共同住宅.pdf", NOGUCHI, 6]], photos: 0,
  },
  {
    id: "komorebi", work_name: "園舎 外壁補修", property: "こもれび保育園", client: "社会福祉法人こもれび会", contact: "園長",
    content: "園舎南面と西面のひび割れ補修と塗装。", assignee: NOGUCHI,
    quote: "requote", work: "none", due: 5, start: null, end: null, submitted: null, amount: null,
    memo: "足場は園庭側に組めない。休園日に合わせて工程を組む。", steps: [],
    files: [["request", "見積依頼書_こもれび保育園.pdf", NOGUCHI, 20]], photos: 5,
  },
  {
    id: "nishihara", work_name: "屋根 雨漏り補修", property: "西原倉庫", client: "西原運送株式会社", contact: "総務課",
    content: null, assignee: HIRATA,
    quote: "requested", work: "none", due: 9, start: null, end: null, submitted: null, amount: null,
    memo: null, steps: [], files: [["request", "見積依頼書_西原倉庫.pdf", HIRATA, 1]], photos: 0,
  },

  // 提出済み・受注待ち（提出から5日・18日）
  {
    id: "minamimachi", work_name: "外壁塗装 一式", property: "南町テラスハウス", client: "個人オーナー様", contact: null,
    content: "外壁と軒天の塗装。付帯部（雨樋・破風）を含む。", assignee: MIYAMOTO,
    quote: "submitted", work: "none", due: -6, start: null, end: null, submitted: -5, amount: 2480000,
    memo: "色見本は3案お渡し済み。ご家族で相談して連絡いただく。", steps: [],
    files: [["request", "見積依頼書_南町テラスハウス.pdf", MIYAMOTO, 15], ["quote", "見積書_南町テラスハウス外壁.pdf", MIYAMOTO, 5]], photos: 4,
  },
  {
    id: "ekimae", work_name: "待合室 床・壁 改修", property: "駅前 歯科クリニック", client: "医療法人 駅前会", contact: "院長",
    content: null, assignee: HIRATA,
    quote: "submitted", work: "none", due: -19, start: null, end: null, submitted: -18, amount: 1650000,
    memo: null, steps: [],
    files: [["request", "見積依頼書_駅前歯科.pdf", HIRATA, 30], ["quote", "見積書_駅前歯科待合室.pdf", HIRATA, 18]], photos: 0,
  },

  // 受注工事（工期あり・工期なし）
  {
    id: "honmachi", work_name: "給水管 更新工事", property: "本町第一ビル", client: "本町ビル管理株式会社", contact: "管理課",
    content: "共用部の給水管（約60m）の更新。断水は2回、それぞれ3時間以内。", assignee: NOGUCHI,
    quote: "won", work: "none", due: null, start: 3, end: 20, submitted: -25, amount: 3200000,
    memo: "断水のお知らせは1週間前に各テナントへ配る。",
    steps: [["既存管の調査", 0.2, 0], ["配管の更新", 0.6, 0], ["通水・検査", 0.2, 0]],
    files: [["quote", "見積書_本町第一ビル給水管.pdf", NOGUCHI, 25], ["other", "工程表_本町第一ビル.pdf", NOGUCHI, 2]], photos: 2,
  },
  {
    id: "hotori", work_name: "店舗 床張替え", property: "珈琲店 ほとり", client: "珈琲店 ほとり", contact: "店主",
    content: "客席の床（約35㎡）をフロアタイルに張替え。", assignee: KAWABATA,
    quote: "won", work: "none", due: null, start: null, end: null, submitted: -10, amount: 860000,
    memo: null, steps: [], files: [["quote", "見積書_ほとり床.pdf", KAWABATA, 10]], photos: 0,
  },

  // 工事中（予定どおり・やや遅れ・遅れ）
  {
    id: "kitahama", work_name: "屋上防水改修", property: "北浜ガーデン 3号棟", client: "北浜ガーデン管理組合", contact: "理事長",
    content: "屋上と塔屋の防水改修。既存防水を撤去して、シート防水に替える。", assignee: NOGUCHI,
    quote: "won", work: "in_progress", due: null, start: -12, end: 9, submitted: -40, amount: 5400000,
    memo: "屋上の出入口の鍵は管理人室で借りる（8:30〜17:00）。\n雨の日は翌日に回す。理事長への報告は週に1回、写真を添えて。",
    steps: [["既存防水の撤去", 0.2, 100], ["下地補修", 0.3, 100], ["防水シート張り", 0.3, 25], ["トップコート", 0.2, 0]],
    files: [
      ["request", "見積依頼書_北浜ガーデン.pdf", NOGUCHI, 60],
      ["quote", "見積書_北浜ガーデン屋上防水.pdf", NOGUCHI, 40],
      ["other", "工程表_北浜ガーデン.pdf", NOGUCHI, 14],
    ],
    photos: 6,
  },
  {
    id: "okanoue", work_name: "待合室 内装改修", property: "丘の上クリニック", client: "医療法人 丘の上会", contact: "事務長",
    content: "待合室の天井・壁・床の改修と照明の交換。診療は続けたまま、夜間と休診日に進める。", assignee: IMAI,
    quote: "won", work: "in_progress", due: null, start: -10, end: 7, submitted: -30, amount: 2900000,
    memo: "照明の位置は院長と現地で決める。建具の納期が遅れ気味。",
    steps: [["解体・撤去", 0.3, 100], ["天井・壁の下地", 0.4, 25], ["仕上げ（クロス・床）", 0.3, 0]],
    files: [["quote", "見積書_丘の上クリニック待合室.pdf", IMAI, 30]], photos: 3,
  },
  {
    id: "chuodori", work_name: "外壁タイル補修", property: "中央通り 店舗ビル", client: "中央通りビル管理株式会社", contact: null,
    content: "南面・東面のタイル浮きの補修と張替え。", assignee: KAWABATA,
    quote: "won", work: "in_progress", due: null, start: -15, end: 4, submitted: -45, amount: 4100000,
    memo: "南面の足場は今週まで。張替え用のタイルは残り2箱、追加はメーカーに連絡済み。",
    steps: [["足場の組立", 0.15, 100], ["浮きの調査", 0.25, 75], ["タイルの張替え", 0.25, 25], ["目地・洗浄", 0.2, 0], ["足場の解体", 0.15, 0]],
    files: [["quote", "見積書_中央通り外壁タイル.pdf", KAWABATA, 45], ["other", "タイル浮き調査報告.pdf", KAWABATA, 8]], photos: 8,
  },
];

function caseOf(today: Date, r: CaseRow): Case {
  const day = (n: number | null) => (n === null ? null : iso(addDays(today, n)));
  const steps: CaseStep[] = r.steps.map(([name, weight, actual], i) => ({ id: `${r.id}-s${i + 1}`, position: i + 1, name, weight, actual }));
  const files: CaseFile[] = [
    ...r.files.map(([kind, name, by, ago], i): CaseFile => ({
      id: `${r.id}-f${i + 1}`, kind, storage_path: `demo/${r.id}/${i + 1}`, original_name: name,
      sha256: null, bytes: null, added_by: by, added_at: at(today, -ago, 17),
    })),
    ...Array.from({ length: r.photos }, (_, i): CaseFile => ({
      id: `${r.id}-p${i + 1}`, kind: "photo", storage_path: `demo/${r.id}/p${i + 1}`, original_name: `写真${i + 1}.jpg`,
      sha256: null, bytes: null, added_by: r.assignee, added_at: at(today, -1 - i, 16),
    })),
  ];
  return {
    id: r.id, work_name: r.work_name, property: r.property, client: r.client, contact: r.contact, address: null,
    content: r.content, assignee_id: r.assignee, quote_status: r.quote, work_status: r.work,
    due_on: day(r.due), start_on: day(r.start), end_on: day(r.end), amount_yen: r.amount, tax_rate: 0.1, memo: r.memo,
    created_by: ME, updated_at: at(today, -1, 18), closed_at: null,
    submitted_at: r.submitted === null ? null : at(today, r.submitted, 10),
    steps, files,
  };
}

/** 予定1件。時刻は "HH:MM"（両方 null で終日、終わりだけ null で終わり未定） */
type Row = [start: string | null, end: string | null, kind: ScheduleKind, title: string, attendees: string[], caseId: string | null, note: string | null];

/** 今日。8件以上・自分の分が3件以上・担当5人のそれぞれに1件以上 */
const TODAY: Row[] = [
  [null, null, "other", "事務所で見積の仕上げ", [MIYAMOTO], null, "若草ハイツは期限切れ。今日中に出す"],
  ["08:00", "08:30", "kickoff", "北浜ガーデン 3号棟（朝の段取り）", [NOGUCHI, KAWABATA], "kitahama", "防水シートの搬入を確認"],
  ["08:30", "09:00", "kickoff", "中央通り 店舗ビル（朝礼）", [KAWABATA], "chuodori", null],
  ["09:00", "10:00", "meeting", "東町第2ビル（見積の説明）", [ME, HIRATA], "higashimachi", "今日が提出期限。持参して説明する"],
  ["10:30", "11:30", "survey", "花見台 共同住宅（廊下の寸法）", [NOGUCHI], "hanamidai", "廊下の長さと既存シートの写真"],
  ["13:00", "14:00", "inspection", "中央通り 店舗ビル（中間検査の立会い）", [ME, KAWABATA], "chuodori", "管理会社の担当者が来る"],
  ["14:00", "15:00", "meeting", "丘の上クリニック（床材の色決め）", [IMAI], "okanoue", "見本帳を3冊持っていく"],
  ["15:30", "16:30", "meeting", "メーカー打合せ（電話）", [HIRATA], null, "東町第2ビルの便器の型番"],
  ["16:30", "17:30", "other", "事務所で翌日の段取り", [ME, MIYAMOTO], null, null],
];

/** 平日（今日のほか）。日ごとに順に回す */
const WEEKDAY: Row[][] = [
  [
    ["08:00", "08:30", "kickoff", "丘の上クリニック（朝の段取り）", [IMAI], "okanoue", null],
    ["09:30", "11:00", "survey", "西原倉庫（屋根の雨漏り）", [ME, HIRATA], "nishihara", "はしごと散水の道具を持っていく"],
    ["10:00", "11:00", "meeting", "こもれび保育園（再見積の打合せ）", [NOGUCHI], "komorebi", "園長と外壁の範囲を決め直す"],
    ["13:30", "14:30", "meeting", "本町第一ビル（着工前の打合せ）", [ME, NOGUCHI], "honmachi", null],
    ["16:00", "17:00", "other", "材料の発注まとめ", [MIYAMOTO], null, null],
  ],
  [
    ["08:00", "08:30", "kickoff", "北浜ガーデン 3号棟（朝の段取り）", [NOGUCHI, KAWABATA], "kitahama", null],
    ["10:00", "11:00", "meeting", "理容室 カット・ハル（内装の打合せ）", [MIYAMOTO], "cut-haru", "オーナー様は午前中のみ在店"],
    ["13:00", null, "survey", "若草ハイツ（外階段の再調査）", [MIYAMOTO], "wakakusa", "錆の範囲を測り直す"],
    ["14:00", "15:00", "inspection", "中央通り 店舗ビル（タイルの打診検査）", [ME, KAWABATA], "chuodori", null],
    ["15:30", "16:30", "other", "写真台帳づくり", [HIRATA], null, null],
  ],
  [
    ["08:30", "09:00", "kickoff", "中央通り 店舗ビル（朝礼）", [KAWABATA], "chuodori", null],
    ["09:00", "10:00", "meeting", "駅前 歯科クリニック（見積の確認）", [HIRATA], "ekimae", "院長から質問が2件"],
    ["10:30", "12:00", "survey", "南町テラスハウス（色見本の確認）", [MIYAMOTO], "minamimachi", null],
    ["13:00", "14:00", "meeting", "丘の上クリニック（照明の位置決め）", [ME, IMAI], "okanoue", null],
    ["16:00", "17:00", "other", "事務所で日報の確認", [ME], null, null],
  ],
  [
    ["08:00", "08:30", "kickoff", "丘の上クリニック（朝の段取り）", [IMAI], "okanoue", null],
    ["09:00", "10:00", "survey", "花見台 共同住宅（階段まわり）", [NOGUCHI], "hanamidai", "階段まわりも見てほしいとの依頼"],
    ["11:00", "12:00", "meeting", "メーカー打合せ（電話）", [HIRATA], null, "クリニックの建具の納期"],
    ["13:00", "15:00", "survey", "珈琲店 ほとり（床の下地）", [MIYAMOTO, KAWABATA], "hotori", null],
    ["15:30", "16:30", "other", "安全書類の作成", [ME], null, null],
  ],
  [
    [null, null, "other", "安全衛生の講習（外部会場）", [IMAI], null, null],
    ["08:00", "08:30", "kickoff", "北浜ガーデン 3号棟（朝の段取り）", [NOGUCHI], "kitahama", null],
    ["10:00", "11:00", "inspection", "北浜ガーデン 3号棟（防水の中間検査）", [ME, NOGUCHI], "kitahama", "管理組合の理事長が立会い"],
    ["13:00", "14:00", "meeting", "東町第2ビル（トイレの仕様）", [HIRATA], "higashimachi", null],
    ["14:30", "15:30", "survey", "新規のお問い合わせ（店舗の床）", [MIYAMOTO], null, null],
    ["16:00", "17:00", "other", "工具の点検", [KAWABATA], null, null],
  ],
];

const SATURDAY: Row[] = [
  ["08:00", "08:30", "kickoff", "中央通り 店舗ビル（朝礼）", [KAWABATA, IMAI], "chuodori", null],
  ["10:00", "11:00", "meeting", "南町テラスハウス（オーナー様と打合せ）", [ME], "minamimachi", "土曜しか空いていないとのこと"],
  ["13:00", "14:00", "other", "倉庫の整理", [NOGUCHI], null, null],
];

/** 日曜（今日のほか）は2件まで */
const SUNDAY: Row[] = [
  ["09:00", "10:00", "other", "現場の見回り（北浜ガーデン 3号棟）", [ME], "kitahama", null],
];

/** 予定を並べる範囲。今日の前6日〜後13日 */
export const DEMO_DAYS_BEFORE = 6;
export const DEMO_DAYS_AFTER = 13;

function rowsOn(n: number, weekday: number): Row[] {
  if (n === 0) return TODAY;
  if (weekday === 0) return SUNDAY;
  if (weekday === 6) return SATURDAY;
  return WEEKDAY[((n % WEEKDAY.length) + WEEKDAY.length) % WEEKDAY.length];
}

/** today はその端末の今日の0時（lib/dates.ts の today()） */
export function buildDemo(today: Date): DemoData {
  const cases = CASES.map((r) => caseOf(today, r));
  const items: ScheduleItem[] = [];
  for (let n = -DEMO_DAYS_BEFORE; n <= DEMO_DAYS_AFTER; n++) {
    const d = addDays(today, n);
    rowsOn(n, d.getDay()).forEach(([start_time, end_time, kind, title, attendees, case_id, note], i) => {
      items.push({
        id: `s${n + DEMO_DAYS_BEFORE}-${i + 1}`, on_date: iso(d), start_time, end_time, kind, title, note, case_id,
        attendees: [...attendees], updated_at: at(today, Math.min(n, 0) - 1, 18),
      });
    });
  }
  return { me: MEMBERS[0], members: MEMBERS.map((m) => ({ ...m })), cases, items };
}
