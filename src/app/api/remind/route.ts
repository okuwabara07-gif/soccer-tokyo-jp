import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getMembership } from "@/lib/membership";
import { reelDb } from "@/lib/reel";
import { lineIsFriend, linePush, SITE } from "@/lib/partner";
import { ensureLineDevice, lineKey, MAX_WATCH } from "@/lib/remind";
import { spendAi } from "@/lib/ai-limit";

export const dynamic = "force-dynamic";

type Club = { id: string; slug: string; name: string };

// 会員の締切お知らせ：登録中のクラブと、LINEの友だち状態
export async function GET(req: NextRequest) {
  const sess = await getSession();
  if (!sess) return NextResponse.json({ loggedIn: false, active: false, friend: null, clubs: [] });
  const sb = reelDb();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 500 });
  const [mem, w, friend] = await Promise.all([
    getMembership(sess.uid),
    sb.from("app_watches").select("clubs(id,slug,name)").eq("expo_token", lineKey(sess.uid)).order("created_at"),
    req.nextUrl.searchParams.get("friend") === "1" ? lineIsFriend(sess.uid) : Promise.resolve(null),
  ]);
  const clubs = ((w.data ?? []) as unknown as { clubs: Club | null }[]).map((r) => r.clubs).filter(Boolean);
  return NextResponse.json({ loggedIn: true, active: mem.active, friend, clubs });
}

// { slug, on } … 登録・解除 ／ { test: true } … 自分に確認の1通を送る
export async function POST(req: NextRequest) {
  const sess = await getSession();
  if (!sess) return NextResponse.json({ error: "login" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const sb = reelDb();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 500 });
  const key = lineKey(sess.uid);

  if (body.test !== true && typeof body.slug !== "string") return NextResponse.json({ error: "bad request" }, { status: 400 });

  // 解除は会員でなくなった後もできる
  if (body.on === false) {
    const { data: club } = await sb.from("clubs").select("id").eq("slug", body.slug).maybeSingle();
    if (club) await sb.from("app_watches").delete().eq("expo_token", key).eq("club_id", club.id);
    return NextResponse.json({ ok: true });
  }

  if (!(await getMembership(sess.uid)).active) return NextResponse.json({ error: "member" }, { status: 402 });

  if (body.test === true) {
    const limited = await spendAi(req, { scope: "test", max: 3 });
    if (limited) return NextResponse.json({ error: "limit" }, { status: 429 });
    const r = await linePush(sess.uid, [{ type: "text", text: `お知らせの確認です。このトークに、登録したクラブの締切が届きます。\n${SITE}/mypage` }]);
    return NextResponse.json(r, { status: r.ok ? 200 : 502 });
  }

  const { data: club } = await sb.from("clubs").select("id").eq("slug", body.slug).eq("is_published", true).maybeSingle();
  if (!club) return NextResponse.json({ error: "club" }, { status: 404 });
  const { count } = await sb.from("app_watches").select("club_id", { count: "exact", head: true }).eq("expo_token", key);
  if ((count ?? 0) >= MAX_WATCH) return NextResponse.json({ error: "max", max: MAX_WATCH }, { status: 409 });
  const dev = await ensureLineDevice(sb, sess.uid);
  const res = dev.error ? dev : await sb.from("app_watches").upsert({ expo_token: key, club_id: club.id }, { onConflict: "expo_token,club_id" });
  if (res.error) {
    console.error("[POST /api/remind]", res.error);
    return NextResponse.json({ error: "save failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
