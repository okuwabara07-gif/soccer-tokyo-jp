import { NextRequest, NextResponse } from "next/server";
import { admin, notifyOperator } from "@/lib/partner";
import { removeVideos, todayJst } from "@/lib/scout";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
// 期限が来た動画と、途中で止まったアップロードを毎日消す。機能を閉じていても動かす。
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = admin();
  const old = await sb.from("scout_videos").select("id,path").lt("delete_on", todayJst()).limit(1000);
  if (old.error?.code === "PGRST205" || old.error?.code === "42P01") return NextResponse.json({ ok: true, note: "not_migrated" });
  const stuck = await sb.from("scout_videos").select("id,path").eq("status", "uploading").lt("created_at", new Date(Date.now() - 86400000).toISOString()).limit(1000);
  const rows = [...new Map([...(old.data ?? []), ...(stuck.data ?? [])].map((r) => [r.id, r])).values()];
  const ok = !old.error && !stuck.error && (await removeVideos(sb, rows));
  if (!ok) await notifyOperator("[動画スカウト] 動画の自動削除に失敗", "本日の自動削除が完了していません。確認してください。").catch(() => null);
  return NextResponse.json({ ok, removed: ok ? rows.length : 0 }, { status: ok ? 200 : 500 });
}
