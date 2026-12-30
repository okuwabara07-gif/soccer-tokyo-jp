import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import { PREFS, areaPath, monthsLabel, prefBySlug, selectionMonthStats } from "@/lib/area";
import { getLinkableSlugs } from "@/lib/linkable";
import { getPrefSelections, intakeYearNow, MIN_SELECTIONS_FOR_INDEX, type PrefSelection } from "@/lib/pref-selections";
import { formatPeriod } from "@/lib/selection-period";
import { pageMeta, SITE_URL } from "@/lib/seo";
import PrSpots from "@/components/PrSpots";

// 都道府県別のセレクション・練習会一覧。受付中・開催予定の中学生向け募集が少ない県は noindex（中身の薄いページを量産しない）。
export const revalidate = 3600;

export function generateStaticParams() {
  return PREFS.map((p) => ({ pref: p.slug }));
}

async function load(prefSlug: string) {
  const p = prefBySlug(prefSlug);
  if (!p) return null;
  const { current, past } = await getPrefSelections(p.name);
  return { p, current, past, u15: current.filter((s) => s.band === "u15") };
}

export async function generateMetadata({ params }: { params: Promise<{ pref: string }> }): Promise<Metadata> {
  const { pref } = await params;
  const d = await load(pref);
  if (!d) return {};
  const { p, u15 } = d;
  const year = intakeYearNow();
  return pageMeta(
    `/selection/${p.slug}`,
    `${year}年度 ${p.name}のジュニアユース セレクション・練習会日程（${u15.length}件）`,
    `${p.name}のジュニアユース（中学生年代）クラブが行う${year}年度入団向けのセレクション・練習会・体験会${u15.length}件の日程・会場・申込締切を、各クラブの公式発表へのリンクつきでまとめています。`,
    { noindex: u15.length < MIN_SELECTIONS_FOR_INDEX }
  );
}

function label(s: PrefSelection): string {
  return s.title || [s.intake_year ? `${s.intake_year}年度` : "", s.target_grade, s.selection_type].filter(Boolean).join(" ") || s.selection_type || "募集";
}

function Item({ s, linkable }: { s: PrefSelection; linkable: Set<string> }) {
  const when = s.event_date ? formatPeriod(s.event_date, s.event_date_end, true) : "随時受付";
  return (
    <li className="kf-card" style={{ listStyle: "none", padding: "12px 14px", fontSize: 14, lineHeight: 1.7 }}>
      <div style={{ fontWeight: 800 }}>
        {linkable.has(s.slug) ? <Link href={`/clubs/${s.slug}`} style={{ color: "var(--kf-primary)" }}>{s.club_name}</Link> : s.club_name}
        {s.girls && <span style={{ marginLeft: 6, fontSize: 11, padding: "1px 8px", borderRadius: 999, background: "var(--kf-primary)", color: "#fff" }}>女子</span>}
        {s.city && <span style={{ marginLeft: 6, fontSize: 12, fontWeight: 400, color: "var(--kf-muted)" }}>{s.city}</span>}
      </div>
      <div>{label(s)}</div>
      <div><strong>日程：</strong>{when}{s.event_time ? ` ${s.event_time}` : ""}</div>
      {s.venue && <div><strong>会場：</strong>{s.venue}</div>}
      {s.apply_deadline && <div><strong>申込締切：</strong>{formatPeriod(s.apply_deadline, "", true)}</div>}
      {s.source_url && (
        <a href={s.source_url} target="_blank" rel="noopener noreferrer nofollow" style={{ fontSize: 13, color: "var(--kf-primary)" }}>情報元（クラブの発表）→</a>
      )}
    </li>
  );
}

export default async function PrefSelectionPage({ params }: { params: Promise<{ pref: string }> }) {
  const { pref } = await params;
  const d = await load(pref);
  if (!d) notFound();
  const { p, current, past, u15 } = d;
  const u12 = current.filter((s) => s.band === "u12");
  const linkable = await getLinkableSlugs();
  const year = intakeYearNow();
  const dated = u15.filter((s) => s.event_date);
  const anytime = u15.filter((s) => !s.event_date);
  const latest = [...current, ...past].map((s) => s.updated_at).filter(Boolean).sort().at(-1);
  const updatedLabel = latest ? new Date(latest).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "long", day: "numeric" }) : "";
  const months = selectionMonthStats([...current, ...past].filter((s) => s.band === "u15" && s.event_date).map((s) => Number(s.event_date.slice(5, 7))));
  const others = PREFS.filter((x) => x.region === p.region && x.slug !== p.slug);

  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "セレクション情報", item: `${SITE_URL}/selection` },
      { "@type": "ListItem", position: 3, name: p.name, item: `${SITE_URL}/selection/${p.slug}` },
    ],
  };

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 820 }}>
        <nav style={{ fontSize: 12, color: "var(--kf-muted)", marginBottom: 8 }}>
          <Link href="/" style={{ color: "var(--kf-muted)" }}>ホーム</Link> ＞ <Link href="/selection" style={{ color: "var(--kf-muted)" }}>セレクション情報</Link> ＞ {p.name}
        </nav>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 8px" }}>{year}年度 {p.name}のジュニアユース セレクション・練習会</h1>

        <div className="kf-card" style={{ padding: "12px 14px", margin: "0 0 16px", fontSize: 14, lineHeight: 1.8 }}>
          <p style={{ margin: 0 }}>
            {p.name}のジュニアユース（中学生年代）クラブで、いま受付中・開催予定のセレクション・練習会は{u15.length}件です
            {u15.length > 0 && <>（日程が決まっているもの{dated.length}件、随時受付{anytime.length}件）</>}。
            {months.total >= 3 && months.top.length > 0 && <>これまでに掲載した{months.total}件では、開催が多いのは{monthsLabel(months.top)}です。</>}
          </p>
          {updatedLabel && <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--kf-muted)" }}>募集情報の最終更新：{updatedLabel}</p>}
          <p style={{ margin: "6px 0 0", fontSize: 13 }}>
            <Link href={areaPath(p.slug)} style={{ color: "var(--kf-primary)" }}>{p.name}のクラブ一覧（練習場所・月謝・所属リーグ）→</Link>
          </p>
        </div>

        <p style={{ margin: "0 0 14px" }}>
          <Link href="/member" className="kf-btn kf-btn--ghost" style={{ padding: "8px 14px", fontSize: 13 }}>気になるクラブの締切をLINEで受け取る</Link>
          <Link href="/selection/mochimono" style={{ marginLeft: 12, fontSize: 13, color: "var(--kf-primary)" }}>当日の持ち物チェックリスト →</Link>
        </p>

        <PrSpots prefecture={p.name} />

        <section style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>受付中・開催予定（中学生・ジュニアユース）</h2>
          {u15.length === 0 ? (
            <p style={{ fontSize: 14, color: "var(--kf-muted)" }}>いま掲載している受付中の募集はありません。下の過去の実施例で例年の時期を確認できます。</p>
          ) : (
            <ul style={{ display: "grid", gap: 10, margin: 0, padding: 0 }}>
              {u15.map((s) => <Item key={s.id} s={s} linkable={linkable} />)}
            </ul>
          )}
        </section>

        {u12.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>小学生（U-12以下）向けの募集</h2>
            <ul style={{ display: "grid", gap: 10, margin: 0, padding: 0 }}>
              {u12.map((s) => <Item key={s.id} s={s} linkable={linkable} />)}
            </ul>
          </section>
        )}

        {past.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 6px" }}>過去の実施例（受付終了）</h2>
            <p style={{ fontSize: 12, color: "var(--kf-muted)", margin: "0 0 8px" }}>翌年度の募集時期の目安としてご覧ください。</p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {past.slice(0, 60).map((s) => (
                <li key={s.id}>
                  {s.event_date ? formatPeriod(s.event_date, s.event_date_end, true) : ""}{"　"}
                  {linkable.has(s.slug) ? <Link href={`/clubs/${s.slug}`} style={{ color: "var(--kf-primary)" }}>{s.club_name}</Link> : s.club_name}
                  {"　"}{label(s)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {others.length > 0 && (
          <section style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 8px" }}>{p.region}のほかの都道府県</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {others.map((o) => (
                <Link key={o.slug} href={`/selection/${o.slug}`} style={{ fontSize: 13, padding: "4px 10px", borderRadius: 999, background: "var(--kf-surface)", color: "var(--kf-primary)", textDecoration: "none" }}>
                  {o.name}
                </Link>
              ))}
              <Link href="/selection" style={{ fontSize: 13, padding: "4px 10px", color: "var(--kf-primary)" }}>全国の募集 →</Link>
            </div>
          </section>
        )}

        <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.7 }}>
          ※各クラブの公式サイト・公式SNSの発表をもとにまとめています。日程や会場は変わることがあるので、申し込み前に必ず情報元で最新の募集要項を確認してください。
        </p>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
