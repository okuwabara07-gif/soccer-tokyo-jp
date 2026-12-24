import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/uranai",
  "わが子のサッカータイプ占い｜8タイプで見る得意なプレーと声かけ | サッカーセレクション",
  "ふだんの様子についての5つの質問から、お子さんが8つのサッカータイプのどれに近いかを占います。合いそうなポジション、声かけのヒント、今月のラッキー練習も。入力内容は保存しません。"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
