// 一時的な取り込み口。作業用ブランチの確認環境だけで使い、本番へ出す前に必ず削除する。
import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { admin } from "@/lib/partner";
import final from "./final.json";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const HASH = "da75ba09e02009993c902a8e733e1a7937ac0a34024b0131fa66048a947a9957";
export async function POST(req: Request) {
  const h = createHash("sha256").update(req.headers.get("x-import-key") ?? "").digest();
  if (!timingSafeEqual(h, Buffer.from(HASH, "hex"))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { kind, from } = (await req.json()) as { kind: "u12" | "clubs"; from: number };
  const alive = async (u: string | null) => {
    if (!u) return null;
    if (/instagram|facebook|twitter|x\.com/.test(u)) return null;
    try { const r = await fetch(u, { signal: AbortSignal.timeout(7000), headers: { "user-agent": "Mozilla/5.0 (soccer-selection.jp club info check)" } }); return r.ok ? u : null; } catch { return null; }
  };
  const src = (final as Record<string, { official_url: string | null }[]>)[kind].slice(from, from + 500);
  const rows = await Promise.all(src.map(async (r) => ({ ...r, official_url: await alive(r.official_url), ...(kind === "u12" ? { is_published: false } : {}) })));
  const t = kind === "u12" ? admin().from("u12_teams").upsert(rows, { onConflict: "prefecture,city,name", ignoreDuplicates: true }) : admin().from("clubs").insert(rows);
  const { data, error } = await t.select("id");
  return NextResponse.json({ sent: rows.length, inserted: data?.length ?? 0, urls: rows.filter((r) => r.official_url).length, error: error?.message ?? null });
}
