import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { activeSelections, service } from "@/lib/app-api";
import { todayJst } from "@/lib/club-quality";
import { getMembership } from "@/lib/membership";
import { linePush, notifyOperator, SITE } from "@/lib/partner";
import { LINE_PLATFORM, MAX_LINES, noticeText, pickNotices, uidOf } from "@/lib/remind";

// 会員への締切お知らせ（Vercel Cron から1日1回）。?dry=1 で送らずに件数だけ返す。
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const NEW_WINDOW_DAYS = 3;

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = service();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 500 });
  const dry = req.nextUrl.searchParams.get("dry") === "1";

  const ended = dry ? 0 : await syncEnded(sb);

  const { data: devs, error } = await sb.from("app_devices").select("expo_token").eq("platform", LINE_PLATFORM).eq("active", true).eq("notify_deadline", true);
  if (error) return NextResponse.json({ error: "db" }, { status: 500 });
  const today = todayJst();
  const all = await activeSelections();
  const since = new Date(Date.now() - NEW_WINDOW_DAYS * 86400000).toISOString();
  const { data: fresh } = await sb.from("selections").select("id").eq("status", "published").gte("created_at", since);
  const freshIds = new Set((fresh ?? []).map((r) => r.id as string));

  let sent = 0, planned = 0;
  const failed: string[] = [];
  for (const { expo_token } of devs ?? []) {
    const uid = uidOf(expo_token);
    if (!(await getMembership(uid)).active) continue;
    const { data: w } = await sb.from("app_watches").select("club_id").eq("expo_token", expo_token);
    const clubs = new Set((w ?? []).map((r) => r.club_id as string));
    if (!clubs.size) continue;
    const { data: logs, error: logError } = await sb.from("app_push_log").select("selection_id,kind").eq("expo_token", expo_token);
    if (logError) { failed.push("db_log"); continue; } // 送信済みか分からないときは送らない
    const done = new Set((logs ?? []).map((l) => `${l.selection_id}|${l.kind}`));
    const list = pickNotices(all.filter((s) => clubs.has(s.club_id)), freshIds, (id, k) => done.has(`${id}|${k}`), today).slice(0, MAX_LINES);
    if (!list.length) continue;
    planned++;
    if (dry) continue;
    const r = await linePush(uid, [{ type: "text", text: noticeText(list, SITE) }]);
    if (!r.ok) { failed.push(r.reason); continue; }
    sent++;
    await sb.from("app_push_log").upsert(list.map((n) => ({ expo_token, selection_id: n.sel.id, kind: n.kind })), { onConflict: "expo_token,selection_id,kind" });
  }
  if (failed.length) {
    await notifyOperator("[会員の締切お知らせ] 送れなかった会員がいます", `${today}：${failed.length}人に送れませんでした（${[...new Set(failed)].join("、")}）。\nline_429 はLINEの月の通数の上限、line_400 は友だち未追加の可能性があります。`).catch(() => null);
  }
  return NextResponse.json({ ok: true, dry, planned, sent, failed: failed.length, ended });
}

// 解約が済んだ月額会員を終了にする（Webhookが届かなかったときの保険）
async function syncEnded(sb: SupabaseClient) {
  const { data } = await sb.from("members").select("id,stripe_subscription_id").eq("status", "active").not("stripe_subscription_id", "is", null);
  if (!data?.length || !process.env.STRIPE_SECRET_KEY) return 0;
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2025-01-27.acacia" });
  let n = 0;
  for (const m of data) {
    try {
      const s = await stripe.subscriptions.retrieve(m.stripe_subscription_id);
      if (!["canceled", "unpaid", "incomplete_expired"].includes(s.status)) continue;
      await sb.from("members").update({ status: "canceled", updated_at: new Date().toISOString() }).eq("id", m.id).eq("stripe_subscription_id", m.stripe_subscription_id);
      n++;
    } catch (e) {
      console.warn("[member-remind] subscription check failed", (e as Error).message);
    }
  }
  return n;
}
