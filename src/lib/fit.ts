// 足と靴の記録のサーバー側処理（service_role を使う）。
import { createHash, timingSafeEqual } from "crypto";
import { admin } from "@/lib/partner";
import type { PublicFit } from "@/lib/fit-options";

export const BUCKET = "foot-fit";
export const COLS = "id,grade_band,width,instep,foot_cm,brand,model,shoe_type,size_cm,fit,pains,foot_path,shoe_path,photo_public,status,source,created_at";
export type FitRow = Omit<PublicFit, "hasFoot" | "hasShoe"> & {
  foot_path: string | null; shoe_path: string | null; photo_public: boolean; status: string; source: string; created_at: string;
};

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

// 承認ページの鍵。元の値は運営だけが持ち、ここにはハッシュだけを置く（鍵は256ビットの乱数なので逆算できない）。
// 鍵が漏れたときは、新しい鍵のハッシュに差し替えれば古いリンクは無効になる。
const REVIEW_KEY_HASHES = [
  "a2639a916a491ee3f79ebc10da612fb5b9359f5f015548ba9e1b19e663fcaabd", // 足の記録の確認リンク
  "21f78e0c1ea35fa4e29f6269cf4f168139350c261290e541300cae0b774ca97d", // 運営の受信箱（/admin）のリンク
];
export function isReviewer(t: unknown): boolean {
  if (typeof t !== "string" || t.length < 40 || t.length > 100) return false;
  const h = Buffer.from(sha(t), "hex");
  return REVIEW_KEY_HASHES.some((k) => timingSafeEqual(h, Buffer.from(k, "hex")));
}
export function ipHash(ip: string) {
  return sha(`${ip}|${process.env.SESSION_SECRET ?? ""}`).slice(0, 32);
}
export function toPublic(r: FitRow): PublicFit {
  return {
    id: r.id, grade_band: r.grade_band, width: r.width, instep: r.instep, foot_cm: r.foot_cm == null ? null : Number(r.foot_cm),
    brand: r.brand, model: r.model, shoe_type: r.shoe_type, size_cm: Number(r.size_cm), fit: r.fit, pains: r.pains,
    hasFoot: r.photo_public && !!r.foot_path, hasShoe: r.photo_public && !!r.shoe_path,
  };
}
export async function approvedFits(): Promise<PublicFit[]> {
  const { data, error } = await admin().from("foot_fits").select(COLS).eq("status", "approved").order("created_at", { ascending: false }).limit(1000);
  if (error) throw new Error(`foot_fits: ${error.message}`);
  return (data as unknown as FitRow[]).map(toPublic);
}
export async function removePhotos(paths: (string | null)[]) {
  const p = paths.filter((x): x is string => !!x);
  if (!p.length) return true;
  const { error } = await admin().storage.from(BUCKET).remove(p);
  if (error) console.error("[fit] 写真の削除に失敗", error.message);
  return !error;
}
