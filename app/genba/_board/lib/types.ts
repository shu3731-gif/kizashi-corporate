// 本物の現場ボードの同じ役目のファイルを写したもの（見本で使わない型と、コメントの一部を省いた）。直すときは本物を直してから写し直す
/**
 * 画面が扱うデータの形。
 */

/** 権限。admin は社員を招待できる。案件に対してできることは全員同じ */
export type Role = "admin" | "member";

/**
 * 見積の状態。依頼を受けてから、受注か失注で決着するまでの一本道。
 */
export type QuoteStatus =
  | "requested"   // 見積依頼受領（まだ何もしていない）
  | "survey"      // 現調待ち
  | "quoting"     // 見積作成中
  | "maker_wait"  // メーカー回答待ち
  | "ready"       // 提出待ち（見積書を添付済み、まだ出していない）
  | "submitted"   // 提出済み・受注待ち
  | "requote"     // 再見積
  | "won"         // 受注
  | "lost";       // 失注

/** 施工の状態。受注した案件だけが none から動ける */
export type WorkStatus = "none" | "in_progress" | "done";

export const QUOTE_LABEL: Record<QuoteStatus, string> = {
  requested: "見積依頼受領",
  survey: "現調待ち",
  quoting: "見積作成中",
  maker_wait: "メーカー回答待ち",
  ready: "提出待ち",
  submitted: "提出済み・受注待ち",
  requote: "再見積",
  won: "受注",
  lost: "失注",
};

/** 施工が始まってからの状態の名前（none は着工前で、見積の状態の名前を出す） */
export const WORK_LABEL: Record<Exclude<WorkStatus, "none">, string> = {
  in_progress: "工事中",
  done: "竣工",
};

export type FileKind = "request" | "quote" | "photo" | "other";

/** 社員 */
export interface Member {
  id: string;
  email: string;
  name: string;        // 表示名（例：山田 太郎）
  short_name: string;  // 担当欄の名前（例：山田）
  title: string | null; // 肩書き。権限には影響しない
  role: Role;
  active: boolean;
  is_staff: boolean;   // 担当に出すか。新しく担当に選べるか・スケジュールに行を出すかだけを決める。権限とは別
}

/** 新しく担当に選べない理由。社員一覧と同じ言葉。選べる人は null */
export const unassignableLabel = (m: Member) => (!m.active ? "無効" : !m.is_staff ? "担当に出さない" : null);

/**
 * 新しく担当に選べるか。「担当に出す」で、無効にしていない人。
 * 今の担当者の名前を出すのは、これとは別（選べなくなった人でも、担当の案件には名前を出す）。
 */
export const isAssignable = (m: Member) => unassignableLabel(m) === null;
export const assignableOf = (members: Member[]) => members.filter(isAssignable);

/**
 * 「全体／担当者」の切り替えに並べる人。担当に選べる人に、開いている案件の担当者を足す
 * （今は選べない人でも、担当の案件が開いているうちは選べる）。選べる人を先に、足した人を後ろに並べる。
 */
export function whoOptions(members: Member[], openCases: Pick<Case, "assignee_id">[]): Member[] {
  const assignees = new Set(openCases.map((c) => c.assignee_id));
  return [...assignableOf(members), ...members.filter((m) => !isAssignable(m) && assignees.has(m.id))];
}

/** 担当欄の名前。担当が決まっていない、または名簿に無ければ「未定」 */
export const nameOf = (members: Member[], id: string | null): string =>
  members.find((m) => m.id === id)?.short_name ?? "未定";

/** 全体（who が null）ならそのまま、担当者なら、その人が担当の案件だけ */
export function ofWho<T extends Pick<Case, "assignee_id">>(cases: T[], who: string | null): T[] {
  return who === null ? cases : cases.filter((c) => c.assignee_id === who);
}

export interface CaseStep {
  id: string;
  position: number;   // 並び順。この順に進むとみなして予定を割る
  name: string;
  weight: number;     // 按分率 0..1
  actual: number;     // 実績 0..100
}

export interface CaseFile {
  id: string;
  kind: FileKind;
  storage_path: string;
  original_name: string;
  sha256: string | null;
  bytes: number | null;
  added_by: string | null;
  added_at: string;
}

export interface Case {
  id: string;
  work_name: string;
  property: string | null;
  client: string | null;
  contact: string | null;
  address: string | null;
  content: string | null;
  assignee_id: string | null;
  quote_status: QuoteStatus;
  work_status: WorkStatus;
  due_on: string | null;    // 見積の提出期限 YYYY-MM-DD
  start_on: string | null;  // 着工日
  end_on: string | null;    // 完工予定日
  amount_yen: number | null; // 税抜（工事代金）
  tax_rate: number;
  memo: string | null;
  created_by: string | null;
  updated_at: string;       // 最後に直した日時。編集の保存でぶつかっていないかを見る
  closed_at: string | null; // 決着した日時（失注・完了）。入っている案件はボードに出さない
  submitted_at: string | null; // 見積中から提出済みに入った日時。分からなければ null（提出日 不明）
  steps: CaseStep[];
  files: CaseFile[];
}
