import { NextRequest } from "next/server";
import { accountByManageToken, admin, clean, cleanMultiline, linePush, notifyOperator, sendMail } from "@/lib/partner";
import { addDays, codeHash, fail, hasContact, isId, json, mailGuardian, newCode, paid, realDate, scoutReady, setTeamCookie, teamFromCookie, todayJst, usable, viewUrl, type ScoutAccount } from "@/lib/scout";
import { GRADES, INVITES, POSITIONS } from "@/lib/scout-options";

export const dynamic = "force-dynamic";
// 選手について、チームに見せてよい項目だけ（名前・連絡先は含めない）
const CARD = "id,code,grade,position,prefecture,foot,intro";

export async function POST(req: NextRequest) {
  if (!scoutReady()) return fail("not_found", 404);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const sb = admin();

  // ---- 入口：管理リンク＋登録先に届く6けたの番号。リンクが転送されても、動画は見られない ----
  if (["status", "apply", "send_code", "verify"].includes(String(b.action))) {
    const a = (await accountByManageToken(sb, clean(b.token, 100))) as ScoutAccount | null;
    if (!a || a.status !== "active" || !a.club_id) return fail("掲載が始まってから使えます。", 403);
    if (b.action === "status") {
      const t = await teamFromCookie(sb);
      return json({ scout: a.scout_status, unlocked: t?.id === a.id });
    }
    if (b.action === "apply") {
      if (b.agree !== true) return fail("約束ごとにチェックを入れてください。");
      if (a.scout_status !== "none") return json({ ok: true });
      const { error } = await sb.from("club_accounts").update({ scout_status: "applied" }).eq("id", a.id);
      if (error) return fail("申し込めませんでした。", 500);
      await notifyOperator("[動画スカウト] チームの利用申請", `${a.club_name_raw ?? ""}\naccount_id=${a.id}\n公式サイトの連絡先へ折り返して本人確認をしてから承認してください。`).catch(() => null);
      return json({ ok: true });
    }
    if (!usable(a)) return fail("運営の確認が終わると使えます。", 403);
    const { data: c } = await sb.from("scout_team_codes").select("*").eq("account_id", a.id).maybeSingle();
    if (b.action === "send_code") {
      if (c && Date.now() - Date.parse(c.sent_at) < 60_000) return fail("1分ほど待ってから、もう一度送ってください。", 429);
      const code = newCode();
      const now = new Date();
      const { error } = await sb.from("scout_team_codes").upsert({ account_id: a.id, code_hash: codeHash(a.id, code), attempts: 0, sent_at: now.toISOString(), expires_at: new Date(now.getTime() + 600_000).toISOString() });
      if (error) return fail("番号を送れませんでした。", 500);
      const text = `動画スカウトの確認番号：${code}\n10分以内に入力してください。ほかの人には教えないでください。`;
      let to = "";
      if (a.line_user_id && (await linePush(a.line_user_id, [{ type: "text", text }])).ok) to = "LINE";
      if (!to && a.contact_email && (await sendMail(a.contact_email, "動画スカウトの確認番号", text)).ok) to = "メール";
      return to ? json({ ok: true, to }) : fail("番号を送れませんでした。運営に連絡してください。", 502);
    }
    // 回数を先に増やす（同時に何度も試されても5回で止まる）
    if (!c || c.attempts >= 5 || Date.parse(c.expires_at) < Date.now()) return fail("番号の期限が切れました。もう一度送ってください。");
    const { data: took } = await sb.from("scout_team_codes").update({ attempts: c.attempts + 1 }).eq("account_id", a.id).eq("attempts", c.attempts).eq("code_hash", c.code_hash).select("account_id");
    if (!took?.length) return fail("もう一度お試しください。", 409);
    if (codeHash(a.id, String(b.code ?? "").normalize("NFKC").trim()) !== c.code_hash) return fail("番号が違います。");
    await sb.from("scout_team_codes").delete().eq("account_id", a.id);
    await setTeamCookie(a.id);
    return json({ ok: true });
  }

  const a = await teamFromCookie(sb);
  if (!a) return fail("locked", 401);
  const today = todayJst();

  if (b.action === "home") {
    const { data: requests } = await sb.from("scout_requests").select("id,kind,title,grade,position,items,deadline,status,entries:scout_entries(id,result,notified_at)").eq("account_id", a.id).order("created_at", { ascending: false }).limit(50);
    const { data: inv } = await sb.from("scout_invites").select("id,kind,event_date,event_time,venue,status,player:scout_players(code,grade,position,guardian_name,guardian_email)").eq("account_id", a.id).order("created_at", { ascending: false }).limit(100);
    // 保護者の連絡先は、招待を受けると返事をもらった相手の分だけ
    const invites = (inv ?? []).map((i) => {
      const p = i.player as unknown as { code: string; grade: string; position: string; guardian_name: string; guardian_email: string } | null;
      return { ...i, player: p && { code: p.code, grade: p.grade, position: p.position }, guardian: i.status === "accepted" && p ? { name: p.guardian_name, email: p.guardian_email } : null };
    });
    return json({ requests: requests ?? [], invites, paid: paid(a) });
  }

  if (b.action === "create_request") {
    const kind = b.kind === "selection" ? "selection" : "odai";
    const title = clean(b.title, 60), detail = cleanMultiline(b.detail, 400), deadline = realDate(b.deadline);
    const items = (Array.isArray(b.items) ? b.items : []).map((x) => clean(x, 40)).filter((x): x is string => !!x).slice(0, 3);
    const grade = [...GRADES, "指定なし"].includes(String(b.grade)) ? String(b.grade) : null;
    const position = [...POSITIONS, "指定なし"].includes(String(b.position)) ? String(b.position) : null;
    if (!title || !items.length || !grade || !position) return fail("題名と、見たいプレーを入れてください。");
    if (!deadline || deadline < today || deadline > addDays(today, 45)) return fail("締切は今日から45日以内にしてください。");
    if ([title, detail, ...items].some(hasContact)) return fail("連絡先やURLは書けません。やり取りは招待から行えます。");
    if (!paid(a)) {
      const { count } = await sb.from("scout_requests").select("id", { count: "exact", head: true }).eq("account_id", a.id).eq("status", "open").gte("deadline", today);
      if ((count ?? 0) >= 1) return fail("無料プランで同時に出せるお題は1件です。", 402);
    }
    const { error } = await sb.from("scout_requests").insert({ account_id: a.id, club_id: a.club_id, kind, title, detail, grade, position, items, deadline });
    return error ? fail("登録できませんでした。", 500) : json({ ok: true });
  }

  if (b.action === "close_request") {
    if (!isId(b.id)) return fail("見つかりません。", 404);
    const { error } = await sb.from("scout_requests").update({ status: "closed" }).eq("id", b.id).eq("account_id", a.id);
    return error ? fail("締め切れませんでした。", 500) : json({ ok: true });
  }

  const ownRequest = async (id: unknown) => {
    if (!isId(id)) return null;
    const { data } = await sb.from("scout_requests").select("id,title,items").eq("id", id).eq("account_id", a.id).maybeSingle();
    return data;
  };
  const ownEntry = async (id: unknown) => {
    if (!isId(id)) return null;
    const { data } = await sb.from("scout_entries").select("id,request_id,notified_at,result,player_id").eq("id", id).maybeSingle();
    return data && (await ownRequest(data.request_id)) ? data : null;
  };

  if (b.action === "entries") {
    const r = await ownRequest(b.id);
    if (!r) return fail("見つかりません。", 404);
    const { data } = await sb.from("scout_entries").select(`id,result,notified_at,player:scout_players(${CARD},hidden_club_ids),videos:scout_entry_videos(item,score,video_id)`).eq("request_id", r.id).order("created_at").limit(300);
    const entries = (data ?? []).flatMap((e) => {
      const { hidden_club_ids, ...player } = e.player as unknown as { hidden_club_ids: string[] } & Record<string, unknown>;
      return hidden_club_ids.includes(a.club_id!) ? [] : [{ ...e, player }];
    });
    return json({ request: r, entries });
  }

  if (b.action === "watch") {
    if (!isId(b.video_id)) return fail("見つかりません。", 404);
    const { data: v } = await sb.from("scout_videos").select("id,path,player:scout_players(searchable,hidden_club_ids)").eq("id", b.video_id).eq("status", "ready").maybeSingle();
    if (!v) return fail("動画は削除されています。", 404);
    const p = v.player as unknown as { searchable: boolean; hidden_club_ids: string[] };
    if (p.hidden_club_ids.includes(a.club_id!)) return fail("見つかりません。", 404);
    const { data: links } = await sb.from("scout_entry_videos").select("entry:scout_entries!inner(request:scout_requests!inner(account_id))").eq("video_id", v.id).eq("entry.request.account_id", a.id).limit(1);
    if (!links?.length && !(p.searchable && paid(a))) return fail("見つかりません。", 404);
    const { error } = await sb.from("scout_access_log").insert({ account_id: a.id, video_id: v.id });
    if (error) return fail("開けませんでした。", 500); // 記録できないときは見せない
    return json({ url: await viewUrl(sb, v.path) });
  }

  if (b.action === "score") {
    const e = await ownEntry(b.entry_id);
    const item = Number(b.item), score = Number(b.score);
    if (!e || ![0, 1, 2].includes(item) || ![1, 2, 3].includes(score)) return fail("見つかりません。", 404);
    if (e.notified_at) return fail("結果を送ったあとは変えられません。", 409);
    const { error } = await sb.from("scout_entry_videos").update({ score }).eq("entry_id", e.id).eq("item", item);
    return error ? fail("保存できませんでした。", 500) : json({ ok: true });
  }

  if (b.action === "decide") {
    const e = await ownEntry(b.entry_id);
    if (!e || !["passed", "declined"].includes(String(b.result))) return fail("見つかりません。", 404);
    const { data } = await sb.from("scout_entries").update({ result: b.result as string }).eq("id", e.id).is("notified_at", null).select("id");
    return data?.length ? json({ ok: true }) : fail("結果を送ったあとは変えられません。", 409);
  }

  if (b.action === "notify") {
    const r = await ownRequest(b.id);
    if (!r) return fail("見つかりません。", 404);
    const { data } = await sb.from("scout_entries").update({ notified_at: new Date().toISOString() }).eq("request_id", r.id).is("notified_at", null).not("result", "is", null).select("id,player:scout_players(guardian_email)");
    let mailed = 0;
    for (const e of data ?? []) if (await mailGuardian((e.player as unknown as { guardian_email: string }).guardian_email, "選考の結果が届きました", `「${r.title}」の結果が出ました。`)) mailed++;
    return json({ ok: true, count: data?.length ?? 0, mailed });
  }

  if (b.action === "search") {
    if (!paid(a)) return fail("選手をさがす機能は、スタンダードプランから使えます。", 402);
    let q = sb.from("scout_players").select(`${CARD},videos:scout_videos!inner(id,label,sec)`).eq("searchable", true).not("hidden_club_ids", "cs", `{${a.club_id}}`).eq("videos.status", "ready");
    if (GRADES.includes(String(b.grade))) q = q.eq("grade", String(b.grade));
    if (POSITIONS.includes(String(b.position))) q = q.eq("position", String(b.position));
    const pref = clean(b.prefecture, 10);
    if (pref) q = q.eq("prefecture", pref);
    const { data, error } = await q.order("created_at", { ascending: false }).limit(50);
    return error ? fail("さがせませんでした。", 500) : json({ players: data ?? [] });
  }

  if (b.action === "invite") {
    if (!isId(b.player_id)) return fail("見つかりません。", 404);
    const { data: p } = await sb.from("scout_players").select("id,searchable,hidden_club_ids,guardian_email").eq("id", b.player_id).maybeSingle();
    if (!p || p.hidden_club_ids.includes(a.club_id)) return fail("見つかりません。", 404);
    const { data: en } = await sb.from("scout_entries").select("id,request:scout_requests!inner(account_id)").eq("player_id", p.id).eq("request.account_id", a.id).limit(1);
    if (!en?.length && !(p.searchable && paid(a))) return fail("見つかりません。", 404);
    const kind = INVITES.includes(String(b.kind)) ? String(b.kind) : null;
    const event_date = realDate(b.event_date), reply_by = realDate(b.reply_by), event_time = clean(b.event_time, 30), venue = clean(b.venue, 60);
    if (!kind || !event_date || !reply_by || !event_time || !venue) return fail("日時・会場・返事の期限を入れてください。");
    if (reply_by < today || event_date < reply_by) return fail("返事の期限は、今日から開催日までの間にしてください。");
    if (hasContact(venue) || hasContact(event_time)) return fail("連絡先やURLは書けません。");
    const { count } = await sb.from("scout_invites").select("id", { count: "exact", head: true }).eq("account_id", a.id).gte("created_at", new Date(Date.now() - 86400000).toISOString());
    if ((count ?? 0) >= 30) return fail("1日に送れる招待は30件までです。", 429);
    const { error } = await sb.from("scout_invites").insert({ account_id: a.id, club_id: a.club_id, player_id: p.id, kind, event_date, event_time, venue, reply_by });
    if (error) return fail(error.code === "23505" ? "同じ招待を送信済みです。" : "送れませんでした。", error.code === "23505" ? 409 : 500);
    const mailed = await mailGuardian(p.guardian_email, `${kind}の招待が届きました`, `${a.club_name_raw ?? "チーム"}から${kind}の招待が届きました。\n日時：${event_date} ${event_time}\n会場：${venue}\n返事の期限：${reply_by}\n受けると返事をすると、保護者のお名前とメールアドレスがチームに伝わります。`);
    return json({ ok: true, mailed });
  }
  return fail("bad_request");
}
