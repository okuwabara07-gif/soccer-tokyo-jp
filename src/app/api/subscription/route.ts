import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getSession } from "@/lib/session";
import { reelDb } from "@/lib/reel";

export const dynamic = "force-dynamic";

// ログイン中の本人の月額契約だけを扱う
async function mine() {
  const sess = await getSession();
  const sb = sess ? reelDb() : null;
  if (!sess || !sb) return { loggedIn: !!sess, stripe: null, subs: [] as Stripe.Subscription[] };
  const { data } = await sb.from("members").select("stripe_subscription_id").eq("line_user_id", sess.uid).eq("status", "active").not("stripe_subscription_id", "is", null);
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2025-01-27.acacia" });
  const subs = await Promise.all((data ?? []).map((r) => stripe.subscriptions.retrieve(r.stripe_subscription_id as string)));
  return { loggedIn: true, stripe, subs: subs.filter((s) => ["active", "trialing", "past_due"].includes(s.status)) };
}

// 更新日の場所はAPIの版で違う（契約の直下／明細の中）
const periodEnd = (s: Stripe.Subscription) => (s as unknown as { current_period_end?: number }).current_period_end ?? s.items.data[0]?.current_period_end ?? 0;

const view = (subs: Stripe.Subscription[]) => ({
  has: subs.length > 0,
  canceling: subs.length > 0 && subs.every((s) => s.cancel_at_period_end),
  until: subs.length ? new Date(Math.max(...subs.map(periodEnd)) * 1000).toISOString() : null,
});

export async function GET() {
  try {
    const m = await mine();
    return NextResponse.json({ loggedIn: m.loggedIn, ...view(m.subs) });
  } catch (e) {
    console.error("[GET /api/subscription]", e);
    return NextResponse.json({ error: "stripe" }, { status: 502 });
  }
}

// { action: "cancel" } 次の更新日で終わる ／ { action: "resume" } 終わる前なら取り消せる
export async function POST(req: NextRequest) {
  const { action } = await req.json().catch(() => ({ action: null }));
  if (action !== "cancel" && action !== "resume") return NextResponse.json({ error: "bad request" }, { status: 400 });
  try {
    const m = await mine();
    if (!m.loggedIn || !m.stripe) return NextResponse.json({ error: "login" }, { status: 401 });
    if (!m.subs.length) return NextResponse.json({ error: "none" }, { status: 404 });
    const subs = await Promise.all(m.subs.map((s) => m.stripe!.subscriptions.update(s.id, { cancel_at_period_end: action === "cancel" })));
    return NextResponse.json({ ok: true, ...view(subs) });
  } catch (e) {
    console.error("[POST /api/subscription]", e);
    return NextResponse.json({ error: "stripe" }, { status: 502 });
  }
}
