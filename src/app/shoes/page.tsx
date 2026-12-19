import type { Metadata } from "next";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import type { MapItem } from "@/components/PositionMap";
import { compare, reviewScore, SHOE_WORDS, summarize } from "@/lib/shop";
import ShoesView from "./ShoesView";

export const metadata: Metadata = {
  title: "ジュニアのスパイク・トレシュー｜ポジショニングマップと口コミランキング｜サッカーセレクション",
  description: "楽天市場・Yahoo!ショッピングの最安値と口コミで、学年別のスパイク・トレシューを地図とランキングで比較。買いたい時に、最安値で。",
};
export const revalidate = 3600;

// 足幅は編集部の目安（0=細め〜1=幅広）。価格・口コミはAPIの実データ。
const MODELS: Record<string, { key: string; brand: string; model: string; q: string; width: number }[]> = {
  "U8〜U10": [
    { key: "monarcida-select", brand: "ミズノ", model: "モナルシーダ NEO SELECT Jr", q: "モナルシーダ SELECT Jr", width: 0.9 },
    { key: "dslight", brand: "アシックス", model: "DS LIGHT Jr", q: "DS LIGHT Jr", width: 0.72 },
    { key: "phantom", brand: "ナイキ", model: "ファントム Jr", q: "ナイキ ファントム Jr", width: 0.15 },
  ],
  U12: [
    { key: "predator", brand: "アディダス", model: "プレデター Jr", q: "アディダス プレデター Jr", width: 0.5 },
    { key: "rebula", brand: "ミズノ", model: "レビュラ Jr", q: "ミズノ レビュラ Jr", width: 0.85 },
    { key: "tiempo", brand: "ナイキ", model: "ティエンポ Jr", q: "ナイキ ティエンポ Jr", width: 0.3 },
  ],
  U15: [
    { key: "copa", brand: "アディダス", model: "コパ ピュア", q: "アディダス コパ ピュア", width: 0.55 },
    { key: "monarcida-elite", brand: "ミズノ", model: "モナルシーダ NEO ELITE", q: "モナルシーダ ELITE", width: 0.9 },
    { key: "future", brand: "プーマ", model: "フューチャー MATCH", q: "プーマ フューチャー MATCH", width: 0.45 },
  ],
};

export default async function ShoesPage() {
  const groups: Record<string, MapItem[]> = {};
  for (const [age, list] of Object.entries(MODELS)) {
    const rs = await Promise.all(list.map((m) => compare(m.q, { requireAny: SHOE_WORDS })));
    groups[age] = list
      .map((m, i) => {
        const s = summarize(rs[i]);
        return { key: m.key, brand: m.brand, model: m.model, width: m.width, price: s.price, rating: s.rating, reviews: s.reviews, image: s.image,
          url: `/hikaku?q=${encodeURIComponent(m.q)}` } satisfies MapItem;
      })
      .filter((x) => x.price != null)
      .sort((a, b) => reviewScore(b.rating, b.reviews) - reviewScore(a.rating, a.reviews));
  }

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <main className="kf-container" style={{ padding: "24px 16px 56px", maxWidth: 560 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, color: "var(--kf-muted)", border: "1px solid var(--kf-border)", borderRadius: 4, padding: "1px 6px" }}>PR</span>
          <span style={{ fontSize: 12, color: "var(--kf-muted)" }}>買いたい時に、最安値で</span>
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: "4px 0 4px" }}>スパイク・トレシュー選び</h1>
        <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "0 0 16px" }}>学年別に、価格と口コミの位置関係を地図で見て、ランキングから最安値を比べられます。</p>
        <ShoesView groups={groups} fetchedAt={new Date().toISOString()} />
        <p style={{ fontSize: 12, color: "var(--kf-muted)", marginTop: 4 }}>足の形から選ぶなら <a href="/foot-check" style={{ color: "var(--kf-primary)" }}>AI足型診断</a></p>
        <p style={{ fontSize: 11, color: "var(--kf-muted)", lineHeight: 1.7, marginTop: 12 }}>
          ※価格・口コミは楽天市場・Yahoo!ショッピングの公式APIから取得し、約1時間ごとに更新しています。価格は税込の商品本体価格で、送料は含みません。足幅は各ブランドの足型をもとにした編集部の目安です。商品画像は各ショップの画像を表示しています。本ページはアフィリエイトプログラムを利用しています（PR）。
        </p>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
