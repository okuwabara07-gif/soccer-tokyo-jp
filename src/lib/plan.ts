// 会員プラン。新しく申し込めるのは月額1種類だけ。金額はここだけを直す。
export const MEMBER_PRICE = 300;
export const MEMBER_PRICE_LABEL = "月300円";

const PLANS = ["standard", "premium", "papa_mama"] as const;
export type MemberPlan = (typeof PLANS)[number];

// 申込時に付けた metadata.plan を優先し、無い古い決済だけ旧価格の金額から判定する
export function planOf(metadataPlan: string | null | undefined, amount: number): MemberPlan {
  const p = PLANS.find((x) => x === metadataPlan);
  if (p) return p;
  if (amount >= 4500) return "papa_mama";
  if (amount >= 1500) return "premium";
  return "standard";
}

// 旧・6か月一括プランは購入から180日で終わる
const PAPA_MAMA_DAYS = 180;
export function isExpired(plan: string | null, createdAt: string | null, now = Date.now()) {
  if (plan !== "papa_mama" || !createdAt) return false;
  return now - new Date(createdAt).getTime() > PAPA_MAMA_DAYS * 86400000;
}
