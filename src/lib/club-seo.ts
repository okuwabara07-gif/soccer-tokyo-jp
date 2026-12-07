// クラブ個別ページの検索結果向けの文言（title / description）と構造化データ。
// 検索結果で先に見えるべきもの＝「次回の練習会・セレクションの日付」を先頭に出す。
// 日付は必ず DB の募集情報から作り、過ぎたものや月単位（6月〜7月など）の目安は日付として出さない。
import { isActiveSelection, todayJst } from "@/lib/club-quality";
import { formatPeriod, isMonthRange } from "@/lib/selection-period";

export type SeoClub = {
  name: string;
  prefecture: string;
  city?: string | null;
  league?: string | null;
  block?: string | null;
  season?: number | null;
  monthly_fee?: number | null;
  practice_days?: string | null;
  practice_ground?: string | null;
  official_url?: string | null;
  description?: string | null;
};

export type SeoSelection = {
  intake_year: number | null;
  target_grade: string | null;
  selection_type: string | null;
  title: string | null;
  event_date: string | null;
  event_date_end: string | null;
  event_time: string | null;
  venue: string | null;
  requirements?: string | null;
};

const SITE = "https://soccer-selection.jp";

/** 開催日が1日単位で決まっている、これからの募集（近い順）。月単位の目安は含めない。 */
export function upcomingDated(sels: SeoSelection[], today = todayJst()): SeoSelection[] {
  return sels
    .filter((s) => !!s.event_date && s.event_date >= today && !isMonthRange(s.event_date, s.event_date_end || ""))
    .sort((a, b) => (a.event_date as string).localeCompare(b.event_date as string));
}

/** 「練習会」「セレクション」「練習会・セレクション」のどれで呼ぶか。 */
export function kindLabel(sels: SeoSelection[]): string {
  const text = sels.map((s) => `${s.selection_type ?? ""} ${s.title ?? ""}`).join(" ");
  const sel = /セレクション/.test(text);
  const prac = /練習会|体験/.test(text);
  if (sel && prac) return "練習会・セレクション";
  if (sel) return "セレクション";
  if (prac) return "練習会";
  return "セレクション・練習会";
}

function md(d: string): string {
  const [, m, day] = d.split("-").map(Number);
  return `${m}/${day}`;
}

/** そのクラブについて掲載できている項目（タイトルの後半に並べる）。 */
function factWords(club: SeoClub): string[] {
  return [
    club.monthly_fee ? "月謝" : "",
    club.league ? "所属リーグ" : "",
    club.practice_ground ? "練習場所" : "",
    club.practice_days ? "練習日" : "",
  ].filter(Boolean);
}

export function buildClubTitle(club: SeoClub, sels: SeoSelection[], opts: { girls?: boolean; today?: string } = {}): string {
  const today = opts.today ?? todayJst();
  const name = opts.girls ? `${club.name}（女子）` : club.name;
  const place = club.city || club.prefecture;
  const facts = factWords(club);
  const tail = facts.length > 0 ? facts.slice(0, 2).join("・") : `${place}のジュニアサッカークラブ`;
  const dated = upcomingDated(sels, today);
  const active = sels.filter((s) => isActiveSelection(s, today));

  if (dated.length > 0) {
    const first = md(dated[0].event_date as string);
    return `${name} ${kindLabel(dated)}日程（${first}${dated.length > 1 ? "ほか" : ""}）｜${tail}`;
  }
  if (active.length > 0) {
    const a = active[0];
    const when = a.event_date ? formatPeriod(a.event_date, a.event_date_end || "") : "随時受付";
    return `${name} ${kindLabel(active)}（${when}）｜${tail}`;
  }
  if (facts.length > 0) return `${name}｜${facts.slice(0, 3).join("・")}（${place}）`;
  return `${name}｜${[club.prefecture, club.city].filter(Boolean).join("")}の${opts.girls ? "女子サッカーチーム（中学生）" : "ジュニアサッカークラブ"}`;
}

/** 次回の開催を1文で。開催日が決まっているものが無ければ空文字。 */
export function nextEventSentence(sels: SeoSelection[], today = todayJst()): string {
  const dated = upcomingDated(sels, today);
  if (dated.length === 0) return "";
  const s = dated[0];
  const time = (s.event_time ?? "").trim();
  const venue = (s.venue ?? "").trim();
  const detail = [time, venue].filter(Boolean).join("・");
  return `次回の${kindLabel([s])}は${md(s.event_date as string)}${detail ? `（${detail.slice(0, 40)}）` : ""}。`;
}

/** 「18:30〜20:30」「18:30-20:30」「18:30」から開始・終了時刻を取る。読めなければ null。 */
export function parseTimes(t?: string | null): { start: string; end: string | null } | null {
  if (!t) return null;
  const m = t.match(/(\d{1,2})[:：](\d{2})(?:\s*[〜～\-–ー―~]\s*(\d{1,2})[:：](\d{2}))?/);
  if (!m) return null;
  const hh = (n: string) => n.padStart(2, "0");
  if (Number(m[1]) > 23 || (m[3] && Number(m[3]) > 23)) return null;
  return { start: `${hh(m[1])}:${m[2]}`, end: m[3] ? `${hh(m[3])}:${m[4]}` : null };
}

/** 練習会・セレクションの Event 構造化データ。開催日と会場が決まっているものだけ。 */
export function buildEventJsonLd(club: SeoClub, slug: string, sels: SeoSelection[], today = todayJst()): Record<string, unknown>[] {
  return upcomingDated(sels, today)
    .filter((s) => !!s.venue?.trim())
    .slice(0, 10)
    .map((s) => {
      const times = parseTimes(s.event_time);
      const date = s.event_date as string;
      const endDate = s.event_date_end && s.event_date_end >= date ? s.event_date_end : date;
      const label = s.title || [s.intake_year ? `${s.intake_year}年度` : "", s.target_grade, s.selection_type].filter(Boolean).join(" ") || kindLabel([s]);
      return {
        "@context": "https://schema.org",
        "@type": "SportsEvent",
        name: `${club.name} ${label}`.trim(),
        sport: "Soccer",
        startDate: times ? `${date}T${times.start}:00+09:00` : date,
        ...(times?.end ? { endDate: `${endDate}T${times.end}:00+09:00` } : endDate !== date ? { endDate } : {}),
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: {
          "@type": "Place",
          name: (s.venue as string).trim(),
          address: { "@type": "PostalAddress", addressRegion: club.prefecture, ...(club.city ? { addressLocality: club.city } : {}), addressCountry: "JP" },
        },
        organizer: { "@type": "SportsOrganization", name: club.name, ...(club.official_url ? { url: club.official_url } : {}) },
        url: `${SITE}/clubs/${slug}`,
        ...(s.requirements?.trim() ? { description: s.requirements.trim().slice(0, 200) } : {}),
      };
    });
}

export function buildBreadcrumbJsonLd(club: SeoClub, slug: string, opts: { girls?: boolean; areaPath?: string | null } = {}): Record<string, unknown> {
  const items: { name: string; item: string }[] = [
    { name: "ホーム", item: SITE },
    opts.girls ? { name: "女子チーム一覧", item: `${SITE}/clubs/girls` } : { name: "クラブを探す", item: `${SITE}/clubs` },
  ];
  if (opts.areaPath && !opts.girls) items.push({ name: club.prefecture, item: `${SITE}${opts.areaPath}` });
  items.push({ name: club.name, item: `${SITE}/clubs/${slug}` });
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.item })),
  };
}
