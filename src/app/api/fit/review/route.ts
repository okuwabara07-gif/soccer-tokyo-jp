import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { admin } from "@/lib/partner";
import { COLS, FitRow, isReviewer, removePhotos } from "@/lib/fit";

const no = (error: string, status: number) => NextResponse.json({ error }, { status });

// action なし: 一覧。approve / private（写真は出さず集計だけ）/ reject（写真も消す）
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!(await isReviewer(b?.t))) return no("リンクが無効か、期限が切れています。", 403);
  const sb = admin();
  if (b.action) {
    if (typeof b.id !== "string" || !["approve", "private", "reject"].includes(b.action)) return no("操作を確認してください。", 400);
    const { data: r } = await sb.from("foot_fits").select("foot_path,shoe_path").eq("id", b.id).maybeSingle();
    if (!r) return no("記録が見つかりません（投稿者が削除した可能性があります）。", 404);
    const now = new Date().toISOString();
    const set = b.action === "reject" ? { status: "rejected", decided_at: now, photo_public: false }
      : b.action === "private" ? { status: "approved", decided_at: now, photo_public: false } : { status: "approved", decided_at: now };
    const { error } = await sb.from("foot_fits").update(set).eq("id", b.id);
    if (error) return no("保存できませんでした。", 500);
    if (b.action === "reject") {
      if (!(await removePhotos([r.foot_path, r.shoe_path]))) return no("非掲載にしましたが、写真の削除に失敗しました。もう一度押してください。", 500);
      await sb.from("foot_fits").update({ foot_path: null, shoe_path: null }).eq("id", b.id);
    }
    revalidatePath("/fit");
  }
  const { data, error } = await sb.from("foot_fits").select(COLS).in("status", ["pending", "approved"]).order("status", { ascending: false }).order("created_at", { ascending: false }).limit(100);
  if (error) return no("一覧を読み込めませんでした。", 500);
  return NextResponse.json({ rows: data as unknown as FitRow[] }, { headers: { "Cache-Control": "no-store" } });
}
