// 個別ページ（/clubs/[slug]）を出すクラブの slug 一覧。
// 判定は lib/club-quality.ts の isClubIndexable と同じ（sitemap・地域ページ・クラブページで揃える）。
// 過去の募集一覧やカレンダーなど、クラブ一覧以外からリンクする箇所で使う。
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { isClubIndexable, todayJst, type ClubProfile, type SelectionDates } from "@/lib/club-quality";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await build(from, from + size - 1);
    if (error) console.error("[linkable] fetch error:", error);
    if (error || !data || data.length === 0) break;
    out.push(...data);
    if (data.length < size) break;
  }
  return out;
}

export const getLinkableSlugs = cache(async (): Promise<Set<string>> => {
  const clubs = await fetchAll<ClubProfile & { id: string; slug: string }>((from, to) =>
    supabase
      .from("clubs")
      .select("id,slug,monthly_fee,practice_days,practice_ground,nearest_station,notes,intro")
      .eq("is_published", true)
      .order("id")
      .range(from, to)
  );
  const sels = await fetchAll<SelectionDates & { club_id: string }>((from, to) =>
    supabase.from("selections").select("club_id,event_date,event_date_end").eq("status", "published").order("id").range(from, to)
  );
  const byClub = new Map<string, SelectionDates[]>();
  for (const s of sels) {
    const list = byClub.get(s.club_id) ?? [];
    list.push(s);
    byClub.set(s.club_id, list);
  }
  const today = todayJst();
  return new Set(clubs.filter((c) => isClubIndexable(c, byClub.get(c.id) ?? [], today)).map((c) => c.slug));
});
