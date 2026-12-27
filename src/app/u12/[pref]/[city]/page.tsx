import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import U12TeamList from "@/components/U12TeamList";
import { areaPath, getPrefClubs, groupByCity, MIN_CLUBS_FOR_INDEX, prefBySlug, PREFS } from "@/lib/area";
import { citySlug, getU12Teams, groupU12, hostLabel, U12_PREF_NOTE, u12Indexable, u12Path } from "@/lib/u12";
import { pageMeta, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export async function generateStaticParams() {
  const out: { pref: string; city: string }[] = [];
  for (const p of PREFS)
    for (const g of groupU12(await getU12Teams(p.name))) if (u12Indexable(p.slug, g)) out.push({ pref: p.slug, city: citySlug(p.slug, g.norm)! });
  return out;
}

async function load(params: Promise<{ pref: string; city: string }>) {
  const { pref, city } = await params;
  const p = prefBySlug(pref);
  if (!p) return null;
  const groups = groupU12(await getU12Teams(p.name));
  const g = groups.find((x) => citySlug(p.slug, x.norm) === city);
  // 件数が少ない地域は都県ページにまとめて載せ、個別ページは作らない
  return g && u12Indexable(p.slug, g) ? { p, g, groups } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ pref: string; city: string }> }): Promise<Metadata> {
  const d = await load(params);
  if (!d) return {};
  const n = d.g.teams.length;
  return pageMeta(u12Path(d.p.slug, d.g.norm), `${d.g.label}の少年サッカーチーム一覧｜小学生${n}チーム`, `${d.p.name}${d.g.label}で活動する小学生年代（U-12）のサッカーチーム${n}件の一覧。連盟・協会の名簿をもとに、チームのサイトへのリンクと中学生年代のクラブもあわせて確認できます。`);
}

export default async function Page({ params }: { params: Promise<{ pref: string; city: string }> }) {
  const d = await load(params);
  if (!d) notFound();
  const { p, g, groups } = d;
  const mixed = g.teams.filter((t) => t.gender !== "girls");
  const girls = g.teams.filter((t) => t.gender === "girls");
  const withSite = g.teams.filter((t) => t.official_url).length;
  const blocks = [...new Set(mixed.map((t) => t.block).filter((b): b is number => b != null))].sort((a, b) => a - b);
  const sources = [...new Map(g.teams.map((t) => [t.source_url, t.source_period])).entries()];
  const others = groups.filter((x) => x.norm !== g.norm && u12Indexable(p.slug, x)).slice(0, 16);
  const jy = groupByCity(await getPrefClubs(p.name)).find((x) => x.norm === g.norm);
  const ld = [
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: `${p.name}の少年サッカーチーム`, item: `${SITE_URL}${u12Path(p.slug)}` },
        { "@type": "ListItem", position: 3, name: g.label, item: `${SITE_URL}${u12Path(p.slug, g.norm)}` },
      ],
    },
    {
      "@context": "https://schema.org", "@type": "ItemList", name: `${g.label}の少年サッカーチーム一覧`, numberOfItems: g.teams.length,
      itemListElement: g.teams.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name })),
    },
  ];
  const h2 = { fontSize: 17, fontWeight: 800, margin: "22px 0 8px" } as const;
  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 1180 }}>
        <nav aria-label="現在の位置" style={{ fontSize: 12, color: "var(--kf-muted)", marginBottom: 8 }}>
          <Link href="/" style={{ color: "var(--kf-muted)" }}>ホーム</Link> ＞ <Link href={u12Path(p.slug)} style={{ color: "var(--kf-muted)" }}>{p.name}の少年サッカーチーム</Link> ＞ {g.label}
        </nav>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 6px" }}>{g.label}の少年サッカーチーム一覧（小学生）</h1>
        <p style={{ fontSize: 14, lineHeight: 1.8, margin: "0 0 16px" }}>
          {g.label}で活動する小学生年代（U-12）のチームは{g.teams.length}件です{girls.length > 0 && `（うち女子チーム${girls.length}件）`}。{withSite > 0 && `${withSite}件はチームのサイトへ進めます。`}
          {p.slug === "tokyo" && blocks.length > 0 && `公式戦では東京都少年サッカー連盟の第${blocks.join("・")}ブロックに入ります。`}
          {["chiba", "osaka", "hyogo", "kanagawa"].includes(p.slug) && U12_PREF_NOTE[p.slug]}
          {!U12_PREF_NOTE[p.slug] && "地域は、協会の名簿かチーム名の地名をもとに分けています。"}
        </p>
        <U12TeamList teams={mixed} />
        {girls.length > 0 && (<><h2 style={h2}>女子チーム</h2><U12TeamList teams={girls} /></>)}

        <h2 style={h2}>体験に行く前に確かめたいこと</h2>
        <ul style={{ fontSize: 14, lineHeight: 1.8, paddingLeft: "1.2em", margin: 0 }}>
          <li>練習場所と曜日。小学校の校庭を使うチームは、行事や天候で場所が変わることがあります。</li>
          <li>月会費のほかにかかる費用（入会金・ユニフォーム・合宿・遠征）。</li>
          <li>当番や送迎、審判など、保護者の役割。</li>
          <li>入れる学年と、いま募集しているかどうか。</li>
        </ul>

        {jy && jy.clubs.length > 0 && (
          <>
            <h2 style={h2}>中学生になったら</h2>
            <p style={{ fontSize: 14, lineHeight: 1.8, margin: 0 }}>
              {g.label}のジュニアユース（中学生年代）は{jy.clubs.length}クラブを掲載しています。
              <Link href={jy.clubs.length >= MIN_CLUBS_FOR_INDEX ? areaPath(p.slug, g.norm) : areaPath(p.slug)} style={{ color: "var(--kf-primary)", fontWeight: 700 }}>練習場所・月会費・所属リーグを見る</Link>
            </p>
          </>
        )}
        {others.length > 0 && (
          <>
            <h2 style={h2}>{p.name}のほかの地域</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {others.map((o) => <Link key={o.norm} href={u12Path(p.slug, o.norm)} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 13, padding: "0 14px", borderRadius: 999, background: "var(--kf-surface)", color: "var(--kf-primary)", textDecoration: "none" }}>{o.label} {o.teams.length}</Link>)}
            </div>
          </>
        )}
        <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.8, marginTop: 22, overflowWrap: "anywhere" }}>
          出典：{sources.map(([u, period], i) => <span key={u}>{i > 0 && "、"}<a href={u} target="_blank" rel="nofollow noopener noreferrer" style={{ color: "var(--kf-primary)" }}>{hostLabel(u)}</a>（{period ?? "時期の記載なし"}）</span>)}。
          名簿の時期によっては、活動を終えたチームや名前が変わったチームが含まれることがあります。最新の情報は各チームにご確認ください。載っていないチームや誤りは<Link href="/clubs/apply" style={{ color: "var(--kf-primary)" }}>掲載申請・修正依頼</Link>からお知らせください。
        </p>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
