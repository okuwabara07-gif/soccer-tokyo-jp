import { NextRequest, NextResponse } from "next/server";
import { isExpoToken, service } from "@/lib/app-api";

// iOSアプリ：お気に入りクラブの追加・解除
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || !isExpoToken(body.token) || typeof body.club_id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.club_id)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const sb = service();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 500 });
  const { data: dev } = await sb.from("app_devices").select("expo_token").eq("expo_token", body.token).maybeSingle();
  if (!dev) return NextResponse.json({ error: "unknown device" }, { status: 404 });

  const res = body.watch === false
    ? await sb.from("app_watches").delete().eq("expo_token", body.token).eq("club_id", body.club_id)
    : await sb.from("app_watches").upsert({ expo_token: body.token, club_id: body.club_id }, { onConflict: "expo_token,club_id" });
  if (res.error) {
    console.error("[POST /api/app/watch]", res.error);
    return NextResponse.json({ error: "save failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
