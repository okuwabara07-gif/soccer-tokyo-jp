import { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { isClubIndexable } from "@/lib/club-quality";
import { POSITION_VIDEOS } from "@/lib/positionVideos";
import { PREFS, areaPath, getPrefClubs, groupByCity, MIN_CLUBS_FOR_INDEX } from "@/lib/area";
import { getU12Teams, groupU12, u12Indexable, u12Path } from "@/lib/u12";
import { getPrefSelections, MIN_SELECTIONS_FOR_INDEX } from "@/lib/pref-selections";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const BASE = "https://soccer-selection.jp";

// 旧 teams テーブル（/teams/{uuid}）は使用しない。
// 掲載するのは「実在確定の clubs のうち独自情報があるもの」＋コラム＋静的ページのみ。
// clubs/[slug] の robots 判定と同じ条件（lib/club-quality.ts の isClubIndexable）を使う。
export const revalidate = 3600;

type ClubRow = {
  id: string;
  slug: string;
  monthly_fee: number | null;
  practice_days: string | null;
  practice_ground: string | null;
  nearest_station: string | null;
  notes: string | null;
  intro: string | null;
};

type SelRow = { club_id: string; event_date: string | null; event_date_end: string | null };

async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await build(from, from + size - 1);
    if (error || !data || data.length === 0) break;
    out.push(...data);
    if (data.length < size) break;
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const clubRows = await fetchAll<ClubRow>((from, to) =>
    supabase
      .from("clubs")
      .select("id, slug, monthly_fee, practice_days, practice_ground, nearest_station, notes, intro")
      .eq("is_published", true)
      .range(from, to)
  );
  const selRows = await fetchAll<SelRow>((from, to) =>
    supabase
      .from("selections")
      .select("club_id, event_date, event_date_end")
      .eq("status", "published")
      .range(from, to)
  );
  const selByClub = new Map<string, SelRow[]>();
  for (const r of selRows) {
    const list = selByClub.get(r.club_id) ?? [];
    list.push(r);
    selByClub.set(r.club_id, list);
  }
  const clubSlugs = new Set<string>();
  for (const c of clubRows) {
    if (isClubIndexable(c, selByClub.get(c.id) ?? [])) clubSlugs.add(c.slug);
  }

  const articles = await fetchAll<{ slug: string; updated_at: string | null; published_at: string | null }>((from, to) =>
    supabase
      .from("articles")
      .select("slug, updated_at, published_at")
      .eq("status", "published")
      .range(from, to)
  );

  const goods = await fetchAll<{ slug: string; updated_at: string | null }>((from, to) =>
    supabase
      .from("goods_articles")
      .select("slug, updated_at")
      .eq("status", "published")
      .range(from, to)
  );

  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/selection`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/clubs`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/clubs/girls`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/hiyou`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/selection/mochimono`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/column`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/uranai`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/calendar`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${BASE}/life`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/life/oya`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/hikaku`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${BASE}/life/ikusei`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/life/stats`, changeFrequency: "weekly", priority: 0.4 },
    { url: `${BASE}/life/world`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/partner`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/clubs/apply`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/books`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/books/oyako-soccer-note`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/books/okane-toban-shinro`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/books/tenha-pitch`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/goods`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${BASE}/shoes`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/nutrition`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/position`, changeFrequency: "monthly", priority: 0.5 },
    ...POSITION_VIDEOS.map((v) => ({ url: `${BASE}/position/${v.pos}/${v.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${BASE}/rules`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/manga`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE}/company`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/contact`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${BASE}/terms`, changeFrequency: "yearly", priority: 0.1 },
  ];

  const clubPages: MetadataRoute.Sitemap = [...clubSlugs].map((slug) => ({
    url: `${BASE}/clubs/${slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const articlePages: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${BASE}/column/${a.slug}`,
    lastModified: new Date(a.updated_at || a.published_at || now),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  const goodsPages: MetadataRoute.Sitemap = goods.map((g) => ({
    url: `${BASE}/goods/${g.slug}`,
    lastModified: g.updated_at ? new Date(g.updated_at) : undefined,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  // 地域別ページ：都県ページ（クラブ1件以上）と、MIN_CLUBS_FOR_INDEX 件以上の市区町村ページだけ
  const areaPages: MetadataRoute.Sitemap = [{ url: `${BASE}/area`, lastModified: now, changeFrequency: "weekly", priority: 0.9 }];
  for (const p of PREFS) {
    const clubs = await getPrefClubs(p.name);
    if (clubs.length === 0) continue;
    areaPages.push({ url: `${BASE}${areaPath(p.slug)}`, lastModified: now, changeFrequency: "weekly", priority: 0.85 });
    for (const g of groupByCity(clubs)) {
      if (g.clubs.length >= MIN_CLUBS_FOR_INDEX) {
        areaPages.push({ url: `${BASE}${areaPath(p.slug, g.norm)}`, lastModified: now, changeFrequency: "weekly", priority: 0.85 });
      }
    }
  }

  // 都道府県別のセレクション一覧：受付中・開催予定の中学生向け募集が MIN_SELECTIONS_FOR_INDEX 件以上の県だけ（ページの noindex 条件と同じ）
  for (const p of PREFS) {
    const sels = await getPrefSelections(p.name).catch(() => null);
    if (!sels) continue;
    if (sels.current.filter((s) => s.band === "u15").length >= MIN_SELECTIONS_FOR_INDEX) {
      areaPages.push({ url: `${BASE}/selection/${p.slug}`, lastModified: now, changeFrequency: "daily", priority: 0.85 });
    }
  }

  // 小学生年代のチーム一覧
  for (const p of PREFS) {
    const teams = await getU12Teams(p.name).catch(() => []);
    if (!teams.length) continue;
    areaPages.push({ url: `${BASE}${u12Path(p.slug)}`, changeFrequency: "monthly", priority: 0.8 });
    for (const g of groupU12(teams).filter((x) => u12Indexable(p.slug, x))) areaPages.push({ url: `${BASE}${u12Path(p.slug, g.norm)}`, changeFrequency: "monthly", priority: 0.7 });
  }

  return [...staticPages, ...areaPages, ...clubPages, ...articlePages, ...goodsPages];
}
