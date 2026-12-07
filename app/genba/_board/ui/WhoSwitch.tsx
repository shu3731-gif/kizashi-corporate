// 本物の現場ボードの画面の部品を写したもの。変えたのは読み込み先とコメントだけ
"use client";
import { Member } from "../lib/types.ts";

/**
 * 全体／担当者の切り替えの状態。持つのは DemoApp.tsx で、TOP・見積一覧・工事一覧が同じものを見る。
 * id が null なら全体。people は並べる人（lib/types.ts の whoOptions）。
 */
export type Who = { people: Member[]; id: string | null; set: (id: string | null) => void };

/** 一覧を担当者で絞る切り替え（全体を先頭に、担当者を並べる） */
export default function WhoSwitch({ who }: { who: Who }) {
  return (
    <div className="whosw" role="group" aria-label="表示する担当者">
      <button className={who.id === null ? "on" : ""} aria-pressed={who.id === null} onClick={() => who.set(null)}>
        全体
      </button>
      {who.people.map((m) => (
        <button key={m.id} className={who.id === m.id ? "on" : ""} aria-pressed={who.id === m.id} onClick={() => who.set(m.id)}>
          {m.short_name}
        </button>
      ))}
    </div>
  );
}
