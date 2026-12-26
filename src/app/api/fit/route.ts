import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import sharp from "sharp";
import { admin, clean, newToken, notifyOperator } from "@/lib/partner";
import { BUCKET, ipHash, removePhotos, sha } from "@/lib/fit";
import { BRANDS, CONSENT_VERSION, FITS, GRADES, INSTEPS, PAINS, TYPES, WIDTHS, has } from "@/lib/fit-options";

export const runtime = "nodejs";
const PER_DAY = 10;
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// 送られた画像を作り直す。位置情報・撮影日時などの付帯情報はここで必ず消える。
async function rebuild(v: unknown): Promise<Buffer | null> {
  if (v == null) return null;
  const m = typeof v === "string" ? v.match(/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/) : null;
  if (!m) throw new Error("image");
  return sharp(Buffer.from(m[1], "base64"), { limitInputPixels: 40_000_000 }).rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer();
}
const cm = (v: unknown, lo: number, hi: number) => {
  const n = typeof v === "number" || (typeof v === "string" && v.trim()) ? Number(v) : NaN;
  return n >= lo && n <= hi ? Math.round(n * 10) / 10 : null;
};

export async function POST(req: NextRequest) {
  let b: Record<string, unknown>;
  try {
    const t = await req.text();
    if (t.length > 4_000_000) return bad("写真のサイズが大きすぎます。", 413);
    b = JSON.parse(t);
  } catch { return bad("送信内容を読み取れませんでした。"); }
  if (!b || typeof b !== "object") return bad("送信内容を読み取れませんでした。");
  if (clean(b.website_hp)) return NextResponse.json({ ok: true }); // 迷惑投稿よけ（人には見えない欄）

  if (b.guardian !== true || b.agree !== true) return bad("保護者であることと、利用への同意にチェックしてください。");
  if (!has(GRADES, b.grade_band) || !has(WIDTHS, b.width) || !has(INSTEPS, b.instep) || !has(TYPES, b.shoe_type) || !has(FITS, b.fit)) return bad("選んでいない項目があります。");
  const model = clean(b.model, 50);
  if (!BRANDS.includes(String(b.brand)) || !model) return bad("靴のブランドとモデル名を入力してください。");
  const size = cm(b.size_cm, 14, 32);
  if (size == null) return bad("靴のサイズを14〜32cmで入力してください。");
  const footCm = cm(b.foot_cm, 12, 32);
  if (b.foot_cm && footCm == null) return bad("足の長さを12〜32cmで入力してください。");
  const pains = Array.isArray(b.pains) ? [...new Set(b.pains.filter((p) => has(PAINS, p)))] : [];

  let foot: Buffer | null, shoe: Buffer | null;
  try { foot = await rebuild(b.foot_photo); shoe = await rebuild(b.shoe_photo); } catch { return bad("写真を読み込めませんでした。別の写真でお試しください。"); }

  const sb = admin();
  const ip = ipHash((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown");
  const { count, error: cErr } = await sb.from("foot_fits").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gte("created_at", new Date(Date.now() - 86400_000).toISOString());
  if (cErr) { console.error("[fit] 件数確認に失敗", cErr.message); return bad("送信できませんでした。時間をおいてお試しください。", 500); }
  if ((count ?? 0) >= PER_DAY) return bad("1日に送れる件数を超えました。明日またお試しください。", 429);

  const id = randomUUID();
  const footPath = foot ? `${id}/foot.jpg` : null, shoePath = shoe ? `${id}/shoe.jpg` : null;
  for (const [path, buf] of [[footPath, foot], [shoePath, shoe]] as const) {
    if (!path || !buf) continue;
    const { error } = await sb.storage.from(BUCKET).upload(path, buf, { contentType: "image/jpeg" });
    if (error) { console.error("[fit] 写真の保存に失敗", error.message); await removePhotos([footPath, shoePath]); return bad("写真を保存できませんでした。時間をおいてお試しください。", 500); }
  }
  const del = newToken(24);
  const { error } = await sb.from("foot_fits").insert({
    id, source: b.source === "life" || b.source === "camera" ? b.source : "direct",
    grade_band: b.grade_band, width: b.width, instep: b.instep, foot_cm: footCm, brand: b.brand, model, shoe_type: b.shoe_type, size_cm: size, fit: b.fit, pains,
    foot_path: footPath, shoe_path: shoePath, photo_public: !!(foot || shoe) && b.photo_public === true, consent_version: CONSENT_VERSION, delete_hash: sha(del), ip_hash: ip,
  });
  if (error) { console.error("[fit] 記録に失敗", error.message); await removePhotos([footPath, shoePath]); return bad("送信できませんでした。時間をおいてお試しください。", 500); }

  try {
    const r = await notifyOperator("[soccer-selection] 足と靴の記録が届きました（確認待ち）", `${b.brand} ${model} ${size}cm\n\nブックマークした確認ページから承認してください。`);
    if (!r.ok) console.error("[fit] 運営への通知メールを送れませんでした", r.reason);
  } catch (e) { console.error("[fit] 運営への通知に失敗", e instanceof Error ? e.message : e); }
  return NextResponse.json({ ok: true, delete_path: `/fit/delete#${del}` });
}
