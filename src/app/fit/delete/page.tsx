import PageShell from "@/components/PageShell";
import { pageMeta } from "@/lib/seo";
import DeleteForm from "./DeleteForm";
export const metadata = pageMeta("/fit/delete", "足と靴の記録を削除する | サッカーセレクション", "送った記録と写真を削除します。", { noindex: true });
export default function Page() { return <PageShell title="記録を削除する" lead="送った内容と写真を完全に消します。元には戻せません。"><DeleteForm /></PageShell>; }
