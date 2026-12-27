/* eslint-disable @typescript-eslint/no-explicit-any -- 外部APIの応答はそのまま受けて、ここで型をそろえる */
import { amazonSearch, RAKUTEN_AFFILIATE_ID, rakutenSearch, yahooSearch } from "@/lib/shop-links";

// 楽天市場・Yahoo!ショッピングの公式APIで価格を取り、比較するための共通処理（サーバー専用）。
// Amazon は価格APIが使えるまでリンクのみ（価格は表示しない）。

export const RAKUTEN_APP_ID = process.env.RAKUTEN_APP_ID || "10892c8a-25db-4be5-9450-5f24a4935a43";
export { RAKUTEN_AFFILIATE_ID };
export const RAKUTEN_ENDPOINT = "https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701";
const SELF_ORIGIN = "https://soccer-selection.jp";

// Yahoo!デベロッパーの Client ID（公開ID）。商品URLはサイト共通の LinkSwitch でアフィリエイトリンクに変わる。
export const YAHOO_APP_ID =
  process.env.YAHOO_APP_ID || "dmVyPTIwMjUwNyZpZD1tQVZsQWxJeFg2Jmhhc2g9T1RBNVlUZzJaVEk1TURNMU1EZGpaZw";
const YAHOO_ENDPOINT = "https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch";

export type Offer = {
  store: "楽天市場" | "Yahoo!ショッピング";
  shop: string;
  name: string;
  price: number;
  freeShipping: boolean | null; // null = 不明
  point: number | null; // もらえるポイント（円相当の目安）
  reviewAverage: number | null;
  reviewCount: number;
  url: string;
  image: string | null;
};

// 全角・半角、大文字・小文字、ネオ／NEO の違いをならす
export function norm(s: string) {
  return s.normalize("NFKC").toLowerCase().replace(/[\s　・\-‐－_/]+/g, "").replace(/ネオ/g, "neo");
}

// 検索語をすべて含む商品だけ残す（別の商品や中敷きなどを混ぜない）
function matches(name: string, q: string) {
  const n = norm(name);
  return q
    .normalize("NFKC")
    .split(/[\s　]+/)
    .filter(Boolean)
    .every((t) => n.includes(norm(t)));
}

const NG = ["中古", "USED", "訳あり", "キーチェーン", "キーホルダー", "プラモデル", "1/48", "1/72", "インソール", "中敷", "シューレース", "靴紐", "ケース", "袋"];
const NG_SHOP = ["質屋", "リサイクル", "古着", "ブランドオフ"];
function clean(name: string, shop = "") {
  return !NG.some((w) => name.includes(w)) && !NG_SHOP.some((w) => shop.includes(w));
}

async function rakuten(q: string, minPrice: number, revalidate: number): Promise<Offer[]> {
  const accessKey = process.env.RAKUTEN_ACCESS_KEY;
  if (!accessKey) return [];
  const qs = new URLSearchParams({
    format: "json",
    formatVersion: "2",
    applicationId: RAKUTEN_APP_ID,
    accessKey,
    affiliateId: RAKUTEN_AFFILIATE_ID,
    keyword: q,
    hits: "30",
    sort: "+itemPrice",
    availability: "1",
    minPrice: String(minPrice),
    NGKeyword: "中古",
  });
  const res = await fetch(`${RAKUTEN_ENDPOINT}?${qs}`, {
    headers: { Origin: SELF_ORIGIN, Referer: SELF_ORIGIN },
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`楽天 ${res.status}`);
  const data = await res.json();
  const items: any[] = (data.Items ?? []).map((w: any) => w.Item ?? w);
  return items.map((i) => ({
    store: "楽天市場" as const,
    shop: i.shopName ?? "",
    name: i.itemName ?? "",
    price: Number(i.itemPrice) || 0,
    freeShipping: i.postageFlag === 0 ? true : i.postageFlag === 1 ? false : null,
    point: i.pointRate ? Math.floor(((Number(i.itemPrice) || 0) * Number(i.pointRate)) / 100) : null,
    reviewAverage: i.reviewAverage ? Number(i.reviewAverage) : null,
    reviewCount: Number(i.reviewCount) || 0,
    url: i.affiliateUrl || i.itemUrl,
    image: (typeof i.mediumImageUrls?.[0] === "string" ? i.mediumImageUrls[0] : i.mediumImageUrls?.[0]?.imageUrl)?.replace("_ex=128x128", "_ex=300x300") ?? null,
  }));
}

async function yahoo(q: string, minPrice: number, revalidate: number): Promise<Offer[]> {
  const qs = new URLSearchParams({
    appid: YAHOO_APP_ID,
    query: q,
    results: "30",
    sort: "+price",
    in_stock: "true",
    condition: "new",
    price_from: String(minPrice),
  });
  const res = await fetch(`${YAHOO_ENDPOINT}?${qs}`, { next: { revalidate } });
  if (!res.ok) throw new Error(`Yahoo! ${res.status}`);
  const data = await res.json();
  const hits: any[] = data.hits ?? [];
  return hits.map((h) => ({
    store: "Yahoo!ショッピング" as const,
    shop: h.seller?.name ?? h.store?.name ?? "",
    name: h.name ?? "",
    price: Math.round(Number(h.price) || 0),
    // shipping.code: 2=送料無料, 3=条件付き送料無料, 1=設定なし
    freeShipping: h.shipping?.code === 2 ? true : h.shipping?.code === 1 ? false : null,
    point: h.point?.amount ? Number(h.point.amount) : null,
    reviewAverage: h.review?.rate ? Number(h.review.rate) : null,
    reviewCount: Number(h.review?.count) || 0,
    url: h.url,
    image: h.image?.medium ?? h.image?.small ?? null,
  }));
}

export type CompareResult = {
  q: string;
  fetchedAt: string;
  offers: Offer[]; // 安い順
  lowest: Offer | null;
  stores: { name: string; ok: boolean; count: number; lowest: number | null }[];
  links: { amazon: string; rakuten: string; yahoo: string };
};

export async function compare(q: string, opts: { minPrice?: number; revalidate?: number; requireAny?: string[]; exclude?: string[]; must?: string[][] } = {}): Promise<CompareResult> {
  const minPrice = opts.minPrice ?? 1000;
  const revalidate = opts.revalidate ?? 3600;
  const [r, y] = await Promise.allSettled([rakuten(q, minPrice, revalidate), yahoo(q, minPrice, revalidate)]);
  const pick = (s: PromiseSettledResult<Offer[]>) =>
    s.status === "fulfilled"
      ? s.value.filter((o) => o.price > 0 && matches(o.name, q) && clean(o.name, o.shop) &&
          (!opts.exclude || !opts.exclude.some((w) => norm(o.name).includes(norm(w)))) &&
          (!opts.must || opts.must.every((g) => g.some((w) => norm(o.name).includes(norm(w))))) &&
          (!opts.requireAny || opts.requireAny.some((w) => norm(o.name).includes(norm(w)))))
      : [];
  const ro = pick(r);
  const yo = pick(y);
  const offers = [...ro, ...yo].sort((a, b) => a.price - b.price);
  const low = (list: Offer[]) => (list.length ? Math.min(...list.map((o) => o.price)) : null);
  return {
    q,
    fetchedAt: new Date().toISOString(),
    offers,
    lowest: offers[0] ?? null,
    stores: [
      { name: "楽天市場", ok: r.status === "fulfilled", count: ro.length, lowest: low(ro) },
      { name: "Yahoo!ショッピング", ok: y.status === "fulfilled", count: yo.length, lowest: low(yo) },
    ],
    links: {
      amazon: amazonSearch(q),
      rakuten: rakutenSearch(q),
      yahoo: yahooSearch(q),
    },
  };
}

// スパイク・トレシューの比較で、ボールや小物を混ぜないための条件
export const SHOE_WORDS = ["スパイク", "シューズ", "トレシュー", "トレーニング"];
// 「シューズバッグ」のように、靴の言葉を含む別の商品を除く
export const SHOE_EXCLUDE = ["シューズバッグ", "シューズバック", "シューズケース", "シューズ入れ", "シューズ収納", "シューキーパー", "シューズキーパー", "シューツリー", "ジムサック", "ナップサック", "ジムバッグ", "トレーニングシャツ", "トレーニングウェア", "トレーニングパンツ"];

export type ModelSummary = {
  price: number | null;
  rating: number | null; // 件数で重みづけした平均
  reviews: number;
  image: string | null;
  offers: number;
};

export function summarize(r: CompareResult): ModelSummary {
  const rated = r.offers.filter((o) => o.reviewAverage != null && o.reviewCount > 0);
  const reviews = rated.reduce((s, o) => s + o.reviewCount, 0);
  const rating = reviews ? rated.reduce((s, o) => s + (o.reviewAverage as number) * o.reviewCount, 0) / reviews : null;
  return { price: r.offers[0]?.price ?? null, rating, reviews, image: r.offers.find((o) => o.image)?.image ?? null, offers: r.offers.length };
}

// 口コミの並び順に使う点数（件数が少ないものは全体の平均4.0に寄せる）
export function reviewScore(rating: number | null, reviews: number, prior = 4.0, weight = 5) {
  if (rating == null || reviews === 0) return prior * 0.9;
  return (prior * weight + rating * reviews) / (weight + reviews);
}
