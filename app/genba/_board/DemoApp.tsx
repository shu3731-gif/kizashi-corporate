/**
 * 見本の画面の入れ物。本物の現場ボードで画面全体の状態を持つ部分の役目を、メモリの上の状態で持つ。
 * 書き込みは保存しない。この画面の状態だけを書き換える（ページを閉じると元に戻る）。
 * 段階を動かすときに書く値は本物の lib/stage.ts（forwardOf・backOf）のまま。ドロワーの外枠と、閉じる動きの間だけ中身を残す作りも本物どおり。
 * 本物に足したのは、ドロワーを読み上げでも分かる形にすること（role="dialog"・aria-modal・見出しで名前、開いている間は後ろを inert）、
 * 開いたら中の最初の押せるものへフォーカスを移すこと、Esc で閉じること、閉じたら開いたボタンへフォーカスを戻すこと。
 */
"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Case, whoOptions } from "./lib/types.ts";
import { iso, parseIsoDate, today } from "./lib/dates.ts";
import { type Move, type QuotingStatus, type Stage, type StatusPatch, STAGE_NAME, isClosedStage, stageOf } from "./lib/stage.ts";
import type { ScheduleInput, ScheduleItem } from "./lib/schedule.ts";
import { type DemoData, buildDemo } from "./demoData.ts";
import Shell, { DRAWER_TITLE_ID, type Tab } from "./ui/Shell";
import Top from "./ui/Top";
import Quotes from "./ui/Quotes";
import Works, { type WorksPart } from "./ui/Works";
import Schedule, { type View } from "./ui/Schedule";
import ScheduleForm from "./ui/ScheduleForm";
import CaseView from "./ui/CaseView";
import Settle from "./ui/Settle";

/** ドロワーが閉じる動きの長さ（board.css の .drawer の transition と同じ .28s に、少し足したもの） */
const DRAWER_CLOSE_MS = 320;

/** 段階を動かす案件と、押す前の状態 */
type MoveTarget = Pick<Case, "id" | "quote_status" | "work_status">;

/** 一覧から段階を動かしたあとの「元に戻す」の帯。次の書き込みかタブの移動で消す */
type Undo = { target: MoveTarget; name: string; to: Stage; patch: StatusPatch };

/**
 * ドロワーに出す画面。開くのは1度に1つだけ（null は閉じている）。
 *   case   案件の画面
 *   sched  予定を入れる・直す画面（item が null なら入れる。day は入れるときの日付の初期値）
 */
type Panel = { kind: "case"; id: string } | { kind: "sched"; item: ScheduleItem | null; day: string } | null;

const TABS: readonly string[] = ["top", "quotes", "works", "sched"] satisfies Tab[];
/** URL のタブの別名（?tab=schedule でも予定を開く） */
const TAB_ALIAS: Readonly<Record<string, Tab>> = { schedule: "sched" };
const VIEWS: readonly string[] = ["day", "week", "period"] satisfies View[];

/** ドロワーの中で、最初にフォーカスを置く先の候補（押せるもの・入力欄） */
const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

const PLAN_NOTE = "見本では、工期・工程の入力は省いています。";

/** URL で最初に開く画面（?tab=top|quotes|works|sched（schedule も可）&view=day|week|period&open=案件ID）。知らない値は無視する */
type Query = { tab: Tab; view: View; open: string | null };

function readQuery(): Query {
  const q = new URLSearchParams(window.location.search);
  const raw = q.get("tab") ?? "";
  const tab = Object.hasOwn(TAB_ALIAS, raw) ? TAB_ALIAS[raw] : raw;
  const view = q.get("view") ?? "";
  return {
    tab: TABS.includes(tab) ? (tab as Tab) : "top",
    view: VIEWS.includes(view) ? (view as View) : "day",
    open: q.get("open"),
  };
}

/** 端末の今日。書き出し（サーバー）では null で、「準備しています」だけを出す */
const subscribeNothing = () => () => {};
const deviceDay = () => iso(today());
const serverDay = () => null;

export default function DemoApp() {
  const day = useSyncExternalStore(subscribeNothing, deviceDay, serverDay);
  return (
    <div className="gb-app gb-demo">
      {day === null ? <div className="boot">見本の画面を準備しています…</div> : <Board day={day} />}
    </div>
  );
}

function Board({ day }: { day: string }) {
  // URL は最初に1回だけ読む。タブを移っても URL は変えない
  const [query] = useState(readQuery);
  const [data, setData] = useState<DemoData>(() => buildDemo(parseIsoDate(day) ?? today()));
  const { me, members, cases, items } = data;
  const [notice, setNotice] = useState<string | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  const [tab, setTab] = useState<Tab>(query.tab);
  // 工事一覧・予定を開くときの最初の表示。URL で着いたときだけ URL のとおり、タブを移ったら本物と同じ（受注工事・1日）
  const [worksPart, setWorksPart] = useState<WorksPart>(() => {
    const c = data.cases.find((x) => x.id === query.open);
    return c && stageOf(c) === "won" ? "won" : "working";
  });
  const [schedView, setSchedView] = useState<View>(query.view);
  // 全体（null）か、見る担当者の ID。TOP・見積一覧・工事一覧が同じものを見る
  const [who, setWho] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(() =>
    data.cases.some((c) => c.id === query.open && !isClosedStage(stageOf(c))) ? { kind: "case", id: query.open as string } : null,
  );
  // 閉じる動きのあいだだけ、閉じる前の画面（ghost）を押せないまま出しておく（本物と同じ）
  const [ghost, setGhost] = useState<Panel>(null);
  const [prevPanel, setPrevPanel] = useState<Panel>(panel);
  if (prevPanel !== panel) {
    setPrevPanel(panel);
    setGhost(panel === null ? prevPanel : null);
  }
  useEffect(() => {
    if (!ghost) return;
    const t = window.setTimeout(() => setGhost(null), DRAWER_CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [ghost]);
  // 書き込みの回数。本物は書き込みの終わり（busy）で少しのあいだ押せなくする（Settle）。見本は書き込みが一瞬なので、回数の変わり目で同じことをする
  const [writes, setWrites] = useState(0);
  const nextId = useRef(1);

  // ドロワーを開いたボタン。閉じたらそこへフォーカスを戻す
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (panel !== null) return;
    const el = opener.current;
    opener.current = null;
    if (el?.isConnected) el.focus({ preventScroll: true });
  }, [panel]);
  // Esc で閉じる
  useEffect(() => {
    if (panel === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) setPanel(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [panel]);

  /** 書き込み1回の共通の後始末。「元に戻す」の帯と一言は持ち越さない */
  function wrote() {
    setWrites((n) => n + 1);
    setUndo(null);
    setNotice(null);
  }

  function patchCase(id: string, patch: Partial<Case>) {
    setData((d) => ({ ...d, cases: d.cases.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  }

  /** タブを移る。開いていた画面と、一言・「元に戻す」の帯は持ち越さない。part は工事一覧で最初に開く段階 */
  function goTab(next: Tab, part?: WorksPart) {
    setTab(next); setPanel(null); setUndo(null); setNotice(null);
    if (next === "works") setWorksPart(part ?? "won");
    if (next === "sched") setSchedView("day");
  }

  /** ドロワーを開く。前の操作の一言は、新しく開く画面に持ち越さない。ドロワーを開くのは、すべてここを通す */
  function openPanel(p: Panel) {
    if (panel === null) opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setNotice(null);
    setPanel(p);
  }

  function closePanel() {
    setPanel(null);
  }

  /** この案件の画面を閉じる。別の画面へ移っていたら、そちらは閉じない */
  function closeCase(id: string) {
    setPanel((p) => (p?.kind === "case" && p.id === id ? null : p));
  }

  /**
   * 段階を動かす（前へ・戻す・元に戻す）。書く値は lib/stage.ts のボタンが決める。
   * 見積中から提出済みに入れたときだけ、提出した日時に今の時刻を入れる。
   * 決着（竣工・失注）に入ったら案件の画面を閉じる（本物と同じ）。
   */
  function move(target: MoveTarget, patch: StatusPatch) {
    const from = stageOf(target);
    const to = stageOf({ ...target, ...patch });
    patchCase(target.id, from === "quoting" && to === "submitted" ? { ...patch, submitted_at: new Date().toISOString() } : patch);
    wrote();
    if (isClosedStage(to)) closeCase(target.id);
  }

  /** 一覧の行のボタンで段階を動かす。「元に戻す」の帯を出す */
  function moveFromList(c: Case, m: Move) {
    move(c, m.patch);
    const target = { id: c.id, quote_status: c.quote_status, work_status: c.work_status, ...m.patch };
    setUndo({ target, name: c.work_name, to: m.to, patch: m.undo });
  }

  /** 見積中の細かい状態のチップ。段階は動かさない */
  function setQuoteStatus(id: string, quote_status: QuotingStatus) {
    patchCase(id, { quote_status });
    wrote();
  }

  function setStep(caseId: string, stepId: string, actual: number) {
    setData((d) => ({
      ...d,
      cases: d.cases.map((c) => (c.id === caseId ? { ...c, steps: c.steps.map((s) => (s.id === stepId ? { ...s, actual } : s)) } : c)),
    }));
    wrote();
  }

  /** 工期・工程を決める画面は、見本では省いている。そのことだけを伝える */
  function planNote() {
    setNotice(PLAN_NOTE);
  }

  function openCase(id: string) {
    openPanel({ kind: "case", id });
  }

  /** 予定を入れる（item が null）・直す画面を開く。day は入れるときの日付の初期値 */
  function openSchedule(item: ScheduleItem | null, on: string) {
    openPanel({ kind: "sched", item, day: on });
  }

  function closeSchedule() {
    setPanel((p) => (p?.kind === "sched" ? null : p));
  }

  /** 予定を入れる（item が null）か直す */
  function saveSchedule(item: ScheduleItem | null, input: ScheduleInput) {
    const updated_at = new Date().toISOString();
    const id = item ? item.id : `n${nextId.current++}`;
    setData((d) => ({
      ...d,
      items: item ? d.items.map((i) => (i.id === item.id ? { ...input, id, updated_at } : i)) : [...d.items, { ...input, id, updated_at }],
    }));
    wrote();
    closeSchedule();
  }

  function removeSchedule(item: ScheduleItem) {
    setData((d) => ({ ...d, items: d.items.filter((i) => i.id !== item.id) }));
    wrote();
    closeSchedule();
  }

  // 一覧・予定に出すのは決着していない案件だけ（本物の一覧と同じ）。決着した案件も「元に戻す」のために持っておく
  const openCases = cases.filter((c) => !isClosedStage(stageOf(c)));
  // 切り替えに並べる人。選んでいた人が並びから外れたら全体に戻す
  const people = whoOptions(members, openCases);
  const whoId = who !== null && people.some((m) => m.id === who) ? who : null;
  const whoView = { people, id: whoId, set: setWho };
  // ドロワーに出す画面。閉じる途中なら、閉じる前の画面（ghost）を押せないまま出す
  const view = panel ?? ghost;
  const closing = panel === null && ghost !== null;
  const shown = view?.kind === "case" ? cases.find((c) => c.id === view.id) ?? null : null;
  const sched = view?.kind === "sched" ? view : null;
  const drawerOn = !closing && (shown !== null || sched !== null);
  // ドロワーの中身ごとに、流れる枠（.drawer-body）を作り直す。前の画面で読み進めた位置を持ち越さない
  const bodyKey = sched ? `sched:${sched.item?.id ?? "new"}` : shown ? `case:${shown.id}` : "none";
  // 開いたとき（と中身が替わったとき）は、ドロワーの中の最初の押せるものへフォーカスを移す
  const drawerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!drawerOn) return;
    drawerRef.current?.querySelector<HTMLElement>(`.drawer-body :is(${FOCUSABLE})`)?.focus({ preventScroll: true });
  }, [drawerOn, bodyKey]);
  // 一言の帯。ドロワーを開いていればドロワーの頭、閉じていれば本文の頭（本物と同じ）
  const banners = notice ? (
    <div className="banners">
      <div className="banner banner-warn" role="status">
        <span>{notice}</span>
      </div>
    </div>
  ) : null;

  return (
    <>
      <div className="gb-band" inert={drawerOn}>
        <span>見本です（架空のデータ）。</span><span>本物の現場ボードとはつながっていません</span>
        <Link href="/genba">紹介ページへ</Link>
      </div>
      <Shell
        me={me} tab={tab} onTab={goTab} onAdd={() => openSchedule(null, day)} covered={drawerOn}
        drawer={
          <>
            <div className={`scrim ${drawerOn ? "on" : ""}`} onClick={closePanel} />
            <div
              ref={drawerRef} className={`drawer ${drawerOn ? "on" : ""}`}
              role={drawerOn ? "dialog" : undefined} aria-modal={drawerOn ? true : undefined}
              aria-labelledby={drawerOn ? DRAWER_TITLE_ID : undefined} inert={!drawerOn}
            >
              {drawerOn && banners}
              {/* 中身が替わった直後と書き込みの直後は、少しのあいだ押せない（2回押しの2回目を受けない）。閉じる途中は押せない（inert） */}
              <Settle className="drawer-body" key={bodyKey} view={String(writes)} inert={closing}>
                {sched ? (
                  <ScheduleForm
                    key={sched.item?.id ?? "new"}
                    item={sched.item} day={sched.day} me={me} members={members} cases={openCases} busy={false}
                    onCancel={closeSchedule}
                    onSave={(input) => saveSchedule(sched.item, input)}
                    onRemove={() => { if (sched.item) removeSchedule(sched.item); }}
                  />
                ) : shown ? (
                  <CaseView
                    key={shown.id}
                    c={shown} members={members}
                    onClose={closePanel}
                    onSetStep={setStep} onSetQuoteStatus={setQuoteStatus}
                    onMove={(patch) => move(shown, patch)} onPlan={planNote}
                  />
                ) : null}
              </Settle>
            </div>
          </>
        }
      >
        {!drawerOn && banners}
        {undo && (
          <div className="banner banner-undo" role="status">
            <span>「{undo.name}」を{STAGE_NAME[undo.to]}へ移しました</span>
            <button className="link-btn" onClick={() => move(undo.target, undo.patch)}>元に戻す</button>
          </div>
        )}
        {/* 予定は全員の列を見比べる画面なので、幅の上限を外す（ほかの画面は読みやすい幅のまま） */}
        <Settle className={`wrap ${tab === "sched" ? "wrap-wide" : ""}`} view={String(writes)}>
          {tab === "top" ? (
            <Top members={members} cases={openCases} items={items} who={whoView} onOpen={openCase} onGo={goTab} />
          ) : tab === "quotes" ? (
            <Quotes members={members} cases={openCases} who={whoView} busy={false} onOpen={openCase} onMove={moveFromList} />
          ) : tab === "works" ? (
            <Works
              members={members} cases={openCases} who={whoView} busy={false} initialPart={worksPart}
              onOpen={openCase} onPlan={planNote} onMove={moveFromList}
            />
          ) : (
            <Schedule
              me={me} members={members} cases={openCases} items={items} initialView={schedView}
              onAdd={(on) => openSchedule(null, on)} onOpen={(item) => openSchedule(item, item.on_date)}
            />
          )}
        </Settle>
      </Shell>
    </>
  );
}
