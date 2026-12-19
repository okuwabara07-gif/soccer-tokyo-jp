"use client";
import { useState } from "react";

export type MapItem = {
  key: string;
  brand: string; // ブランド名（文字で表示。ロゴは使わない）
  model: string;
  price: number | null; // 最安値
  rating: number | null; // 口コミ平均（件数で重みづけ）
  reviews: number; // 口コミ件数
  width: number; // 足幅の目安 0=細め 1=幅広（編集部）
  image: string | null; // API の画像URLをそのまま表示（保存・加工しない）
  url: string; // 比較ページ
};

type Axis = "A" | "B";
type Variant = 1 | 2 | 3;

const yen = (n: number) => `¥${n.toLocaleString("ja-JP")}`;
const FEW = 5; // これ未満は「口コミが少ない」

function place(items: MapItem[], axis: Axis) {
  const prices = items.map((i) => i.price).filter((p): p is number => p != null);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const px = (p: number | null) => (p == null || hi === lo ? 0.5 : (p - lo) / (hi - lo));
  return items.map((i) => {
    if (axis === "A") {
      const few = i.reviews < FEW || i.rating == null;
      const y = few ? 0.88 : 1 - Math.min(1, Math.max(0, ((i.rating ?? 3.5) - 3.5) / 1.5)) * 0.8 - 0.05;
      return { ...i, x: 0.08 + px(i.price) * 0.84, y, few };
    }
    return { ...i, x: 0.08 + i.width * 0.84, y: 0.92 - px(i.price) * 0.84, few: false };
  });
}

const LABELS: Record<Axis, [string, string, string, string, string]> = {
  A: ["安い", "高い", "口コミ評価が高い", "口コミが少ない", "横＝最安値　縦＝口コミ平均（楽天・Yahoo!の実データ）"],
  B: ["細め", "幅広", "高い", "安い", "横＝足幅（編集部の目安）　縦＝最安値（実データ）"],
};

export default function PositionMap({ items, variant, title, listTitle, listNote }: { items: MapItem[]; variant: Variant; title: string; listTitle?: string; listNote?: string }) {
  const [axis, setAxis] = useState<Axis>("A");
  const pts = place(items, axis);
  const [l, r, t, b, note] = LABELS[axis];
  const anchor = (k: string) => `v${variant}-${k}`;

  return (
    <section className="kf-card" style={{ padding: 14, marginBottom: 18 }}>
      <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 8 }}>{title}</div>
      <div style={{ display: "flex", gap: 4, background: "var(--kf-surface)", padding: 4, borderRadius: 10, marginBottom: 6 }}>
        {(["A", "B"] as const).map((a) => (
          <button key={a} onClick={() => setAxis(a)}
            style={{ flex: 1, padding: "8px", borderRadius: 8, border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer",
              background: axis === a ? "var(--kf-primary)" : "transparent", color: axis === a ? "#fff" : "var(--kf-muted)" }}>
            {a === "A" ? "価格×口コミ" : "足幅×価格"}
          </button>
        ))}
      </div>
      <p style={{ fontSize: 11, color: "var(--kf-muted)", margin: "0 0 6px" }}>{note}</p>

      <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1", background: "#fff", borderRadius: 10, border: "1px solid var(--kf-border)", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: "50%", borderTop: "1px solid #ccc" }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, left: "50%", borderLeft: "1px solid #ccc" }} />
        <span style={{ position: "absolute", left: 6, bottom: 4, fontSize: 11, color: "#777" }}>{l}</span>
        <span style={{ position: "absolute", right: 6, bottom: 4, fontSize: 11, color: "#777" }}>{r}</span>
        <span style={{ position: "absolute", left: "51%", top: 4, fontSize: 11, color: "#777" }}>{t}</span>
        <span style={{ position: "absolute", left: "51%", bottom: 20, fontSize: 11, color: "#777" }}>{b}</span>
        {pts.map((p, i) => {
          const style = { position: "absolute" as const, left: `${p.x * 100}%`, top: `${p.y * 100}%`, transform: "translate(-50%,-50%)", textDecoration: "none", color: "#1a1a1a", textAlign: "center" as const };
          if (variant === 2) {
            return (
              <a key={p.key} href={`#${anchor(p.key)}`} style={style}>
                <span style={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: 999, background: "var(--kf-primary)", color: "#fff", fontWeight: 800, fontSize: 14, opacity: p.few ? 0.45 : 1 }}>{i + 1}</span>
              </a>
            );
          }
          const href = variant === 3 ? `#${anchor(p.key)}` : p.url;
          return (
            <a key={p.key} href={href} style={{ ...style, width: 76 }}>
              <span style={{ display: "block", width: 54, height: 54, margin: "0 auto", borderRadius: 10, background: "#fff", border: p.few ? "2px dashed #bbb" : "2px solid var(--kf-primary)", overflow: "hidden" }}>
                {p.image && <img src={p.image} alt={`${p.brand} ${p.model}`} style={{ width: "100%", height: "100%", objectFit: "contain" }} />}
              </span>
              <span style={{ display: "block", fontSize: 10, fontWeight: 800, lineHeight: 1.2, marginTop: 2, background: "rgba(255,255,255,.85)" }}>{p.brand}</span>
              {p.price != null && <span style={{ display: "block", fontSize: 10, lineHeight: 1.2, background: "rgba(255,255,255,.85)" }}>{yen(p.price)}</span>}
            </a>
          );
        })}
      </div>

      {variant !== 1 && listTitle && (
        <h2 style={{ fontSize: 16, fontWeight: 800, margin: "16px 0 2px" }}>{listTitle}</h2>
      )}
      {variant !== 1 && listNote && <p style={{ fontSize: 11, color: "var(--kf-muted)", margin: 0 }}>{listNote}</p>}
      {variant !== 1 && (
        <ol style={{ listStyle: "none", padding: 0, margin: "12px 0 0", display: "grid", gap: 8 }}>
          {pts.map((p, i) => (
            <li key={p.key} id={anchor(p.key)}>
              <a href={p.url} style={{ display: "flex", gap: 10, alignItems: "center", padding: 10, border: "1px solid var(--kf-border)", borderRadius: 10, textDecoration: "none", color: "inherit", background: "var(--kf-surface)" }}>
                <span style={{ width: 24, height: 24, borderRadius: 999, display: "grid", placeItems: "center", background: "var(--kf-primary)", color: "#fff", fontWeight: 800, fontSize: 12, flexShrink: 0 }}>{i + 1}</span>
                {p.image && <img src={p.image} alt="" width={48} height={48} style={{ objectFit: "contain", background: "#fff", borderRadius: 6, flexShrink: 0 }} />}
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 13, fontWeight: 800 }}>{p.brand} {p.model}</span>
                  <span style={{ display: "block", fontSize: 11, color: "var(--kf-muted)" }}>
                    {p.rating != null && p.reviews > 0 ? `口コミ★${p.rating.toFixed(1)}（${p.reviews.toLocaleString("ja-JP")}件）` : "口コミはまだありません"}{p.reviews > 0 && p.reviews < FEW ? "・件数が少なめ" : ""}
                  </span>
                </span>
                <span style={{ textAlign: "right" }}>
                  <span style={{ display: "block", fontSize: 15, fontWeight: 900 }}>{p.price != null ? yen(p.price) : "—"}</span>
                  <span style={{ display: "block", fontSize: 11, color: "var(--kf-primary)", fontWeight: 700 }}>最安値を比べる →</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
