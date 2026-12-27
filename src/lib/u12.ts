// 小学生年代（U-12）のチーム一覧（/u12/[pref]/[city]）。中学年代の clubs とは表もページも分ける。
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { admin } from "@/lib/partner";
import { MIN_CLUBS_FOR_INDEX } from "@/lib/area";

export type U12Team = {
  id: string; name: string; city: string; city_norm: string; gender: "mixed" | "girls"; block: number | null;
  official_url: string | null; source_url: string; source_period: string | null; is_published: boolean;
};
export type U12City = { norm: string; label: string; teams: U12Team[] };

const COLS = "id,name,city,city_norm,gender,block,official_url,source_url,source_period,is_published";
// 公開前のチームは、本番以外（確認用ページ・手元）でだけ見える
export const isPreview = process.env.VERCEL_ENV === "preview";

export const getU12Teams = cache(async (prefName: string): Promise<U12Team[]> => {
  const sb = isPreview ? admin() : createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const out: U12Team[] = [];
  for (let from = 0; ; from += 1000) {
    let q = sb.from("u12_teams").select(COLS).eq("prefecture", prefName);
    if (!isPreview) q = q.eq("is_published", true);
    const { data, error } = await q.order("name").order("id").range(from, from + 999);
    if (error) throw new Error(`u12_teams: ${error.message}`);
    out.push(...(data as U12Team[]));
    if (data.length < 1000) return out;
  }
});

export function groupU12(teams: U12Team[]): U12City[] {
  const m = new Map<string, U12City>();
  for (const t of teams) {
    const g = m.get(t.city_norm) ?? { norm: t.city_norm, label: t.city, teams: [] };
    g.teams.push(t);
    m.set(t.city_norm, g);
  }
  return [...m.values()].sort((a, b) => b.teams.length - a.teams.length || a.norm.localeCompare(b.norm, "ja"));
}

export const u12Path = (pref: string, city?: string) => (city ? `/u12/${pref}/${encodeURIComponent(city)}` : `/u12/${pref}`);
export const u12Indexable = (g: U12City) => g.teams.length >= MIN_CLUBS_FOR_INDEX;

/** 都県ごとの補足。名簿を取れていない地域は、件数ゼロと誤解されないよう書いておく */
export const U12_PREF_NOTE: Record<string, string> = {
  tokyo: "練馬区・小金井市・清瀬市・西東京市・東久留米市は、いま名簿を確認しているため掲載していません。",
};

export function hostLabel(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "公式サイト"; }
}
