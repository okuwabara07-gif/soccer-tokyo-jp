import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/member",
  "会員のご案内（月300円） | サッカーセレクション",
  "気になるクラブのセレクション締切をLINEでお知らせ。リール作り放題やAI診断も使える会員のご案内です。月額300円、いつでも解約できます。"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
