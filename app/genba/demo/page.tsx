import type { Metadata } from "next"
import DemoApp from "../_board/DemoApp"
import "../_board/board.css"

// 見本の画面。中身は本物の現場ボードの画面を写したもの（app/genba/_board）。書体は本物と同じ端末の書体
export const metadata: Metadata = {
  title: "現場ボード 見本の画面",
  alternates: { canonical: "/genba/demo" },
}

export default function GenbaDemoPage() {
  return <DemoApp />
}
