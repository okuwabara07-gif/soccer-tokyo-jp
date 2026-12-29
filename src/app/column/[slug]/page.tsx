import NextSteps from "@/components/NextSteps";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import LifeBanner from "@/components/LifeBanner";
import ReactMarkdown from "react-markdown";

export const revalidate = 3600;

function fmtDate(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data } = await supabase.from("articles").select("title,excerpt").eq("slug", slug).single();
  return {
    title: data ? `${data.title} | サッカー育成コラム` : "コラム",
    description: data?.excerpt || "",
    alternates: { canonical: `https://soccer-selection.jp/column/${slug}` },
  };
}

export default async function ColumnArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: article } = await supabase.from("articles").select("*").eq("slug", slug).eq("status", "published").single();
  if (!article) notFound();
  const { data: related } = await supabase.from("articles").select("slug,title,category")
    .eq("category", article.category).eq("status", "published").neq("slug", slug).limit(4);

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <main className="kf-container" style={{ padding: "24px 16px 56px", maxWidth: 760 }}>
        <Link href="/column" style={{ fontSize: 13, color: "var(--kf-muted)", textDecoration: "none" }}>← 育成コラム一覧へ</Link>
        <div style={{ margin: "12px 0 4px" }}><span className="kf-badge">{article.category}</span></div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 8px", lineHeight: 1.4 }}>{article.title}</h1>
        <p style={{ fontSize: 12, color: "var(--kf-muted)", margin: "0 0 16px" }}>
          サッカーセレクション編集部
          {article.published_at && <> ・ 公開 <time dateTime={article.published_at}>{fmtDate(article.published_at)}</time></>}
          {article.updated_at && article.updated_at.slice(0, 10) !== (article.published_at || "").slice(0, 10) && <> ・ 更新 <time dateTime={article.updated_at}>{fmtDate(article.updated_at)}</time></>}
        </p>
        <div className="kf-article-body" style={{ fontSize: 15, lineHeight: 2 }}>
          <ReactMarkdown components={{
            h2: ({children}) => <h2 style={{ fontSize: 18, fontWeight: 800, margin: "24px 0 8px" }}>{children}</h2>,
            ul: ({children}) => <ul style={{ paddingLeft: 20, margin: "8px 0" }}>{children}</ul>,
            li: ({children}) => <li style={{ margin: "4px 0" }}>{children}</li>,
            p: ({children}) => <p style={{ margin: "8px 0" }}>{children}</p>,
            strong: ({children}) => <strong style={{ fontWeight: 700 }}>{children}</strong>,
          }}>{article.body}</ReactMarkdown>
        </div>
        <div className="kf-card" style={{ padding: 20, marginTop: 28, background: "var(--kf-primary-soft)", border: "none" }}>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 10 }}>あわせて使えます</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/foot-check" className="kf-btn kf-btn--primary" style={{ padding: "10px 18px" }}>足型診断でスパイクを探す</Link>
            <Link href="/clubs" className="kf-btn kf-btn--ghost" style={{ padding: "10px 18px" }}>チームを探す</Link>
            <Link href="/selection" className="kf-btn kf-btn--ghost" style={{ padding: "10px 18px" }}>セレクション情報</Link>
          </div>
        </div>
        <AreaLinks body={article.body ?? ""} />
        <div style={{ marginTop: 20 }}>
          <LifeBanner compact />
        </div>
        {related && related.length > 0 && (
          <div style={{ marginTop: 28 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>関連コラム</h2>
            <div style={{ display: "grid", gap: 10 }}>
              {related.map((r: any) => (
                <Link key={r.slug} href={`/column/${r.slug}`} className="kf-card" style={{ padding: 14, textDecoration: "none", color: "var(--kf-text)" }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{r.title}</div>
                </Link>
              ))}
            </div>
          </div>
        )}
        <p style={{ fontSize: 11, color: "var(--kf-muted)", marginTop: 24 }}>※本コラムは一般的な情報提供を目的としています。個別の判断は各専門家・所属チームにご確認ください。</p>
        <NextSteps from="column" />
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}

// コラムから地域ページ・相場ページ・都道府県別の募集一覧へ。本文の話題（費用／セレクション）に合わせて先頭を入れ替える
const AREA_PREFS = [
  { slug: "tokyo", name: "東京都" }, { slug: "kanagawa", name: "神奈川県" }, { slug: "saitama", name: "埼玉県" }, { slug: "chiba", name: "千葉県" },
  { slug: "osaka", name: "大阪府" }, { slug: "hyogo", name: "兵庫県" }, { slug: "aichi", name: "愛知県" }, { slug: "fukuoka", name: "福岡県" }, { slug: "hokkaido", name: "北海道" },
];

function AreaLinks({ body }: { body: string }) {
  const money = /月謝|月会費|費用|お金/.test(body);
  const selection = /セレクション|練習会|体験会/.test(body);
  const base = selection && !money ? "/selection" : "/area";
  return (
    <div className="kf-card" style={{ padding: "14px 16px", marginTop: 20 }}>
      <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 8 }}>{selection && !money ? "地域のセレクション・練習会を見る" : "地域のジュニアユースを比べる"}</div>
      {money && (
        <p style={{ margin: "0 0 8px", fontSize: 14 }}>
          <Link href="/hiyou" style={{ color: "var(--kf-primary)", fontWeight: 700 }}>都道府県別の月謝の相場（実際のクラブの月会費から集計）→</Link>
        </p>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {AREA_PREFS.map((p) => (
          <Link key={p.slug} href={`${base}/${p.slug}`} style={{ fontSize: 13, padding: "4px 10px", borderRadius: 999, background: "var(--kf-surface)", color: "var(--kf-primary)", textDecoration: "none" }}>
            {p.name}
          </Link>
        ))}
        <Link href={base} style={{ fontSize: 13, padding: "4px 10px", color: "var(--kf-primary)" }}>ほかの地域 →</Link>
      </div>
    </div>
  );
}
