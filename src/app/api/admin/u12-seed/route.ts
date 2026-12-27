// 一時的な登録用。確認用環境だけで動き、未公開で登録する。登録後にこのフォルダごと消す。
import { NextRequest, NextResponse } from "next/server";
import { admin } from "@/lib/partner";
import { sha } from "@/lib/fit";
import seed from "./seed.json";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  if (process.env.VERCEL_ENV !== "preview") return NextResponse.json({ error: "env", env: process.env.VERCEL_ENV ?? null }, { status: 404 });
  if (sha(req.nextUrl.searchParams.get("k") ?? "") !== "0322c95fcfe671542464b081eb0376049f409d5eace555a11d0dcc532599cc76") return NextResponse.json({ error: "key", len: (req.nextUrl.searchParams.get("k") ?? "").length }, { status: 404 });
  const rows = seed.map((s) => ({ name: s.name, prefecture: "東京都", city: s.city, city_norm: s.city.replace(/[市区町村]$/, ""), gender: s.girls ? "girls" : "mixed", block: s.block, official_url: s.url, source_url: s.src, source_period: s.period === "年度の記載なし" ? null : s.period, review_note: s.note, is_published: false }));
  const { error } = await admin().from("u12_teams").upsert(rows, { onConflict: "prefecture,city,name", ignoreDuplicates: true });
  return NextResponse.json({ sent: rows.length, error: error?.message ?? null });
}
