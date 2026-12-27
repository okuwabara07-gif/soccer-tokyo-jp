import Link from "next/link";
import { NEXT_STEPS, type NextKey } from "@/lib/next-steps";

export default function NextSteps({ from }: { from: NextKey }) {
  return (
    <nav aria-label="次に進む" style={{ marginTop: 36 }}>
      <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 10px", color: "var(--kf-text)" }}>次に進む</h2>
      <div style={{ display: "grid", gap: 8 }}>
        {NEXT_STEPS[from].map((s, i) => (
          <Link key={s.href} href={s.href} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", gap: 10, minHeight: 56, padding: "10px 16px", borderRadius: 12, textDecoration: "none", border: "1px solid var(--kf-primary)", background: i === 0 ? "var(--kf-primary)" : "var(--kf-surface)", color: i === 0 ? "#fff" : "var(--kf-text)" }}>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 15, fontWeight: 800, lineHeight: 1.5 }}>{s.label}</span>
              <span style={{ display: "block", fontSize: 13, lineHeight: 1.5 }}>{s.note}</span>
            </span>
            <span aria-hidden="true">›</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
