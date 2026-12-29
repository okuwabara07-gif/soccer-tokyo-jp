import NextSteps from "@/components/NextSteps";
import { createClient } from "@supabase/supabase-js";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import LifeBanner from "@/components/LifeBanner";
import SelectionClient from "@/components/SelectionClient";
import { getLinkableSlugs } from "@/lib/linkable";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { isActiveSelection, todayJst } from "@/lib/club-quality";
import { formatPeriod, safeSourceUrl } from "@/lib/selection-period";
import { gradeBand, type GradeBand } from "@/lib/grade-band";
import { PREFS, REGIONS } from "@/lib/area";
import PrSpots from "@/components/PrSpots";

export const metadata = pageMeta(
  "/selection",
  "セレクション情報｜関東・関西のジュニアユース・小学生アドバンスクラス募集一覧 | サッカーセレクション",
  "関東・関西のジュニアユース（中学生）と、Jクラブのアドバンスクラスなど小学生（U-12以下）向けのセレクション・練習会の日程・会場・申込先を、情報元へのリンクつきで一覧にまとめています。"
);

export const revalidate = 3600;

type Selection = {
  id: string; slug: string; club_name: string; prefecture: string; city: string;
  selection_type: string; event_date: string; event_date_end: string; apply_deadline: string; venue: string;
  apply_url: string | null; source_url: string | null; title: string; is_jleague: boolean;
  target_grade: string; band: GradeBand;
};

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function SelectionPage() {
  const linkable = await getLinkableSlugs();
  const { data: allSelections, error } = await supabase
    .from("selections")
    // 公開中のクラブにひもづく募集だけを出す（非公開クラブの募集は名前なしの空行になるため）
    .select("id,club_id,selection_type,title,target_grade,event_date,event_date_end,apply_deadline,venue,apply_url,source_url,clubs!inner(slug,name,prefecture,city,club_type,is_published)")
    .eq("status", "published")
    .eq("clubs.is_published", true)
    .order("event_date", { ascending: false });

  if (error) {
    console.error("[SelectionPage] Supabase error:", error);
  }

  const selections: Selection[] = (allSelections || [])
    .filter((row: any) => row.clubs?.name && row.clubs?.slug)
    .map((row: any) => ({
      id: row.id,
      slug: row.clubs?.slug || "",
      club_name: row.clubs?.name || "",
      prefecture: row.clubs?.prefecture || "",
      city: row.clubs?.city || "",
      selection_type: row.selection_type || "",
      event_date: row.event_date || "",
      event_date_end: row.event_date_end || "",
      title: row.title || "",
      target_grade: row.target_grade || "",
      band: gradeBand(row.target_grade),
      is_jleague: row.clubs?.club_type === "j_academy",
      apply_deadline: row.apply_deadline || "",
      venue: row.venue || "",
      apply_url: safeSourceUrl(row.apply_url),
      source_url: safeSourceUrl(row.source_url),
    }));

  const today = todayJst();
  const isActive = (x: Selection) => isActiveSelection({ event_date: x.event_date || null, event_date_end: x.event_date_end || null }, today);
  // 受付中・開催予定（日付の近い順）→ 随時受付 の順に並べる
  const current = selections
    .filter(isActive)
    .sort((a, b) => (a.event_date || "9999").localeCompare(b.event_date || "9999"));
  const past = selections.filter((x) => !isActive(x));

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <main className="kf-container" style={{ padding: "24px 16px 56px", maxWidth: 820 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 4px" }}>セレクション情報センター</h1>
        <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "0 0 16px", lineHeight: 1.7 }}>
          関東・関西のジュニアユース（中学生）と、Jクラブのアドバンスクラスなど小学生（U-12以下）向けのセレクション開催情報。日程・会場・申込先をまとめています。合否の傾向や合格率は扱いません。
        </p>
        <section style={{ margin: "0 0 16px" }}>
          <h2 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 6px" }}>都道府県別のセレクション一覧</h2>
          {REGIONS.map((r) => (
            <div key={r} style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", marginBottom: 4, fontSize: 13 }}>
              <span style={{ color: "var(--kf-muted)", width: 84, flexShrink: 0 }}>{r}</span>
              {PREFS.filter((p) => p.region === r).map((p) => (
                <Link key={p.slug} href={`/selection/${p.slug}`} style={{ color: "var(--kf-primary)" }}>{p.name}</Link>
              ))}
            </div>
          ))}
        </section>
        <p style={{ fontSize: 13, margin: "0 0 12px" }}>
          <Link href="/selection/mochimono" style={{ color: "var(--kf-primary)", fontWeight: 700 }}>当日の持ち物チェックリスト →</Link>
        </p>
        <PrSpots />
        <SelectionClient selections={current} />

        <div style={{ marginTop: 24 }}>
          <LifeBanner compact />
        </div>

        {past.length > 0 && (
          <section style={{ marginTop: 32 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 6px" }}>過去の実施例（受付終了）</h2>
            <p style={{ fontSize: 12, color: "var(--kf-muted)", margin: "0 0 12px", lineHeight: 1.7 }}>
              受付が終わったセレクション・練習会です（{past.length}件）。翌年度の募集時期の目安としてご覧ください。時期が月単位のものは、情報元が月までしか示していない募集です。「情報元」は各クラブの公式発表です。
            </p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {past.map((x) => (
                <li key={x.id}>
                  {formatPeriod(x.event_date, x.event_date_end, true)}{"　"}
                  {linkable.has(x.slug) ? <Link href={`/clubs/${x.slug}`} style={{ color: "var(--kf-primary)" }}>{x.club_name}</Link> : x.club_name}
                  {"　"}{x.selection_type}{x.title ? `「${x.title}」` : ""}{x.target_grade ? `［${x.target_grade}］` : ""}（{x.prefecture}{x.city}）
                  {x.source_url && (
                    <>
                      {"　"}
                      <a href={x.source_url} target="_blank" rel="noopener noreferrer nofollow" style={{ color: "var(--kf-muted)", textDecoration: "underline" }}>情報元</a>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        <p style={{ fontSize: 12, color: "var(--kf-muted)", marginTop: 20, lineHeight: 1.7 }}>
          ※掲載情報は変更される場合があります。応募前に必ず各クラブ公式サイトで最新の募集要項をご確認ください。
        </p>
        <NextSteps from="selection" />
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
