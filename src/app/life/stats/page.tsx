import Link from "next/link";
import PageShell from "@/components/PageShell";
import { pageMeta } from "@/lib/seo";
import { admin } from "@/lib/partner";

export const revalidate = 3600;
export const metadata = pageMeta("/life/stats", "みんなの結末｜サッカー人生シミュレーター集計 | サッカーセレクション", "サッカー人生シミュレーター「4.5万分の1」で、みんながどこまで進んだかの集計です。");

const ENDS: [string, string][] = [["level1", "小学校まで"], ["level2", "中学まで"], ["level3", "高校まで"], ["level4", "大学まで"], ["level5", "JFL・地域リーグなど"], ["pro", "プロ選手"]];

async function load() {
  const sb = admin();
  return Promise.all(ENDS.map(async ([k, label]) => {
    const { count, error } = await sb.from("life_plays").select("id", { count: "exact", head: true }).eq("event", "end").eq("mode", "play").eq("result", k);
    if (error) throw new Error(error.message);
    return { label, n: count ?? 0 };
  }));
}

export default async function Page() {
  const rows = await load().catch((e) => { console.error("[life/stats]", e.message); return null; });
  const total = rows?.reduce((a, r) => a + r.n, 0) ?? 0;
  const max = Math.max(1, ...(rows ?? []).map((r) => r.n));
  return (
    <PageShell title="みんなの結末" lead="サッカー人生シミュレーター「4.5万分の1」を最後まで遊んだ記録の集計です（2026年11月から）。">
      {rows && total > 0 ? (
        <section style={{ background: "#fff", border: "1px solid var(--kf-border)", borderRadius: 14, padding: 18, marginBottom: 16 }}>
          <p style={{ margin: "0 0 14px", fontSize: 15 }}>最後まで遊んだ回数 <b style={{ fontSize: 26 }}>{total.toLocaleString("ja-JP")}</b> 回</p>
          {rows.map((r) => (
            <div key={r.label} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><b>{r.label}</b><span>{r.n.toLocaleString("ja-JP")}回（{((r.n / total) * 100).toFixed(1)}%）</span></div>
              <div style={{ height: 10, background: "var(--kf-border)", borderRadius: 5, marginTop: 4 }}><div style={{ width: `${(r.n / max) * 100}%`, height: "100%", borderRadius: 5, background: "var(--kf-primary)" }} /></div>
            </div>
          ))}
          <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.8, margin: "12px 0 0" }}>ゲームの結果で、現実の割合ではありません。同じ人が何度も遊んだ分も含みます。個人を特定する情報は集めていません。</p>
        </section>
      ) : <p>集計を読み込めませんでした。時間をおいて開き直してください。</p>}
      <a href="/life/play" className="kf-btn kf-btn--primary" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 48, fontSize: 16 }}>人生シミュレーターを遊ぶ</a>
      <p style={{ textAlign: "center", marginTop: 14 }}><Link href="/fit" style={{ color: "var(--kf-primary)" }}>足と靴の図鑑を見る</Link></p>
    </PageShell>
  );
}
