import { NextRequest, NextResponse } from "next/server";
import { activeSelections } from "@/lib/app-api";

// iOSアプリ：受付中・開催予定のセレクション一覧（サイトの /selection と同じ内容）
export const revalidate = 600;

export async function GET(req: NextRequest) {
  const clubId = req.nextUrl.searchParams.get("club") || undefined;
  if (clubId && !/^[0-9a-f-]{36}$/i.test(clubId)) return NextResponse.json({ items: [] });
  const items = await activeSelections(clubId);
  return NextResponse.json({ items }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
}
