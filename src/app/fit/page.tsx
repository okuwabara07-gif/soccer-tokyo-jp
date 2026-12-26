import Link from "next/link";
import type { Metadata } from "next";
import PageShell from "@/components/PageShell";
import { pageMeta } from "@/lib/seo";
import { approvedFits } from "@/lib/fit";
import FitGallery from "./FitGallery";

export const revalidate = 300;
const MIN_INDEX = 20; // 記録が少ないうちは検索に載せない（中身の薄いページを増やさない）

export async function generateMetadata(): Promise<Metadata> {
  const n = await approvedFits().then((r) => r.length).catch(() => 0);
  return pageMeta("/fit", "足と靴の図鑑｜足型別スパイクの履き心地 | サッカーセレクション", "幅広・甲高など足型の近い子が、どのスパイクをどう感じたか。保護者が任意で送った記録をまとめています。", { noindex: n < MIN_INDEX });
}

export default async function FitPage() {
  const rows = await approvedFits().catch((e) => { console.error("[fit]", e.message); return null; });
  return (
    <PageShell title="足と靴の図鑑" lead="足型の近い子が、どの靴をどう感じたか。保護者が任意で送った記録です。買う前の参考にしてください。">
      <Link href="/fit/post" className="kf-btn kf-btn--primary" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 48, fontSize: 16, marginBottom: 18 }}>足と靴を記録する</Link>
      {rows ? <FitGallery rows={rows} /> : <p>記録を読み込めませんでした。時間をおいて開き直してください。</p>}
      <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.8, marginTop: 18 }}>感じ方には個人差があります。購入前に必ず試し履きをしてください。写真の転載はご遠慮ください。</p>
    </PageShell>
  );
}
