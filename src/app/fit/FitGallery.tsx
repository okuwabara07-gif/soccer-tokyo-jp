"use client";
import { useMemo, useState } from "react";
import { FITS, GRADES, INSTEPS, MIN_GROUP, PAINS, PublicFit, TYPES, WIDTHS } from "@/lib/fit-options";

const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

export default function FitGallery({ rows }: { rows: PublicFit[] }) {
  const [w, setW] = useState("");
  const [s, setS] = useState("");
  const list = useMemo(() => rows.filter((r) => (!w || r.width === w) && (!s || r.instep === s)), [rows, w, s]);
  const groups = useMemo(() => {
    const m = new Map<string, { name: string; n: number; just: number; pains: Record<string, number> }>();
    for (const r of list) {
      const k = r.brand + "|" + norm(r.model);
      const g = m.get(k) ?? { name: `${r.brand} ${r.model}`, n: 0, just: 0, pains: {} };
      g.n++; if (r.fit === "just") g.just++;
      for (const p of r.pains) g.pains[p] = (g.pains[p] ?? 0) + 1;
      m.set(k, g);
    }
    return [...m.values()].filter((g) => g.n >= MIN_GROUP).sort((a, b) => b.just / b.n - a.just / a.n);
  }, [list]);
  const chips = (label: string, opts: Record<string, string>, v: string, set: (x: string) => void) => (
    <div role="group" aria-label={label} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
      {[["", `${label}：すべて`], ...Object.entries(opts)].map(([k, t]) => (
        <button key={k} type="button" className="kf-chip" data-active={v === k} aria-pressed={v === k} onClick={() => set(k)} style={{ minHeight: 44, cursor: "pointer" }}>{t}</button>
      ))}
    </div>
  );
  return (
    <>
      {chips("足幅", WIDTHS, w, setW)}
      {chips("甲", INSTEPS, s, setS)}
      <h2 style={{ fontSize: 17, fontWeight: 800, margin: "18px 0 8px" }}>靴ごとの履き心地</h2>
      {groups.length ? (
        <div style={{ display: "grid", gap: 10 }}>
          {groups.map((g) => {
            const top = Object.entries(g.pains).sort((a, b) => b[1] - a[1])[0];
            return (
              <div key={g.name} style={{ background: "#fff", border: "1px solid var(--kf-border)", borderRadius: 14, padding: 14 }}>
                <div style={{ fontWeight: 700 }}>{g.name}</div>
                <div style={{ fontSize: 14, margin: "4px 0 6px" }}>{g.n}人中<b style={{ fontSize: 20, color: "var(--kf-primary)" }}> {g.just}人</b>がぴったり</div>
                <div style={{ height: 8, background: "var(--kf-border)", borderRadius: 4 }}><div style={{ width: `${(g.just / g.n) * 100}%`, height: "100%", background: "var(--kf-primary)", borderRadius: 4 }} /></div>
                {top && <div style={{ fontSize: 13, color: "var(--kf-muted)", marginTop: 6 }}>当たりやすい場所：{PAINS[top[0] as keyof typeof PAINS]}（{top[1]}人）</div>}
              </div>
            );
          })}
        </div>
      ) : <p style={{ fontSize: 14, color: "var(--kf-muted)", lineHeight: 1.8 }}>同じ靴の記録が{MIN_GROUP}件集まると、ここに「何人中何人がぴったりか」が出ます。</p>}
      <h2 style={{ fontSize: 17, fontWeight: 800, margin: "24px 0 8px" }}>みんなの記録（{list.length}件）</h2>
      {list.length ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 12 }}>
          {list.slice(0, 60).map((r) => (
            <article key={r.id} style={{ background: "#fff", border: "1px solid var(--kf-border)", borderRadius: 14, overflow: "hidden" }}>
              {(r.hasFoot || r.hasShoe) && (
                <div style={{ display: "grid", gridTemplateColumns: r.hasFoot && r.hasShoe ? "1fr 1fr" : "1fr", gap: 2 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.hasFoot && <img src={`/api/fit/photo/${r.id}/foot`} alt={`${WIDTHS[r.width]}・${INSTEPS[r.instep]}の足`} loading="lazy" style={{ width: "100%", height: 160, objectFit: "cover" }} />}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.hasShoe && <img src={`/api/fit/photo/${r.id}/shoe`} alt={`${r.brand} ${r.model}`} loading="lazy" style={{ width: "100%", height: 160, objectFit: "cover" }} />}
                </div>
              )}
              <div style={{ padding: 12, fontSize: 13, lineHeight: 1.8 }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{r.brand} {r.model}</div>
                <div>{TYPES[r.shoe_type]}・{r.size_cm.toFixed(1)}cm・<b>{FITS[r.fit]}</b></div>
                <div style={{ color: "var(--kf-muted)" }}>{GRADES[r.grade_band]}／{WIDTHS[r.width]}・{INSTEPS[r.instep]}{r.foot_cm ? `／足長${r.foot_cm.toFixed(1)}cm` : ""}</div>
                {r.pains.length > 0 && <div>当たる場所：{r.pains.map((p) => PAINS[p as keyof typeof PAINS]).join("・")}</div>}
              </div>
            </article>
          ))}
        </div>
      ) : <p style={{ fontSize: 14, color: "var(--kf-muted)", lineHeight: 1.8 }}>まだ記録がありません。最初の1件を送ってください。</p>}
    </>
  );
}
