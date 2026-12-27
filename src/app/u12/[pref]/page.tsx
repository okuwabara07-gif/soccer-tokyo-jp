import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import U12TeamList from "@/components/U12TeamList";
import { areaPath, getPrefClubs, prefBySlug, PREFS } from "@/lib/area";
import { getU12Teams, groupU12, U12_NO_CITY, u12Indexable, u12Note, u12Path, u12Unit } from "@/lib/u12";
import { pageMeta, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export function generateStaticParams() {
  return PREFS.map((p) => ({ pref: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ pref: string }> }): Promise<Metadata> {
  const p = prefBySlug((await params).pref);
  if (!p) return {};
  const n = (await getU12Teams(p.name)).length;
  return pageMeta(u12Path(p.slug), `${p.name}の少年サッカーチーム一覧｜小学生${n}チームを${u12Unit(p.slug)}別に掲載`, `${p.name}で活動する小学生年代（U-12）のサッカーチーム${n}件を、連盟・協会の名簿をもとに${u12Unit(p.slug)}別にまとめました。`, { noindex: n === 0 });
}

export default async function Page({ params }: { params: Promise<{ pref: string }> }) {
  const p = prefBySlug((await params).pref);
  if (!p) notFound();
  const teams = await getU12Teams(p.name);
  if (!teams.length) notFound();
  const cities = groupU12(teams);
  const small = cities.filter((c) => !u12Indexable(p.slug, c));
  const hasJy = (await getPrefClubs(p.name)).length > 0;
  const girls = teams.filter((t) => t.gender === "girls").length;
  const ld = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: `${p.name}の少年サッカーチーム`, item: `${SITE_URL}${u12Path(p.slug)}` },
    ],
  };
  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 1180 }}>
        <nav aria-label="現在の位置" style={{ fontSize: 12, color: "var(--kf-muted)", marginBottom: 8 }}><Link href="/" style={{ color: "var(--kf-muted)" }}>ホーム</Link> ＞ {p.name}の少年サッカーチーム</nav>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 6px" }}>{p.name}の少年サッカーチーム一覧（小学生）</h1>
        <p style={{ fontSize: 14, lineHeight: 1.8, margin: "0 0 14px" }}>
          {p.name}で活動する小学生年代（U-12）のチームを{teams.length}件、{cities.filter((c) => c.norm !== U12_NO_CITY).length}の{u12Unit(p.slug)}に分けて掲載しています。{girls > 0 && `うち${girls}件は女子チームです。`}{u12Note(p.slug)}
        </p>
        {hasJy && <Link href={areaPath(p.slug)} className="kf-card" style={{ display: "block", padding: "12px 14px", margin: "0 0 18px", textDecoration: "none", color: "var(--kf-text)", fontSize: 14 }}>
          中学生のチームを探す方は<strong style={{ color: "var(--kf-primary)" }}>{p.name}のジュニアユース一覧</strong>へ
        </Link>}
        {small.length < cities.length && <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>{u12Unit(p.slug)}から探す</h2>}
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", marginBottom: 22 }}>
          {cities.filter((c) => u12Indexable(p.slug, c)).map((c) => (
            <Link key={c.norm} href={u12Path(p.slug, c.norm)} className="kf-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 44, padding: "4px 12px", fontSize: 14, fontWeight: 700, color: "var(--kf-primary)", textDecoration: "none" }}>
              {c.label}<span style={{ color: "var(--kf-muted)", fontWeight: 400 }}>{c.teams.length}</span>
            </Link>
          ))}
        </div>
        {small.map((c) => (
          <section key={c.norm} style={{ marginBottom: 18 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>{c.label}</h2>
            <U12TeamList teams={c.teams} />
          </section>
        ))}
        <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.7 }}>
          連盟・協会が公表している加盟チームの名簿とリーグの組み合わせをもとにしています。載っていないチームや誤りは<Link href="/clubs/apply" style={{ color: "var(--kf-primary)" }}>掲載申請・修正依頼</Link>からお知らせください。
        </p>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
