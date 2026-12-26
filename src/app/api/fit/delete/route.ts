import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { admin } from "@/lib/partner";
import { removePhotos, sha } from "@/lib/fit";

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  const t = typeof b?.t === "string" ? b.t : "";
  if (t.length < 20 || t.length > 100) return NextResponse.json({ error: "削除リンクが正しくありません。" }, { status: 400 });
  const sb = admin();
  const { data: r } = await sb.from("foot_fits").select("id,foot_path,shoe_path").eq("delete_hash", sha(t)).maybeSingle();
  if (!r) return NextResponse.json({ error: "記録が見つかりません。すでに削除されている可能性があります。" }, { status: 404 });
  const fail = () => NextResponse.json({ error: "削除できませんでした。時間をおいてもう一度お試しください。" }, { status: 500 });
  if (!(await removePhotos([r.foot_path, r.shoe_path]))) return fail();
  const { error } = await sb.from("foot_fits").delete().eq("id", r.id);
  if (error) return fail();
  revalidatePath("/fit");
  return NextResponse.json({ ok: true });
}
