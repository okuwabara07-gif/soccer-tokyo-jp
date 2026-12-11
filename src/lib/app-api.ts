import { createClient } from "@supabase/supabase-js";
import { isActiveSelection, todayJst } from "@/lib/club-quality";
import { safeSourceUrl } from "@/lib/selection-period";

// iOSアプリ向けAPIの共通処理

export function anon() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
}

export function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export const APP_PREFS = [
  "東京都", "神奈川県", "埼玉県", "千葉県", "茨城県", "栃木県", "群馬県", "山梨県",
  "大阪府", "兵庫県", "京都府", "滋賀県", "奈良県", "和歌山県",
];

// Expoのプッシュトークンだけを受け付ける
export function isExpoToken(t: unknown): t is string {
  return typeof t === "string" && /^Expo(nent)?PushToken\[[A-Za-z0-9_\-]{10,}\]$/.test(t);
}

export type AppSelection = {
  id: string;
  club_id: string;
  slug: string;
  club_name: string;
  prefecture: string;
  city: string;
  is_jleague: boolean;
  selection_type: string;
  title: string;
  target_grade: string;
  event_date: string;
  event_date_end: string;
  event_time: string;
  venue: string;
  fee: number | null;
  capacity: string;
  requirements: string;
  apply_deadline: string;
  apply_url: string | null;
  source_url: string | null;
};

const COLS =
  "id,club_id,selection_type,title,target_grade,event_date,event_date_end,event_time,venue,fee,capacity,requirements,apply_deadline,apply_url,source_url,clubs!inner(slug,name,prefecture,city,club_type,is_published)";

// サイトの /selection と同じ条件（公開クラブの公開中の募集で、終わっていないもの）
export async function activeSelections(clubId?: string): Promise<AppSelection[]> {
  let q = anon()
    .from("selections")
    .select(COLS)
    .eq("status", "published")
    .eq("clubs.is_published", true);
  if (clubId) q = q.eq("club_id", clubId);
  const { data, error } = await q;
  if (error) console.error("[app-api] selections:", error);
  const today = todayJst();
  /* eslint-disable @typescript-eslint/no-explicit-any */
  return ((data as any[]) ?? [])
    .filter((r) => r.clubs?.name && r.clubs?.slug)
    .map((r) => ({
      id: r.id,
      club_id: r.club_id,
      slug: r.clubs.slug,
      club_name: r.clubs.name,
      prefecture: r.clubs.prefecture || "",
      city: r.clubs.city || "",
      is_jleague: r.clubs.club_type === "j_academy",
      selection_type: r.selection_type || "",
      title: r.title || "",
      target_grade: r.target_grade || "",
      event_date: r.event_date || "",
      event_date_end: r.event_date_end || "",
      event_time: r.event_time || "",
      venue: r.venue || "",
      fee: r.fee ?? null,
      capacity: r.capacity || "",
      requirements: r.requirements || "",
      apply_deadline: r.apply_deadline || "",
      apply_url: safeSourceUrl(r.apply_url),
      source_url: safeSourceUrl(r.source_url),
    }))
    /* eslint-enable @typescript-eslint/no-explicit-any */
    .filter((s) => isActiveSelection({ event_date: s.event_date || null, event_date_end: s.event_date_end || null }, today))
    .sort((a, b) => (a.event_date || "9999").localeCompare(b.event_date || "9999"));
}
