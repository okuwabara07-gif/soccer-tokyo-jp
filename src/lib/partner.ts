// 掲載チーム（パートナー）機能の共通処理。サーバー専用（service_role を使う）。
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { SignJWT, jwtVerify } from "jose";
import { randomBytes } from "crypto";

// 公開URL。NEXT_PUBLIC_BASE_URL は旧ドメイン（soccer-tokyo-jp.vercel.app）を指しているため使わない。
export const SITE = "https://soccer-selection.jp";

export type Plan = "free" | "standard" | "premium";

// プランごとの上限（料金・中身は vault の決定に合わせて調整する）
export const PLAN_LIMITS: Record<Plan, { photos: number; imagesPerMonth: number | null; reportDetail: boolean }> = {
  free: { photos: 3, imagesPerMonth: 1, reportDetail: false },
  standard: { photos: 20, imagesPerMonth: null, reportDetail: true },
  premium: { photos: 20, imagesPerMonth: null, reportDetail: true },
};

export const PLAN_LABEL: Record<Plan, string> = { free: "無料", standard: "スタンダード", premium: "プレミアム" };

export function admin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("supabase service role is not configured");
  return createClient(url, key, { auth: { persistSession: false } });
}

export function newToken(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}

export type Account = {
  id: string;
  club_id: string | null;
  club_name_raw: string | null;
  prefecture: string | null;
  contact_name: string | null;
  contact_email: string | null;
  instagram: string | null;
  line_user_id: string | null;
  status: "pending" | "active" | "suspended";
  plan: Plan;
  plan_status: string;
  trial_until: string | null;
  manage_token: string | null;
  invite_token: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  last_reminded_at: string | null;
  last_report_month: string | null;
};

// お試し期間中の無料プランはスタンダード扱い
export function effectivePlan(a: Pick<Account, "plan" | "trial_until">, today = todayJst()): Plan {
  if (a.plan === "free" && a.trial_until && a.trial_until >= today) return "standard";
  return a.plan;
}

export function todayJst(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export async function accountByManageToken(sb: SupabaseClient, token: string | null | undefined) {
  if (!token || token.length < 20) return null;
  const { data } = await sb.from("club_accounts").select("*").eq("manage_token", token).maybeSingle();
  return (data as Account) ?? null;
}

// ---- LINE（運営のパートナー向け公式アカウント）の userId を、登録フォームのURLに安全に載せる ----
function lineSecret() {
  return new TextEncoder().encode(process.env.SESSION_SECRET || "dev-insecure-secret-change-me");
}
export async function signLineUser(userId: string) {
  return await new SignJWT({ lu: userId, k: "partner" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(lineSecret());
}
export async function verifyLineUser(token: string | null | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, lineSecret());
    return payload.k === "partner" && typeof payload.lu === "string" ? payload.lu : null;
  } catch {
    return null;
  }
}

// ---- 通知（LINE があれば LINE、無ければメール。どちらも無ければ送らない） ----
// @641jwqts（サッカーセレクション）の Messaging API チャネルID。公開しても問題のない識別子。
const LINE_PARTNER_CHANNEL_ID = process.env.LINE_PARTNER_CHANNEL_ID || "2012520950";
let statelessToken: { value: string; exp: number } | null = null;

// アクセストークン。チャネルID＋チャネルシークレットから15分有効のトークンをその都度発行する（手で貼るトークンの入れ間違いを避ける）。
// 発行できないときだけ、環境変数の長期トークンを使う。
async function lineToken(): Promise<string | null> {
  const secret = process.env.LINE_PARTNER_CHANNEL_SECRET;
  if (LINE_PARTNER_CHANNEL_ID && secret) {
    if (statelessToken && statelessToken.exp > Date.now() + 60_000) return statelessToken.value;
    const r = await fetch("https://api.line.me/oauth2/v3/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: LINE_PARTNER_CHANNEL_ID, client_secret: secret }),
    });
    if (r.ok) {
      const j = (await r.json()) as { access_token: string; expires_in: number };
      statelessToken = { value: j.access_token, exp: Date.now() + j.expires_in * 1000 };
      return j.access_token;
    }
    console.warn("[line token] stateless token failed", r.status, (await r.text()).slice(0, 200));
  }
  return process.env.LINE_PARTNER_CHANNEL_ACCESS_TOKEN || null;
}

export async function linePush(to: string, messages: unknown[]) {
  const token = await lineToken();
  if (!token) return { ok: false, reason: "line_not_configured" };
  const r = await fetch("https://api.line.me/v2/bot/message/push", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to, messages }),
  });
  if (!r.ok) console.warn("[line push] failed", r.status, (await r.text()).slice(0, 300));
  return { ok: r.ok, reason: r.ok ? "" : `line_${r.status}` };
}

// 公式アカウントの友だちか。null は確認できないとき（未設定・LINE側の不調）
export async function lineIsFriend(uid: string): Promise<boolean | null> {
  const token = await lineToken();
  if (!token) return null;
  const r = await fetch(`https://api.line.me/v2/bot/profile/${encodeURIComponent(uid)}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  return r.ok ? true : r.status === 404 || r.status === 400 ? false : null;
}

export async function lineReply(replyToken: string, messages: unknown[]) {
  const token = await lineToken();
  if (!token) { console.warn("[line reply] no access token"); return { ok: false }; }
  const r = await fetch("https://api.line.me/v2/bot/message/reply", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ replyToken, messages }),
  });
  if (!r.ok) console.warn("[line reply] failed", r.status, (await r.text()).slice(0, 300));
  return { ok: r.ok };
}

export async function sendMail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, reason: "mail_not_configured" };
  const { Resend } = await import("resend");
  const resend = new Resend(key);
  const from = process.env.CONTACT_FROM_EMAIL || "noreply@soccer-selection.jp";
  const { error } = await resend.emails.send({ from, to, subject, text });
  return { ok: !error, reason: error ? "mail_error" : "" };
}

// 1回だけ送る（partner_notify_log の dedupe_key で二重送信を防ぐ）
export async function notifyOnce(
  sb: SupabaseClient,
  a: Pick<Account, "id" | "line_user_id" | "contact_email">,
  kind: string,
  dedupeKey: string,
  subject: string,
  text: string,
  lineExtra: unknown[] = []
) {
  const { data: seen } = await sb.from("partner_notify_log").select("id").eq("dedupe_key", dedupeKey).maybeSingle();
  if (seen) return "skip";
  let channel = "none";
  let ok = false;
  if (a.line_user_id) {
    const r = await linePush(a.line_user_id, [{ type: "text", text: text.slice(0, 4900) }, ...lineExtra].slice(0, 5));
    if (r.ok) { channel = "line"; ok = true; }
  }
  if (!ok && a.contact_email) {
    const r = await sendMail(a.contact_email, subject, text);
    if (r.ok) { channel = "email"; ok = true; }
  }
  if (!ok) return "no_channel";
  await sb.from("partner_notify_log").insert({ account_id: a.id, kind, dedupe_key: dedupeKey, channel, detail: subject });
  return channel;
}

// 運営への連絡を受信箱（operator_inbox・/admin で読む）に残す。戻り値は保存した行のID。
export async function saveInbox(row: { kind: string; subject: string; body: string; reply_name?: string; reply_email?: string }): Promise<string | null> {
  try {
    const { data, error } = await admin().from("operator_inbox").insert(row).select("id").single();
    if (error) throw new Error(error.message);
    return data.id as string;
  } catch (e) {
    console.error("[inbox] 保存に失敗", e instanceof Error ? e.message : e);
    return null;
  }
}
export async function markMailed(id: string | null) {
  if (id) await admin().from("operator_inbox").update({ mailed: true }).eq("id", id);
}

// 運営への新着連絡。先に受信箱へ保存し、メールが使えるときはメールも送る。どちらかに届けば ok。
export async function notifyOperator(subject: string, text: string) {
  const id = await saveInbox({ kind: "notice", subject: subject.slice(0, 300), body: text.slice(0, 10000) });
  const to = process.env.PARTNER_OPERATOR_EMAIL || process.env.CONTACT_TO_EMAIL || "contact@soccer-selection.jp";
  const mail = await sendMail(to, subject, text).catch(() => ({ ok: false, reason: "mail_error" }));
  if (mail.ok) await markMailed(id);
  return mail.ok || id ? { ok: true, reason: "" } : mail;
}

// ---- 入力の整形 ----
export function clean(v: unknown, max = 200): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return s ? s.slice(0, max) : null;
}
export function cleanMultiline(v: unknown, max = 1000): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim();
  return s ? s.slice(0, max) : null;
}
// よくある質問（最大5件。質問80字・回答300字）
export const FAQ_MAX = 5;
export function cleanFaq(v: unknown): { q: string; a: string }[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => ({ q: clean((x as { q?: unknown })?.q, 80), a: cleanMultiline((x as { a?: unknown })?.a, 300) }))
    .filter((x): x is { q: string; a: string } => !!x.q && !!x.a)
    .slice(0, FAQ_MAX);
}

// 登録特典（承認された登録チームに1回ずつ）
export const PERKS = {
  pr: "単発告知（PR枠・2週間）を1回無料",
  feature: "運営Instagramでの単独紹介を1回",
} as const;

export function cleanUrl(v: unknown): string | null {
  const s = clean(v, 300);
  if (!s) return null;
  try {
    const u = new URL(s.startsWith("http") ? s : `https://${s}`);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}
export function instagramUrl(v: unknown): string | null {
  const s = clean(v, 200);
  if (!s) return null;
  const handle = s.replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@/, "").split(/[/?#]/)[0];
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? `https://www.instagram.com/${handle}/` : null;
}
export function instagramHandle(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/instagram\.com\/([A-Za-z0-9._]+)/);
  return m ? m[1] : null;
}
export function cleanDate(v: unknown): string | null {
  const s = clean(v, 10);
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}
export function slugify(name: string): string {
  const ascii = name.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return (ascii.length >= 3 ? ascii.slice(0, 40) : "club") + "-" + randomBytes(3).toString("hex");
}

export const PREFS = ["東京都", "神奈川県", "埼玉県", "千葉県", "茨城県", "栃木県", "群馬県", "山梨県", "大阪府", "兵庫県", "京都府", "滋賀県", "奈良県", "和歌山県", "愛知県", "福岡県", "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県", "新潟県", "富山県", "石川県", "福井県", "長野県", "岐阜県", "静岡県", "三重県", "鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"];

export function manageUrl(token: string) {
  return `${SITE}/partner/manage?t=${encodeURIComponent(token)}`;
}
