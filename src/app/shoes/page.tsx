import NextSteps from "@/components/NextSteps";
import type { Metadata } from "next";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import type { MapItem } from "@/components/PositionMap";
import { compare, reviewScore, SHOE_EXCLUDE, SHOE_WORDS, summarize } from "@/lib/shop";
import ShoesView from "./ShoesView";

export const metadata: Metadata = {
  title: "ジュニアのスパイク・トレシュー｜ポジショニングマップと口コミランキング｜サッカーセレクション",
  description: "楽天市場・Yahoo!ショッピングの最安値と口コミで、学年別のスパイク・トレシューを地図とランキングで比較。買いたい時に、最安値で。",
};
export const revalidate = 3600;

// 足幅は編集部の目安（0=細め〜1=幅広）。価格・口コミはAPIの実データ。
type Model = { key: string; brand: string; model: string; q: string; width: number; must?: string[][] };
const NEO3 = [["NEO 3", "NEO III", "ネオ3", "ネオ 3"]];
const MODELS: Record<string, Model[]> = {
  "U8〜U10": [
    { key: "monarcida-select", brand: "ミズノ", model: "モナルシーダ NEO 3 SELECT Jr", q: "モナルシーダ SELECT Jr", width: 0.9, must: NEO3 },
    { key: "alpha-select", brand: "ミズノ", model: "ミズノアルファ SELECT Jr", q: "ミズノ アルファ Jr", width: 0.85 },
    { key: "juniole", brand: "アシックス", model: "ジュニオーレ", q: "アシックス ジュニオーレ", width: 0.75 },
    { key: "dslight", brand: "アシックス", model: "DS LIGHT Jr", q: "DS LIGHT Jr", width: 0.72 },
    { key: "predator-club", brand: "アディダス", model: "プレデター CLUB", q: "プレデター CLUB", width: 0.5 },
    { key: "ultra-jr", brand: "プーマ", model: "ウルトラ Jr", q: "プーマ ウルトラ Jr", width: 0.4 },
  ],
  U12: [
    { key: "ultrezza", brand: "アシックス", model: "ウルトレッツァ Jr", q: "ウルトレッツァ Jr", width: 0.7 },
    { key: "rebula", brand: "ミズノ", model: "レビュラ Jr", q: "ミズノ レビュラ Jr", width: 0.85 },
    { key: "predator-league", brand: "アディダス", model: "プレデター LEAGUE Jr", q: "プレデター LEAGUE Jr", width: 0.5 },
    { key: "future-play", brand: "プーマ", model: "フューチャー PLAY Jr", q: "プーマ フューチャー PLAY", width: 0.45 },
    { key: "tiempo", brand: "ナイキ", model: "ティエンポ Jr", q: "ナイキ ティエンポ Jr", width: 0.3 },
    { key: "phantom", brand: "ナイキ", model: "ファントム Jr", q: "ナイキ ファントム Jr", width: 0.15 },
  ],
  U15: [
    { key: "monarcida-elite", brand: "ミズノ", model: "モナルシーダ NEO 3 ELITE", q: "モナルシーダ ELITE", width: 0.9, must: NEO3 },
    { key: "morelia-neo", brand: "ミズノ", model: "モレリア NEO", q: "モレリア NEO", width: 0.8 },
    { key: "dslight-xfly", brand: "アシックス", model: "DS LIGHT X-FLY", q: "DS LIGHT X-FLY", width: 0.7 },
    { key: "copa", brand: "アディダス", model: "コパ ピュア", q: "アディダス コパ ピュア", width: 0.55 },
    { key: "future", brand: "プーマ", model: "フューチャー MATCH", q: "プーマ フューチャー MATCH", width: 0.45 },
    { key: "phantom-academy", brand: "ナイキ", model: "ファントム ACADEMY", q: "ナイキ ファントム アカデミー", width: 0.15 },
  ],
};

export default async function ShoesPage() {
  const groups: Record<string, MapItem[]> = {};
  for (const [age, list] of Object.entries(MODELS)) {
    const rs = await Promise.all(list.map((m) => compare(m.q, { requireAny: SHOE_WORDS, exclude: SHOE_EXCLUDE, must: m.must })));
    groups[age] = list
      .map((m, i) => {
        const s = summarize(rs[i]);
        return { key: m.key, brand: m.brand, model: m.model, width: m.width, price: s.price, rating: s.rating, reviews: s.reviews, image: s.image,
          url: `/hikaku?q=${encodeURIComponent(m.q)}&shoe=1` } satisfies MapItem;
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
        <p style={{ fontSize: 12, color: "var(--kf-muted)", marginTop: 4 }}>足の形から選ぶなら <a href="/foot-check" style={{ color: "var(--kf-primary)" }}>AI足型診断</a>　履いた感想は <a href="/fit" style={{ color: "var(--kf-primary)" }}>足と靴の図鑑</a></p>
        <p style={{ fontSize: 11, color: "var(--kf-muted)", lineHeight: 1.7, marginTop: 12 }}>
          ※価格・口コミは楽天市場・Yahoo!ショッピングの公式APIから取得し、約1時間ごとに更新しています。価格は税込の商品本体価格で、送料は含みません。足幅は各ブランドの足型をもとにした編集部の目安です。商品画像は各ショップの画像を表示しています。本ページはアフィリエイトプログラムを利用しています（PR）。
        </p>
        <NextSteps from="shoes" />
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
