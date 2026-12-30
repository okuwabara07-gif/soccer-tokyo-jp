import { formatPeriod } from "@/lib/selection-period";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import RemindButton from "@/components/RemindButton";
import { isActiveSelection, isClubIndexable, todayJst } from "@/lib/club-quality";
import ClubTracker, { TrackedLink } from "@/components/ClubTracker";
import { PREFS, areaPath, getPrefClubsHourly, isAreaNorm, monthsLabel, selectionMonthStats, sortClubs, yen } from "@/lib/area";
import { getLinkableSlugs } from "@/lib/linkable";
import { buildBreadcrumbJsonLd, buildClubTitle, buildEventJsonLd, nextEventSentence } from "@/lib/club-seo";

export const revalidate = 3600;

type PageClub = {
  id?: string;
  season?: number | null;
  league?: string | null;
  block?: string | null;
  tier?: string | number | null;
  slug: string;
  selection_count?: number | null;
  name: string;
  name_kana?: string;
  prefecture: string;
  city?: string;
  club_type: string;
  official_url?: string;
  instagram?: string;
  monthly_fee?: number;
  nearest_station?: string;
  practice_days?: string;
  practice_ground?: string;
  description?: string;
  strength_label?: string;
  opponents?: Array<{ slug: string; name: string }>;
};

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function getClub(slug: string): Promise<PageClub | null> {
  const { data, error } = await supabase
    .from("v_page_club")
    .select("*")
    .eq("slug", slug)
    .order("season", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  if (error) console.error("[getClub] error:", error);
  if (data) return data as PageClub;
  // v_page_club は club_leagues との内部結合なので、リーグ登録の無いクラブ（女子チームなど）は clubs から直接取る
  const { data: c, error: e2 } = await supabase
    .from("clubs")
    .select("id,slug,name,name_kana,prefecture,city,club_type,official_url,instagram,monthly_fee,nearest_station,practice_days,practice_ground,strength_label")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (e2) console.error("[getClub] clubs fallback error:", e2);
  return (c as PageClub) ?? null;
}

type ClubExtra = {
  notes: string | null; updated_at: string | null; team_gender?: string | null;
  intro?: string | null; line_url?: string | null; contact_url?: string | null; logo_url?: string | null;
  photos?: { url: string; caption?: string | null }[] | null; partner_plan?: string | null;
  city_norm?: string | null;
  coaching_policy?: string | null; achievements?: string | null; annual_schedule?: string | null; fee_detail?: string | null;
  faq?: { q: string; a: string }[] | null;
};

// v_page_club に含まれない列（公式サイトで確認した費用・所属の補足など）を clubs から取る
async function getClubExtra(clubId?: string): Promise<ClubExtra> {
  if (!clubId) return { notes: null, updated_at: null };
  const { data, error } = await supabase
    .from("clubs")
    .select("notes,updated_at,team_gender,intro,line_url,contact_url,logo_url,photos,partner_plan,city_norm,coaching_policy,achievements,annual_schedule,fee_detail,faq")
    .eq("id", clubId)
    .maybeSingle();
  if (error) console.error("[getClubExtra] error:", error);
  return (data as ClubExtra) ?? { notes: null, updated_at: null };
}

function profileOf(club: PageClub & { nearest_station?: string | null }, extra: ClubExtra) {
  return {
    monthly_fee: club.monthly_fee ?? null,
    practice_days: club.practice_days ?? null,
    practice_ground: club.practice_ground ?? null,
    nearest_station: club.nearest_station ?? null,
    notes: extra.notes,
    intro: extra.intro ?? null,
  };
}

type ClubSelection = {
  id: string;
  intake_year: number | null;
  target_grade: string | null;
  selection_type: string | null;
  title: string | null;
  event_date: string | null;
  event_date_end: string | null;
  event_time: string | null;
  venue: string | null;
  apply_deadline: string | null;
  apply_url: string | null;
  requirements: string | null;
  notes: string | null;
  source_url: string | null;
};

async function getSelections(clubId?: string): Promise<ClubSelection[]> {
  if (!clubId) return [];
  const { data, error } = await supabase
    .from("selections")
    .select("id,intake_year,target_grade,selection_type,title,event_date,event_date_end,event_time,venue,apply_deadline,apply_url,requirements,notes,source_url")
    .eq("club_id", clubId)
    .eq("status", "published")
    .order("event_date", { ascending: false, nullsFirst: true })
    .limit(30);
  if (error) console.error("[getSelections] error:", error);
  return (data as ClubSelection[]) ?? [];
}

function fmtDate(d?: string | null): string {
  if (!d) return "";
  const [y, m, day] = d.split("-").map(Number);
  return `${y}年${m}月${day}日`;
}

export async function generateStaticParams() {
  const { data } = await supabase
    .from("clubs")
    .select("slug")
    .eq("is_published", true)
    .order("strength_label", { ascending: false })
    .limit(1000);
  return (data || []).map((c) => ({ slug: c.slug as string }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const club = await getClub(slug);
  if (!club) return { title: "クラブが見つかりません" };

  const location = [club.prefecture, club.city].filter(Boolean).join("");
  const sels = await getSelections(club.id);
  const extra = await getClubExtra(club.id);
  const girls = extra.team_gender === "girls";
  const typeName = girls ? "女子サッカーチーム（中学生年代）" : club.club_type === "j_academy" ? "Jリーグアカデミー" : club.club_type === "school" ? "学校のサッカー部" : "ジュニアサッカークラブ";
  const leagueLabel = [club.league, club.block].filter(Boolean).join(" ");
  const active = sels.filter((s) => isActiveSelection(s));
  const latest = active[0] ?? sels[0];
  const selLabel = latest
    ? (latest.title || [latest.intake_year ? `${latest.intake_year}年度` : "", latest.target_grade, latest.selection_type].filter(Boolean).join(" "))
    : "";
  // 検索結果で最初に見える位置に、次回の開催日・会場を置く（lib/club-seo.ts）
  const nextLine = nextEventSentence(sels);
  const baseDesc = club.description && club.description.trim()
    ? club.description.slice(0, 120)
    : [
        `${club.name}（${location}）の${typeName}情報。`,
        leagueLabel ? `${club.season ? `${club.season}年度` : ""}所属リーグ：${leagueLabel}。` : "",
        club.monthly_fee ? `月謝${club.monthly_fee.toLocaleString()}円。` : "",
        club.practice_days ? `練習：${club.practice_days.slice(0, 30)}。` : "",
        active.length > 0 && selLabel ? `${selLabel}の日程・会場・申込先を掲載。` : "練習日・練習場所・費用などを公式サイトの掲載内容から整理。",
      ].join("").slice(0, 150);
  const desc = nextLine ? `${nextLine}${baseDesc}`.slice(0, 160) : baseDesc;
  const canonical = `https://soccer-selection.jp/clubs/${slug}`;
  const title = buildClubTitle(club, sels, { girls });

  return {
    title, description: desc,
    alternates: { canonical },
    // 今後の募集も、公式サイトで確認したクラブ情報も乏しいページはインデックスさせない（lib/club-quality.ts）
    robots: isClubIndexable(profileOf(club, extra), sels) ? undefined : { index: false, follow: true },
    openGraph: { title, description: desc, url: canonical, type: "website" },
  };
}

export default async function ClubDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const club = await getClub(slug);
  if (!club) notFound();

  const location = [club.prefecture, club.city].filter(Boolean).join("");
  const prefSlug = PREFS.find((p) => p.name === club.prefecture)?.slug;
  const selections = await getSelections(club.id);
  const extra = await getClubExtra(club.id);
  // 今後の募集もクラブ情報も乏しいクラブは個別ページを出さない（lib/club-quality.ts）
  if (!isClubIndexable(profileOf(club, extra), selections)) notFound();
  const linkable = club.opponents && club.opponents.length > 0 ? await getLinkableSlugs() : new Set<string>();
  const girls = extra.team_gender === "girls";
  const today = todayJst();
  const current = selections
    .filter((s) => isActiveSelection(s, today))
    .sort((a, b) => (a.event_date ?? "9999").localeCompare(b.event_date ?? "9999"));
  const past = selections.filter((s) => !isActiveSelection(s, today));
  const noteLines = (extra.notes ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const photoLimit = extra.partner_plan === "standard" || extra.partner_plan === "premium" ? 20 : 3;
  const photos = (Array.isArray(extra.photos) ? extra.photos : []).filter((p) => p && typeof p.url === "string").slice(0, photoLimit);
  const intro = extra.intro || club.description || "";
  const registered = !!extra.partner_plan && extra.partner_plan !== "none";
  const details = ([
    ["指導方針", extra.coaching_policy],
    ["主な実績・卒団後の進路", extra.achievements],
    ["年間の予定", extra.annual_schedule],
    ["費用の内訳", extra.fee_detail],
  ] as [string, string | null | undefined][]).filter((d): d is [string, string] => !!d[1]);
  const faq = (Array.isArray(extra.faq) ? extra.faq : []).filter((x) => x && x.q && x.a).slice(0, 5);
  const checkedLabel = extra.updated_at ? `${new Date(extra.updated_at).getFullYear()}年${new Date(extra.updated_at).getMonth() + 1}月` : "";
  const leagueLabel = [club.league, club.block].filter(Boolean).join(" ");
  // 例年の募集時期：過去に掲載した募集（日付のあるもの）の開催月
  const pastMonths = selectionMonthStats(past.filter((s) => s.event_date).map((s) => Number((s.event_date as string).slice(5, 7))));
  // 同じ市区町村で個別ページのあるほかのクラブ（女子チームは地域ページに入れていないので出さない）
  const cityNorm = extra.city_norm ?? null;
  const neighbors =
    !girls && isAreaNorm(cityNorm)
      ? sortClubs(
          (await getPrefClubsHourly(club.prefecture).catch(() => [])).filter((c) => c.city_norm === cityNorm && c.slug !== slug && c.indexable)
        ).slice(0, 8)
      : [];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsActivityLocation",
    name: club.name,
    sport: "Soccer",
    address: {
      "@type": "PostalAddress",
      addressRegion: club.prefecture,
      addressLocality: club.city,
      addressCountry: "JP",
    },
    ...(club.official_url && { url: club.official_url }),
    ...(club.description && { description: club.description }),
  };
  // 開催日と会場が決まっている募集は Event として、あわせてパンくずも構造化データで出す（lib/club-seo.ts）
  const jsonLdAll = [
    jsonLd,
    buildBreadcrumbJsonLd(club, slug, { girls, areaPath: prefSlug ? areaPath(prefSlug) : null }),
    ...buildEventJsonLd(club, slug, selections, today),
  ];

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdAll).replace(/</g, "\\u003c") }} />
      <Header />
      <main className="kf-container" style={{ padding: "24px 16px 56px", maxWidth: 820 }}>
        <Link href={girls ? "/clubs/girls" : "/clubs"} style={{ fontSize: 13, color: "var(--kf-primary)", textDecoration: "none" }}>{girls ? "← 女子チーム一覧" : "← クラブ一覧"}</Link>

        {club.id && <ClubTracker clubId={club.id} />}
        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "12px 0 4px", flexWrap: "wrap" }}>
          {extra.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={extra.logo_url} alt="" width={48} height={48} style={{ borderRadius: 999, objectFit: "contain", background: "#fff", border: "1px solid var(--kf-border)" }} />
          )}
          <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>{club.name}</h1>
          {girls && <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: "var(--kf-primary)", color: "#fff" }}>女子チーム</span>}
          {registered && <RegisteredBadge />}
        </div>
        {registered && (
          <p style={{ fontSize: 12, color: "var(--kf-muted)", margin: "2px 0 0" }}>公式登録チーム：クラブの責任者が情報を登録し、運営が確認しています。</p>
        )}

        {club.name_kana && <div style={{ fontSize: 13, color: "var(--kf-muted)" }}>{club.name_kana}</div>}
        <p style={{ fontSize: 13, color: "var(--kf-muted)", marginTop: 6 }}>
          {prefSlug && !girls ? (
            <>
              <Link href={areaPath(prefSlug)} style={{ color: "var(--kf-muted)" }}>{club.prefecture}</Link>
              {club.city && (isAreaNorm(extra.city_norm ?? null) ? <Link href={areaPath(prefSlug, extra.city_norm)} style={{ color: "var(--kf-muted)" }}>{club.city}</Link> : club.city)}
              {isAreaNorm(extra.city_norm ?? null) && <Link href={areaPath(prefSlug, extra.city_norm)} style={{ marginLeft: 8, color: "var(--kf-primary)" }}>同じ地域のクラブを見る →</Link>}
            </>
          ) : (
            location
          )}
        </p>

        <section style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "var(--kf-primary)" }}>基本情報</h2>
          <div className="kf-card" style={{ padding: 16 }}>
            {club.club_type && <div style={{ marginBottom: 12 }}><strong>種別:</strong> {girls ? '女子チーム（中学生年代）' : club.club_type === 'j_academy' ? 'Jリーグアカデミー' : club.club_type === 'school' ? '学校' : 'クラブ'}</div>}
            {club.strength_label && <div style={{ marginBottom: 12 }}><strong>レベル:</strong> {club.strength_label}</div>}
            {club.practice_days && <div style={{ marginBottom: 12 }}><strong>練習頻度:</strong> {club.practice_days}</div>}
            {club.practice_ground && <div style={{ marginBottom: 12 }}><strong>練習地:</strong> {club.practice_ground}</div>}
            {club.nearest_station && <div style={{ marginBottom: 12 }}><strong>最寄駅:</strong> {club.nearest_station}</div>}
            {club.monthly_fee !== undefined && (
              <div style={{ marginBottom: 12 }}>
                <strong>月謝:</strong> {club.monthly_fee === 0 ? "無料" : club.monthly_fee ? `${club.monthly_fee.toLocaleString()}円` : "要問合せ"}
              </div>
            )}
            {noteLines.map((l, i) => {
              const m = l.match(/^(費用|所属)：(.*)$/);
              return (
                <div key={i} style={{ marginBottom: 12 }}>
                  {m ? <><strong>{m[1] === "費用" ? "その他の費用" : "所属・カテゴリー"}:</strong> {m[2]}</> : l}
                </div>
              );
            })}
            {(club.practice_days || club.practice_ground || club.monthly_fee || noteLines.length > 0) && (
              <div style={{ fontSize: 12, color: "var(--kf-muted)" }}>
                ※クラブ公式サイトの掲載内容をもとに整理しています{checkedLabel ? `（${checkedLabel}確認）` : ""}。年度により変わるため、入団前に公式サイトで最新情報をご確認ください。
              </div>
            )}
          </div>
        </section>


        {leagueLabel && (
          <section style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "var(--kf-primary)" }}>所属リーグ</h2>
            <div className="kf-card" style={{ padding: 16, fontSize: 14, lineHeight: 1.8 }}>
              {club.season ? `${club.season}年度：` : ""}{leagueLabel}
              <div style={{ fontSize: 12, color: "var(--kf-muted)", marginTop: 6 }}>
                順位・日程は各都道府県サッカー協会の公式発表をご確認ください。
              </div>
            </div>
          </section>
        )}

        <section style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "var(--kf-primary)" }}>セレクション・練習会情報</h2>
          <div style={{ marginBottom: 14 }}><RemindButton slug={slug} /></div>
          {current.length === 0 ? (
            <p style={{ fontSize: 14, color: "var(--kf-muted)" }}>現在受付中・開催予定のセレクション情報はありません。{past.length > 0 ? "下の「過去の実施例」で例年の時期を確認できます。" : ""}最新情報はクラブ公式の発表をご確認ください。</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {current.map((sel) => {
                const end = sel.event_date_end || sel.event_date;
                const isPast = !!end && end < today;
                const dateLabel = sel.event_date
                  ? formatPeriod(sel.event_date, sel.event_date_end || "", true)
                  : "随時受付";
                return (
                  <div key={sel.id} className="kf-card" style={{ padding: 16, fontSize: 14, lineHeight: 1.8 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
                      <span className="kf-badge">{isPast ? "実施済み" : "受付・開催予定"}</span>
                      <strong>
                        {sel.title || [sel.intake_year ? `${sel.intake_year}年度` : "", sel.target_grade, sel.selection_type].filter(Boolean).join(" ")}
                      </strong>
                    </div>
                    <div><strong>日程:</strong> {dateLabel}{sel.event_time ? ` ${sel.event_time}` : ""}</div>
                    {sel.venue && <div><strong>会場:</strong> {sel.venue}</div>}
                    {sel.apply_deadline && <div><strong>申込締切:</strong> {fmtDate(sel.apply_deadline)}</div>}
                    {sel.requirements && <div style={{ marginTop: 4 }}><strong>補足:</strong> {sel.requirements}</div>}
                    {sel.notes && <div style={{ marginTop: 4, color: "var(--kf-muted)" }}>{sel.notes}</div>}
                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8, fontSize: 13 }}>
                      {sel.apply_url && !isPast && (
                        <TrackedLink clubId={club.id} kind="apply_click" href={sel.apply_url} className="kf-btn kf-btn--primary" style={{ padding: "8px 14px", fontSize: 13 }}>申込ページ</TrackedLink>
                      )}
                      {sel.source_url && (
                        <a href={sel.source_url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--kf-primary)" }}>情報元を確認 →</a>
                      )}
                    </div>
                  </div>
                );
              })}
              <p style={{ fontSize: 12, color: "var(--kf-muted)" }}>
                ※掲載内容はクラブの発表をもとにまとめたものです（情報元リンク参照）。参加前に必ず公式情報をご確認ください。
              </p>
              <p style={{ fontSize: 13, margin: 0 }}>
                <Link href="/selection/mochimono" style={{ color: "var(--kf-primary)" }}>参加する前に：当日の持ち物チェックリスト →</Link>
              </p>
            </div>
          )}
        </section>

        {past.length > 0 && (
          <section style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 6px", color: "var(--kf-primary)" }}>過去の実施例（参考）</h2>
            <p style={{ fontSize: 12, color: "var(--kf-muted)", margin: "0 0 10px" }}>受付は終了しています。翌年度の募集時期の目安としてご覧ください。</p>
            {pastMonths.total > 0 && pastMonths.top.length > 0 && (
              <p style={{ fontSize: 14, margin: "0 0 10px" }}>
                <strong>例年の実施時期の目安：</strong>{monthsLabel(pastMonths.top)}ごろ（過去{pastMonths.total}件の掲載から）
              </p>
            )}
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {past.map((sel) => (
                <li key={sel.id}>
                  {sel.event_date ? formatPeriod(sel.event_date, sel.event_date_end || "", true) : ""}
                  {"　"}{sel.title || [sel.intake_year ? `${sel.intake_year}年度入団` : "", sel.selection_type].filter(Boolean).join(" ")}
                  {sel.source_url && <>{"　"}<a href={sel.source_url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--kf-primary)" }}>情報元</a></>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {(intro || photos.length > 0) && (
          <section style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "var(--kf-primary)" }}>クラブ紹介</h2>
            {intro && <p style={{ fontSize: 14, lineHeight: 1.8, whiteSpace: "pre-line" }}>{intro}</p>}
            {photos.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10, marginTop: 10 }}>
                {photos.map((p, i) => (
                  <figure key={i} style={{ margin: 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.caption || `${club.name}の写真`} loading="lazy" style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 10 }} />
                    {p.caption && <figcaption style={{ fontSize: 12, color: "var(--kf-muted)", marginTop: 4 }}>{p.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
            {extra.intro && <p style={{ fontSize: 12, color: "var(--kf-muted)", marginTop: 8 }}>※紹介文・写真はクラブから提供いただいたものです。</p>}
          </section>
        )}

        {details.map(([title, body]) => (
          <section key={title} style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "var(--kf-primary)" }}>{title}</h2>
            <p style={{ fontSize: 14, lineHeight: 1.8, whiteSpace: "pre-line", margin: 0 }}>{body}</p>
          </section>
        ))}

        {faq.length > 0 && (
          <section style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "var(--kf-primary)" }}>よくある質問</h2>
            <div style={{ display: "grid", gap: 8 }}>
              {faq.map((x, i) => (
                <details key={i} className="kf-card" style={{ padding: "10px 14px" }} open={i === 0}>
                  <summary style={{ fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Q. {x.q}</summary>
                  <p style={{ fontSize: 14, lineHeight: 1.8, whiteSpace: "pre-line", margin: "8px 0 0" }}>{x.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}
        {(details.length > 0 || faq.length > 0) && (
          <p style={{ fontSize: 12, color: "var(--kf-muted)", marginTop: 8 }}>※上の項目はクラブから提供いただいた内容です。最新の情報はクラブの公式情報をご確認ください。</p>
        )}

        <section style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "var(--kf-primary)" }}>公式情報</h2>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {club.official_url && (
              <TrackedLink clubId={club.id} kind="official_click" href={club.official_url} className="kf-btn kf-btn--primary" style={{ padding: "10px 16px", fontSize: 13 }}>
                公式サイト
              </TrackedLink>
            )}
            {club.instagram && (
              <TrackedLink clubId={club.id} kind="instagram_click" href={club.instagram} className="kf-btn kf-btn--ghost" style={{ padding: "10px 16px", fontSize: 13 }}>
                Instagram
              </TrackedLink>
            )}
            {extra.line_url && (
              <TrackedLink clubId={club.id} kind="line_click" href={extra.line_url} className="kf-btn kf-btn--ghost" style={{ padding: "10px 16px", fontSize: 13 }}>
                LINEで問い合わせる
              </TrackedLink>
            )}
            {extra.contact_url && (
              <TrackedLink clubId={club.id} kind="contact_click" href={extra.contact_url} className="kf-btn kf-btn--ghost" style={{ padding: "10px 16px", fontSize: 13 }}>
                問い合わせフォーム
              </TrackedLink>
            )}
          </div>
          {(!extra.partner_plan || extra.partner_plan === "none") && (
            <p style={{ fontSize: 12, color: "var(--kf-muted)", marginTop: 12 }}>
              このクラブの関係者の方へ：<Link href="/partner" style={{ color: "var(--kf-primary)" }}>チーム紹介や写真、募集情報を無料で登録できます</Link>
            </p>
          )}
        </section>

        {neighbors.length > 0 && prefSlug && (
          <section style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "var(--kf-primary)" }}>{club.city || "同じ地域"}のほかのクラブ</h2>
            <div style={{ display: "grid", gap: 8 }}>
              {neighbors.map((n) => (
                <Link key={n.slug} href={`/clubs/${n.slug}`} style={{ fontSize: 14, color: "var(--kf-primary)", textDecoration: "none" }}>
                  {n.name}
                  <span style={{ marginLeft: 6, fontSize: 12, color: "var(--kf-muted)" }}>
                    {[n.activeSelections > 0 ? "募集中" : "", n.monthly_fee ? `月謝${yen(n.monthly_fee)}` : "", n.league ?? ""].filter(Boolean).join("・")}
                  </span>
                </Link>
              ))}
              <Link href={areaPath(prefSlug, cityNorm as string)} style={{ fontSize: 13, color: "var(--kf-primary)" }}>{club.city || "この地域"}のクラブをまとめて比べる →</Link>
            </div>
          </section>
        )}

        {club.opponents && club.opponents.length > 0 && (
          <section style={{ marginTop: 24, borderTop: "1px solid var(--kf-border)", paddingTop: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "var(--kf-primary)" }}>同じブロックのクラブ</h2>
            <div style={{ display: "grid", gap: 8 }}>
              {club.opponents.slice(0, 10).map(opp =>
                linkable.has(opp.slug) ? (
                  <Link key={opp.slug} href={`/clubs/${opp.slug}`} style={{ fontSize: 14, color: "var(--kf-primary)", textDecoration: "none" }}>
                    {opp.name} →
                  </Link>
                ) : (
                  <span key={opp.slug} style={{ fontSize: 14, color: "var(--kf-text)" }}>{opp.name}</span>
                )
              )}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}

function RegisteredBadge() {
  return (
    <span title="クラブの責任者が情報を登録し、運営が確認したチームです" style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: "#fff", color: "var(--kf-primary)", border: "1px solid var(--kf-primary)", whiteSpace: "nowrap" }}>
      ✓ 公式登録
    </span>
  );
}
