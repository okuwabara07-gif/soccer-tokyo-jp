import NextSteps from "@/components/NextSteps";
import type { Metadata } from "next";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import BuyTiming from "@/components/BuyTiming";
import { compare, SHOE_EXCLUDE, SHOE_WORDS, type Offer } from "@/lib/shop";

export const metadata: Metadata = {
  title: "スパイク・トレシューの価格比較｜買いたい時に、最安値で｜サッカーセレクション",
  description: "楽天市場・Yahoo!ショッピング・Amazonの価格をまとめて比較。ジュニアのスパイク・トレシューを買いたい時に、最安値のショップがすぐ分かります。",
};

const QUICK = [
  "モナルシーダ NEO 3 SELECT Jr",
  "モナルシーダ Jr",
  "プレデター Jr",
  "ファントム Jr",
  "アシックス DS LIGHT Jr",
  "トレーニングシューズ ジュニア",
];

const yen = (n: number) => `¥${n.toLocaleString("ja-JP")}`;
const jst = (iso: string) =>
  new Date(iso).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

const STORE_COLOR: Record<string, string> = { "楽天市場": "#bf0000", "Yahoo!ショッピング": "#ff0033", "Amazon": "#232f3e" };

function ship(o: Offer) {
  if (o.freeShipping === true) return "送料無料";
  if (o.freeShipping === false) return "送料別";
  return "送料はショップで確認";
}

export default async function HikakuPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const sp = await searchParams;
  const raw = typeof sp.q === "string" ? sp.q : "";
  const q = raw.trim().slice(0, 80);
  const result = q.length >= 2 ? await compare(q, sp.shoe ? { minPrice: 2500, requireAny: SHOE_WORDS, exclude: SHOE_EXCLUDE } : { minPrice: 300 }) : null;
  const top = result?.offers.slice(0, 12) ?? [];

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <main className="kf-container" style={{ padding: "24px 16px 56px", maxWidth: 760 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, color: "var(--kf-muted)", border: "1px solid var(--kf-border)", borderRadius: 4, padding: "1px 6px" }}>PR</span>
          <span style={{ fontSize: 12, color: "var(--kf-muted)" }}>楽天市場・Yahoo!ショッピング・Amazon</span>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: "6px 0 4px" }}>買いたい時に、最安値で</h1>
        <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "0 0 16px" }}>スパイク・トレシューの価格を、主なショップでまとめて比べます。</p>

        <form action="/hikaku" method="get" style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {(sp.shoe || !raw) && <input type="hidden" name="shoe" value="1" />}
          <input name="q" defaultValue={q} placeholder="例：モナルシーダ NEO 3 SELECT Jr" aria-label="商品名"
            style={{ flex: 1, minWidth: 0, padding: "12px 14px", borderRadius: 10, border: "1px solid var(--kf-border)", fontSize: 15, background: "var(--kf-surface)", color: "var(--kf-text)" }} />
          <button type="submit" style={{ padding: "0 18px", borderRadius: 10, border: "none", background: "var(--kf-primary)", color: "#fff", fontWeight: 800, fontSize: 15 }}>比べる</button>
        </form>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 20 }}>
          {QUICK.map((k) => (
            <a key={k} href={`/hikaku?q=${encodeURIComponent(k)}&shoe=1`}
              style={{ fontSize: 12, padding: "6px 10px", borderRadius: 999, border: "1px solid var(--kf-border)", background: "var(--kf-surface)", color: "var(--kf-text)", textDecoration: "none" }}>
              {k}
            </a>
          ))}
        </div>

        {!result && <BuyTiming />}

        {result && (
          <>
            {result.lowest ? (
              <a href={result.lowest.url} target="_blank" rel="nofollow sponsored noopener" className="kf-card"
                style={{ display: "flex", gap: 12, padding: 16, textDecoration: "none", color: "inherit", border: "2px solid var(--kf-primary)", marginBottom: 14 }}>
                {result.lowest.image && <img src={result.lowest.image} alt="" width={88} height={88} style={{ objectFit: "contain", background: "#fff", borderRadius: 8, flexShrink: 0 }} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "var(--kf-primary)" }}>いちばん安いショップ</div>
                  <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2 }}>{yen(result.lowest.price)}<span style={{ fontSize: 11, fontWeight: 600, color: "var(--kf-muted)" }}> 税込・{ship(result.lowest)}</span></div>
                  <div style={{ fontSize: 12, color: "var(--kf-muted)", margin: "2px 0" }}>{result.lowest.store}｜{result.lowest.shop}</div>
                  <div style={{ fontSize: 12, lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{result.lowest.name}</div>
                </div>
              </a>
            ) : (
              <p className="kf-card" style={{ padding: 16, fontSize: 13, marginBottom: 14 }}>
                「{q}」に合う商品が見つかりませんでした。商品名を短くするか、下のボタンから各ショップで探してください。
              </p>
            )}

            {/* ショップごとの最安値 */}
            <div style={{ display: "grid", gap: 8, marginBottom: 18 }}>
              {result.stores.map((s) => {
                const href = s.name === "楽天市場" ? result.links.rakuten : result.links.yahoo;
                return (
                  <a key={s.name} href={href} target="_blank" rel="nofollow sponsored noopener" className="kf-card"
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", textDecoration: "none", color: "inherit" }}>
                    <span style={{ fontWeight: 800, fontSize: 14, color: STORE_COLOR[s.name] }}>{s.name}</span>
                    <span style={{ fontSize: 14, fontWeight: 800 }}>
                      {s.lowest != null ? `${yen(s.lowest)}〜` : s.ok ? "該当なし" : "取得できませんでした"}
                      <span style={{ fontSize: 11, color: "var(--kf-muted)", fontWeight: 600 }}>{s.count ? `（${s.count}件）` : ""}</span>
                    </span>
                  </a>
                );
              })}
              <a href={result.links.amazon} target="_blank" rel="nofollow sponsored noopener" className="kf-card"
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", textDecoration: "none", color: "inherit" }}>
                <span style={{ fontWeight: 800, fontSize: 14, color: STORE_COLOR.Amazon }}>Amazon</span>
                <span style={{ fontSize: 13, fontWeight: 700 }}>価格はAmazonで確認 →</span>
              </a>
            </div>

            {top.length > 0 && (
              <>
                <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 8px" }}>安い順（ショップ別）</h2>
                <div style={{ display: "grid", gap: 8 }}>
                  {top.map((o, i) => (
                    <a key={`${o.url}-${i}`} href={o.url} target="_blank" rel="nofollow sponsored noopener" className="kf-card"
                      style={{ display: "flex", gap: 10, padding: 12, textDecoration: "none", color: "inherit", alignItems: "center" }}>
                      {o.image ? <img src={o.image} alt="" width={56} height={56} loading="lazy" style={{ objectFit: "contain", background: "#fff", borderRadius: 6, flexShrink: 0 }} /> : null}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: STORE_COLOR[o.store] }}>{o.store}<span style={{ color: "var(--kf-muted)", fontWeight: 600 }}>｜{o.shop}</span></div>
                        <div style={{ fontSize: 12, lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{o.name}</div>
                        <div style={{ fontSize: 11, color: "var(--kf-muted)" }}>
                          {ship(o)}{o.point ? `・${o.point.toLocaleString("ja-JP")}ポイント` : ""}
                          {o.reviewCount > 0 && o.reviewAverage ? `・レビュー★${o.reviewAverage.toFixed(1)}（${o.reviewCount}件）` : ""}
                        </div>
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 900, whiteSpace: "nowrap" }}>{yen(o.price)}</div>
                    </a>
                  ))}
                </div>
              </>
            )}

            <div style={{ fontSize: 11, color: "var(--kf-muted)", lineHeight: 1.7, marginTop: 18 }}>
              <p style={{ margin: 0 }}>※比べたショップ：楽天市場・Yahoo!ショッピング（各公式APIで取得）。Amazonは価格を取得していないため比較に含みません。</p>
              <p style={{ margin: 0 }}>※価格は税込で、{jst(result.fetchedAt)}時点の情報です（約1時間ごとに更新）。送料・ポイント・在庫は変わることがあるため、購入前に各ショップでご確認ください。</p>
              <p style={{ margin: 0 }}>※「いちばん安い」は商品本体の価格で比べています。送料を含めた総額とは異なる場合があります。</p>
              <p style={{ margin: 0 }}>※本ページはアフィリエイトプログラムを利用しています（PR）。</p>
            </div>
          </>
        )}
        <NextSteps from="hikaku" />
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
