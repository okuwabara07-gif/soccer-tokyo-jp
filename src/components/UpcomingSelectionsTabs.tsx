"use client";
import { useState } from "react";
import Link from "next/link";

export type UpcomingSel = {
  event_date: string;
  apply_deadline: string | null;
  venue: string | null;
  selection_type: string | null;
  club_name: string;
  club_slug: string | null;
  prefecture: string;
};

// 表示する都県の並び（データがある都県だけタブにする）
const PREF_ORDER = ["東京都", "神奈川県", "埼玉県", "千葉県", "茨城県", "栃木県", "群馬県", "山梨県", "大阪府", "兵庫県", "京都府", "滋賀県", "奈良県", "和歌山県"];
const short = (p: string) => p.replace(/[都府県]$/, "");
const md = (d: string) => d.split("-").slice(1).join("/");

export default function UpcomingSelectionsTabs({ items, today, perTab = 6 }: { items: UpcomingSel[]; today: string; perTab?: number }) {
  const [pref, setPref] = useState<string>("all");
  const counts = items.reduce<Record<string, number>>((a, s) => ((a[s.prefecture] = (a[s.prefecture] || 0) + 1), a), {});
  const prefs = PREF_ORDER.filter((p) => counts[p]);
  const shown = (pref === "all" ? items : items.filter((s) => s.prefecture === pref)).slice(0, perTab);

  return (
    <>
      <div role="tablist" aria-label="都県で絞り込む" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "2px 2px 12px", margin: "0 -2px", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}>
        {[{ key: "all", label: "すべて", n: items.length }, ...prefs.map((p) => ({ key: p, label: short(p), n: counts[p] }))].map((t) => {
          const on = pref === t.key;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={on}
              onClick={() => setPref(t.key)}
              style={{
                flexShrink: 0,
                padding: "8px 14px",
                borderRadius: 999,
                border: on ? "1px solid var(--kf-primary)" : "1px solid var(--kf-border)",
                background: on ? "var(--kf-primary)" : "var(--kf-surface)",
                color: on ? "#fff" : "var(--kf-text)",
                fontWeight: 800,
                fontSize: 14,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {t.label}
              <span style={{ marginLeft: 4, fontSize: 12, opacity: 0.8 }}>{t.n}</span>
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 12 }}>
        {shown.map((s, idx) => {
          const closed = !!s.apply_deadline && s.apply_deadline < today;
          return (
            <Link key={`${s.club_slug}-${s.event_date}-${idx}`} href={s.club_slug ? `/clubs/${s.club_slug}` : "/selection"} className="kf-card" style={{ padding: 16, textDecoration: "none", color: "var(--kf-text)", display: "block" }}>
              <div style={{ fontSize: 11, color: "var(--kf-muted)", fontWeight: 700, marginBottom: 4 }}>{short(s.prefecture)}</div>
              <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 8, lineHeight: 1.3 }}>{s.club_name}</div>
              <div style={{ fontSize: 11, color: "var(--kf-muted)", marginBottom: 8 }}>{s.selection_type}{s.venue ? `／${s.venue}` : ""}</div>
              <div style={{ fontSize: 12, color: "var(--kf-primary)", fontWeight: 700 }}>
                開催 {md(s.event_date)}
                {s.apply_deadline && (closed ? <span style={{ color: "var(--kf-muted)" }}>（申込締切済み）</span> : `（締切 ${md(s.apply_deadline)}）`)}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
