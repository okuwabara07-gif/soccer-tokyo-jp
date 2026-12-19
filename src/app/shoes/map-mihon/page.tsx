import type { Metadata } from "next";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import PositionMap, { type MapItem } from "@/components/PositionMap";
import { compare } from "@/lib/shop";

// 見せ方を選ぶための見本ページ（検索結果には出さない）
export const metadata: Metadata = { title: "ポジショニングマップ見本", robots: { index: false, follow: false } };
export const revalidate = 3600;

const MODELS = [
  { key: "monarcida", brand: "ミズノ", model: "モナルシーダ NEO 3 SELECT Jr", q: "サッカー モナルシーダ SELECT Jr", width: 0.9 },
  { key: "dslight", brand: "アシックス", model: "DS LIGHT Jr", q: "サッカー DS LIGHT Jr", width: 0.72 },
  { key: "predator", brand: "アディダス", model: "プレデター CLUB Jr", q: "サッカー プレデター CLUB", width: 0.5 },
  { key: "future", brand: "プーマ", model: "フューチャー Jr", q: "サッカー プーマ フューチャー Jr", width: 0.45 },
  { key: "phantom", brand: "ナイキ", model: "ファントム Jr", q: "サッカー ナイキ ファントム", width: 0.15 },
];

export default async function MapMihon() {
  const results = await Promise.all(MODELS.map((m) => compare(m.q)));
  const items: MapItem[] = MODELS.map((m, i) => {
    const offers = results[i].offers;
    const rated = offers.filter((o) => o.reviewAverage != null && o.reviewCount > 0);
    const reviews = rated.reduce((s, o) => s + o.reviewCount, 0);
    const rating = reviews ? rated.reduce((s, o) => s + (o.reviewAverage as number) * o.reviewCount, 0) / reviews : null;
    const withImg = offers.find((o) => o.image) ?? null;
    return {
      key: m.key, brand: m.brand, model: m.model, width: m.width,
      price: offers[0]?.price ?? null, rating, reviews,
      image: withImg?.image ?? null,
      url: `/hikaku?q=${encodeURIComponent(m.q)}`,
    };
  }).filter((x) => x.price != null);

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <main className="kf-container" style={{ padding: "20px 16px 48px", maxWidth: 560 }}>
        <p style={{ fontSize: 11, color: "var(--kf-muted)", margin: 0 }}>PR・見本（公開前）</p>
        <h1 style={{ fontSize: 20, fontWeight: 800, margin: "4px 0 14px" }}>ポジショニングマップの見せ方 3案</h1>
        <PositionMap items={items} variant={1} title="案1　写真をそのまま点にする" />
        <PositionMap items={items} variant={2} title="案2　番号の点＋写真つき一覧" />
        <PositionMap items={items} variant={3} title="案3　写真の点＋押すと詳しく" />
        <p style={{ fontSize: 11, color: "var(--kf-muted)", lineHeight: 1.7 }}>
          ※価格・口コミは楽天市場・Yahoo!ショッピングの公式APIから取得（約1時間ごと）。足幅は編集部の目安。点線の枠は口コミが5件未満の商品。商品画像は各ショップの画像を表示しています。
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
