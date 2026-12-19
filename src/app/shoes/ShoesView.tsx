"use client";
import { useState } from "react";
import PositionMap, { type MapItem } from "@/components/PositionMap";

export default function ShoesView({ groups, fetchedAt }: { groups: Record<string, MapItem[]>; fetchedAt: string }) {
  const ages = Object.keys(groups);
  const [age, setAge] = useState(ages[1] ?? ages[0]);
  const items = groups[age] ?? [];
  const when = new Date(fetchedAt).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {ages.map((a) => (
          <button key={a} onClick={() => setAge(a)}
            style={{ flex: 1, padding: "8px", borderRadius: 999, border: "1px solid var(--kf-border)", cursor: "pointer", fontWeight: 700, fontSize: 13,
              background: age === a ? "var(--kf-primary)" : "var(--kf-surface)", color: age === a ? "#fff" : "var(--kf-text)" }}>
            {a}
          </button>
        ))}
      </div>
      {items.length ? (
        <PositionMap key={age} items={items} variant={3} title={`${age}のポジショニングマップ`}
          listTitle="口コミランキング"
          listNote={`楽天市場・Yahoo!ショッピングの口コミ平均と件数で順位をつけています（件数が少ない商品は控えめに評価）。${when}時点。`} />
      ) : (
        <p className="kf-card" style={{ padding: 16, fontSize: 13 }}>価格を取得できませんでした。少し時間をおいて開き直してください。</p>
      )}
    </>
  );
}
