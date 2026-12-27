import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppSelection } from "@/lib/app-api";

// 会員向けの締切お知らせ（LINE）。
// 保存先はアプリの通知と同じ app_devices / app_watches / app_push_log。platform = 'line'、expo_token = 'line:<userId>'。
export const LINE_PLATFORM = "line";
export const LINE_FRIEND_URL = "https://line.me/R/ti/p/@641jwqts";
export const MAX_WATCH = 30;
export const lineKey = (uid: string) => `line:${uid}`;
export const uidOf = (key: string) => key.replace(/^line:/, "");

export async function ensureLineDevice(sb: SupabaseClient, uid: string) {
  return sb.from("app_devices").upsert(
    { expo_token: lineKey(uid), platform: LINE_PLATFORM, active: true, updated_at: new Date().toISOString() },
    { onConflict: "expo_token" }
  );
}

export type Notice = { sel: AppSelection; kind: "new" | "week" | "soon"; days: number | null };

const dayDiff = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
const md = (ymd: string) => `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}`;

// 知らせるもの：新しい募集／締切（締切がなければ開催日）の7日前から／3日前から。
// 1日1回の処理が抜けても翌日に拾えるよう、ちょうどの日ではなく残り日数の幅で見る。
export function pickNotices(sels: AppSelection[], freshIds: Set<string>, sent: (id: string, kind: string) => boolean, today: string): Notice[] {
  const out: Notice[] = [];
  for (const sel of sels) {
    const day = sel.apply_deadline || sel.event_date;
    const days = day ? dayDiff(today, day) : null;
    if (days !== null && days < 0) continue;
    if (days !== null && days <= 3) {
      if (!sent(sel.id, "soon")) out.push({ sel, kind: "soon", days });
    } else if (days !== null && days <= 7) {
      if (!sent(sel.id, "week")) out.push({ sel, kind: "week", days });
    } else if (freshIds.has(sel.id) && !sent(sel.id, "new")) {
      out.push({ sel, kind: "new", days });
    }
  }
  return out.sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
}

// 1人1日1通にまとめる（LINEの通数を節約するため）
export const MAX_LINES = 5;
export function noticeText(list: Notice[], site: string) {
  const rows = list.slice(0, MAX_LINES).map(({ sel, kind, days }) => {
    const what = sel.apply_deadline ? "申込締切" : "開催";
    const day = sel.apply_deadline || sel.event_date;
    const left = days === 0 ? "今日" : `あと${days}日`;
    const head = kind === "new" ? "新しい募集" : `${what}まで${left}`;
    return `■ ${head}\n${sel.club_name}\n${sel.title || sel.selection_type || "セレクション"}${day ? `\n${what} ${md(day)}` : ""}\n${site}/clubs/${sel.slug}`;
  });
  return `気になるクラブのお知らせです。\n\n${rows.join("\n\n")}\n\n申し込みの前に、必ずクラブの公式情報をご確認ください。\nお知らせの変更：${site}/mypage`;
}
