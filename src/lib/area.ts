// 地域別ページ（/area/[pref]/[city]）のデータ取得とまとめ。
// 都県→市区町村の単位で、公開中のジュニアユースクラブ（女子チームを除く）を集める。
// 市区町村は clubs.city_norm（末尾の市・区・町・村を外した名）でまとめ、URL にもそのまま使う。
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { isActiveSelection, isClubIndexable, todayJst } from "@/lib/club-quality";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const PREFS = [
  { slug: "tokyo", name: "東京都", region: "関東" },
  { slug: "kanagawa", name: "神奈川県", region: "関東" },
  { slug: "saitama", name: "埼玉県", region: "関東" },
  { slug: "chiba", name: "千葉県", region: "関東" },
  { slug: "ibaraki", name: "茨城県", region: "関東" },
  { slug: "tochigi", name: "栃木県", region: "関東" },
  { slug: "gunma", name: "群馬県", region: "関東" },
  { slug: "yamanashi", name: "山梨県", region: "関東" },
  { slug: "osaka", name: "大阪府", region: "関西" },
  { slug: "hyogo", name: "兵庫県", region: "関西" },
  { slug: "kyoto", name: "京都府", region: "関西" },
  { slug: "shiga", name: "滋賀県", region: "関西" },
  { slug: "nara", name: "奈良県", region: "関西" },
  { slug: "wakayama", name: "和歌山県", region: "関西" },
  { slug: "hokkaido", name: "北海道", region: "北海道・東北" },
  { slug: "aomori", name: "青森県", region: "北海道・東北" },
  { slug: "iwate", name: "岩手県", region: "北海道・東北" },
  { slug: "miyagi", name: "宮城県", region: "北海道・東北" },
  { slug: "akita", name: "秋田県", region: "北海道・東北" },
  { slug: "yamagata", name: "山形県", region: "北海道・東北" },
  { slug: "fukushima", name: "福島県", region: "北海道・東北" },
  { slug: "niigata", name: "新潟県", region: "北信越" },
  { slug: "toyama", name: "富山県", region: "北信越" },
  { slug: "ishikawa", name: "石川県", region: "北信越" },
  { slug: "fukui", name: "福井県", region: "北信越" },
  { slug: "nagano", name: "長野県", region: "北信越" },
  { slug: "shizuoka", name: "静岡県", region: "東海" },
  { slug: "aichi", name: "愛知県", region: "東海" },
  { slug: "gifu", name: "岐阜県", region: "東海" },
  { slug: "mie", name: "三重県", region: "東海" },
  { slug: "tottori", name: "鳥取県", region: "中国" },
  { slug: "shimane", name: "島根県", region: "中国" },
  { slug: "okayama", name: "岡山県", region: "中国" },
  { slug: "hiroshima", name: "広島県", region: "中国" },
  { slug: "yamaguchi", name: "山口県", region: "中国" },
  { slug: "tokushima", name: "徳島県", region: "四国" },
  { slug: "kagawa", name: "香川県", region: "四国" },
  { slug: "ehime", name: "愛媛県", region: "四国" },
  { slug: "kochi", name: "高知県", region: "四国" },
  { slug: "fukuoka", name: "福岡県", region: "九州・沖縄" },
  { slug: "saga", name: "佐賀県", region: "九州・沖縄" },
  { slug: "nagasaki", name: "長崎県", region: "九州・沖縄" },
  { slug: "kumamoto", name: "熊本県", region: "九州・沖縄" },
  { slug: "oita", name: "大分県", region: "九州・沖縄" },
  { slug: "miyazaki", name: "宮崎県", region: "九州・沖縄" },
  { slug: "kagoshima", name: "鹿児島県", region: "九州・沖縄" },
  { slug: "okinawa", name: "沖縄県", region: "九州・沖縄" },
] as const;

export const REGIONS = ["北海道・東北", "関東", "北信越", "東海", "関西", "中国", "四国", "九州・沖縄"] as const;

export type Pref = (typeof PREFS)[number];

export function prefBySlug(slug: string): Pref | undefined {
  return PREFS.find((p) => p.slug === slug);
}

/** 市区町村ページを検索対象にする最低クラブ数（これ未満は noindex・sitemap 外） */
export const MIN_CLUBS_FOR_INDEX = 3;

export type AreaClub = {
  id: string;
  slug: string;
  name: string;
  name_kana: string | null;
  prefecture: string;
  club_type: string;
  city: string | null;
  city_norm: string | null;
  monthly_fee: number | null;
  practice_days: string | null;
  practice_ground: string | null;
  nearest_station: string | null;
  notes: string | null;
  strength_label: string | null;
  official_url: string | null;
  last_checked_at: string | null;
  updated_at: string | null;
  league: string | null;
  league_block: string | null;
  league_tier: number | null;
  league_season: number | null;
  activeSelections: number;
  /** 公開中の募集（過去分を含む）の開催月（1〜12）。日付のある募集だけ。例年の募集時期の集計に使う */
  selMonths: number[];
  indexable: boolean;
  /** 公式登録チーム（クラブの責任者が登録し、運営が確認済み）。並び順には使わない */
  registered: boolean;
};

export type CityGroup = {
  norm: string; // URL に使う名前（例：練馬）
  label: string; // 表示名（例：練馬区）
  clubs: AreaClub[];
};

async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await build(from, from + size - 1);
    if (error) console.error("[area] fetch error:", error);
    if (error || !data || data.length === 0) break;
    out.push(...data);
    if (data.length < size) break;
  }
  return out;
}

type ClubRow = Omit<AreaClub, "league" | "league_block" | "league_tier" | "league_season" | "activeSelections" | "selMonths" | "indexable" | "registered"> & {
  team_gender: string | null;
  partner_plan: string | null;
  intro: string | null;
};

/** 都県の公開クラブ（女子チームを除く）を、所属リーグ・募集状況つきで返す */
export const getPrefClubs = cache((prefName: string) => loadClubs(prefName));

/** getPrefClubs の1時間キャッシュ版。毎回組み立てるページ（/area/[pref]/[city]）用。取得に失敗した空の結果は残さない */
export const getPrefClubsHourly = unstable_cache(
  async (prefName: string) => {
    const clubs = await loadClubs(prefName);
    if (!clubs.length) throw new Error(`clubs: ${prefName} を取得できませんでした`);
    return clubs;
  },
  ["area-pref-clubs-v3"],
  { revalidate: 3600 }
);

/** 全都府県の公開クラブ（女子チームを除く）。/clubs の検索用 */
export const getAllClubs = cache(() => loadClubs(null));

async function loadClubs(prefName: string | null): Promise<AreaClub[]> {
  const rows = await fetchAll<ClubRow>((from, to) => {
    let q = supabase
      .from("clubs")
      .select(
        "id,slug,name,name_kana,prefecture,club_type,city,city_norm,monthly_fee,practice_days,practice_ground,nearest_station,notes,strength_label,official_url,last_checked_at,updated_at,team_gender,intro,partner_plan"
      )
      .eq("is_published", true);
    if (prefName) q = q.eq("prefecture", prefName);
    return q.order("name").order("id").range(from, to);
  });
  const clubs = rows.filter((r) => r.team_gender !== "girls");
  if (clubs.length === 0) return [];
  const ids = clubs.map((c) => c.id);

  const leagues: { club_id: string; season: number; league: string; block: string | null; tier: number | null; squad: string | null }[] = [];
  const sels: { club_id: string; event_date: string | null; event_date_end: string | null }[] = [];
  // in() の URL が長くなりすぎないよう 80 件ずつ
  for (let i = 0; i < ids.length; i += 80) {
    const chunk = ids.slice(i, i + 80);
    const [l, s] = await Promise.all([
      supabase.from("club_leagues").select("club_id,season,league,block,tier,squad").in("club_id", chunk),
      supabase.from("selections").select("club_id,event_date,event_date_end").eq("status", "published").in("club_id", chunk),
    ]);
    if (l.error) console.error("[area] club_leagues error:", l.error);
    if (s.error) console.error("[area] selections error:", s.error);
    leagues.push(...(l.data ?? []));
    sels.push(...(s.data ?? []));
  }

  // クラブごとに最新シーズンのトップチーム（squad A を優先）を所属リーグとする
  const leagueByClub = new Map<string, (typeof leagues)[number]>();
  for (const l of leagues) {
    const cur = leagueByClub.get(l.club_id);
    const better =
      !cur ||
      l.season > cur.season ||
      (l.season === cur.season && (l.tier ?? 99) < (cur.tier ?? 99));
    if (better) leagueByClub.set(l.club_id, l);
  }
  const selByClub = new Map<string, typeof sels>();
  for (const s of sels) {
    const list = selByClub.get(s.club_id) ?? [];
    list.push(s);
    selByClub.set(s.club_id, list);
  }

  const today = todayJst();
  return clubs.map((c) => {
    const l = leagueByClub.get(c.id);
    const cs = selByClub.get(c.id) ?? [];
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      name_kana: c.name_kana,
      prefecture: c.prefecture,
      club_type: c.club_type,
      city: c.city,
      city_norm: c.city_norm,
      monthly_fee: c.monthly_fee,
      practice_days: c.practice_days,
      practice_ground: c.practice_ground,
      nearest_station: c.nearest_station,
      notes: c.notes,
      strength_label: c.strength_label,
      official_url: c.official_url,
      last_checked_at: c.last_checked_at,
      updated_at: c.updated_at,
      league: l?.league ?? null,
      league_block: l?.block ?? null,
      league_tier: l?.tier ?? null,
      league_season: l?.season ?? null,
      activeSelections: cs.filter((s) => isActiveSelection(s, today)).length,
      selMonths: cs.filter((s) => !!s.event_date).map((s) => Number((s.event_date as string).slice(5, 7))),
      indexable: isClubIndexable(c, cs, today),
      registered: !!c.partner_plan && c.partner_plan !== "none",
    };
  });
}

const TOKYO_WARDS = new Set(
  "千代田 中央 港 新宿 文京 台東 墨田 江東 品川 目黒 大田 世田谷 渋谷 中野 杉並 豊島 北 荒川 板橋 練馬 足立 葛飾 江戸川".split(" ")
);

/** 地域ページにできる city_norm か（「千葉市・習志野市…」のような複数地域の書き方は除く） */
export function isAreaNorm(norm: string | null): norm is string {
  return !!norm && !/[・、,（(]/.test(norm) && norm.length <= 10;
}

/** 表示名：末尾が市区町村の city 値があればそれ、東京23区は「区」を補う、それ以外は city_norm のまま */
function cityLabel(norm: string, cities: string[]): string {
  const suffixed = cities.filter((c) => /[市区町村]$/.test(c) && c.startsWith(norm));
  if (suffixed.length) return mostCommon(suffixed)!;
  return norm;
}

/** city_norm ごとにまとめる。多い順。city_norm が空・複数地域のクラブは含めない */
export function groupByCity(clubs: AreaClub[]): CityGroup[] {
  const map = new Map<string, AreaClub[]>();
  for (const c of clubs) {
    if (!isAreaNorm(c.city_norm)) continue;
    const list = map.get(c.city_norm) ?? [];
    list.push(c);
    map.set(c.city_norm, list);
  }
  return [...map.entries()]
    .map(([norm, list]) => {
      const prefName = list[0]?.prefecture;
      const label =
        prefName === "東京都" && TOKYO_WARDS.has(norm)
          ? `${norm}区`
          : cityLabel(norm, list.map((c) => c.city).filter(Boolean) as string[]);
      return { norm, label, clubs: sortClubs(list) };
    })
    .sort((a, b) => b.clubs.length - a.clubs.length || a.norm.localeCompare(b.norm, "ja"));
}

function mostCommon(values: string[]): string | undefined {
  const count = new Map<string, number>();
  for (const v of values) count.set(v, (count.get(v) ?? 0) + 1);
  let best: string | undefined;
  let n = 0;
  for (const [v, k] of count) if (k > n) [best, n] = [v, k];
  return best;
}

/** 表の並び：募集中 → リーグの階層が上 → 名前 */
export function sortClubs(list: AreaClub[]): AreaClub[] {
  return [...list].sort(
    (a, b) =>
      Number(b.activeSelections > 0) - Number(a.activeSelections > 0) ||
      (a.league_tier ?? 99) - (b.league_tier ?? 99) ||
      a.name.localeCompare(b.name, "ja")
  );
}

/** URL の市区町村部分を city_norm に戻す（エンコード済み・未エンコードの両方を受ける） */
export function decodeCity(param: string): string {
  try {
    return param.includes("%") ? decodeURIComponent(param) : param;
  } catch {
    return param;
  }
}

export function areaPath(prefSlug: string, cityNorm?: string): string {
  return cityNorm ? `/area/${prefSlug}/${encodeURIComponent(cityNorm)}` : `/area/${prefSlug}`;
}

export function leagueLabel(c: Pick<AreaClub, "league" | "league_block">): string | null {
  if (!c.league) return null;
  return c.league_block ? `${c.league}（${c.league_block}）` : c.league;
}

export type AreaStats = {
  total: number;
  withFee: number;
  feeMin: number | null;
  feeMax: number | null;
  feeMedian: number | null;
  active: number;
  byStrength: { label: string; count: number }[];
};

export function areaStats(clubs: AreaClub[]): AreaStats {
  const fees = clubs.map((c) => c.monthly_fee).filter((f): f is number => f != null && f > 0).sort((a, b) => a - b);
  const median = fees.length ? (fees.length % 2 ? fees[(fees.length - 1) / 2] : Math.round((fees[fees.length / 2 - 1] + fees[fees.length / 2]) / 2)) : null;
  const strength = new Map<string, number>();
  for (const c of clubs) if (c.strength_label) strength.set(c.strength_label, (strength.get(c.strength_label) ?? 0) + 1);
  return {
    total: clubs.length,
    withFee: fees.length,
    feeMin: fees[0] ?? null,
    feeMax: fees[fees.length - 1] ?? null,
    feeMedian: median,
    active: clubs.filter((c) => c.activeSelections > 0).length,
    byStrength: [...strength.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
  };
}

export function yen(n: number): string {
  return `${n.toLocaleString("ja-JP")}円`;
}

/** 公式サイトで情報を確認した年月（last_checked_at）を「2026年11月」形式で。
 * updated_at は一括処理でも更新されるので「確認日」には使わない */
export function checkedMonth(c: Pick<AreaClub, "last_checked_at">): string | null {
  const d = c.last_checked_at;
  if (!d) return null;
  const dt = new Date(d);
  return `${dt.getFullYear()}年${dt.getMonth() + 1}月`;
}

/** 表示中の年度（4月始まり） */
export function seasonYear(): number {
  const t = todayJst();
  const [y, m] = t.split("-").map(Number);
  return m >= 4 ? y : y - 1;
}

const WEEKDAYS = ["月", "火", "水", "木", "金", "土", "日"] as const;

/** practice_days の文から練習曜日を取り出す（「火・木」「月曜日」「土日」など）。
 * 「毎日」「月2回」「週3日」のように曜日でない字は数えない。かっこ内（時間など）は見ない */
export function practiceWeekdays(text: string | null | undefined): string[] {
  if (!text) return [];
  const body = text.replace(/[（(][^）)]*[）)]/g, "");
  const out = new Set<string>();
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (!(WEEKDAYS as readonly string[]).includes(ch)) continue;
    const prev = body[i - 1] ?? "";
    const next = body[i + 1] ?? "";
    if (/[毎曜週隔数平祝休今先来０-９0-9]/.test(prev)) continue;
    if (/[回間程中末謝額会]/.test(next)) continue;
    if (/^[0-9０-９]+[回日週]/.test(body.slice(i + 1))) continue; // 月2回・月1週 など
    out.add(ch);
  }
  return WEEKDAYS.filter((d) => out.has(d));
}

export type WeekdayStat = { day: string; count: number };

/** 平日（月〜金）の練習曜日が読み取れたクラブ数と、曜日ごとのクラブ数（多い順）。
 * 土日は「試合または練習」と書くクラブがほとんどで差が出ないので数えない */
export function weekdayStats(clubs: Pick<AreaClub, "practice_days">[]): { clubs: number; days: WeekdayStat[] } {
  const count = new Map<string, number>();
  let n = 0;
  for (const c of clubs) {
    const days = practiceWeekdays(c.practice_days).filter((d) => d !== "土" && d !== "日");
    if (!days.length) continue;
    n++;
    for (const d of days) count.set(d, (count.get(d) ?? 0) + 1);
  }
  const days = WEEKDAYS.map((day) => ({ day, count: count.get(day) ?? 0 }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count || WEEKDAYS.indexOf(a.day as (typeof WEEKDAYS)[number]) - WEEKDAYS.indexOf(b.day as (typeof WEEKDAYS)[number]));
  return { clubs: n, days };
}

/** 募集の開催月の分布。total は日付のある募集の件数、top は件数の多い月（最大3つ、月順） */
export function selectionMonthStats(months: number[]): { total: number; top: number[]; byMonth: number[] } {
  const byMonth = Array.from({ length: 12 }, () => 0);
  for (const m of months) if (m >= 1 && m <= 12) byMonth[m - 1]++;
  const total = byMonth.reduce((a, b) => a + b, 0);
  const top = byMonth
    .map((count, i) => ({ m: i + 1, count }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count || a.m - b.m)
    .slice(0, 3)
    .map((x) => x.m)
    .sort((a, b) => a - b);
  return { total, top, byMonth };
}

/** 月の並びを「8月・9月・10月」の形に */
export function monthsLabel(ms: number[]): string {
  return ms.map((m) => `${m}月`).join("・");
}
