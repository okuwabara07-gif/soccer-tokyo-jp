import { NextRequest, NextResponse } from "next/server";
import { APP_PREFS, isExpoToken, service } from "@/lib/app-api";

// iOSアプリ：端末の登録と通知設定の保存
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || !isExpoToken(body.token)) return NextResponse.json({ error: "bad token" }, { status: 400 });
  const sb = service();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 500 });

  const prefectures = Array.isArray(body.prefectures)
    ? body.prefectures.filter((p: unknown) => typeof p === "string" && APP_PREFS.includes(p))
    : [];
  const row = {
    expo_token: body.token,
    platform: body.platform === "android" ? "android" : "ios",
    prefectures,
    notify_new: body.notify_new !== false,
    notify_deadline: body.notify_deadline !== false,
    active: true,
    updated_at: new Date().toISOString(),
  };
  const { error } = await sb.from("app_devices").upsert(row, { onConflict: "expo_token" });
  if (error) {
    console.error("[POST /api/app/register]", error);
    return NextResponse.json({ error: "save failed" }, { status: 500 });
  }

  // お気に入りの同期（端末側が正）
  if (Array.isArray(body.watches)) {
    const ids: string[] = body.watches.filter((x: unknown) => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x)).slice(0, 200);
    await sb.from("app_watches").delete().eq("expo_token", body.token);
    if (ids.length) {
      const { error: wErr } = await sb.from("app_watches").insert(ids.map((club_id) => ({ expo_token: body.token, club_id })));
      if (wErr) console.error("[POST /api/app/register] watches", wErr);
    }
  }
  return NextResponse.json({ ok: true });
}
