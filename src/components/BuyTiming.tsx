import ShopLinks from "@/components/ShopLinks";
import { BUY_TIMING, monthJst } from "@/lib/buy-timing";

// 今月と来月に見直す用品
export default function BuyTiming() {
  const m = monthJst();
  const next = (m % 12) + 1;
  return (
    <section style={{ margin: "0 0 28px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{m}月に見直すもの</h2>
        <span className="kf-pr-label">PR</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 12, marginTop: 10 }}>
        {BUY_TIMING[m].map((x) => (
          <div key={x.name} className="kf-card" style={{ padding: 14 }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>{x.name}</h3>
            <p style={{ fontSize: 13, lineHeight: 1.7, color: "var(--kf-muted)", margin: "4px 0 10px" }}>{x.why}</p>
            <ShopLinks q={x.q} shoe={x.shoe} />
          </div>
        ))}
      </div>
      <p style={{ fontSize: 13, margin: "10px 0 0" }}>来月（{next}月）は、{BUY_TIMING[next].map((x) => x.name).join("、")}を見直す時期です。</p>
      <p style={{ fontSize: 12, color: "var(--kf-muted)", margin: "4px 0 0" }}>時期は編集部の目安です。チームの指定品は、買う前に確認してください。</p>
    </section>
  );
}
