import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import { scoutReady } from "@/lib/scout";
import { PREFS } from "@/lib/partner";
import { pageMeta } from "@/lib/seo";
import MyScout from "./MyScout";
import "../scout.css";

export const dynamic = "force-dynamic";
export const metadata = pageMeta("/scout/my", "動画スカウト 保護者ページ | サッカーセレクション", "選手の登録、動画、応募、招待の確認", { noindex: true });

export default async function Page(props: { searchParams: Promise<{ r?: string }> }) {
  if (!scoutReady()) notFound();
  const { r } = await props.searchParams;
  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh" }}>
      <Header /><main className="sc"><div className="sc-in" style={{ paddingTop: 24 }}><MyScout want={r ?? ""} prefs={PREFS} /></div></main><SiteFooter /><BottomNav />
    </div>
  );
}
