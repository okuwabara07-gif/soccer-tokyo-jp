import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getMembership } from "@/lib/membership";
import { REEL_FREE, getUsage, saveUsage, reelDb } from "@/lib/reel";

export const dynamic = "force-dynamic";

async function state() {
  const sess = await getSession();
  if (!sess?.uid) return { loggedIn: false, member: false, used: 0, free: REEL_FREE, uid: null as string | null, name: null as string | null };
  const [m, u] = await Promise.all([getMembership(sess.uid), getUsage(sess.uid)]);
  return { loggedIn: true, member: m.active, used: u.reels_made, free: REEL_FREE, uid: sess.uid, name: sess.name ?? null };
}

// 画面の表示用：ログイン・会員・無料の残り回数
export async function GET() {
  const s = await state();
  return NextResponse.json({ loggedIn: s.loggedIn, member: s.member, used: s.used, free: s.free, name: s.name });
}

// action: "made"  … 1本書き出した（非会員は回数を1つ使う）
// action: "stats" … AI候補のうち残った数を記録する（精度の確認用）
export async function POST(req: NextRequest) {
  const s = await state();
  if (!s.loggedIn || !s.uid) return NextResponse.json({ error: "login" }, { status: 401 });
  const body = await req.json().catch(() => ({}));

  if (body.action === "made") {
    if (!s.member && s.used >= REEL_FREE) return NextResponse.json({ error: "limit" }, { status: 402 });
    const u = await getUsage(s.uid);
    await saveUsage(s.uid, { ...u, reels_made: u.reels_made + 1 });
    return NextResponse.json({ ok: true, used: u.reels_made + 1, member: s.member, free: REEL_FREE });
  }

  if (body.action === "stats") {
    const found = Math.max(0, Math.min(500, Number(body.found) || 0));
    const kept = Math.max(0, Math.min(found, Number(body.kept) || 0));
    if (found > 0) {
      const sb = reelDb();
      await sb?.from("reel_ai_stats").insert({ line_user_id: s.uid, found, kept, step_sec: Number(body.step) || null });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
