import { createClient } from "@supabase/supabase-js";

// わが子リールの共通処理（無料回数・AI回数）
export const REEL_FREE = 3;          // 非会員が書き出せる本数
export const REEL_AI_DAILY = 120;    // 1人1日あたりのAI呼び出し上限（場面探しは1回で9コマ）

export function reelDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function todayJst() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export type ReelUsage = { reels_made: number; ai_day: string | null; ai_calls: number };

export async function getUsage(uid: string): Promise<ReelUsage> {
  const sb = reelDb();
  const none = { reels_made: 0, ai_day: null, ai_calls: 0 };
  if (!sb) return none;
  const { data } = await sb.from("reel_usage").select("reels_made,ai_day,ai_calls").eq("line_user_id", uid).maybeSingle();
  return (data as ReelUsage | null) ?? none;
}

export async function saveUsage(uid: string, u: ReelUsage) {
  const sb = reelDb();
  if (!sb) return;
  await sb.from("reel_usage").upsert({ line_user_id: uid, ...u, updated_at: new Date().toISOString() }, { onConflict: "line_user_id" });
}
