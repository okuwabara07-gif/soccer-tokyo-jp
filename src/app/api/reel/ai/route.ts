import { aiGateUrl } from '@/lib/ai-gate';
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getMembership } from "@/lib/membership";
import { REEL_FREE, REEL_AI_DAILY, getUsage, saveUsage, todayJst } from "@/lib/reel";

export const dynamic = "force-dynamic";

// AIの考え方の土台。解説者の名前は出さない。
const COACH = `あなたはジュニアサッカー（小学生）の指導者です。次の考え方を土台に、親子で読める短い言葉で助言します。
- 認知→判断→実行：ボールを受ける前に首を振って周りを見る。見えたもので次のプレーを選ぶ。
- 体の向き：半身（オープン）で受けて、前と横の両方を見られる向きを作る。
- 正対：ボールを持ったら相手に向かって正面から運ぶと、相手は足を止め、パスとドリブルの両方を残せる。
- 矢印の逆：相手が寄せてくる向き（矢印）を見て、その逆へ運ぶ・出す。横パスばかりでなく前へのパスで相手を迷わせる。
- 高さと幅：前の選手が奥行きを取るとスペースができる。ゴール前では中へ絞って入る。
- 待って現れる：相手の視野の外で待ち、ボールが出るタイミングで現れて受ける。
- ボール中心：奪われた直後はボールの近くの選手がすぐ寄せて奪い返す。
ルール：良かった点を必ず先に言う。叱らない。専門用語は使わず小学生にわかる言葉にする。映像で確認できないことは断定しない。特定の解説者や指導者の名前は出さない。`;

const clean = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u001f`$<>]/g, "").slice(0, n);

function extractJson(text: string) {
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch { return null; }
}

export async function POST(req: NextRequest) {
  const sess = await getSession();
  if (!sess?.uid) return NextResponse.json({ error: "login" }, { status: 401 });

  const [m, u] = await Promise.all([getMembership(sess.uid), getUsage(sess.uid)]);
  if (!m.active && u.reels_made >= REEL_FREE) return NextResponse.json({ error: "limit" }, { status: 402 });

  const today = todayJst();
  const calls = u.ai_day === today ? u.ai_calls : 0;
  if (calls >= REEL_AI_DAILY) return NextResponse.json({ error: "daily" }, { status: 429 });

  const body = await req.json().catch(() => null);
  const image = typeof body?.image === "string" ? body.image : "";
  if (!image || image.length > 1_500_000 || !/^[A-Za-z0-9+/=]+$/.test(image)) return NextResponse.json({ error: "image" }, { status: 400 });

  const color = clean(body.color, 8), num = clean(body.number, 3).replace(/\D/g, "");
  const who = `${color}色のユニフォーム${num ? `で背番号${num}` : ""}の選手`;
  let prompt = "";
  if (body.kind === "find") {
    const count = Math.max(1, Math.min(9, Number(body.count) || 9)), step = Math.max(1, Math.min(10, Number(body.step) || 4));
    prompt = `${COACH}\n\n画像は試合動画から${step}秒ごとに切り出した${count}コマで、左上の黄色い数字がコマ番号です。\n${who}が、ボールに関わっている（ボールを持つ・蹴る・受ける・奪う）コマを選んでください。背番号が読めないときは、色と位置から可能性が高いものだけを、確信度を低くして入れてください。\n次のJSONだけを返してください：{"hits":[{"tile":番号,"conf":0から1,"what":"10字以内の場面の説明"}]}`;
  } else if (body.kind === "advise") {
    const cap = clean(body.caption, 30);
    prompt = `${COACH}\n\n画像は1つのプレー場面を時間順に4コマ並べたものです（左上の数字が順番）。${who}（わが子）に注目してください。${cap ? `親のメモ：「${cap}」。` : ""}\n次のJSONだけを返してください：{"good":"良かった点を1文","branches":["見えたもの → 選ぶプレー" を2〜3個。例「前を向けたら → シュート」「寄せられたら → 逆へターン」],"next":"次に試すことを1文"}`;
  } else {
    return NextResponse.json({ error: "kind" }, { status: 400 });
  }

  await saveUsage(sess.uid, { ...u, ai_day: today, ai_calls: calls + 1 });

  try {
    const r = await fetch(aiGateUrl('soccer-reel-ai'), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 500,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
          { type: "text", text: prompt },
        ] }],
      }),
    });
    const data = await r.json();
    const text = data.content?.[0]?.text || "";
    const json = extractJson(text);
    if (!json) return NextResponse.json({ error: "parse" }, { status: 502 });
    return NextResponse.json(json);
  } catch {
    return NextResponse.json({ error: "ai" }, { status: 502 });
  }
}
