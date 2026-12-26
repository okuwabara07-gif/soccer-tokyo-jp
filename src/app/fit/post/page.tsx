import PageShell from "@/components/PageShell";
import { pageMeta } from "@/lib/seo";
import PostForm from "./PostForm";

export const metadata = pageMeta("/fit/post", "足と靴を記録する | サッカーセレクション", "お子さんの足型と、いま履いている靴の感想を任意で記録できます。", { noindex: true });

export default async function Page(props: { searchParams: Promise<{ from?: string; band?: string }> }) {
  const sp = await props.searchParams;
  return (
    <PageShell title="足と靴を記録する" lead="保護者の方へ。足型と靴の感想が集まるほど、足型の近い子が合わない靴を避けやすくなります。1分ほどで、写真は無くても送れます。">
      <PostForm source={sp.from === "life" || sp.from === "camera" ? sp.from : "direct"} band={sp.band ?? ""} />
    </PageShell>
  );
}
