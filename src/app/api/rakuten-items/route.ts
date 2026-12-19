/* eslint-disable @typescript-eslint/no-explicit-any -- 外部APIの応答はそのまま受けて、ここで型をそろえる */
import { NextResponse } from "next/server";
import { RAKUTEN_AFFILIATE_ID, RAKUTEN_APP_ID, RAKUTEN_ENDPOINT } from "@/lib/shop";

// 楽天市場の商品検索（2026-05 の API 移行後の新しい接続先）
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const keyword = searchParams.get("keyword") || "スパイク";
  const hits = String(Math.min(30, Number(searchParams.get("hits")) || 6));
  const accessKey = process.env.RAKUTEN_ACCESS_KEY;
  if (!accessKey) return NextResponse.json({ items: [], reason: "no_env" });
  const qs = new URLSearchParams({
    format: "json", applicationId: RAKUTEN_APP_ID, accessKey, affiliateId: RAKUTEN_AFFILIATE_ID, keyword, hits,
  });
  const res = await fetch(`${RAKUTEN_ENDPOINT}?${qs}`, {
    headers: { Origin: "https://soccer-selection.jp", Referer: "https://soccer-selection.jp" },
    next: { revalidate: 86400 },
  });
  if (!res.ok) return NextResponse.json({ items: [], status: res.status });
  const data = await res.json();
  const items = (data.Items ?? []).map((w: any) => {
    const i = w.Item || w;
    return {
      name: i.itemName, price: i.itemPrice, url: i.affiliateUrl || i.itemUrl,
      image: i.mediumImageUrls?.[0]?.imageUrl?.replace("?_ex=128x128", "?_ex=300x300") || "",
      shop: i.shopName, reviewCount: i.reviewCount, reviewAverage: i.reviewAverage,
    };
  });
  return NextResponse.json({ items });
}
