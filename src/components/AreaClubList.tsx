import Link from "next/link";
import { type AreaClub, checkedMonth, leagueLabel, yen } from "@/lib/area";

const TYPE_LABEL: Record<string, string> = { club: "街クラブ", j_academy: "Jクラブ下部", school: "学校" };

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div style={{ display: "flex", gap: 8, fontSize: 13, lineHeight: 1.6 }}>
      <span style={{ flex: "0 0 4.5em", color: "var(--kf-muted)" }}>{label}</span>
      <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", color: value ? "var(--kf-text)" : "var(--kf-muted)" }}>
        {value ?? "未確認"}
      </span>
    </div>
  );
}

/** 地域ページのクラブ一覧（スマホで読みやすいカード型）。項目は公式サイトで確認できたものだけ表示し、無いものは「未確認」 */
export default function AreaClubList({ clubs }: { clubs: AreaClub[] }) {
  return (
    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
      {clubs.map((c) => {
        const checked = checkedMonth(c);
        return (
          <li key={c.id} className="kf-card" style={{ padding: "12px 14px" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
              {c.indexable ? (
                <Link href={`/clubs/${c.slug}`} style={{ fontWeight: 800, fontSize: 15, color: "var(--kf-primary)", textDecoration: "none" }}>
                  {c.name}
                </Link>
              ) : (
                <span style={{ fontWeight: 800, fontSize: 15, color: "var(--kf-text)" }}>{c.name}</span>
              )}
              <span style={{ fontSize: 11, color: "var(--kf-muted)" }}>{TYPE_LABEL[c.club_type] ?? ""}</span>
              {c.registered && (
                <span title="クラブの責任者が情報を登録し、運営が確認したチームです" style={{ fontSize: 11, fontWeight: 700, color: "var(--kf-primary)", border: "1px solid var(--kf-primary)", borderRadius: 999, padding: "0 7px" }}>
                  ✓ 公式登録
                </span>
              )}
              {c.activeSelections > 0 && (
                <span style={{ fontSize: 11, fontWeight: 700, color: "#fff", background: "var(--kf-primary)", borderRadius: 999, padding: "1px 8px" }}>
                  募集中
                </span>
              )}
            </div>
            <Row label="所属" value={leagueLabel(c) ? `${leagueLabel(c)}${c.league_season ? `（${c.league_season}年度）` : ""}` : c.strength_label} />
            <Row label="練習場所" value={c.practice_ground} />
            <Row label="練習日" value={c.practice_days} />
            <Row label="月会費" value={c.monthly_fee ? yen(c.monthly_fee) : null} />
            {c.nearest_station && <Row label="最寄り駅" value={c.nearest_station} />}
            {checked && <div style={{ fontSize: 11, color: "var(--kf-muted)", marginTop: 4 }}>情報確認：{checked}</div>}
          </li>
        );
      })}
    </ul>
  );
}
