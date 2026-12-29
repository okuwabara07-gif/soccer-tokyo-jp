import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { todayJst } from "@/lib/club-quality";

// 単発告知（PR枠）。セレクション一覧の「上」に別枠で出す。一覧の並び順には混ぜない。
// 表（pr_spots）がまだ無い・読めないときは何も出さない。
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Spot = { id: string; headline: string; clubs: { name: string; slug: string } | null };

async function loadSpots(prefecture: string | null): Promise<Spot[]> {
  const today = todayJst();
  let q = supabase
    .from("pr_spots")
    .select("id,headline,clubs!inner(name,slug,is_published)")
    .lte("starts_on", today)
    .gte("ends_on", today)
    .eq("clubs.is_published", true)
    .order("starts_on", { ascending: true })
    .limit(2);
  q = prefecture ? q.eq("prefecture", prefecture) : q.is("prefecture", null);
  const { data, error } = await q;
  if (error) return [];
  return ((data ?? []) as unknown as Spot[]).filter((s) => s.clubs?.slug);
}

export default async function PrSpots({ prefecture = null }: { prefecture?: string | null }) {
  const spots = await loadSpots(prefecture);
  if (!spots.length) return null;
  return (
    <section aria-label="PR" style={{ display: "grid", gap: 8, margin: "0 0 16px" }}>
      {spots.map((s) => (
        <Link
          key={s.id}
          href={`/clubs/${s.clubs!.slug}`}
          className="kf-card"
          style={{ display: "block", padding: "10px 14px", textDecoration: "none", color: "var(--kf-text)", fontSize: 14, lineHeight: 1.7 }}
        >
          <span className="kf-pr-label" style={{ marginRight: 8 }}>PR</span>
          <strong>{s.clubs!.name}</strong>
          <span style={{ marginLeft: 6 }}>{s.headline}</span>
        </Link>
      ))}
      <p style={{ fontSize: 11, color: "var(--kf-muted)", margin: 0 }}>「PR」はクラブからの告知掲載です。下の一覧の並び順には影響しません。</p>
    </section>
  );
}
