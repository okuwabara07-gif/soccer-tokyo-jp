import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import ClubsClient, { type ListClub } from "@/components/ClubsClient";
import Link from "next/link";
import { PREFS, REGIONS, getAllClubs, leagueLabel, checkedMonth } from "@/lib/area";
import { getU12Teams, u12Path } from "@/lib/u12";

// 全クラブ（女子チーム以外）を一度に渡し、都府県・レベル・リーグ・月謝などの絞り込みは画面側で行う。
// 以前は100件ずつのページ分けで、絞り込みが表示中の100件にしか効かなかった。
export const revalidate = 3600;

export const metadata = {
  title: "クラブを探す | 全国のジュニアユースサッカークラブ検索",
  description: "全国のジュニアユース（中学生年代）サッカークラブと、47都道府県の小学生チームを掲載。都道府県・レベル・所属リーグ・月会費・練習日数・募集状況で絞り込めます。",
  alternates: { canonical: "https://soccer-selection.jp/clubs" },
};

export default async function ClubsPage() {
  const [all, u12] = await Promise.all([getAllClubs(), Promise.all(PREFS.map(async (p) => ({ ...p, n: (await getU12Teams(p.name).catch(() => [])).length }))).then((x) => x.filter((p) => p.n > 0))]);
  const clubs: ListClub[] = all.map((c) => ({
    slug: c.slug,
    name: c.name,
    name_kana: c.name_kana,
    club_type: c.club_type,
    prefecture: c.prefecture,
    city: c.city,
    nearest_station: c.nearest_station,
    monthly_fee: c.monthly_fee,
    practice_days: c.practice_days,
    strength_label: c.strength_label,
    league: leagueLabel(c),
    league_name: c.league,
    league_season: c.league_season,
    active: c.activeSelections > 0,
    checked: checkedMonth(c),
    linkable: c.indexable,
    registered: c.registered,
  }));

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 1180 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 2px" }}>クラブを探す</h1>
        <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "0 0 14px" }}>全国の{clubs.length.toLocaleString()}クラブ（中学生年代）から検索。載っていないクラブは<Link href="/clubs/apply" style={{ color: "var(--kf-primary)", fontWeight: 700 }}>掲載を申請</Link>できます（無料）。</p>
        <Link href="/area" className="kf-card" style={{ display: "block", padding: "12px 14px", margin: "0 0 10px", textDecoration: "none", color: "var(--kf-text)", fontSize: 14 }}>
          <strong style={{ color: "var(--kf-primary)" }}>地域から探す</strong>：市区町村ごとに所属リーグ・練習場所・月会費を一覧で比べられます →
        </Link>
        <Link href="/clubs/girls" className="kf-card" style={{ display: "block", padding: "12px 14px", margin: "0 0 14px", textDecoration: "none", color: "var(--kf-text)", fontSize: 14 }}>
          <strong style={{ color: "var(--kf-primary)" }}>女子チームはこちら</strong>：中学生年代の女子サッカーチーム（女子ジュニアユース）を都府県別に掲載しています →
        </Link>
        {u12.length > 0 && (
          <div className="kf-card" style={{ padding: "12px 14px", margin: "0 0 14px", fontSize: 14 }}>
            <strong>小学生のチームはこちら</strong>（{u12.length}都道府県・{u12.reduce((a, p) => a + p.n, 0).toLocaleString()}チーム）
            {REGIONS.filter((r) => u12.some((p) => p.region === r)).map((r) => (
            <div key={r} style={{ marginTop: 10 }}>
            <div style={{ fontSize: 12, color: "var(--kf-muted)", fontWeight: 700 }}>{r}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
              {u12.filter((p) => p.region === r).map((p) => (
                <Link key={p.slug} href={u12Path(p.slug)} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 14px", borderRadius: 999, background: "var(--kf-surface)", color: "var(--kf-primary)", fontWeight: 700, textDecoration: "none" }}>{p.name} {p.n}</Link>
              ))}
            </div>
            </div>
            ))}
          </div>
        )}
        <ClubsClient clubs={clubs} />
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
