import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getMembership } from "@/lib/membership";
import { getUsage, saveUsage, todayJst } from "@/lib/reel";

// AI診断の1日の上限（日本時間で毎日戻る）。種類を合わせた合計で数える。
export const AI_DAILY = { member: 30, user: 5, guest: 3 };

// 回数を1つ使う。使えないときだけ返答を返すので、呼び出し側はそれをそのまま返す。
// 記録は reel_usage を使う（キーに ai: / ip: を付けて、リールの回数とは分ける）。
export async function spendAi(req: NextRequest, opt: { membersOnly?: boolean; scope?: string; max?: number } = {}) {
  const sess = await getSession();
  const member = sess ? (await getMembership(sess.uid)).active : false;
  if (opt.membersOnly && !member) {
    return NextResponse.json({ error: sess ? "会員になると使えます。" : "LINEログインが必要です。", code: sess ? "member" : "login" }, { status: sess ? 402 : 401 });
  }
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const who = sess ? sess.uid : createHash("sha256").update(`${process.env.SESSION_SECRET || ""}:${ip}`).digest("hex").slice(0, 32);
  const key = `${sess ? "ai" : "ip"}:${opt.scope ? `${opt.scope}:` : ""}${who}`;
  const max = opt.max ?? (member ? AI_DAILY.member : sess ? AI_DAILY.user : AI_DAILY.guest);
  const today = todayJst();
  const u = await getUsage(key);
  const used = u.ai_day === today ? u.ai_calls : 0;
  if (used >= max) {
    return NextResponse.json({
      error: member ? "今日のAIの回数を使い切りました。明日また使えます。" : `無料で使えるのは1日${max}回までです。明日また使えます。会員は1日${AI_DAILY.member}回まで使えます。`,
      code: "limit",
    }, { status: 429 });
  }
  await saveUsage(key, { ...u, ai_day: today, ai_calls: used + 1 });
  return null;
}
