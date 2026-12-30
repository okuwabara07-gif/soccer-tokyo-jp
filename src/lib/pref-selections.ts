// 都道府県別のセレクション・練習会一覧（/selection/[pref]）のデータ。
// 公開中のクラブにひもづく公開中の募集だけを、受付中・開催予定と過去の実施例に分けて返す。
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { isActiveSelection, todayJst } from "@/lib/club-quality";
import { gradeBand, type GradeBand } from "@/lib/grade-band";
import { safeSourceUrl } from "@/lib/selection-period";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/** 一覧を検索対象にする最低件数（受付中・開催予定の中学生向け募集） */
export const MIN_SELECTIONS_FOR_INDEX = 3;

export type PrefSelection = {
  id: string;
  slug: string;
  club_name: string;
  city: string;
  girls: boolean;
  selection_type: string;
  title: string;
  target_grade: string;
  intake_year: number | null;
  event_date: string;
  event_date_end: string;
  event_time: string;
  apply_deadline: string;
  venue: string;
  source_url: string | null;
  band: GradeBand;
  updated_at: string;
};

type Row = {
  id: string;
  selection_type: string | null;
  title: string | null;
  target_grade: string | null;
  intake_year: number | null;
  event_date: string | null;
  event_date_end: string | null;
  event_time: string | null;
  apply_deadline: string | null;
  venue: string | null;
  source_url: string | null;
  updated_at: string | null;
  clubs: { slug: string; name: string; city: string | null; team_gender: string | null } | null;
};

async function load(prefName: string): Promise<{ current: PrefSelection[]; past: PrefSelection[] }> {
  const { data, error } = await supabase
    .from("selections")
    .select(
      "id,selection_type,title,target_grade,intake_year,event_date,event_date_end,event_time,apply_deadline,venue,source_url,updated_at,clubs!inner(slug,name,city,team_gender,prefecture,is_published)"
    )
    .eq("status", "published")
    .eq("clubs.is_published", true)
    .eq("clubs.prefecture", prefName)
    .order("event_date", { ascending: false })
    .limit(1000);
  if (error) throw new Error(`[pref-selections] ${prefName}: ${error.message}`);
  const rows = ((data ?? []) as unknown as Row[]).filter((r) => r.clubs?.slug && r.clubs?.name);
  const list: PrefSelection[] = rows.map((r) => ({
    id: r.id,
    slug: r.clubs!.slug,
    club_name: r.clubs!.name,
    city: r.clubs!.city ?? "",
    girls: r.clubs!.team_gender === "girls",
    selection_type: r.selection_type ?? "",
    title: r.title ?? "",
    target_grade: r.target_grade ?? "",
    intake_year: r.intake_year,
    event_date: r.event_date ?? "",
    event_date_end: r.event_date_end ?? "",
    event_time: r.event_time ?? "",
    apply_deadline: r.apply_deadline ?? "",
    venue: r.venue ?? "",
    source_url: safeSourceUrl(r.source_url),
    band: gradeBand(r.target_grade),
    updated_at: r.updated_at ?? "",
  }));
  const today = todayJst();
  const active = (x: PrefSelection) => isActiveSelection({ event_date: x.event_date || null, event_date_end: x.event_date_end || null }, today);
  return {
    // 開催日の近い順 → 随時受付
    current: list.filter(active).sort((a, b) => (a.event_date || "9999").localeCompare(b.event_date || "9999")),
    past: list.filter((x) => !active(x)),
  };
}

/** 1時間キャッシュ。取得に失敗したときは例外にして、空の結果を残さない */
export const getPrefSelections = unstable_cache(load, ["pref-selections-v2"], { revalidate: 3600 });

/** 一覧の対象年度：新中1の募集は4月の入団に向けて前年度中に行われるので、表示中の年度＋1 */
export function intakeYearNow(): number {
  const [y, m] = todayJst().split("-").map(Number);
  return m >= 4 ? y + 1 : y;
}
