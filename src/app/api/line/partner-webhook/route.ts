import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { activeSelections } from "@/lib/app-api";
import { PREFS } from "@/lib/area";
import { ensureMenu } from "@/lib/line-menu";
import { isMenuText, quickReply, replyText, topicOf } from "@/lib/line-reply";
import { MEMBER_PRICE } from "@/lib/plan";
import { admin, lineReply, manageUrl, notifyOperator, signLineUser, SITE, todayJst } from "@/lib/partner";

// サッカーセレクションのLINE公式アカウント（保護者・チーム共用）の Webhook。
// ・友だち追加 → 保護者向けの案内＋「クラブ・チームの方」ボタン
// ・「チーム」「掲載」→ 登録フォームのリンク（LINEのユーザーIDを署名付きで渡し、登録後の通知をLINEで送れるようにする）
// ・登録済みのチームが「募集」「管理」など → 管理ページのリンク
// ・保護者の質問 → 用件を読み取り、都道府県なら受付中の募集を返す。「運営に相談」だけ運営に知らせる
export const dynamic = "force-dynamic";

function verify(body: string, sig: string | null) {
  const secret = process.env.LINE_PARTNER_CHANNEL_SECRET;
  if (!secret || !sig) return false;
  const mac = createHmac("sha256", secret).update(body).digest();
  const given = Buffer.from(sig, "base64");
  return given.length === mac.length && timingSafeEqual(mac, given);
}

type LineEvent = { type: string; replyToken?: string; source?: { userId?: string }; message?: { type: string; text?: string } };

export async function POST(req: NextRequest) {
  const body = await req.text();
  if (!verify(body, req.headers.get("x-line-signature"))) {
    console.warn("[partner-webhook] signature mismatch", { hasSecret: !!process.env.LINE_PARTNER_CHANNEL_SECRET });
    return NextResponse.json({ error: "signature" }, { status: 401 });
  }
  const events: LineEvent[] = JSON.parse(body).events ?? [];
  console.log("[partner-webhook] events", events.map((e) => `${e.type}:${e.message?.type ?? ""}`).join(","), { hasToken: !!process.env.LINE_PARTNER_CHANNEL_ACCESS_TOKEN });
  const sb = admin();

  for (const ev of events) {
    const uid = ev.source?.userId;
    if (!uid || !ev.replyToken) continue;
    const { data: acc } = await sb.from("club_accounts").select("manage_token,status").eq("line_user_id", uid).maybeSingle();
    const registerUrl = `${SITE}/partner/register?lu=${encodeURIComponent(await signLineUser(uid))}`;

    // 保護者とチームが同じアカウントを使うので、友だち追加では両方向けに案内し、チームの方はボタンで登録へ進む
    const teamButton = { type: "action", action: { type: "message", label: "クラブ・チームの方", text: "チーム掲載の登録" } };
    if (ev.type === "follow") {
      const text = acc?.manage_token
        ? `友だち追加ありがとうございます。チームの管理ページはこちらです。\n${manageUrl(acc.manage_token)}`
        : `友だち追加ありがとうございます。お住まいの都道府県を送ると（例：神奈川）、受付中のセレクション・練習会を日にちが近い順にお返しします。\n\n⚽ サッカー人生シミュレーター「4.5万分の1」\n小学生の登録選手は1学年約4.5万人。その中の1人として、年長から70歳までのサッカー人生を5分で体験できます（無料）。\n${SITE}/life\n\nクラブ・チームの方は、下のボタンから無料で掲載の登録ができます。`;
      const lifeButton = { type: "action", action: { type: "uri", label: "4.5万分の1をあそぶ", uri: `${SITE}/life` } };
      await lineReply(ev.replyToken, [{ type: "text", text, ...(acc ? {} : { quickReply: { items: [...quickReply().items.slice(0, 7), lifeButton, teamButton] } }) }]);
      continue;
    }
    if (ev.type === "message" && ev.message?.type === "text") {
      const t = ev.message.text ?? "";
      if (acc?.manage_token && !isMenuText(t) && /募集|管理|更新|掲載|チーム/.test(t)) {
        await lineReply(ev.replyToken, [{ type: "text", text: `管理ページから、チーム情報の更新とセレクション・練習会の登録ができます。\n${manageUrl(acc.manage_token)}` }]);
        continue;
      }
      const topic = topicOf(t, PREFS);
      if (topic === "team") {
        await lineReply(ev.replyToken, [{ type: "text", text: `チーム責任者の方は、こちらから登録してください（3分ほど）。運営が確認してから掲載します。掲載は無料です。掲載が始まると、募集の登録やチーム情報の変更ができる管理ページをお届けします。\n${registerUrl}` }]);
        continue;
      }
      const all = topic === "pref" || topic === "deadline" ? await activeSelections() : [];
      const text = replyText(topic, t, { site: SITE, prefs: PREFS, all, today: todayJst(), price: MEMBER_PRICE });
      await lineReply(ev.replyToken, [{ type: "text", text, quickReply: quickReply() }]);
      // 「メニュー」と送ると、トーク下のメニューが最新かを確かめ、古ければ入れ替える
      if (t.trim() === "メニュー") await ensureMenu(SITE).then((r) => console.log("[partner-webhook] menu", r)).catch((e) => console.error("[partner-webhook] menu", e));
      // 運営の返事が要るときだけ知らせる（本文は載せず、LINEのチャットで見てもらう）
      if (topic === "talk") await notifyOperator("[サッカーセレクション] LINEで運営への相談があります", "LINE公式アカウントのチャットを開いて、内容を確認してください。\nhttps://chat.line.biz/").catch(() => null);
    }
  }
  return NextResponse.json({ ok: true });
}
