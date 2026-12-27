import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import AreaClubList from "@/components/AreaClubList";
import { PREFS, areaPath, areaStats, getPrefClubs, groupByCity, isAreaNorm, MIN_CLUBS_FOR_INDEX, prefBySlug, seasonYear, sortClubs, yen } from "@/lib/area";
import { getU12Teams, u12Path } from "@/lib/u12";
import { pageMeta, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export function generateStaticParams() {
  return PREFS.map((p) => ({ pref: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ pref: string }> }): Promise<Metadata> {
  const { pref } = await params;
  const p = prefBySlug(pref);
  if (!p) return {};
  const clubs = await getPrefClubs(p.name);
  return pageMeta(
    areaPath(p.slug),
    `${p.name}のジュニアユース一覧（${seasonYear()}年度）｜市区町村別${clubs.length}クラブ`,
    `${p.name}のジュニアユース（中学生年代）サッカークラブ${clubs.length}件を市区町村別に掲載。所属リーグ・練習場所・練習日・月会費・セレクション募集状況を比べられます。`,
    { noindex: clubs.length === 0 }
  );
}

export default async function PrefAreaPage({ params }: { params: Promise<{ pref: string }> }) {
  const { pref } = await params;
  const p = prefBySlug(pref);
  if (!p) notFound();
  const clubs = await getPrefClubs(p.name);
  if (clubs.length === 0) notFound();

  const u12 = (await getU12Teams(p.name).catch(() => [])).length;
  const year = seasonYear();
  const stats = areaStats(clubs);
  const cities = groupByCity(clubs);
  const noCity = sortClubs(clubs.filter((c) => !isAreaNorm(c.city_norm)));

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "地域から探す", item: `${SITE_URL}/area` },
        { "@type": "ListItem", position: 3, name: p.name, item: `${SITE_URL}${areaPath(p.slug)}` },
      ],
    },
  ];

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 1180 }}>
        <nav style={{ fontSize: 12, color: "var(--kf-muted)", marginBottom: 8 }}>
          <Link href="/" style={{ color: "var(--kf-muted)" }}>ホーム</Link> ＞ <Link href="/area" style={{ color: "var(--kf-muted)" }}>地域から探す</Link> ＞ {p.name}
        </nav>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 6px" }}>{p.name}のジュニアユース一覧（{year}年度）</h1>
        <p style={{ fontSize: 14, lineHeight: 1.8, margin: "0 0 14px" }}>
          {p.name}で活動するジュニアユース（中学生年代）のサッカークラブを{stats.total}件掲載しています。
          {stats.withFee >= 3 && stats.feeMin != null && stats.feeMax != null && stats.feeMedian != null && (
            <>月会費が分かっている{stats.withFee}クラブでは{yen(stats.feeMin)}〜{yen(stats.feeMax)}（中央値{yen(stats.feeMedian)}）です。</>
          )}
          {stats.active > 0 && <>いまセレクション・練習会を募集しているのは{stats.active}クラブです。</>}
        </p>

        {u12 > 0 && (
          <Link href={u12Path(p.slug)} className="kf-card" style={{ display: "block", padding: "12px 14px", margin: "0 0 18px", textDecoration: "none", color: "var(--kf-text)", fontSize: 14 }}>
            小学生のチームを探す方は<strong style={{ color: "var(--kf-primary)" }}>{p.name}の少年サッカーチーム一覧（{u12}件）</strong>へ
          </Link>
        )}

        <section style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>{["osaka", "hyogo"].includes(p.slug) ? "市区町村・地区から探す" : "市区町村から探す"}</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {cities.map((c) =>
              c.clubs.length >= MIN_CLUBS_FOR_INDEX ? (
                <Link key={c.norm} href={areaPath(p.slug, c.norm)} style={{ fontSize: 13, padding: "4px 10px", borderRadius: 999, background: "var(--kf-surface)", color: "var(--kf-primary)", fontWeight: 700, textDecoration: "none" }}>
                  {c.label} {c.clubs.length}
                </Link>
              ) : (
                <a key={c.norm} href={`#city-${c.norm}`} style={{ fontSize: 13, padding: "4px 10px", borderRadius: 999, background: "var(--kf-surface)", color: "var(--kf-text)", textDecoration: "none" }}>
                  {c.label} {c.clubs.length}
                </a>
              )
            )}
          </div>
        </section>

        {cities.map((c) => (
          <section key={c.norm} id={`city-${c.norm}`} style={{ marginBottom: 22 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>
              {c.clubs.length >= MIN_CLUBS_FOR_INDEX ? (
                <Link href={areaPath(p.slug, c.norm)} style={{ color: "var(--kf-text)" }}>{c.label}のジュニアユース（{c.clubs.length}）</Link>
              ) : (
                <>{c.label}のジュニアユース（{c.clubs.length}）</>
              )}
            </h2>
            <AreaClubList clubs={c.clubs} />
          </section>
        ))}

        {noCity.length > 0 && (
          <section style={{ marginBottom: 22 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>活動地域を確認中のクラブ（{noCity.length}）</h2>
            <AreaClubList clubs={noCity} />
          </section>
        )}

        <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.7 }}>
          所属リーグは各都県・地域のU-15リーグの組み合わせ、練習場所・練習日・月会費は各クラブの公式サイトをもとにしています。最新の情報は必ず各クラブにご確認ください。
          載っていないクラブや誤りは<Link href="/clubs/apply" style={{ color: "var(--kf-primary)" }}>掲載申請・修正依頼</Link>からお知らせください。
        </p>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
