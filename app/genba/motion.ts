// 紹介ページ（/genba）の動きの印。page.tsx（サーバー）と GenbaMotion.tsx（ブラウザ）の両方が読む
//
// 動きで中身を隠すのは、<html> に MOTION_CLASS が付いているときだけ（genba.css）。印は MOTION_SCRIPT が描画より前に付ける。
// JS が動かない・動きを減らす設定・IntersectionObserver が無いときは印を付けないので、最初から全部見える。
// JS の本体が READY_MS までに動き出さないときも、印を外して全部見せる（遅い回線で中身が隠れたままにならないように）。

export const JS_CLASS = "gp-js"
export const MOTION_CLASS = "gp-motion"
export const READY_ATTR = "data-gp-ready"
const READY_MS = 3000

/** .genba-page の先頭に置く、描画前のスクリプト。中身は上の定数だけで組んだ固定の文字列 */
export const MOTION_SCRIPT = `(function(){var d=document.documentElement;if(!("IntersectionObserver" in window))return;d.classList.add(${JSON.stringify(JS_CLASS)});try{if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)d.classList.add(${JSON.stringify(MOTION_CLASS)})}catch(e){}setTimeout(function(){if(!d.hasAttribute(${JSON.stringify(READY_ATTR)}))d.classList.remove(${JSON.stringify(JS_CLASS)},${JSON.stringify(MOTION_CLASS)})},${READY_MS})})()`
