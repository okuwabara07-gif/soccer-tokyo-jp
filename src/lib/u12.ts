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
// 【本番に入れる前に false にする】公開前のチームも表示する、作業ブランチだけの目印
export const isPreview: boolean = true;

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

// 市区町村ページのURL。日本語のままだと、ビルド後に初めて開かれたページが500になる（Next の x-next-cache-tags に日本語が入るため）のでローマ字にする。
// ここに無い市区町村は個別ページを作らず、都県ページにまとめて載せる。
const CITY_SLUG: Record<string, Record<string, string>> = {
  tokyo: {
    千代田: "chiyoda", 中央: "chuo", 港: "minato", 新宿: "shinjuku", 文京: "bunkyo", 台東: "taito", 墨田: "sumida", 江東: "koto",
    品川: "shinagawa", 目黒: "meguro", 大田: "ota", 世田谷: "setagaya", 渋谷: "shibuya", 中野: "nakano", 杉並: "suginami", 豊島: "toshima",
    北: "kita", 荒川: "arakawa", 板橋: "itabashi", 練馬: "nerima", 足立: "adachi", 葛飾: "katsushika", 江戸川: "edogawa",
    八王子: "hachioji", 立川: "tachikawa", 武蔵野: "musashino", 三鷹: "mitaka", 青梅: "ome", 府中: "fuchu", 昭島: "akishima", 調布: "chofu",
    町田: "machida", 小金井: "koganei", 小平: "kodaira", 日野: "hino", 東村山: "higashimurayama", 国分寺: "kokubunji", 国立: "kunitachi",
    福生: "fussa", 狛江: "komae", 東大和: "higashiyamato", 清瀬: "kiyose", 東久留米: "higashikurume", 武蔵村山: "musashimurayama",
    多摩: "tama", 稲城: "inagi", 羽村: "hamura", あきる野: "akiruno", 西東京: "nishitokyo", 瑞穂: "mizuho", 日の出: "hinode",
  },
};
export const citySlug = (pref: string, norm: string): string | undefined => CITY_SLUG[pref]?.[norm];
export const u12Path = (pref: string, norm?: string) => (norm ? `/u12/${pref}/${citySlug(pref, norm)}` : `/u12/${pref}`);
export const u12Indexable = (pref: string, g: U12City) => g.teams.length >= MIN_CLUBS_FOR_INDEX && !!citySlug(pref, g.norm);

/** 都県ごとの補足。名簿を取れていない地域は、件数ゼロと誤解されないよう書いておく */
export const U12_PREF_NOTE: Record<string, string> = {
  tokyo: "練馬区・小金井市・清瀬市・西東京市・東久留米市は、いま名簿を確認しているため掲載していません。",
};

export function hostLabel(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "公式サイト"; }
}
