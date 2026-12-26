import type { Metadata } from "next";
import ReviewList from "./ReviewList";
export const metadata: Metadata = { title: "足と靴の記録の確認", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function Page() {
  return <main style={{ maxWidth: 720, margin: "0 auto", padding: 16 }}><h1 style={{ fontSize: 20, fontWeight: 800 }}>足と靴の記録の確認</h1><p style={{ fontSize: 14, lineHeight: 1.8 }}>顔・名前・チーム名・家の様子が写っていないかを見てください。</p><ReviewList /></main>;
}
