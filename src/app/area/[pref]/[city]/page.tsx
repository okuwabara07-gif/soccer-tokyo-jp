import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import AreaClubList from "@/components/AreaClubList";
import {
  areaPath, areaStats, decodeCity, getPrefClubsHourly, groupByCity, leagueLabel, MIN_CLUBS_FOR_INDEX, monthsLabel, prefBySlug, seasonYear,
  selectionMonthStats, weekdayStats, yen,
} from "@/lib/area";
import { pageMeta, SITE_URL } from "@/lib/seo";

// URL に日本語が入るページを静的生成にすると、ビルド後の再生成と未知の地域名が500になる
// （Next が x-next-cache-tags ヘッダーに日本語のパスを入れるため）。毎回組み立て、データだけ1時間キャッシュする。
export const dynamic = "force-dynamic";

async function load(prefSlug: string, cityParam: string) {
  const p = prefBySlug(prefSlug);
  if (!p) return null;
  const norm = decodeCity(cityParam);
  const groups = groupByCity(await getPrefClubsHourly(p.name));
  const group = groups.find((g) => g.norm === norm);
  if (!group) return null;
  return { p, group, groups };
}

export async function generateMetadata({ params }: { params: Promise<{ pref: string; city: string }> }): Promise<Metadata> {
  const { pref, city } = await params;
  const d = await load(pref, city);
  if (!d) return {};
  const { p, group } = d;
  const n = group.clubs.length;
  return pageMeta(
    areaPath(p.slug, group.norm),
    `${group.label}のジュニアユース一覧（${seasonYear()}年度）｜${n}クラブの練習場所・月謝・所属リーグ`,
    `${p.name}${group.label}で活動するジュニアユース（中学生年代）サッカークラブ${n}件。所属リーグ・練習場所・練習日・月会費・セレクション募集状況を一覧で比べられます。`,
    { noindex: n < MIN_CLUBS_FOR_INDEX }
  );
}

export default async function CityAreaPage({ params }: { params: Promise<{ pref: string; city: string }> }) {
  const { pref, city } = await params;
  const d = await load(pref, city);
  if (!d) notFound();
  const { p, group, groups } = d;
  const year = seasonYear();
  const stats = areaStats(group.clubs);
  const clubs = group.clubs;

  const withLeague = clubs.filter((c) => c.league);
  const topLeague = [...withLeague].sort((a, b) => (a.league_tier ?? 99) - (b.league_tier ?? 99))[0];
  const withGround = clubs.filter((c) => c.practice_ground).length;
  const wd = weekdayStats(clubs);
  const ms = selectionMonthStats(clubs.flatMap((c) => c.selMonths));
  const others = groups.filter((g) => g.norm !== group.norm && g.clubs.length >= MIN_CLUBS_FOR_INDEX).slice(0, 16);

  const url = `${SITE_URL}${areaPath(p.slug, group.norm)}`;
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "地域から探す", item: `${SITE_URL}/area` },
        { "@type": "ListItem", position: 3, name: p.name, item: `${SITE_URL}${areaPath(p.slug)}` },
        { "@type": "ListItem", position: 4, name: group.label, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${group.label}のジュニアユース一覧`,
      numberOfItems: clubs.length,
      itemListElement: clubs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...(c.indexable ? { url: `${SITE_URL}/clubs/${c.slug}` } : {}) })),
    },
  ];

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 1180 }}>
        <nav style={{ fontSize: 12, color: "var(--kf-muted)", marginBottom: 8 }}>
          <Link href="/" style={{ color: "var(--kf-muted)" }}>ホーム</Link> ＞ <Link href="/area" style={{ color: "var(--kf-muted)" }}>地域から探す</Link> ＞{" "}
          <Link href={areaPath(p.slug)} style={{ color: "var(--kf-muted)" }}>{p.name}</Link> ＞ {group.label}
        </nav>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 6px" }}>{group.label}のジュニアユース一覧（{year}年度）</h1>

        <div className="kf-card" style={{ padding: "12px 14px", margin: "0 0 16px", fontSize: 14, lineHeight: 1.8 }}>
          <p style={{ margin: 0 }}>
            {p.name}{group.label}で活動するジュニアユース（中学生年代）のサッカークラブは{stats.total}件です。
            {topLeague && <>このうち最も上のカテゴリーで戦っているのは{topLeague.name}（{leagueLabel(topLeague)}）です。</>}
            {stats.withFee >= 2 && stats.feeMin != null && stats.feeMax != null && (
              <>月会費が分かっている{stats.withFee}クラブでは{stats.feeMin === stats.feeMax ? yen(stats.feeMin) : `${yen(stats.feeMin)}〜${yen(stats.feeMax)}`}です。</>
            )}
            {stats.withFee === 1 && stats.feeMin != null && <>月会費が分かっているのは1クラブで{yen(stats.feeMin)}です。</>}
            {stats.active > 0 ? <>いまセレクション・練習会を募集中なのは{stats.active}クラブです。</> : <>いま募集中の告知が出ているクラブはありません。</>}
          </p>
          {stats.byStrength.length > 0 && (
            <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--kf-muted)" }}>
              レベルの目安：{stats.byStrength.map((s) => `${s.label} ${s.count}`).join("・")}
            </p>
          )}
        </div>

        {(wd.clubs >= 3 || ms.total >= 3) && (
          <section className="kf-card" style={{ padding: "12px 14px", margin: "0 0 16px", fontSize: 14, lineHeight: 1.8 }}>
            <h2 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 4px" }}>{group.label}のジュニアユースのデータ</h2>
            <ul style={{ margin: 0, paddingLeft: "1.2em" }}>
              {wd.clubs >= 3 && (
                <li>平日の練習曜日が分かる{wd.clubs}クラブでは、平日に練習が多いのは{wd.days.slice(0, 3).map((d) => `${d.day}曜（${d.count}クラブ）`).join("・")}です。</li>
              )}
              {ms.total >= 3 && ms.top.length > 0 && (
                <li>これまでに掲載したセレクション・練習会{ms.total}件では、開催が多いのは{monthsLabel(ms.top)}です。翌年度の募集時期の目安になります。</li>
              )}
            </ul>
            <p style={{ margin: "6px 0 0", fontSize: 13 }}>
              <Link href={`/selection/${p.slug}`} style={{ color: "var(--kf-primary)" }}>{p.name}のセレクション・練習会一覧</Link>
              {"　"}
              <Link href="/hiyou" style={{ color: "var(--kf-primary)" }}>都道府県別の月謝の相場</Link>
            </p>
          </section>
        )}

        <AreaClubList clubs={clubs} />

        <section style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>{group.label}でクラブを選ぶときのポイント</h2>
          <ul style={{ fontSize: 14, lineHeight: 1.8, paddingLeft: "1.2em", margin: 0 }}>
            <li>練習場所は{withGround}/{stats.total}クラブで確認できています。平日の練習場所まで通えるか（自転車・電車の時間）を先に確かめると絞り込みやすくなります。</li>
            <li>所属リーグは毎年の昇降格で変わります。表の年度を見て、最新の組み合わせは各クラブや都県のリーグ発表で確認してください。</li>
            <li>月会費のほかに入会金・年会費・遠征費がかかるクラブがほとんどです。クラブページの「費用」の欄もあわせて見てください。</li>
          </ul>
        </section>

        {others.length > 0 && (
          <section style={{ marginTop: 22 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>{p.name}のほかの地域</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {others.map((o) => (
                <Link key={o.norm} href={areaPath(p.slug, o.norm)} style={{ fontSize: 13, padding: "4px 10px", borderRadius: 999, background: "var(--kf-surface)", color: "var(--kf-primary)", textDecoration: "none" }}>
                  {o.label} {o.clubs.length}
                </Link>
              ))}
              <Link href={areaPath(p.slug)} style={{ fontSize: 13, padding: "4px 10px", color: "var(--kf-primary)" }}>{p.name}の全クラブ →</Link>
            </div>
          </section>
        )}

        <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.7, marginTop: 22 }}>
          所属リーグは各都県・地域のU-15リーグの組み合わせ、練習場所・練習日・月会費は各クラブの公式サイトをもとにしています。最新の情報は必ず各クラブにご確認ください。
          載っていないクラブや誤りは<Link href="/clubs/apply" style={{ color: "var(--kf-primary)" }}>掲載申請・修正依頼</Link>からお知らせください。
        </p>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
