import { amazonSearch, hikakuUrl, rakutenSearch, yahooSearch } from "@/lib/shop-links";

// 1つの商品を、比較ページと3つのショップへつなぐボタン。
export default function ShopLinks({ q, shoe = false }: { q: string; shoe?: boolean }) {
  const shop = { display: "grid", placeItems: "center", minHeight: 44, border: "1px solid var(--kf-border)", borderRadius: 8, fontSize: 13, fontWeight: 700, color: "var(--kf-text)", background: "var(--kf-surface)", textDecoration: "none" } as const;
  const rel = "nofollow sponsored noopener";
  return (
    <div>
      <a href={hikakuUrl(q, shoe)} style={{ display: "grid", placeItems: "center", minHeight: 44, borderRadius: 8, background: "var(--kf-primary)", color: "#fff", fontWeight: 800, fontSize: 14, textDecoration: "none" }}>価格を比べる</a>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6, marginTop: 6 }}>
        <a href={amazonSearch(q)} target="_blank" rel={rel} style={shop}>Amazon</a>
        <a href={rakutenSearch(q)} target="_blank" rel={rel} style={shop}>楽天</a>
        <a href={yahooSearch(q)} target="_blank" rel={rel} style={shop}>Yahoo!</a>
      </div>
    </div>
  );
}
