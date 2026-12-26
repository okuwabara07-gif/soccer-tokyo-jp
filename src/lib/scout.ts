// 動画スカウトの共通処理。サーバー専用。
import { createHmac, randomInt } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SignJWT, jwtVerify } from "jose";
import { getSession } from "@/lib/session";
import { effectivePlan, sendMail, SITE, todayJst, type Account } from "@/lib/partner";

export const BUCKET = "scout-videos";
export const MAX_VIDEOS = 10;
export const KEEP_DAYS = 90;
const VIEW_SEC = 600;
export const SCOUT_COOKIE = "kf_scout";
export type ScoutAccount = Account & { scout_status: "none" | "applied" | "approved" };

// 本番は SCOUT_ENABLED=1 を入れるまで閉じておく（プレビューと手元では開く）。
export function scoutEnabled() {
  return process.env.SCOUT_ENABLED === "1" || (process.env.VERCEL_ENV ?? "development") !== "production";
}
// 署名の鍵が無い環境では、子どもの動画を扱う機能を動かさない（session.ts の開発用の鍵に落ちるのを防ぐ）。
export function scoutReady() {
  return scoutEnabled() && !!process.env.SESSION_SECRET;
}
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET);
export const json = (d: unknown, status = 200) => NextResponse.json(d, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (error: string, status = 400) => json({ error }, status);
export const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
export function realDate(v: unknown): string | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(v + "T00:00:00Z");
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v ? v : null;
}
// 連絡先を自由記入欄に書いて、運営を通さずやり取りするのを防ぐ
export const hasContact = (s: string | null) => {
  const n = (s ?? "").normalize("NFKC");
  return /https?:|www\.|@|\b(line|insta|instagram|tiktok|discord)\b|(\d[\s\-ー()]*){9,}/i.test(n);
};

export async function guardianUid() {
  return (await getSession())?.uid ?? null;
}
export const codeHash = (accountId: string, code: string) => createHmac("sha256", process.env.SESSION_SECRET!).update(`${accountId}:${code}`).digest("hex");
export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

export async function setTeamCookie(accountId: string) {
  const t = await new SignJWT({ sa: accountId, k: "scout" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("12h").sign(key());
  (await cookies()).set(SCOUT_COOKIE, t, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/api/scout", maxAge: 43200 });
}
export async function teamFromCookie(sb: SupabaseClient): Promise<ScoutAccount | null> {
  try {
    const t = (await cookies()).get(SCOUT_COOKIE)?.value;
    if (!t) return null;
    const { payload } = await jwtVerify(t, key(), { algorithms: ["HS256"] });
    if (payload.k !== "scout" || !isId(payload.sa)) return null;
    const { data } = await sb.from("club_accounts").select("*").eq("id", payload.sa).maybeSingle();
    return usable(data) ? data : null; // 停止・承認取り消しは、次の操作からすぐ効く
  } catch {
    return null;
  }
}
export const usable = (a: ScoutAccount | null): a is ScoutAccount => !!a && a.status === "active" && a.scout_status === "approved" && !!a.club_id;
export const paid = (a: ScoutAccount) => effectivePlan(a) !== "free";

export async function viewUrl(sb: SupabaseClient, path: string) {
  const { data } = await sb.storage.from(BUCKET).createSignedUrl(path, VIEW_SEC);
  return data?.signedUrl ?? null;
}
// 先にファイルを消し、成功したときだけ行を消す（ファイルだけ残るのを防ぐ）
export async function removeVideos(sb: SupabaseClient, rows: { id: string; path: string }[]) {
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100);
    const { error } = await sb.storage.from(BUCKET).remove(part.map((r) => r.path));
    if (error) return false;
    const { error: e2 } = await sb.from("scout_videos").delete().in("id", part.map((r) => r.id));
    if (e2) return false;
  }
  return true;
}
export async function mailGuardian(to: string, subject: string, body: string) {
  const r = await sendMail(to, `【サッカーセレクション】${subject}`, `${body}\n\n確認はこちら（LINEでログイン）\n${SITE}/scout/my\n\nお子さんご本人への直接の連絡はありません。気になる点は、上のページの「運営に知らせる」からお送りください。`).catch(() => ({ ok: false }));
  return r.ok;
}
export { todayJst };
