import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import PrivacyControls from "../components/PrivacyControls"

export const metadata: Metadata = {
  title: "プライバシーポリシー",
  description: "Kizashi Inc.のプライバシーポリシーとアクセス解析についてご案内します。",
  robots: { index: true, follow: true },
}

export default function PrivacyPage() {
  return (
    <main className="privacy-page">
      <header className="privacy-header">
        <Link href="/" className="privacy-back"><ArrowLeft size={17} /> Kizashi Inc.</Link>
        <span className="label">PRIVACY / 2026</span>
      </header>

      <article className="privacy-content">
        <p className="scene-eyebrow"><span>PRIVACY POLICY</span><span className="eyebrow-rule" /></p>
        <h1>プライバシー<br />ポリシー</h1>
        <p className="privacy-lead">Kizashi Inc.は、お問い合わせ情報とアクセスデータを、必要な範囲に限定して取り扱います。</p>

        <section>
          <h2>お問い合わせ情報</h2>
          <p>氏名、会社名、メールアドレス、電話番号、ご相談内容は、お問い合わせへの回答とご提案のために使用します。当サイトのフォームは入力内容をメールアプリへ引き継ぎ、サイト内には保存しません。</p>
        </section>

        <section>
          <h2>アクセス解析</h2>
          <p>利用に同意いただいた場合に限り、Microsoft Clarityを使用して、閲覧シーン、ボタン操作、端末種別などの匿名の利用状況を計測します。フォーム全体はマスク対象とし、入力内容をClarityへ送信しません。</p>
        </section>

        <section id="link-tracking">
          <h2>ご案内に記載したリンクの計測</h2>
          <div className="privacy-stack">
            <p>弊社から企業様へお送りしたご案内に記載したリンクには、送付先ごとの番号（弊社の営業リストの番号と確認用の文字列）を付けています。この番号は、弊社の営業リストで送付先の会社名・代表者名と照合できます。</p>
            <p>このリンクから開いたタブで当サイトを見ている間に限り、アクセス解析への同意の有無にかかわらず、番号、受信日時、開いたページ、見本の画面を開いたか、メール・電話のボタンを押したか、端末の種類（スマートフォン・パソコン）を記録します。ページを移っても同じ番号で記録できるよう、番号はブラウザのsessionStorage（タブを閉じると消える保存領域）に一時的に保存します。この計測で弊社はCookieを使用せず、入力内容も記録しません。記録の送信先であるGoogleには、ブラウザの通常の通信情報（IPアドレス等）が届きます。番号はMicrosoft Clarityへ送信しません。</p>
            <p>記録はGoogleのサービス（Google Apps Script・Googleスプレッドシート）に保存し、記録から1年を過ぎたものは順次削除します。記録の停止・削除をご希望の場合は、info@kizashiatelier.com までご連絡ください。</p>
          </div>
        </section>

        <section>
          <h2>利用目的</h2>
          <div className="privacy-stack">
            <p>取得した情報は、当サイトの操作性、表示品質、サービス案内、問い合わせ導線の改善に使用します。アクセス解析で取得した情報は、個人を特定する目的では使用しません。</p>
            <p>ご案内に記載したリンクの記録は、ご案内の内容と送り方の改善（サービス改善）と、送付先の企業様へのご提案・ご連絡に使用することがあります。</p>
          </div>
        </section>

        <section>
          <h2>外部サービス</h2>
          <p>Microsoft Clarityにおけるデータの取り扱いは、MicrosoftのプライバシーポリシーおよびClarityの規約に基づきます。</p>
          <a href="https://privacy.microsoft.com/ja-jp/privacystatement" target="_blank" rel="noreferrer">Microsoft プライバシーステートメント</a>
        </section>

        <section>
          <h2>お問い合わせ</h2>
          <a href="mailto:info@kizashiatelier.com">info@kizashiatelier.com</a>
        </section>

        <PrivacyControls />
      </article>
    </main>
  )
}

