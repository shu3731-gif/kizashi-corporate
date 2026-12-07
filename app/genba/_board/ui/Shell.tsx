// 本物の現場ボードの画面の枠を写して、見本の画面に合わせて直したもの。
// 直したのは、タブを TOP・見積一覧・工事一覧・予定の4つにした（過去の案件・社員・利用状況・その他・ログアウトは無い）、
// 左の「＋ 見積依頼を登録」を「＋ 予定を入れる」にした、左下は利用者だけにした、の3つ。
// 見本で足したのは、ドロワーを開いている間は後ろを押せなくする（covered）ことと、今のタブに aria-current を付けること
"use client";
import { type ReactNode, useRef } from "react";
import { Member } from "../lib/types.ts";

export type Tab = "top" | "quotes" | "works" | "sched";

/** ドロワーの中身の見出しの id。ドロワー（role="dialog"）の名前になる。中身は1度に1つだけなので同じ id を使う */
export const DRAWER_TITLE_ID = "gb-drawer-title";

/**
 * タブの並び。横の帯・スマホの下のタブは、どちらもここから作る。
 * short はスマホの下のタブの短い名前。
 */
const NAV: readonly { tab: Tab; label: string; short?: string; icon: ReactNode }[] = [
  {
    tab: "top", label: "TOP",
    icon: <svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="10" rx="1.5" /><rect x="13" y="3" width="8" height="6" rx="1.5" /><rect x="13" y="11" width="8" height="10" rx="1.5" /><rect x="3" y="15" width="8" height="6" rx="1.5" /></svg>,
  },
  {
    tab: "quotes", label: "見積一覧", short: "見積",
    icon: <svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h7M9 16h7" /></svg>,
  },
  {
    tab: "works", label: "工事一覧", short: "工事",
    icon: <svg viewBox="0 0 24 24"><path d="M3 18h18M5 18a7 7 0 0 1 14 0M12 8v4" /></svg>,
  },
  {
    tab: "sched", label: "予定",
    icon: <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 9h18M8 3v4M16 3v4" /></svg>,
  },
];

/**
 * 画面の枠。横の帯（PC）・スマホの上の帯・スマホの下のタブと、その間の本文（children）。
 * drawer は枠の一番上に重ねるもの（ドロワーと、その後ろの幕）。covered はドロワーが開いているか（開いている間、後ろは inert）。
 * タブを移る・予定を入れる画面を開くは、呼ぶ側に知らせるだけ。
 */
export default function Shell({
  me, tab, onTab, onAdd, drawer, covered, children,
}: {
  me: Member;
  tab: Tab;
  onTab: (tab: Tab) => void;
  onAdd: () => void;
  drawer: ReactNode;
  covered: boolean;
  children: ReactNode;
}) {
  // タブごとの流れる枠。タブを替えたら作り直し、前のタブで読み進めた位置を持ち越さない（key={tab}）
  const mainRef = useRef<HTMLElement>(null);

  /** タブを押した。今のタブをもう一度押したら、先頭へ戻す（iPhone のタブと同じ）。違うタブなら移る */
  function pick(next: Tab) {
    if (next === tab) mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    else onTab(next);
  }

  return (
    <div className="shell">
      <aside className="sidebar" inert={covered}>
        <div className="s-brand">現場<span>ボード</span></div>
        <nav className="s-nav">
          {NAV.map((n) => (
            <button
              key={n.tab} className={`s-item ${tab === n.tab ? "on" : ""}`} aria-current={tab === n.tab ? "page" : undefined}
              onClick={() => pick(n.tab)}
            >
              {n.icon}{n.label}
            </button>
          ))}
        </nav>
        <button className="s-add" onClick={onAdd}>
          <svg viewBox="0 0 24 24" style={{ width: 16, height: 16, stroke: "currentColor", fill: "none", strokeWidth: 2 }}>
            <path d="M12 5v14M5 12h14" />
          </svg>
          予定を入れる
        </button>
        <div className="s-foot">
          <div className="s-user">
            <div className="s-uav">{me.short_name.slice(0, 1)}</div>
            <div><b>{me.name}</b><small>{me.title ?? ""}</small></div>
          </div>
        </div>
      </aside>

      <div className="mtop" inert={covered}>
        <div className="brand">現場<span>ボード</span></div>
        <div className="mt-user">
          <small>{me.name}</small>
          <div className="mt-av">{me.short_name.slice(0, 1)}</div>
        </div>
      </div>

      <main ref={mainRef} key={tab} className="main" inert={covered}>{children}</main>

      <div className="bnwrap" inert={covered}>
        <nav className="bottomnav">
          {NAV.map((n) => (
            <button
              key={n.tab} className={tab === n.tab ? "on" : ""} aria-current={tab === n.tab ? "page" : undefined}
              onClick={() => pick(n.tab)}
            >
              {n.icon}<small>{n.short ?? n.label}</small>
            </button>
          ))}
        </nav>
      </div>

      {drawer}
    </div>
  );
}
