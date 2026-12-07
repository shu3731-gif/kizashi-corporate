import type { Metadata, Viewport } from "next"

// 営業のご案内から開くページ。検索には出さず、サイトマップにも載せない
// 見た目は現場ボードの製品の色（白地・青）。CSS は各ページで読む（紹介ページは genba.css、見本の画面は _board/board.css）
export const metadata: Metadata = {
  title: "現場ボード",
  description: "案件と予定を、1つの画面に。建設・内装・設備工事会社向けの現場ボード（株式会社兆）。",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  // 外へのリンクや読み込みに、ページの道筋（/genba/demo?tab= など）を渡さない。渡すのはドメインだけ
  referrer: "strict-origin",
  alternates: { canonical: "/genba" },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: "/genba",
    siteName: "Kizashi Inc.",
    title: "現場ボード | 案件と予定を、1つの画面に。",
    description: "電話とホワイトボードとExcelで回している段取りを、社長も職人さんもスマホで見られる形にします。",
    images: [
      {
        url: "/genba-shots/og.png",
        width: 1200,
        height: 630,
        alt: "現場ボードの画面（見本）。今日の予定と、見積中・工事中の案件が並んでいる",
        type: "image/png",
      },
    ],
  },
}

// サイト全体の暗い表示（app/layout.tsx の colorScheme: "dark"）を、このページでは明るい表示に替える
export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
}

export default function GenbaLayout({ children }: { children: React.ReactNode }) {
  return children
}
