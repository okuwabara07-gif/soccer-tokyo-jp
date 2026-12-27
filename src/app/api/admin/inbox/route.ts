import { NextRequest, NextResponse } from "next/server";
import { admin } from "@/lib/partner";
import { isReviewer } from "@/lib/fit";

const no = (error: string, status: number) => NextResponse.json({ error }, { status });

export type InboxRow = { id: string; from: "inbox" | "listing"; kind: string; subject: string; body: string; reply: string | null; status: string; mailed: boolean; created_at: string };

// 運営の受信箱。action なし: 一覧。done / reopen: 対応済みの切り替え
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!isReviewer(b?.t)) return no("リンクが無効です。管理用のリンクから開き直してください。", 403);
  const sb = admin();
  if (b.action) {
    if (typeof b.id !== "string" || !["done", "reopen"].includes(b.action) || !["inbox", "listing"].includes(b.from)) return no("操作を確認してください。", 400);
    const status = b.action === "done" ? "done" : "new";
    const { error } = b.from === "inbox"
      ? await sb.from("operator_inbox").update({ status, done_at: status === "done" ? new Date().toISOString() : null }).eq("id", b.id)
      : await sb.from("club_listing_requests").update({ status }).eq("id", b.id);
    if (error) return no("保存できませんでした。", 500);
  }
  const [i, l, f] = await Promise.all([
    sb.from("operator_inbox").select("*").order("created_at", { ascending: false }).limit(200),
    sb.from("club_listing_requests").select("*").order("created_at", { ascending: false }).limit(200),
    sb.from("foot_fits").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  if (i.error || l.error || f.error) return no("一覧を読み込めませんでした。", 500);
  const rows: InboxRow[] = [
    ...i.data.map((r) => ({ id: r.id, from: "inbox" as const, kind: r.kind === "contact" ? "お問い合わせ" : "通知", subject: r.subject, body: r.body, reply: r.reply_email ? `${r.reply_name ?? ""} <${r.reply_email}>` : null, status: r.status, mailed: r.mailed, created_at: r.created_at })),
    ...l.data.map((r) => ({ id: r.id, from: "listing" as const, kind: "掲載申請", subject: `${r.club_name_raw ?? ""}（${r.prefecture ?? ""}）`, body: [r.official_url, r.instagram, r.message].filter(Boolean).join("\n"), reply: r.contact_email ? `${r.contact_name ?? ""} <${r.contact_email}>` : null, status: r.status === "new" ? "new" : "done", mailed: false, created_at: r.created_at })),
  ].sort((a, z) => z.created_at.localeCompare(a.created_at));
  return NextResponse.json({ rows, fitPending: f.count ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}
