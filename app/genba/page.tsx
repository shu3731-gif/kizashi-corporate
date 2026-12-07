import type { CSSProperties } from "react"
import Link from "next/link"
import { Car, Mail, Moon, Phone, Presentation, Reply, Sunrise, Sunset, UserRound } from "lucide-react"
import { SCHEDULE_KINDS, type ScheduleKind } from "./_board/lib/schedule.ts"
import { DEMO_FEATURED_CASE } from "./_board/demoData.ts"
import { PcFrame, PhoneFrame, Phrases, Shot, TabIcon, type TabId, WEEK_TODAY_BOX } from "./parts"
import { QuotesEmbed, TodayEmbed, WorksEmbed } from "./embeds"
import { MOTION_SCRIPT } from "./motion"
import GenbaMotion from "./GenbaMotion"
import "./genba.css"

// 現場ボードの紹介ページ。見た目は現場ボードの製品の色（白地・青）、書体は端末のゴシック。
// 見本の画面（/genba/demo）へのリンクは <a> にする（見本の画面は URL の ?tab= などを最初の1回だけ読むので、ページを読み込み直して開く）
// 計測の data-cta は、メールと電話の2つだけに付ける
// 見出し・リード・カードの題・ボタンは、「｜」の区切り（Phrases）でしか改行しない
// 動き：.gp-rv（現れる）・.gp-rv-group（子が順に現れる）・.gp-play（見本の動き）は、見えたときに GenbaMotion が is-in を付ける（genba.css の「動き」）

// 費用はここだけで決める（数字を変えるときはこの定数だけ直す）
const PRICING = {
  monitorSlots: 3,
  monitorMonths: 6,
  monitorInitial: "10万円",
  monitorMonthly: "1万円",
  regularInitial: "30万円",
  regularMonthly: "3万円",
  tax: "税別",
}

const MAIL = "info@kizashiatelier.com"
const MAIL_HREF = `mailto:${MAIL}?subject=${encodeURIComponent("現場ボードについて")}`
const TEL_HREF = "tel:08067278915"
const DEMO = "/genba/demo"

/** 子の順番（genba.css の動きが、これで少しずつずらす） */
const order = (i: number) => ({ "--i": i }) as CSSProperties

/** 見出しの行。1行ずつ下から上がる */
const H1_LINES = ["案件と予定を、", "1つの画面に。"]

/** ファーストビューの色チップ。見本の画面の「今日の予定」にある予定から（色は本物の SCHEDULE_KINDS） */
const HERO_CHIPS: [time: string, kind: ScheduleKind][] = [
  ["8:00", "kickoff"],
  ["10:30", "survey"],
  ["13:00", "inspection"],
]

const POINTS = [
  { key: "画面", text: "スマホと｜パソコンで同じ" },
  { key: "作り方", text: "今の呼び方・｜項目のまま" },
  { key: "費用", text: `最初の${PRICING.monitorMonths}か月 ｜月${PRICING.monitorMonthly}・｜先着${PRICING.monitorSlots}社` },
]

const PROBLEMS = [
  { tool: "電話", Icon: Phone, text: "明日どの現場に｜誰が行くかを、｜毎晩電話で｜確かめている" },
  { tool: "ホワイトボード", Icon: Presentation, text: "見積の提出期限を、｜ホワイトボードと記憶で｜追いかけている" },
  { tool: "現場に行く", Icon: Car, text: "工事の進み具合が、｜現場に行くか｜電話しないと｜分からない" },
  { tool: "担当者の頭の中", Icon: UserRound, text: "担当が休むと、｜どこまで進んでいるか｜誰も分からない" },
]

/** 1つの現場の画面（スマホの画像を、ほぼ実寸で） */
function CaseSample() {
  return (
    <PhoneFrame className="gp-case-phone">
      <Shot
        id="case-sp"
        alt="1つの現場の画面（見本）。進み具合の数字と線、発注元や工期などの案件情報が並んでいる"
        sizes="(min-width: 768px) 390px, calc(100vw - 48px)"
      />
    </PhoneFrame>
  )
}

const FEATURES: {
  tab: TabId
  tag: string
  title: string
  body: string
  link: string
  href: string
  Sample: () => React.ReactNode
}[] = [
  {
    tab: "sched",
    tag: "予定",
    title: "誰が、何時に、｜どの現場へ。",
    body: "予定の種類ごとに色が分かれています。社長も職人さんも、同じ予定をスマホで見られます。",
    link: "予定の画面を触る",
    href: `${DEMO}?tab=sched`,
    Sample: TodayEmbed,
  },
  {
    tab: "quotes",
    tag: "見積",
    title: "提出期限が近い順に、｜並びます。",
    body: "「今日まで」「期限切れ」が色で分かります。出し忘れに、前の日に気づけます。",
    link: "見積の画面を触る",
    href: `${DEMO}?tab=quotes`,
    Sample: QuotesEmbed,
  },
  {
    tab: "works",
    tag: "工事",
    title: "遅れている現場が、｜先に目に入ります。",
    body: "工期に対してどこまで進んだかを、1本の線で見られます。予定より遅れると、線の色が変わります。",
    link: "工事の画面を触る",
    href: `${DEMO}?tab=works`,
    Sample: WorksEmbed,
  },
  {
    tab: "top",
    tag: "案件",
    title: "1つの現場のことが、｜1か所に。",
    body: "発注元、工期、工種ごとの進み、書類、引き継ぎメモ。担当が替わっても、ここを見れば分かります。",
    link: "現場の中身を開く",
    href: `${DEMO}?tab=works&open=${DEMO_FEATURED_CASE}`,
    Sample: CaseSample,
  },
]

const ROLES = [
  {
    who: "社長",
    when: "朝",
    Icon: Sunrise,
    title: "朝、｜車に乗る前に。",
    body: "今日だれがどこにいるか、遅れている現場はないか。スマホで見てから出かけられます。確認の電話が減ります。",
    link: "TOP の画面を触る",
    href: `${DEMO}?tab=top`,
  },
  {
    who: "事務の方",
    when: "夕方",
    Icon: Sunset,
    title: "見積の期限と、｜明日の段取りを。",
    body: "提出期限の近い見積と週の予定を、同じ画面で確かめられます。ホワイトボードを書き直す手間がなくなります。",
    link: "見積の画面を触る",
    href: `${DEMO}?tab=quotes`,
  },
  {
    who: "職人さん",
    when: "前の晩",
    Icon: Moon,
    title: "明日の現場を、｜前の晩に。",
    body: "自分の予定だけを出して、どこへ何時に行くかを確かめられます。終わった工程は、ボタンで進みを入れられます。",
    link: "予定の画面を触る",
    href: `${DEMO}?tab=sched`,
  },
]

const STEPS = [
  { no: "01", title: "今のやり方を｜伺う", body: "電話・ホワイトボード・Excel で、何をどう回しているかを伺います。オンライン30分ほどでも構いません。" },
  { no: "02", title: "自社用に｜作る", body: "今の呼び方や項目のまま、画面を作ります。使い方を覚え直す必要がないようにします。" },
  { no: "03", title: "使いながら｜直す", body: "実際に使っていただき、合わないところを直していきます。" },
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
            <span className="gp-by">by Kizashi Inc.</span>
          </p>
          <nav className="gp-head-nav" aria-label="このページの操作">
            <a href={DEMO} className="gp-btn">見本の画面を触る</a>
            <a href="#contact" className="gp-btn-sec gp-head-contact">相談する</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="gp-hero" aria-labelledby="gp-title">
          <div className="gp-in gp-grid">
            <div className="gp-hero-copy">
              <p className="gp-eyebrow">建設・内装・設備工事の会社向け</p>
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
                <Phrases text="電話と｜ホワイトボードと｜Excelで｜回している｜段取りを、｜社長も｜職人さんも｜スマホで｜見られる形にします。" />
                <br />
                <Phrases text="今のやり方は、｜そのままに。" />
              </p>
              <div className="gp-hero-cta">
                <a href={DEMO} className="gp-btn gp-btn-lg">見本の画面を触る<Arr /></a>
                <a href="#contact" className="gp-btn-sec gp-btn-lg">番号だけ返信して相談する<Arr /></a>
              </div>
              <p className="gp-hero-note">
                <Phrases text="見本は｜ログインなし・｜架空のデータです。｜相談は、｜お送りしたメールに｜番号を返すだけ。" />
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

        <section className="gp-sec gp-sec-gray gp-problems-sec" aria-labelledby="gp-problems">
          <div className="gp-in">
            <h2 id="gp-problems" className="gp-h2 gp-rv"><Phrases text="こんなこと、｜ありませんか" /></h2>
            <ul className="gp-problems gp-rv-group">
              {PROBLEMS.map(({ tool, Icon, text }) => (
                <li key={tool} className="gp-problem">
                  <p className="gp-tool"><Icon size={14} aria-hidden="true" /><span>今の道具</span><b>{tool}</b></p>
                  <p className="gp-problem-text"><Phrases text={text} /></p>
                </li>
              ))}
            </ul>
            <p className="gp-bridge gp-rv"><Phrases text="現場ボードは、｜これを1つの画面に｜まとめます。" /></p>
          </div>
        </section>

        <section className="gp-sec gp-features-sec" aria-labelledby="gp-features">
          <div className="gp-in">
            <h2 id="gp-features" className="gp-h2 gp-rv"><Phrases text="見本の画面で、｜できること" /></h2>
            <div className="gp-features">
              {FEATURES.map(({ tab, tag, title, body, link, href, Sample }) => (
                <article key={tag} className="gp-feature">
                  <div className="gp-feature-text gp-rv-group">
                    <p className="gp-tab"><TabIcon tab={tab} />{tag}</p>
                    <h3 className="gp-h3"><Phrases text={title} /></h3>
                    <p className="gp-body">{body}</p>
                    <a href={href} className="gp-link">{link}<Arr /></a>
                  </div>
                  <div className="gp-stage gp-rv">
                    <Sample />
                  </div>
                </article>
              ))}
              <article className="gp-feature gp-feature-wide">
                <div className="gp-feature-text gp-rv-group">
                  <p className="gp-tab"><TabIcon tab="sched" />週の表</p>
                  <h3 className="gp-h3"><Phrases text="事務所のパソコンでは、｜1週間を表で。" /></h3>
                  <p className="gp-body">誰がどの日にどの現場にいるかを、1枚の表で見られます。</p>
                  <a href={`${DEMO}?tab=sched&view=week`} className="gp-link">週の表を触る<Arr /></a>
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
          </div>
        </section>

        <section className="gp-sec gp-sec-gray gp-roles-sec" aria-labelledby="gp-roles">
          <div className="gp-in">
            <h2 id="gp-roles" className="gp-h2 gp-rv">使う人ごとの場面</h2>
            <div className="gp-roles gp-rv-group">
              {ROLES.map(({ who, when, Icon, title, body, link, href }) => (
                <article key={who} className="gp-role">
                  <p className="gp-role-who">
                    <span>{who}</span>
                    <span className="gp-when"><Icon size={14} aria-hidden="true" />{when}</span>
                  </p>
                  <h3><Phrases text={title} /></h3>
                  <p className="gp-role-body">{body}</p>
                  <a href={href} className="gp-link">{link}<Arr /></a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="gp-demo" aria-labelledby="gp-demo">
          <div className="gp-in gp-grid">
            <div className="gp-demo-text gp-rv-group">
              <h2 id="gp-demo" className="gp-h2"><Phrases text="見本の画面を、｜そのまま触れます。" /></h2>
              <p className="gp-body">ログインはいりません。架空の会社のデータで、予定・見積・工事の画面を動かせます。入れた予定や進みは保存されず、ページを閉じると元に戻ります。</p>
              <a href={DEMO} className="gp-btn-white gp-btn-lg">見本の画面を触る<Arr /></a>
            </div>
            <div className="gp-demo-visual gp-rv">
              <PhoneFrame className="gp-demo-phone">
                <Shot id="sched-sp" alt="" sizes="(min-width: 768px) 240px, 200px" />
              </PhoneFrame>
            </div>
          </div>
        </section>

        <section className="gp-sec" aria-labelledby="gp-steps">
          <div className="gp-in">
            <h2 id="gp-steps" className="gp-h2 gp-rv">進め方</h2>
            <ol className="gp-steps gp-rv-group">
              {STEPS.map((step) => (
                <li key={step.no} className="gp-step">
                  <span className="gp-step-no tnum">{step.no}</span>
                  <h3><Phrases text={step.title} /></h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="gp-sec gp-sec-gray" aria-labelledby="gp-pricing">
          <div className="gp-in gp-grid gp-pricing">
            <div className="gp-pricing-intro gp-rv-group">
              <h2 id="gp-pricing" className="gp-h2">費用</h2>
              <ul className="gp-price-notes">
                <li>モニター価格は、先着{PRICING.monitorSlots}社までです。</li>
                <li className="gp-price-note-key">定価は 初期費用 {PRICING.regularInitial}・月額 {PRICING.regularMonthly}（{PRICING.tax}）です。</li>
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
                <div className="gp-price-months">
                  <dt>月額</dt>
                  <dd className="gp-segs">
                    <span className="gp-seg gp-seg-now">
                      <span className="gp-seg-when tnum">1〜{PRICING.monitorMonths}か月目</span>
                      <span className="gp-fee"><small>月</small><b className="tnum">{PRICING.monitorMonthly}</b></span>
                    </span>
                    <span className="gp-seg-arrow" aria-hidden="true">→</span>
                    <span className="gp-seg">
                      <span className="gp-seg-when tnum">{PRICING.monitorMonths + 1}か月目から</span>
                      <span className="gp-fee"><small>月</small><b className="tnum">{PRICING.regularMonthly}</b><small>（定価）</small></span>
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="gp-sec" aria-labelledby="gp-maker">
          <div className="gp-in gp-grid gp-maker">
            <h2 id="gp-maker" className="gp-h2 gp-rv">作っている人</h2>
            <div className="gp-maker-text gp-rv">
              <p className="gp-maker-name">株式会社兆（きざし）<br />代表取締役 渡辺 洲</p>
              <p className="gp-body">業務をツールに合わせるのではなく、今のやり方はそのままに、手間のかかっている作業だけを仕組みにしています。</p>
            </div>
          </div>
        </section>

        <section className="gp-sec gp-sec-gray" id="contact" aria-labelledby="gp-contact">
          <div className="gp-in">
            <h2 id="gp-contact" className="gp-h2 gp-rv"><Phrases text="ご相談の方法を、｜選んでください" /></h2>
            <div className="gp-ways gp-rv-group">
              <div className="gp-way gp-way-first">
                <span className="gp-way-icon" aria-hidden="true"><Reply size={20} /></span>
                <h3>番号だけ返信</h3>
                <p>いちばん早い方法です。お送りしたご案内のメールに、手間のかかっている作業の番号だけ返信してください。</p>
              </div>
              <a href={MAIL_HREF} className="gp-way" data-cta="mail">
                <span className="gp-way-icon" aria-hidden="true"><Mail size={20} /></span>
                <h3>メールで聞く</h3>
                <p className="gp-way-value">{MAIL}</p>
              </a>
              <a href={TEL_HREF} className="gp-way" data-cta="tel">
                <span className="gp-way-icon" aria-hidden="true"><Phone size={20} /></span>
                <h3>電話で話す</h3>
                <p className="gp-way-value tnum">080-6727-8915</p>
                <p className="tnum">平日 8:00〜21:00</p>
              </a>
            </div>
            <a href={DEMO} className="gp-btn-sec gp-contact-demo">先に見本の画面を触ってみる<Arr /></a>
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
