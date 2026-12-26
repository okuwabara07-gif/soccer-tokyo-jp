import { NextRequest, NextResponse } from "next/server";
import { admin } from "@/lib/partner";
import { BUCKET, isReviewer } from "@/lib/fit";

// 承認済み・公開同意ありの写真だけを返す。確認待ちの写真は承認ページの鍵がある場合だけ。
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string; kind: string }> }) {
  const { id, kind } = await ctx.params;
  const none = () => new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!/^[0-9a-f-]{36}$/.test(id) || (kind !== "foot" && kind !== "shoe")) return none();
  const sb = admin();
  const { data: r } = await sb.from("foot_fits").select("status,photo_public,foot_path,shoe_path").eq("id", id).maybeSingle();
  const path = r && (kind === "foot" ? r.foot_path : r.shoe_path);
  if (!r || !path) return none();
  const open = r.status === "approved" && r.photo_public;
  if (!open && !(await isReviewer(req.nextUrl.searchParams.get("t")))) return none();
  const { data, error } = await sb.storage.from(BUCKET).download(path);
  if (error || !data) return none();
  return new NextResponse(await data.arrayBuffer(), {
    headers: {
      "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, noimageindex",
      // 削除がすぐ効くよう、保持は短くする
      "Cache-Control": open ? "public, max-age=60, s-maxage=60" : "private, no-store",
    },
  });
}
