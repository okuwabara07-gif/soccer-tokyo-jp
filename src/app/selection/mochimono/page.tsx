import Link from "next/link";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import RakutenItems from "@/components/RakutenItems";
import { pageMeta, SITE_URL } from "@/lib/seo";

// セレクション・練習会の当日の持ち物。一般的な目安だけを書き、クラブの募集要項を最優先にする。
// 商品はアフィリエイト（RakutenItems が PR と表示する）。効果や合否をうたう表現は書かない。
export const metadata = pageMeta(
  "/selection/mochimono",
  "セレクション・練習会の持ち物チェックリスト｜ジュニアユース・少年サッカー",
  "ジュニアユース・少年サッカーのセレクションや練習会に行く前の持ち物チェックリスト。スパイクとトレシューの選び方、冬と夏に足したいもの、前日に確かめることをまとめました。"
);

type Item = { name: string; note: string };

const BASIC: Item[] = [
  { name: "スパイク・トレーニングシューズ", note: "会場が土・人工芝・天然芝のどれかで選びます。迷ったら両方持っていくと安心です。" },
  { name: "すね当て（シンガード）", note: "着用を求める募集が多くあります。ソックスの中に入るサイズか確かめておきます。" },
  { name: "サッカーソックス・練習着", note: "替えのソックスが1足あると、雨や汗でぬれても履き替えられます。" },
  { name: "飲み物（水筒）", note: "冬でも1リットル前後あると安心です。会場に自販機がないこともあります。" },
  { name: "タオル・着替え", note: "終わったあとの体の冷えを防ぎます。" },
  { name: "募集要項で指定されたもの", note: "参加申込の控え、参加費、保険の同意書、ボールなど。クラブごとに違うので必ず確認します。" },
];

const WINTER: Item[] = [
  { name: "ベンチコート・上着", note: "待ち時間や説明の間に体が冷えないように。" },
  { name: "手袋・ネックウォーマー", note: "プレー中に使ってよいかは会場の指示に従います。" },
];

const SUMMER: Item[] = [
  { name: "多めの飲み物・塩分の補給", note: "暑い日は水筒を2本にする家庭もあります。" },
  { name: "帽子・日よけ", note: "保護者の見学用にも。" },
];

const BEFORE = [
  "募集要項の持ち物・集合時間・会場の地面（土か人工芝か）",
  "当日の天気と、雨のときの開催の有無",
  "会場までの道順と駐車場の有無",
  "スパイクのサイズが今の足に合っているか（つま先に少し余裕があるか）",
];

function List({ items }: { items: Item[] }) {
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 8 }}>
      {items.map((it) => (
        <li key={it.name} className="kf-card" style={{ padding: "10px 14px", fontSize: 14, lineHeight: 1.7 }}>
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer" }}>
            <input type="checkbox" style={{ marginTop: 5, width: 18, height: 18, flexShrink: 0 }} />
            <span>
              <strong>{it.name}</strong>
              <span style={{ display: "block", fontSize: 13, color: "var(--kf-muted)" }}>{it.note}</span>
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

export default function MochimonoPage() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "セレクション情報", item: `${SITE_URL}/selection` },
      { "@type": "ListItem", position: 3, name: "持ち物チェックリスト", item: `${SITE_URL}/selection/mochimono` },
    ],
  };
  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 820 }}>
        <nav style={{ fontSize: 12, color: "var(--kf-muted)", marginBottom: 8 }}>
          <Link href="/" style={{ color: "var(--kf-muted)" }}>ホーム</Link> ＞ <Link href="/selection" style={{ color: "var(--kf-muted)" }}>セレクション情報</Link> ＞ 持ち物チェックリスト
        </nav>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 8px" }}>セレクション・練習会の持ち物チェックリスト</h1>
        <p style={{ fontSize: 14, lineHeight: 1.8, margin: "0 0 16px" }}>
          前日の夜に、チェックを入れながら確かめてください。持ち物はクラブによって違うので、<strong>募集要項に書かれている持ち物が最優先</strong>です。
        </p>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>基本の持ち物</h2>
          <List items={BASIC} />
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>冬に足したいもの</h2>
          <List items={WINTER} />
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>夏に足したいもの</h2>
          <List items={SUMMER} />
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>前日に確かめること</h2>
          <ul style={{ fontSize: 14, lineHeight: 1.9, paddingLeft: "1.2em", margin: 0 }}>
            {BEFORE.map((b) => <li key={b}>{b}</li>)}
          </ul>
        </section>

        <section style={{ marginBottom: 8 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 4px" }}>そろっていないものがあれば</h2>
          <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: 0 }}>
            スパイクは足の形で合う・合わないが分かれます。<Link href="/foot-check" style={{ color: "var(--kf-primary)" }}>足型診断</Link>や
            <Link href="/shoes" style={{ color: "var(--kf-primary)", marginLeft: 4 }}>スパイク・トレシュー選び</Link>もあわせてどうぞ。
          </p>
        </section>
        <RakutenItems keyword="すね当て ジュニア サッカー" title="すね当て（ジュニア）" />
        <RakutenItems keyword="サッカー ソックス ジュニア" title="サッカーソックス（ジュニア）" />
        <RakutenItems keyword="スポーツ 水筒 1リットル" title="水筒（1リットル前後）" />
        <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.7 }}>
          ※「PR」の商品は楽天市場のアフィリエイトリンクです。価格・在庫・サイズは販売ページで確認してください。道具で選考の結果が変わることはありません。
        </p>

        <p style={{ fontSize: 14, marginTop: 20 }}>
          <Link href="/selection" style={{ color: "var(--kf-primary)", fontWeight: 700 }}>開催が近いセレクション・練習会を見る →</Link>
        </p>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
