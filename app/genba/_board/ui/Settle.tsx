// 本物の現場ボードの画面の部品を写したもの。変えたのは読み込み先だけ
"use client";
import { type MouseEvent, type ReactNode, useLayoutEffect, useRef } from "react";

/**
 * 押した場所の中身が入れ替わった直後の少しのあいだ、中で押されたこと（click）だけを捨てる入れ物。
 * 2回押し（素早い2回目）が、入れ替わったあとの別のボタンを押さないようにするため。
 *   例）「発注を入れる」の2回目が、閉じたフォームの下から出てきた別の発注の行を押す
 *   例）写真の「×」の2回目が、その場所に出てきた「削除」を押す
 *   例）一覧で1件を前へ進めた2回目が、下から詰めてきた次の案件を進める
 * 捨てるのは、次のどれかが画面に出てから SETTLE_MS のあいだの click だけ（iPhone が画面を切り替える動きの間、押されたことにしないのと同じ考え方）。
 *   1. 作られた（新しい画面が出た）
 *   2. 書き込みが終わった（busy が true から false になった）
 *   3. view が変わった（フォームを開いた・閉じた、確かめを出した、など。呼ぶ側が中身の形を名前にして渡す）
 * スクロール・入力欄のフォーカス・見た目には触らない（pointer-events は使わない。流れる枠が止まるため）。
 * 状態も持たない（時刻を覚えるだけで、描き直さない）。
 */
const SETTLE_MS = 350;

export default function Settle({
  className, busy = false, view = "", inert = false, children,
}: {
  className?: string;
  busy?: boolean;
  view?: string;
  /** まったく押せない・フォーカスもできない（閉じる途中の画面など） */
  inert?: boolean;
  children: ReactNode;
}) {
  const until = useRef(0);
  // 描く前に時刻を置く（新しい中身が見えた瞬間から守る）。書き込み中は置かず、終わったときに置く
  useLayoutEffect(() => {
    if (!busy) until.current = performance.now() + SETTLE_MS;
  }, [busy, view]);

  function drop(e: MouseEvent) {
    if (performance.now() < until.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
  return <div className={className} inert={inert} onClickCapture={drop}>{children}</div>;
}
