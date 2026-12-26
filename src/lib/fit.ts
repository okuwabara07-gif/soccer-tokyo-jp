// 足と靴の記録のサーバー側処理（service_role を使う）。
import { createHash } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { admin, SITE } from "@/lib/partner";
import type { PublicFit } from "@/lib/fit-options";

export const BUCKET = "foot-fit";
export const COLS = "id,grade_band,width,instep,foot_cm,brand,model,shoe_type,size_cm,fit,pains,foot_path,shoe_path,photo_public,status,source,created_at";
export type FitRow = Omit<PublicFit, "hasFoot" | "hasShoe"> & {
  foot_path: string | null; shoe_path: string | null; photo_public: boolean; status: string; source: string; created_at: string;
};

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

// 承認ページの鍵。SESSION_SECRET が無い環境では発行も検証もしない（既定値で動かすと偽造できるため）。
function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not configured");
  return new TextEncoder().encode(s);
}
export async function signReview() {
  return new SignJWT({ k: "fit-review" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(secret());
}
export async function isReviewer(t: unknown): Promise<boolean> {
  if (typeof t !== "string" || !t) return false;
  try {
    const { payload } = await jwtVerify(t, secret(), { algorithms: ["HS256"] });
    return payload.k === "fit-review";
  } catch { return false; }
}
export function ipHash(ip: string) {
  return sha(`${ip}|${process.env.SESSION_SECRET ?? ""}`).slice(0, 32);
}
// メールに載せるURL。Host ヘッダーは信用しない。
export function baseUrl() {
  return process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : SITE;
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
