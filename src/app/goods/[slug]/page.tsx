import NextSteps from "@/components/NextSteps";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import RakutenItems from "@/components/RakutenItems";
import ShopLinks from "@/components/ShopLinks";
import ReactMarkdown from "react-markdown";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data } = await supabase.from("goods_articles").select("title,category,body").eq("slug", slug).eq("status", "published").single();
  if (!data) return pageMeta(`/goods/${slug}`, "記事が見つかりません | サッカーセレクション", "", { noindex: true });
  const plain = String(data.body || "").replace(/[#*>\[\]()`_-]/g, "").replace(/\s+/g, " ").trim();
  const desc = plain.slice(0, 110) || `${data.category}の準備・グッズ選びのポイントを解説します。`;
  return pageMeta(`/goods/${slug}`, `${data.title} | サッカーセレクション`, desc);
}

const RAKUTEN_KW: Record<string, string> = {
  "入団準備": "ジュニア サッカー スターターセット",
  "遠征準備": "サッカー 遠征 ボストンバッグ",
  "夏対策": "スポーツ 水筒 1リットル 保冷",
  "冬対策": "サッカー 防寒 ネックウォーマー",
  "雨の日対策": "サッカー ピステ 上下",
  "GK専用": "キーパーグローブ ジュニア",
  "ジュニアユース準備": "サッカー リュック 大容量",
  "補食・栄養": "スポーツ ゼリー 補給",
  "スパイク": "ジュニア サッカースパイク",
  "バッグ": "サッカー リュック ボール収納",
  "水筒": "スポーツ ウォータージャグ",
  "インナー": "サッカー コンプレッション インナー",
  "レガース": "サッカー すね当て ジュニア",
  "靴下": "サッカーソックス グリップ",
  "ケア用品": "スポーツ アイシング 冷却",
};

// 比較ページとAmazon・楽天・Yahoo!で使う短い検索語
const COMPARE_KW: Record<string, string> = {
  "入団準備": "すね当て ジュニア",
  "遠征準備": "ボストンバッグ サッカー",
  "夏対策": "水筒 2リットル",
  "冬対策": "ベンチコート ジュニア",
  "雨の日対策": "ピステ 上下 ジュニア",
  "GK専用": "キーパーグローブ ジュニア",
  "ジュニアユース準備": "サッカー リュック",
  "補食・栄養": "エネルギーゼリー",
  "スパイク": "トレーニングシューズ ジュニア",
  "バッグ": "サッカー リュック ジュニア",
  "水筒": "水筒 2リットル",
  "インナー": "インナー 長袖 ジュニア",
  "レガース": "すね当て ジュニア",
  "靴下": "サッカーソックス ジュニア",
  "ケア用品": "氷のう スポーツ",
};

const MD = {
  a: ({ href, children }: any) => <a href={href || "#"} style={{ color: "var(--kf-primary)", textDecoration: "underline" }}>{children}</a>,
  h2: ({ children }: any) => <h2 style={{ fontSize: 18, fontWeight: 800, margin: "24px 0 8px" }}>{children}</h2>,
  ul: ({ children }: any) => <ul style={{ paddingLeft: 20, margin: "8px 0" }}>{children}</ul>,
  li: ({ children }: any) => <li style={{ margin: "4px 0" }}>{children}</li>,
  p: ({ children }: any) => <p style={{ margin: "8px 0" }}>{children}</p>,
  strong: ({ children }: any) => <strong style={{ fontWeight: 700 }}>{children}</strong>,
};

// 本文を [[rakuten:キーワード|見出し]] で分割
function parseBody(body: string) {
  const re = /\[\[rakuten:([^\]]+)\]\]/g;
  const parts: Array<{ t: "md" | "rk"; v: string; ttl?: string }> = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    if (m.index > last) parts.push({ t: "md", v: body.slice(last, m.index) });
    const seg = m[1].split("|");
    parts.push({ t: "rk", v: seg[0].trim(), ttl: seg[1]?.trim() });
    last = m.index + m[0].length;
  }
  if (last < body.length) parts.push({ t: "md", v: body.slice(last) });
  return parts;
}

export default async function GoodsArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: article } = await supabase.from("goods_articles").select("*").eq("slug", slug).eq("status", "published").single();
  if (!article) {
    return (
      <div style={{ background: "var(--kf-bg)", minHeight: "100vh" }}><Header />
        <main className="kf-container" style={{ padding: "40px 16px", maxWidth: 760, textAlign: "center" }}>
          <div className="kf-empty"><div className="kf-empty__title">記事が見つかりません</div></div>
          <Link href="/goods" style={{ color: "var(--kf-primary)" }}>← グッズガイドへ戻る</Link>
        </main><SiteFooter /><BottomNav />
      </div>
    );
  }
  const { data: related } = await supabase.from("goods_articles").select("slug,title,category")
    .eq("category", article.category).eq("status", "published").neq("slug", slug).limit(4);

  const parts = parseBody(article.body || "");
  const hasInline = parts.some((p) => p.t === "rk");

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <main className="kf-container" style={{ padding: "24px 16px 56px", maxWidth: 760 }}>
        <Link href={`/goods/c/${encodeURIComponent(article.category)}`} style={{ fontSize: 13, color: "var(--kf-muted)", textDecoration: "none" }}>← {article.category}の記事一覧へ</Link>
        <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "12px 0 4px" }}>
          <span className="kf-badge">{article.category}</span>{article.is_pr && <span className="kf-pr-label">PR</span>}
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 16px", lineHeight: 1.4 }}>{article.title}</h1>
        {article.hero_image && <img src={article.hero_image} alt="" style={{ width: "100%", borderRadius: "var(--kf-radius)", marginBottom: 20 }} />}
        <div className="kf-article-body" style={{ fontSize: 15, lineHeight: 2 }}>
          {parts.map((p, i) =>
            p.t === "md"
              ? <ReactMarkdown key={i} components={MD}>{p.v}</ReactMarkdown>
              : <RakutenItems key={i} keyword={p.v} title={p.ttl || "おすすめ商品"} />
          )}
        </div>
        {related && related.length > 0 && (
          <div style={{ marginTop: 32 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>関連記事</h2>
            <div style={{ display: "grid", gap: 10 }}>
              {related.map((r: any) => (
                <Link key={r.slug} href={`/goods/${r.slug}`} className="kf-card" style={{ padding: 14, textDecoration: "none", color: "var(--kf-text)" }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{r.title}</div>
                </Link>
              ))}
            </div>
          </div>
        )}
        {!hasInline && (
          <div style={{ marginTop: 32 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>おすすめ商品をチェック</h2>
            <RakutenItems keyword={RAKUTEN_KW[article.category] || article.category} />
          </div>
        )}
        <section style={{ marginTop: 32, maxWidth: 420 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 2px" }}>買う前に、価格を比べる</h2>
          <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "0 0 10px" }}>検索する言葉：{COMPARE_KW[article.category] || article.category}</p>
          <ShopLinks q={COMPARE_KW[article.category] || article.category} shoe={article.category === "スパイク"} />
        </section>
        <p style={{ fontSize: 11, color: "var(--kf-muted)", marginTop: 24 }}>※本ページはアフィリエイトプログラムを利用した商品紹介を含みます。価格・在庫は各販売サイトでご確認ください。</p>
        <NextSteps from="goods" />
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
