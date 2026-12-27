"use client";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import RemindButton from "@/components/RemindButton";
import { formatPeriod } from "@/lib/selection-period";
import { GRADE_BAND_LABEL, type GradeBand } from "@/lib/grade-band";

type Selection = {
  id: string; slug: string; club_name: string; prefecture: string; city: string;
  selection_type: string; event_date: string; event_date_end: string; apply_deadline: string; venue: string;
  apply_url: string | null; source_url?: string | null; title: string; is_jleague: boolean;
  target_grade?: string; band?: GradeBand;
};

const BANDS: { key: "all" | GradeBand; label: string }[] = [
  { key: "all", label: "全学年" },
  { key: "u15", label: "中学生（ジュニアユース）" },
  { key: "u12", label: "小学生（U-12以下）" },
];

const PREFS = ["すべて", "東京都", "神奈川県", "埼玉県", "千葉県",
  "茨城県", "栃木県", "群馬県", "山梨県",
  "大阪府", "兵庫県", "京都府", "滋賀県", "奈良県", "和歌山県"];


function fmt(d: string) {
  if (!d) return "";
  const [, m, day] = d.split("-");
  return `${m}/${day}`;
}

export default function SelectionClient({ selections }: { selections: Selection[] }) {
  const [pref, setPref] = useState("すべて");
  const [jleagueOnly, setJleagueOnly] = useState(false);
  const [band, setBand] = useState<"all" | GradeBand>("all");

  // /selection?pref=東京都 で県を選んだ状態で開く（サッカー人生シミュレーターの結末画面からの導線）
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("pref");
    if (q && PREFS.includes(q)) setPref(q);
    // /selection?grade=u12 で小学生向けだけを開く（SNS・記事からの導線）
    const g = new URLSearchParams(window.location.search).get("grade");
    if (g === "u12" || g === "u15") setBand(g);
  }, []);

  const filtered = useMemo(() =>
    selections
      .filter(s => pref === "すべて" || s.prefecture === pref)
      .filter(s => !jleagueOnly || s.is_jleague)
      .filter(s => band === "all" || (s.band ?? "u15") === band),
    [selections, pref, jleagueOnly, band]
  );

  const visible = filtered;

  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        {PREFS.map((p) => (
          <button key={p} onClick={() => setPref(p)}
            style={{ padding: "7px 14px", borderRadius: 999, border: "1px solid var(--kf-border)", cursor: "pointer", fontSize: 13, fontWeight: 600,
              background: pref === p ? "var(--kf-primary)" : "var(--kf-surface)", color: pref === p ? "#fff" : "var(--kf-text)" }}>
            {p === "すべて" ? "全エリア" : p.replace(/[都県]/, "")}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        {BANDS.map((b) => (
          <button key={b.key} onClick={() => setBand(b.key)}
            style={{ padding: "7px 14px", borderRadius: 999, border: "1px solid var(--kf-border)", cursor: "pointer", fontSize: 13, fontWeight: 600,
              background: band === b.key ? "var(--kf-primary)" : "var(--kf-surface)", color: band === b.key ? "#fff" : "var(--kf-text)" }}>
            {b.label}
          </button>
        ))}
      </div>
      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, marginBottom: 18, cursor: "pointer" }}>
        <input type="checkbox" checked={jleagueOnly} onChange={(e) => setJleagueOnly(e.target.checked)} />
        Jリーグ下部組織のみ表示
      </label>

      {filtered.length === 0 ? (
        <div className="kf-empty"><div className="kf-empty__title">該当する情報がありません</div><div className="kf-empty__hint">条件を変えてお試しください。</div></div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {visible.map((s) => (
            <div key={s.id} className="kf-card" style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
                <div style={{ fontWeight: 800, fontSize: 15 }}>
                  {s.club_name}
                </div>
                {s.apply_deadline
                  ? <span className="kf-badge kf-badge--deadline">〜{fmt(s.apply_deadline)}締切</span>
                  : !s.event_date && <span className="kf-badge">随時受付</span>}
              </div>
              <div style={{ fontSize: 13, color: "var(--kf-muted)", marginTop: 8, lineHeight: 1.8 }}>
                {s.title && <div style={{ color: "var(--kf-text)", fontWeight: 600 }}>{s.title}</div>}
                {s.target_grade && (
                  <div>
                    対象: {s.target_grade}
                    {s.band === "u12" && <span className="kf-badge" style={{ marginLeft: 6 }}>{GRADE_BAND_LABEL.u12}</span>}
                  </div>
                )}
                開催: {formatPeriod(s.event_date, s.event_date_end)}／種別: {s.selection_type}／{s.prefecture} {s.city}
              </div>
              <div style={{ marginTop: 10 }}>
                {s.apply_url
                  ? <a href={s.apply_url} target="_blank" rel="noopener noreferrer" className="kf-btn kf-btn--primary" style={{ padding: "8px 16px", fontSize: 13 }}>公式サイトで確認</a>
                  : s.source_url
                    ? <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="kf-btn kf-btn--primary" style={{ padding: "8px 16px", fontSize: 13 }}>公式の告知を確認</a>
                    : <Link href={`/clubs/${s.slug}`} className="kf-btn kf-btn--ghost" style={{ padding: "8px 16px", fontSize: 13 }}>チーム詳細を見る</Link>}
                {(s.apply_url || s.source_url) && (
                  <Link href={`/clubs/${s.slug}`} style={{ marginLeft: 12, fontSize: 13, color: "var(--kf-primary)" }}>チーム詳細</Link>
                )}
                {(s.apply_deadline || s.event_date) && <div style={{ marginTop: 10 }}><RemindButton slug={s.slug} /></div>}
              </div>
            </div>
          ))}

          <div className="kf-card" style={{ padding: 20, textAlign: "center", background: "var(--kf-primary-soft)", border: "none" }}>
            <div style={{ fontWeight: 800, fontSize: 16 }}>締切を見逃さないために</div>
            <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "8px 0 14px" }}>会員（月300円）になると、選んだクラブの新しい募集と締切がLINEに届きます。</p>
            <Link href="/member" className="kf-btn kf-btn--pay" style={{ padding: "10px 22px" }}>会員の案内を見る</Link>
          </div>
        </div>
      )}
    </>
  );
}
