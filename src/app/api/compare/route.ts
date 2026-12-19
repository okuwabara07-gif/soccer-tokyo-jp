import { NextResponse } from "next/server";
import { compare, SHOE_WORDS } from "@/lib/shop";

// 価格比較 API: /api/compare?q=商品名&min=1000
// 各ショップの結果は1時間キャッシュ（API の呼びすぎを防ぐ）。
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ error: "商品名を2文字以上で入れてください" }, { status: 400 });
  const min = Math.max(0, Math.min(100000, Number(searchParams.get("min")) || 1000));
  const result = await compare(q, { minPrice: min, requireAny: searchParams.get("shoe") ? SHOE_WORDS : undefined });
  return NextResponse.json(result, { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" } });
}
