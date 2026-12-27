import { hostLabel, type U12Team } from "@/lib/u12";

export default function U12TeamList({ teams }: { teams: U12Team[] }) {
  return (
    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))" }}>
      {teams.map((t) => (
        <li key={t.id} className="kf-card" style={{ padding: "10px 14px" }}>
          <div style={{ fontWeight: 800, fontSize: 15, overflowWrap: "anywhere" }}>{t.name}</div>
          {t.official_url ? (
            <a href={t.official_url} target="_blank" rel="nofollow noopener noreferrer" aria-label={`${t.name}のサイトを開く`} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 13, color: "var(--kf-primary)", overflowWrap: "anywhere" }}>
              チームのサイト（{hostLabel(t.official_url)}）
            </a>
          ) : (
            <div style={{ fontSize: 13, color: "var(--kf-muted)", padding: "6px 0" }}>サイトは名簿に記載なし</div>
          )}
        </li>
      ))}
    </ul>
  );
}
