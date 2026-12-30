import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// 候補クラブ比較レポート（/report）の希望登録と、閲覧数・入力開始数の記録。
// 数えるだけの記録には、個人を特定する情報を入れない。
const GRADES = new Set(["小4", "小5", "小6", "その他"]);
const WANTS = new Set(["費用", "平日の練習", "募集の時期", "チームの雰囲気", "その他"]);
const cut = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n) || null : null);
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    const t = await req.text();
    if (t.length > 4000) return fail("入力が長すぎます。", 413);
    b = JSON.parse(t);
  } catch { return fail("送信内容を読み取れませんでした。", 400); }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) { console.error("[report-wish] Supabase の環境変数が無い"); return fail("いま登録できません。時間をおいてお試しください。", 503); }
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const utm = { utm_source: cut(b.utm_source, 40), utm_medium: cut(b.utm_medium, 40), utm_campaign: cut(b.utm_campaign, 60) };
  let ref_host: string | null = null;
  try { const r = cut(b.ref, 300); if (r) ref_host = new URL(r).hostname.slice(0, 80); } catch { ref_host = null; }
  const count = async (event: string) => {
    const { error } = await sb.from("report_events").insert({ event, ...utm, ref_host });
    if (error) console.error("[report-wish] 記録に失敗:", error.message, { event });
  };

  if (b.event === "view" || b.event === "start") { await count(b.event); return new NextResponse(null, { status: 204 }); }

  if (cut(b.website_hp, 10)) return NextResponse.json({ ok: true }); // 迷惑投稿よけ（人には見えない欄）
  const email = cut(b.email, 200)?.toLowerCase() ?? "", grade = cut(b.grade, 10) ?? "", city = cut(b.city, 40), want = cut(b.want, 20);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("メールアドレスを確認してください。", 400);
  if (!GRADES.has(grade)) return fail("お子さんの学年を選んでください。", 400);
  if (!city) return fail("住んでいる市区町村を入力してください。", 400);
  if (b.agree !== true) return fail("個人情報の取り扱いへの同意が必要です。", 400);
  const clubs = (Array.isArray(b.clubs) ? b.clubs : []).map((c) => cut(c, 60)).filter((c): c is string => !!c).slice(0, 5);
  const now = new Date().toISOString();
  const { error } = await sb.from("report_wishes").upsert(
    { email, grade, city, clubs, want: want && WANTS.has(want) ? want : null, ...utm, consent_at: now, updated_at: now },
    { onConflict: "email" }
  );
  if (error) { console.error("[report-wish] 登録に失敗:", error.message); return fail("登録できませんでした。時間をおいてお試しください。", 500); }
  await count("done");
  return NextResponse.json({ ok: true });
}
