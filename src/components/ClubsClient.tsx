"use client";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";

export type ListClub = {
  slug: string;
  name: string;
  name_kana?: string | null;
  club_type: string;
  prefecture: string;
  city?: string | null;
  nearest_station?: string | null;
  monthly_fee?: number | null;
  practice_days?: string | null;
  strength_label?: string | null;
  league?: string | null; // 表示用（ブロックつき）
  league_name?: string | null; // 絞り込み用
  league_season?: number | null;
  active?: boolean; // いま募集中
  checked?: string | null; // 情報更新の年月
  linkable?: boolean; // 個別ページがあるか（false なら名前だけ表示。未指定は true 扱い）
  registered?: boolean; // 公式登録チーム（並び順には使わない）
};

const PREFS = [
  { key: "東京都", label: "東京" },
  { key: "神奈川県", label: "神奈川" },
  { key: "埼玉県", label: "埼玉" },
  { key: "千葉県", label: "千葉" },
  { key: "茨城県", label: "茨城" },
  { key: "栃木県", label: "栃木" },
  { key: "群馬県", label: "群馬" },
  { key: "山梨県", label: "山梨" },
  { key: "大阪府", label: "大阪" },
  { key: "兵庫県", label: "兵庫" },
  { key: "京都府", label: "京都" },
  { key: "滋賀県", label: "滋賀" },
  { key: "奈良県", label: "奈良" },
  { key: "和歌山県", label: "和歌山" },
  { key: "愛知県", label: "愛知" },
  { key: "福岡県", label: "福岡" },
  { key: "北海道", label: "北海道" },
  { key: "青森県", label: "青森" },
  { key: "岩手県", label: "岩手" },
  { key: "宮城県", label: "宮城" },
  { key: "秋田県", label: "秋田" },
  { key: "山形県", label: "山形" },
  { key: "福島県", label: "福島" },
  { key: "新潟県", label: "新潟" },
  { key: "富山県", label: "富山" },
  { key: "石川県", label: "石川" },
  { key: "福井県", label: "福井" },
  { key: "長野県", label: "長野" },
  { key: "岐阜県", label: "岐阜" },
  { key: "静岡県", label: "静岡" },
  { key: "三重県", label: "三重" },
  { key: "鳥取県", label: "鳥取" },
  { key: "島根県", label: "島根" },
  { key: "岡山県", label: "岡山" },
  { key: "広島県", label: "広島" },
  { key: "山口県", label: "山口" },
  { key: "徳島県", label: "徳島" },
  { key: "香川県", label: "香川" },
  { key: "愛媛県", label: "愛媛" },
  { key: "高知県", label: "高知" },
  { key: "佐賀県", label: "佐賀" },
  { key: "長崎県", label: "長崎" },
  { key: "熊本県", label: "熊本" },
  { key: "大分県", label: "大分" },
  { key: "宮崎県", label: "宮崎" },
  { key: "鹿児島県", label: "鹿児島" },
  { key: "沖縄県", label: "沖縄" },
];

const CLUB_TYPES = [
  { key: "club", label: "街クラブ" },
  { key: "j_academy", label: "Jクラブ下部" },
  { key: "school", label: "学校" },
];

// レベルの並び（上から）。データにある値だけを選択肢に出す
const STRENGTH_ORDER = [
  "全国トップクラス",
  "関東トップクラス",
  "関西トップクラス",
  "県内トップクラス",
  "府県トップクラス",
  "県内上位",
  "府県上位",
  "県内中位",
  "府県中位",
  "地域リーグ",
];

const DAYS_OPTIONS = [
  { key: 0, label: "指定なし" },
  { key: 3, label: "週3日以下" },
  { key: 4, label: "週4日" },
  { key: 5, label: "週5日以上" },
];

const selectStyle = { width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--kf-border)", fontSize: 13, marginBottom: 14, background: "var(--kf-surface)", color: "var(--kf-text)" } as const;
const labelStyle = { fontSize: 12, fontWeight: 700, color: "var(--kf-muted)", marginBottom: 6 } as const;

function normalize(s: string) {
  if (!s) return "";
  return s.toLowerCase().normalize("NFKC").replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

function initial(name: string) {
  return (name || "?").trim().charAt(0);
}

/** 練習日の文から曜日の数を数える（「月・火・木」→3、「水〜金」→3）。分からなければ null */
export function practiceDayCount(text?: string | null): number | null {
  if (!text) return null;
  const order = "月火水木金土日";
  const days = new Set<string>();
  const raw = text.normalize("NFKC");
  // 「週3日」「週4回」と書いてあればそれを使う
  const weekly = raw.match(/週\s*([1-7])\s*[日回]/);
  if (weekly) return Number(weekly[1]);
  // 曜日ではない「日」を含む語を除く
  const t = raw.replace(/平日|祝日|休日|毎日|曜日|日程|試合日|日中|当日|前日|翌日/g, "");
  // 「水〜金」「火-木」のような範囲
  for (const m of t.matchAll(/([月火水木金土日])\s*[〜~\-－ー]\s*([月火水木金土日])/g)) {
    const a = order.indexOf(m[1]);
    const b = order.indexOf(m[2]);
    if (a >= 0 && b >= a) for (let i = a; i <= b; i++) days.add(order[i]);
  }
  for (const ch of t) if (order.includes(ch)) days.add(ch);
  if (t.includes("週末")) {
    days.add("土");
    days.add("日");
  }
  // 「祝」は数えない。「休み」「OFF」とセットで書かれた曜日は除く
  for (const m of t.matchAll(/([月火水木金土日・、]+)\s*(?:は)?\s*(?:休み|OFF|オフ|休)/gi)) {
    for (const ch of m[1]) days.delete(ch);
  }
  return days.size > 0 ? days.size : null;
}

function feeLabel(c: ListClub) {
  if (c.monthly_fee === 0) return "月会費 無料";
  if (c.monthly_fee && c.monthly_fee > 0) return `月会費 ${c.monthly_fee.toLocaleString()}円`;
  return "月会費 未確認";
}

function typeLabel(type: string): string {
  return CLUB_TYPES.find((x) => x.key === type)?.label ?? type;
}

export default function ClubsClient({ clubs }: { clubs: ListClub[] }) {
  const [pref, setPref] = useState("");
  const [clubType, setClubType] = useState("");
  const [strength, setStrength] = useState("");
  const [league, setLeague] = useState("");
  const [q, setQ] = useState("");
  const [feeMax, setFeeMax] = useState(30000);
  const [feeKnownOnly, setFeeKnownOnly] = useState(false);
  const [days, setDays] = useState(0);
  const [activeOnly, setActiveOnly] = useState(false);
  const [limit, setLimit] = useState(60);
  const [favs, setFavs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("favClubs") || "[]");
      // 保存済みのお気に入りは表示後に読み込む（サーバー描画と食い違わないように）
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(saved)) setFavs(saved);
    } catch {
      /* 保存が使えない環境では何もしない */
    }
  }, []);

  const toggleFav = (slug: string) => {
    const next = favs.includes(slug) ? favs.filter((x) => x !== slug) : [...favs, slug];
    setFavs(next);
    try {
      localStorage.setItem("favClubs", JSON.stringify(next));
    } catch {
      /* noop */
    }
  };

  const prefClubs = useMemo(() => (pref ? clubs.filter((c) => c.prefecture === pref) : clubs), [clubs, pref]);

  const strengthOptions = useMemo(() => {
    const have = new Set(prefClubs.map((c) => c.strength_label).filter(Boolean) as string[]);
    return [...STRENGTH_ORDER.filter((s) => have.has(s)), ...[...have].filter((s) => !STRENGTH_ORDER.includes(s))];
  }, [prefClubs]);

  const leagueOptions = useMemo(() => {
    const count = new Map<string, number>();
    for (const c of prefClubs) if (c.league_name) count.set(c.league_name, (count.get(c.league_name) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => a[0].localeCompare(b[0], "ja"));
  }, [prefClubs]);

  const nq = normalize(q);

  const filtered = useMemo(
    () =>
      prefClubs.filter((c) => {
        if (clubType && c.club_type !== clubType) return false;
        if (strength && c.strength_label !== strength) return false;
        if (league && c.league_name !== league) return false;
        if (activeOnly && !c.active) return false;
        if (nq && ![c.name, c.name_kana, c.city, c.nearest_station].some((v) => v && normalize(v).includes(nq))) return false;
        if (feeKnownOnly && !(c.monthly_fee && c.monthly_fee > 0)) return false;
        if (feeMax < 30000 && c.monthly_fee && c.monthly_fee > feeMax) return false;
        if (days) {
          const n = practiceDayCount(c.practice_days);
          if (n == null) return false;
          if (days === 3 && n > 3) return false;
          if (days === 4 && n !== 4) return false;
          if (days === 5 && n < 5) return false;
        }
        return true;
      }),
    [prefClubs, clubType, strength, league, activeOnly, nq, feeKnownOnly, feeMax, days]
  );

  const reset = () => {
    setClubType("");
    setStrength("");
    setLeague("");
    setQ("");
    setFeeMax(30000);
    setFeeKnownOnly(false);
    setDays(0);
    setActiveOnly(false);
    setLimit(60);
  };

  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {[{ key: "", label: "すべて" }, ...PREFS].map((p) => (
          <button
            key={p.key || "all"}
            onClick={() => {
              setPref(p.key);
              setStrength("");
              setLeague("");
              setLimit(60);
            }}
            style={{
              padding: "8px 14px",
              borderRadius: 999,
              border: "1px solid var(--kf-border)",
              cursor: "pointer",
              background: pref === p.key ? "var(--kf-primary)" : "var(--kf-surface)",
              color: pref === p.key ? "#fff" : "var(--kf-text)",
              fontWeight: 700,
              fontSize: 12,
              whiteSpace: "nowrap",
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="kf-clubs-layout">
        <aside className="kf-card kf-clubs-filter" style={{ padding: 16 }}>
          <div style={{ fontWeight: 800, marginBottom: 12 }}>条件で絞り込む</div>

          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="クラブ名・市区町村・駅で検索" style={{ ...selectStyle, padding: "10px 12px" }} />

          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, marginBottom: 14, cursor: "pointer" }}>
            <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />
            いまセレクション・練習会を募集中
          </label>

          <div style={labelStyle}>レベル</div>
          <select value={strength} onChange={(e) => setStrength(e.target.value)} style={selectStyle}>
            <option value="">すべて</option>
            {strengthOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <div style={labelStyle}>所属リーグ{pref ? "" : "（都府県を選ぶと絞りやすくなります）"}</div>
          <select value={league} onChange={(e) => setLeague(e.target.value)} style={selectStyle}>
            <option value="">すべて</option>
            {leagueOptions.map(([l, n]) => (
              <option key={l} value={l}>{l}（{n}）</option>
            ))}
          </select>

          <div style={labelStyle}>クラブの種類</div>
          <select value={clubType} onChange={(e) => setClubType(e.target.value)} style={selectStyle}>
            <option value="">すべて</option>
            {CLUB_TYPES.map((t) => (
              <option key={t.key} value={t.key}>{t.label}</option>
            ))}
          </select>

          <div style={labelStyle}>月会費の上限</div>
          <input type="range" min={5000} max={30000} step={1000} value={feeMax} onChange={(e) => setFeeMax(Number(e.target.value))} style={{ width: "100%" }} aria-label="月会費の上限" />
          <div style={{ fontSize: 12, color: "var(--kf-muted)", marginBottom: 6 }}>{feeMax >= 30000 ? "指定なし" : `〜${feeMax.toLocaleString()}円`}</div>
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, marginBottom: 14, cursor: "pointer" }}>
            <input type="checkbox" checked={feeKnownOnly} onChange={(e) => setFeeKnownOnly(e.target.checked)} />
            月会費が分かるクラブだけ
          </label>

          <div style={labelStyle}>練習日数</div>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} style={selectStyle}>
            {DAYS_OPTIONS.map((d) => (
              <option key={d.key} value={d.key}>{d.label}</option>
            ))}
          </select>

          <button
            onClick={reset}
            style={{ width: "100%", background: "none", border: "1px solid var(--kf-border)", color: "var(--kf-primary)", fontSize: 12, cursor: "pointer", fontWeight: 700, borderRadius: 6, padding: 8 }}
          >
            ↻ リセット
          </button>
        </aside>

        <section style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, color: "var(--kf-muted)", marginBottom: 12 }}>{filtered.length}件のクラブ</div>

          {filtered.length === 0 ? (
            <div className="kf-empty">
              <div className="kf-empty__title">該当するクラブがありません</div>
              <div className="kf-empty__hint">条件を変えてお試しください。</div>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {filtered.slice(0, limit).map((c) => (
                <div key={c.slug} className="kf-card" style={{ padding: 14, display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div
                    style={{ width: 48, height: 48, borderRadius: 12, background: "var(--kf-primary-soft)", color: "var(--kf-primary)", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 20, flexShrink: 0 }}
                  >
                    {initial(c.name)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
                      <div style={{ minWidth: 0 }}>
                        {c.linkable === false ? (
                          <span style={{ fontWeight: 800, fontSize: 15, color: "var(--kf-text)" }}>{c.name}</span>
                        ) : (
                          <Link href={`/clubs/${c.slug}`} style={{ fontWeight: 800, fontSize: 15, textDecoration: "none", color: "var(--kf-text)" }}>
                            {c.name}
                          </Link>
                        )}
                        {c.active && (
                          <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 700, color: "#fff", background: "var(--kf-primary)", borderRadius: 999, padding: "1px 8px", whiteSpace: "nowrap" }}>募集中</span>
                        )}
                        {c.registered && (
                          <span title="クラブの責任者が情報を登録し、運営が確認したチームです" style={{ marginLeft: 6, fontSize: 11, fontWeight: 700, color: "var(--kf-primary)", border: "1px solid var(--kf-primary)", borderRadius: 999, padding: "0 7px", whiteSpace: "nowrap" }}>✓ 公式登録</span>
                        )}
                      </div>
                      <button
                        onClick={() => toggleFav(c.slug)}
                        aria-label={favs.includes(c.slug) ? "お気に入りから外す" : "お気に入りに追加"}
                        style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: favs.includes(c.slug) ? "#E0245E" : "var(--kf-border)" }}
                      >
                        {favs.includes(c.slug) ? "♥" : "♡"}
                      </button>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--kf-muted)", marginTop: 2 }}>
                      {typeLabel(c.club_type)}／{c.city || c.prefecture}
                    </div>
                    {(c.league || c.strength_label) && (
                      <div style={{ fontSize: 12, color: "var(--kf-primary)", fontWeight: 600, marginTop: 2 }}>
                        {c.league ? `${c.league}${c.league_season ? `（${c.league_season}年度）` : ""}` : ""}
                        {c.league && c.strength_label ? "・" : ""}
                        {c.strength_label}
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 12, marginTop: 6, fontSize: 12, color: "var(--kf-text)", flexWrap: "wrap" }}>
                      <span>{feeLabel(c)}</span>
                      {c.practice_days && <span style={{ overflowWrap: "anywhere" }}>練習: {c.practice_days}</span>}
                    </div>
                    {c.checked && <div style={{ fontSize: 11, color: "var(--kf-muted)", marginTop: 4 }}>情報確認：{c.checked}</div>}
                  </div>
                </div>
              ))}
              {filtered.length > limit && (
                <button
                  onClick={() => setLimit(limit + 60)}
                  className="kf-btn"
                  style={{ justifySelf: "center", padding: "10px 20px", fontSize: 13, border: "1px solid var(--kf-border)", borderRadius: 999, background: "var(--kf-surface)", color: "var(--kf-primary)", fontWeight: 700, cursor: "pointer" }}
                >
                  さらに表示（残り{filtered.length - limit}件）
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
