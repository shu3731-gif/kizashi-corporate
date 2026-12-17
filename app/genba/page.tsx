import type { CSSProperties } from "react"
import Link from "next/link"
import { Mail, Phone } from "lucide-react"
import { SCHEDULE_KINDS, type ScheduleKind } from "./_board/lib/schedule.ts"
import { PcFrame, PhoneFrame, Phrases, Shot, TabIcon, type TabId, WEEK_TODAY_BOX } from "./parts"
import { MOTION_SCRIPT } from "./motion"
import GenbaMotion from "./GenbaMotion"
import "./genba.css"

// 現場ボードの紹介ページ。見た目は現場ボードの製品の色（白地・青）、書体は端末のゴシック。
// 見本の画面（/genba/demo）へのリンクは <a> にする（見本の画面は URL の ?tab= などを最初の1回だけ読むので、ページを読み込み直して開く）。
// target は付けない（別のタブには c が引き継がれず、demo が記録できない）
// 計測の data-cta は、メールと電話のボタン（ヒーローと連絡）だけに付ける
// 見出し・リード・カードの題・ボタンは、「｜」の区切り（Phrases）でしか改行しない
// 動き：.gp-rv（現れる）・.gp-rv-group（子が順に現れる）・.gp-play（見本の動き）は、見えたときに GenbaMotion が is-in を付ける（genba.css の「動き」）
// 区切りは 0 ヘッダー・1 ヒーロー・2 要点・3 できること・4 費用・5 作っている人・6 連絡・7 フッター（genba.css の見出しの数字と同じ）

// 費用はここだけで決める（数字を変えるときはこの定数だけ直す）
const PRICING = {
  monitorSlots: 3,
  monitorInitial: "10万円",
  monitorMonthly: "1万円",
  regularInitial: "30万円",
  regularMonthly: "3万円",
  tax: "税別",
  cancelNotice: "2か月前",
}

const MAIL = "info@kizashiatelier.com"
const MAIL_SUBJECT = "現場ボードについて"
// 本文の改行は CR LF（mailto の決まり）
const MAIL_BODY = ["詳しく聞きたいです。", "", "会社名：", "お名前：", "お電話番号（任意）："].join("\r\n")
const MAIL_HREF = `mailto:${MAIL}?subject=${encodeURIComponent(MAIL_SUBJECT)}&body=${encodeURIComponent(MAIL_BODY)}`
const TEL = "080-6727-8915"
const TEL_HREF = "tel:08067278915"
const TEL_HOURS = "平日 8:00〜21:00"
const DEMO = "/genba/demo"

/** 子の順番（genba.css の動きが、これで少しずつずらす） */
const order = (i: number) => ({ "--i": i }) as CSSProperties

/** 見出しの行。1行ずつ下から上がる */
const H1_LINES = ["毎晩の段取りの", "電話を、減らす。"]

/** ファーストビューの色チップ。見本の画面の「今日の予定」にある予定から（色は本物の SCHEDULE_KINDS） */
const HERO_CHIPS: [time: string, kind: ScheduleKind][] = [
  ["8:00", "kickoff"],
  ["10:30", "survey"],
  ["13:00", "inspection"],
]

const POINTS = [
  { key: "画面", text: "事務所のパソコンと｜現場のスマホで、｜同じ予定" },
  { key: "作り方", text: "今の呼び方・｜書き方のまま" },
  { key: "費用", text: `初期${PRICING.monitorInitial}・｜月${PRICING.monitorMonthly}（${PRICING.tax}）・｜先着${PRICING.monitorSlots}社` },
]

/** 予定のほかに、同じ形で作れるもの（札・困りごと・変わること） */
const MORE: { tab: TabId; tag: string; pain: string; body: string }[] = [
  {
    tab: "quotes",
    tag: "見積",
    pain: "見積の提出期限を、｜ホワイトボードと記憶で｜追いかけている",
    body: "提出期限が近い順に並び、今日まで・期限切れが色で分かります。出し忘れに、前の日に気づけます。",
  },
  {
    tab: "works",
    tag: "工事",
    pain: "工事の進み具合が、｜現場に行くか｜電話しないと｜分からない",
    body: "工期に対してどこまで進んだかを、1本の線で見られます。遅れている現場は、線の色が変わります。",
  },
  {
    tab: "top",
    tag: "案件",
    pain: "担当が休むと、｜どこまで進んでいるか｜誰も分からない",
    body: "発注元、工期、工種ごとの進み、書類、引き継ぎメモを、現場ごとに1か所にまとめます。",
  },
]

/** モニターとして、お願いすること */
const MONITOR_ASKS: string[] = [
  "月1回・15分ほど、使ってみての感想を聞かせてください（電話で構いません）。",
  "導入の前と後で、その作業にかかる時間を一緒に測らせてください。",
  "使い方の記録（どの画面をいつ使ったか。案件の中身は含みません）を、改善に使わせてください。",
  "社名を伏せた事例として、紹介させてください。",
]

/** 作っている人の会社の表 */
const MAKER_FACTS: [label: string, value: string][] = [
  ["会社名", "株式会社兆（きざし）"],
  ["代表", "代表取締役 渡辺 洲（わたなべ しゅう）"],
  ["所在地", "〒160-0022 東京都新宿区新宿1-36-2 新宿第七葉山ビル3F"],
  ["事業", "Webサイトの制作、業務の仕組みづくり（いまは建設の会社向けに絞っています）"],
]

/** ご連絡のあとの進め方 */
const STEPS: { no: string; title: string; body: string }[] = [
  { no: "01", title: "今のやり方を｜伺う", body: "電話かオンラインで30分ほど。今の予定の立て方や、お使いの表を伺います。" },
  { no: "02", title: "書面で｜ご提案", body: "最初に作る仕組みを1つに絞り、始める日と費用を書面にします。導入するかは、これを見て決めていただけます。" },
  { no: "03", title: "作って、｜使いながら直す", body: "今の呼び方・書き方のまま作り、使っていただきながら、合わないところを直します。" },
]

/** リンクの「›」。指したときに右へ動く */
const Arr = () => <span className="gp-arr" aria-hidden="true">›</span>

export default function GenbaPage() {
  return (
    <div className="genba-page">
      {/* 動きの印を、描画より前に <html> に付ける（中身は motion.ts の固定の文字列） */}
      <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      <span className="gp-top" aria-hidden="true" />
      <GenbaMotion />

      <header className="gp-head">
        <div className="gp-in">
          <p className="gp-brand">
            <span className="gp-word">現場<span>ボード</span></span>
            <span className="gp-by">株式会社兆</span>
          </p>
          <nav className="gp-head-nav" aria-label="このページの操作">
            <a href="#contact" className="gp-btn">問い合わせ</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="gp-hero" aria-labelledby="gp-title">
          <div className="gp-in gp-grid">
            <div className="gp-hero-copy">
              <p className="gp-eyebrow">建設・内装・設備・電気工事の会社向け</p>
              <h1 id="gp-title" className="gp-h1">
                {H1_LINES.map((line, i) => (
                  <span key={line} className="gp-line"><span style={order(i)}>{line}</span></span>
                ))}
              </h1>
              <ul className="gp-chips" aria-label="見本の画面の「今日の予定」から">
                {HERO_CHIPS.map(([time, kind], i) => {
                  const k = SCHEDULE_KINDS[kind]
                  return (
                    <li key={time} className="gp-chip" style={{ background: k.bg, color: k.fg, ...order(i) }}>
                      <b className="tnum">{time}</b>
                      <span>{k.label}</span>
                    </li>
                  )
                })}
              </ul>
              <p className="gp-lead">
                <Phrases text="誰が、いつ、｜どの現場に行くか。｜社長も｜職人さんも、｜スマホで｜同じ予定を｜見られるようにします。" />
                <br />
                <Phrases text="書き方は、｜今のExcelや｜ホワイトボードのままで。" />
              </p>
              <div className="gp-hero-cta">
                <a href={MAIL_HREF} className="gp-btn gp-btn-lg" data-cta="mail">
                  <Mail size={18} aria-hidden="true" />メールで問い合わせる
                </a>
                <a href={TEL_HREF} className="gp-btn-sec gp-btn-lg" data-cta="tel" aria-label={`電話をかける ${TEL}`}>
                  <Phone size={18} aria-hidden="true" /><span className="tnum">{TEL}</span>
                </a>
              </div>
              <p className="gp-hero-note">
                <Phrases text="ご相談と、｜費用を書いた｜提案の書面までは｜無料です。" />
              </p>
            </div>

            <div className="gp-hero-visual">
              <div className="gp-screens">
                <PcFrame className="gp-hero-pc">
                  <Shot
                    id="top-pc"
                    alt="パソコンの TOP 画面（見本）。今日の予定が種類ごとの色で並び、その下に見積中と工事中の案件がある"
                    sizes="(min-width: 1440px) 780px, (min-width: 1024px) 54vw, (min-width: 768px) 92vw, 100vw"
                    priority
                  />
                </PcFrame>
                <p className="gp-shot-note"><Phrases text="画面は見本です。｜会社名・人名・現場名は｜すべて架空です。" /></p>
                <PhoneFrame className="gp-hero-phone">
                  <Shot
                    id="sched-sp"
                    alt="スマホの予定の画面（見本）。自分の今日の予定が時刻の順に並んでいる"
                    sizes="(min-width: 1024px) 200px, (min-width: 768px) 180px, 36vw"
                    priority
                  />
                </PhoneFrame>
              </div>
            </div>
          </div>
        </section>

        <section className="gp-points" aria-label="現場ボードの要点">
          <div className="gp-in">
            <ul className="gp-rv-group">
              {POINTS.map((p) => (
                <li key={p.key}>
                  <p className="gp-point-key">{p.key}</p>
                  <p className="gp-point-text"><Phrases text={p.text} /></p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="gp-sec" aria-labelledby="gp-features">
          <div className="gp-in">
            <h2 id="gp-features" className="gp-h2 gp-rv"><Phrases text="毎日の手間が、｜こう変わります" /></h2>
            <div className="gp-features">
              <article className="gp-feature gp-feature-wide">
                <div className="gp-feature-text gp-rv-group">
                  <p className="gp-tab"><TabIcon tab="sched" />予定</p>
                  <h3 className="gp-h3"><Phrases text="誰が、どの日に、｜どの現場か。｜1枚の表で。" /></h3>
                  <p className="gp-body">事務所のパソコンでは1週間を1枚の表で、現場の職人さんはスマホで、同じ予定を見られます。元請さんごとに分かれた現場も、自社の1枚にまとまります。予定を直すのは、1か所だけです。</p>
                </div>
                <div className="gp-stage gp-stage-week gp-rv">
                  <p className="gp-week-hint">横にずらすと1週間が見られます</p>
                  <PcFrame className="gp-week-pc gp-play gp-play-week">
                    <div className="gp-week-scroll">
                      <div className="gp-week-img">
                        <Shot
                          id="week-pc"
                          alt="パソコンの週の表（見本）。行が人、列が曜日で、その日の工事と予定の札が入り、今日の列は薄い青になっている"
                          sizes="(max-width: 767px) 640px, (min-width: 1200px) 930px, 88vw"
                        />
                        <Shot
                          id="week-today"
                          alt=""
                          sizes="(max-width: 767px) 85px, (min-width: 1200px) 123px, 12vw"
                          className="gp-week-today"
                          style={{ left: `${WEEK_TODAY_BOX[0]}%`, width: `${WEEK_TODAY_BOX[1]}%` }}
                        />
                      </div>
                    </div>
                  </PcFrame>
                </div>
              </article>
            </div>
            <h3 className="gp-h3 gp-more-title gp-rv"><Phrases text="予定のほかにも、｜同じ形で作れます" /></h3>
            <ul className="gp-more gp-rv-group">
              {MORE.map(({ tab, tag, pain, body }) => (
                <li key={tag} className="gp-more-item">
                  <p className="gp-tab"><TabIcon tab={tab} />{tag}</p>
                  <h3><Phrases text={pain} /></h3>
                  <p className="gp-more-body">{body}</p>
                </li>
              ))}
            </ul>
            <div className="gp-demo-entry gp-rv">
              <a href={`${DEMO}?tab=sched&view=week`} className="gp-btn-sec">見本の画面を触ってみる<Arr /></a>
              <p><Phrases text="ログインなし・｜架空の会社のデータです。｜入れた予定は｜保存されません。" /></p>
            </div>
          </div>
        </section>

        <section className="gp-sec gp-sec-gray" aria-labelledby="gp-pricing">
          <div className="gp-in gp-grid gp-pricing">
            <div className="gp-pricing-intro gp-rv-group">
              <h2 id="gp-pricing" className="gp-h2">費用</h2>
              <p className="gp-body">立ち上げたばかりのため、最初の{PRICING.monitorSlots}社に限り、モニター価格でお作りします。</p>
              <ul className="gp-price-notes">
                <li>モニター価格でお作りするのは、仕組み1つです（たとえば、予定の表）。ほかの仕組みも作るときは、別にお見積りします。</li>
                <li className="gp-price-note-key">{PRICING.monitorSlots + 1}社目からは定価で、初期費用 {PRICING.regularInitial}・月額 {PRICING.regularMonthly}（{PRICING.tax}）です。</li>
                <li>仕組みによっては、外部サービスの利用料（実費）が別にかかります。</li>
              </ul>
            </div>
            <div className="gp-price gp-rv">
              <p className="gp-price-head">
                <span className="gp-pill">モニター価格</span>
                <span>先着{PRICING.monitorSlots}社・{PRICING.tax}</span>
              </p>
              <dl>
                <div className="gp-price-row">
                  <dt>初期費用</dt>
                  <dd className="gp-fee"><b className="tnum">{PRICING.monitorInitial}</b></dd>
                </div>
                <div className="gp-price-row">
                  <dt>月額</dt>
                  <dd className="gp-fee"><small>月</small><b className="tnum">{PRICING.monitorMonthly}</b></dd>
                </div>
              </dl>
              <p className="gp-price-keep"><Phrases text="使い続けても、｜定価には上がりません。" /></p>
              <dl className="gp-price-end">
                <div>
                  <dt>やめるとき</dt>
                  <dd>
                    <p><Phrases text={`${PRICING.cancelNotice}までに｜お知らせいただければ、｜いつでもやめられます。`} /></p>
                    <p>やめるときは、データをすべてお渡しします。</p>
                  </dd>
                </div>
              </dl>
            </div>
            <div className="gp-monitor">
              <h3 className="gp-h3 gp-rv"><Phrases text="モニターとして、｜お願いすること" /></h3>
              <ul className="gp-rv-group">
                {MONITOR_ASKS.map((ask) => (
                  <li key={ask}>
                    <p>{ask}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="gp-sec" aria-labelledby="gp-maker">
          <div className="gp-in gp-grid gp-maker">
            <h2 id="gp-maker" className="gp-h2 gp-rv">作っている人</h2>
            <div className="gp-maker-text gp-rv">
              <dl className="gp-maker-facts">
                {MAKER_FACTS.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="gp-body">現場ボードは、東京で改修工事をしている社員8名の会社に、毎日の段取りや見積の進め方を伺いながら作り始めました。伺った手間を、一つずつ画面にしてきました。</p>
              <p className="gp-body">業務の仕組みを建設の会社に絞っているのは、1件の見積の金額が大きく、職人さんの段取りも毎日変わる仕事だからです。電話やホワイトボード、Excelで回していると、確かめる手間と漏れがどうしても増えます。そこを減らすのが、いちばん役に立てるところだと考えています。</p>
              <p className="gp-body">株式会社兆は、立ち上げたばかりの会社です。大きな実績は、まだありません。そのため最初の{PRICING.monitorSlots}社には、モニター価格で使っていただきながら、一緒に直していきます。お電話もメールも、渡辺が直接お受けします。</p>
            </div>
          </div>
        </section>

        <section className="gp-sec gp-sec-gray" id="contact" aria-labelledby="gp-contact">
          <div className="gp-in">
            <h2 id="gp-contact" className="gp-h2 gp-rv"><Phrases text="電話か、メールで｜ご連絡ください" /></h2>
            <p className="gp-body gp-contact-lead gp-rv">ご相談と、費用を書いた提案の書面までは無料です。お話を伺ったその場で、契約をお願いすることはありません。</p>
            <div className="gp-ways gp-rv-group">
              <a href={MAIL_HREF} className="gp-way" data-cta="mail">
                <span className="gp-way-icon" aria-hidden="true"><Mail size={20} /></span>
                <h3>メールで問い合わせる</h3>
                <p className="gp-way-value">{MAIL}</p>
                <p>ひと言で構いません。会社名とお名前をお書きください。</p>
              </a>
              <a href={TEL_HREF} className="gp-way" data-cta="tel">
                <span className="gp-way-icon" aria-hidden="true"><Phone size={20} /></span>
                <h3>電話で話す</h3>
                <p className="gp-way-value tnum">{TEL}</p>
                <p className="tnum">{TEL_HOURS}</p>
                <p>出られないときは、折り返します。</p>
              </a>
            </div>
            <h3 className="gp-h3 gp-after gp-rv">ご連絡のあと</h3>
            <ol className="gp-steps gp-rv-group">
              {STEPS.map((step) => (
                <li key={step.no} className="gp-step">
                  <span className="gp-step-no tnum">{step.no}</span>
                  <h4><Phrases text={step.title} /></h4>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="gp-foot">
        <div className="gp-in">
          <p className="gp-foot-by">提供　株式会社兆（<span className="gp-en">Kizashi Inc.</span>）</p>
          <nav className="gp-foot-nav" aria-label="会社の情報">
            <Link href="/">会社のサイト</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
          <p className="gp-foot-note">画面は見本です。会社名・人名・現場名はすべて架空です。</p>
        </div>
      </footer>
    </div>
  )
}
