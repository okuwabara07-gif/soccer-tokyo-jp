import Link from "next/link";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import { PREFS, REGIONS, areaPath, getPrefClubs, groupByCity, MIN_CLUBS_FOR_INDEX, seasonYear } from "@/lib/area";
import { pageMeta, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = pageMeta(
  "/area",
  "地域からジュニアユースを探す｜全国のクラブ一覧",
  "全国のジュニアユース（中学生年代）サッカークラブを都道府県・市区町村別に一覧で掲載。所属リーグ・練習場所・練習日・月会費・募集状況をまとめて比べられます。"
);

export default async function AreaIndexPage() {
  const year = seasonYear();
  const prefs = await Promise.all(
    PREFS.map(async (p) => {
      const clubs = await getPrefClubs(p.name);
      const cities = groupByCity(clubs).filter((g) => g.clubs.length >= MIN_CLUBS_FOR_INDEX);
      return { ...p, total: clubs.length, cities };
    })
  );
  const regions = REGIONS.filter((r) => prefs.some((p) => p.region === r && p.total > 0));

  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "地域から探す", item: `${SITE_URL}/area` },
    ],
  };

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 1180 }}>
        <nav style={{ fontSize: 12, color: "var(--kf-muted)", marginBottom: 8 }}>
          <Link href="/" style={{ color: "var(--kf-muted)" }}>ホーム</Link> ＞ 地域から探す
        </nav>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 6px" }}>地域からジュニアユースを探す</h1>
        <p style={{ fontSize: 14, color: "var(--kf-muted)", margin: "0 0 18px", lineHeight: 1.7 }}>
          {year}年度の所属リーグと、各クラブの公式サイトで確認した練習場所・練習日・月会費を、市区町村ごとにまとめています。
          <Link href="/hiyou" style={{ marginLeft: 6, color: "var(--kf-primary)" }}>都道府県別の月謝の相場 →</Link>
        </p>
        {regions.map((r) => (
          <section key={r} style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, margin: "0 0 10px" }}>{r}</h2>
            <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
              {prefs
                .filter((p) => p.region === r && p.total > 0)
                .map((p) => (
                  <div key={p.slug} className="kf-card" style={{ padding: "12px 14px" }}>
                    <Link href={areaPath(p.slug)} style={{ fontWeight: 800, fontSize: 16, color: "var(--kf-primary)", textDecoration: "none" }}>
                      {p.name}（{p.total}クラブ）
                    </Link>
                    {p.cities.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                        {p.cities.slice(0, 12).map((c) => (
                          <Link key={c.norm} href={areaPath(p.slug, c.norm)} style={{ fontSize: 12, padding: "3px 8px", borderRadius: 999, background: "var(--kf-surface)", color: "var(--kf-text)", textDecoration: "none" }}>
                            {c.label} {c.clubs.length}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </section>
        ))}
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
