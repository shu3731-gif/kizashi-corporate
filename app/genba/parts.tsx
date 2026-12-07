import { type CSSProperties, Fragment } from "react"
import shots from "./shots.json"

// 紹介ページ（/genba）の部品。どれもサーバー部品で、ブラウザ側の JS は持たない

type ShotId = keyof typeof shots

/**
 * 見本の画面の画像（scripts/shoot-genba.mjs が撮った WebP）。幅と高さは shots.json から。
 * sizes は、その画像が画面で占める幅（CSS の genba.css に合わせる）。ファーストビューだけ priority
 */
export function Shot({ id, alt, sizes, priority = false, className, style }: {
  id: ShotId
  alt: string
  sizes: string
  priority?: boolean
  className?: string
  style?: CSSProperties
}) {
  const { "1x": [w1, h1], "2x": [w2] } = shots[id]
  return (
    // 静的書き出し（output: "export"）では next/image の変換が使えないので、撮った WebP をそのまま出す
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      style={style}
      src={`/genba-shots/${id}-1x.webp`}
      srcSet={`/genba-shots/${id}-1x.webp ${w1}w, /genba-shots/${id}-2x.webp ${w2}w`}
      sizes={sizes}
      width={w1}
      height={h1}
      alt={alt}
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
    />
  )
}

/** 週の表に重ねる「今日の列」の位置（表の幅に対する左端と幅の %）。撮影のときに控えたもの */
export const WEEK_TODAY_BOX = shots["week-today"].box

/** パソコンの枠（CSS だけ）。中に Shot を入れる */
export function PcFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={className ? `gp-pc ${className}` : "gp-pc"}>
      <div className="gp-pc-screen">{children}</div>
    </div>
  )
}

/** スマホの枠（CSS だけ）。中に Shot を入れる */
export function PhoneFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={className ? `gp-phone ${className}` : "gp-phone"}>
      <div className="gp-phone-screen">{children}</div>
    </div>
  )
}

/**
 * 文を、改行してよい区切り（「｜」）ごとにまとめる。区切りの途中では改行しない（語の途中で折れない。Safari でも同じ）。
 * 区切りの前の空白は、まとまりの外に出す（同じ行に並んだときだけ空きになる）。
 * 例：<Phrases text="案件と予定を、｜1つの画面に。" />
 */
export function Phrases({ text }: { text: string }) {
  return text.split("｜").map((part, i) => (
    <Fragment key={i}>
      <span className="gp-ph">{part.trimEnd()}</span>
      {part.endsWith(" ") && " "}
    </Fragment>
  ))
}

export type TabId = "top" | "quotes" | "works" | "sched"

/** 本物の現場ボードのタブの絵（_board/ui/Shell.tsx の NAV と同じ線） */
export function TabIcon({ tab }: { tab: TabId }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="gp-tab-icon">
      {tab === "top" ? (
        <><rect x="3" y="3" width="8" height="10" rx="1.5" /><rect x="13" y="3" width="8" height="6" rx="1.5" /><rect x="13" y="11" width="8" height="10" rx="1.5" /><rect x="3" y="15" width="8" height="6" rx="1.5" /></>
      ) : tab === "quotes" ? (
        <><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h7M9 16h7" /></>
      ) : tab === "works" ? (
        <path d="M3 18h18M5 18a7 7 0 0 1 14 0M12 8v4" />
      ) : (
        <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 9h18M8 3v4M16 3v4" /></>
      )}
    </svg>
  )
}
