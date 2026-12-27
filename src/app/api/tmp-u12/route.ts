// 一時的な取り込み口。作業用ブランチの確認環境だけで使い、本番へ出す前に必ず削除する。
import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { admin } from "@/lib/partner";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const HASH = "da75ba09e02009993c902a8e733e1a7937ac0a34024b0131fa66048a947a9957";
type Row = { name: string; prefecture: string; city: string; source_url: string; source_period: string; note: string };
export async function POST(req: Request) {
  const h = createHash("sha256").update(req.headers.get("x-import-key") ?? "").digest();
  if (!timingSafeEqual(h, Buffer.from(HASH, "hex"))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json()) as { rows: Row[] };
  const rows = b.rows.map((r) => ({ name: r.name, prefecture: r.prefecture, city: r.city, city_norm: "stage", gender: "mixed", source_url: r.source_url, source_period: r.source_period, review_note: r.note, is_published: false }));
  const { data, error } = await admin().from("u12_teams").upsert(rows, { onConflict: "prefecture,city,name", ignoreDuplicates: true }).select("id");
  return NextResponse.json({ sent: rows.length, inserted: data?.length ?? 0, error: error?.message ?? null });
}
