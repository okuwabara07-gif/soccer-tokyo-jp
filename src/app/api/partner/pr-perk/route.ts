import { NextRequest, NextResponse } from "next/server";
import { admin, accountByManageToken, clean, cleanDate, notifyOperator, todayJst } from "@/lib/partner";

// 登録特典：単発告知（PR枠・2週間）を1回無料で申し込む。
// 内容は content_candidates（kind='pr_spot'）に入り、運営が承認すると pr_spots に入って表示される。
// 都道府県ごとに同時2件までの決まりは、承認時（apply_content_candidate）に確かめる。
export async function POST(req: NextRequest) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const sb = admin();
  const a = await accountByManageToken(sb, clean(b.manage_token, 100));
  if (!a) return NextResponse.json({ error: "管理リンクが無効です。" }, { status: 403 });
  if (a.status !== "active" || !a.club_id) return NextResponse.json({ error: "掲載が始まってから申し込めます。" }, { status: 409 });
  const acc = a as typeof a & { perk_pr_used_at?: string | null };
  if (acc.perk_pr_used_at) return NextResponse.json({ error: "登録特典のPR枠は使用済みです。" }, { status: 409 });
  const { data: open } = await sb.from("content_candidates").select("id").eq("account_id", a.id).eq("kind", "pr_spot").eq("status", "new").limit(1);
  if (open && open.length) return NextResponse.json({ error: "申し込み済みです。運営の確認をお待ちください。" }, { status: 409 });

  const headline = clean(b.headline, 60);
  if (!headline) return NextResponse.json({ error: "告知の一言（60字まで）を入力してください。" }, { status: 400 });
  const today = todayJst();
  const start = cleanDate(b.starts_on) ?? today;
  if (start < today) return NextResponse.json({ error: "開始日は今日以降にしてください。" }, { status: 400 });
  const maxStart = new Date(Date.parse(today) + 90 * 86400000).toISOString().slice(0, 10);
  if (start > maxStart) return NextResponse.json({ error: "開始日は90日以内にしてください。" }, { status: 400 });

  const { data: club } = await sb.from("clubs").select("id,name,prefecture").eq("id", a.club_id).maybeSingle();
  if (!club) return NextResponse.json({ error: "クラブが見つかりません。" }, { status: 404 });
  let selectionId: string | null = clean(b.selection_id, 40);
  if (selectionId) {
    const { data: sel } = await sb.from("selections").select("id").eq("id", selectionId).eq("club_id", club.id).maybeSingle();
    if (!sel) selectionId = null;
  }

  const payload = { headline, starts_on: start, prefecture: club.prefecture, selection_id: selectionId, perk: true };
  const title = `【PR枠・登録特典】${club.name}「${headline}」${start.replaceAll("-", "/")}から2週間`;
  const { data: cand, error } = await sb.rpc("add_partner_candidate", {
    p_kind: "pr_spot", p_club_id: club.id, p_account_id: a.id, p_title: title, p_payload: payload,
    p_evidence: "登録特典（無料・1回）。表示は「PR」。都道府県ごとに同時2件まで（承認時に確認）", p_source: "partner",
  });
  if (error) return NextResponse.json({ error: "申し込めませんでした。時間をおいてお試しください。" }, { status: 500 });
  const c = Array.isArray(cand) ? cand[0] : cand;
  await notifyOperator(`[soccer-selection] ${title}`, [
    title, `表示する都道府県：${club.prefecture}`, "",
    `承認: select apply_content_candidate(id) from content_candidates where batch='${c?.batch}' and seq=${c?.seq};`,
    `却下: update content_candidates set status='rejected', decided_at=now() where batch='${c?.batch}' and seq=${c?.seq};`,
    "", "枠が埋まっている期間だと承認時に error になります。その場合は開始日を相談してください。",
    "通常の単発告知と同じく、運営Instagramのストーリーズでの告知（「PR」表示）もお願いします。",
  ].join("\n")).catch(() => null);
  return NextResponse.json({ ok: true });
}
