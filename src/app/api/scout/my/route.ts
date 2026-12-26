import { randomBytes } from "crypto";
import { NextRequest } from "next/server";
import { admin, clean, cleanMultiline, newToken, notifyOperator, PREFS } from "@/lib/partner";
import { addDays, BUCKET, fail, guardianUid, hasContact, isId, json, KEEP_DAYS, MAX_VIDEOS, removeVideos, scoutReady, todayJst, viewUrl } from "@/lib/scout";
import { FEET, GRADES, POSITIONS } from "@/lib/scout-options";
import { openRequests } from "@/lib/scout-requests";

export const dynamic = "force-dynamic";
const PLAYER = "id,code,grade,position,prefecture,foot,intro,guardian_name,guardian_email,searchable,hidden_club_ids";

export async function GET() {
  if (!scoutReady()) return fail("not_found", 404);
  const uid = await guardianUid();
  if (!uid) return json({ loggedIn: false });
  const sb = admin();
  const { data: players, error } = await sb.from("scout_players").select(PLAYER).eq("line_user_id", uid).order("created_at");
  if (error) return fail("読み込めませんでした。時間をおいてお試しください。", 500);
  const ids = (players ?? []).map((p) => p.id);
  const hidden = [...new Set((players ?? []).flatMap((p) => p.hidden_club_ids as string[]))];
  const [v, e, i, requests, h] = await Promise.all([
    sb.from("scout_videos").select("id,player_id,path,label,sec,delete_on").in("player_id", ids).eq("status", "ready").order("created_at"),
    sb.from("scout_entries").select("id,player_id,request_id,result,notified_at,created_at,request:scout_requests(title,club:clubs(name))").in("player_id", ids).order("created_at", { ascending: false }),
    sb.from("scout_invites").select("id,player_id,club_id,kind,event_date,event_time,venue,reply_by,status,club:clubs(name,slug)").in("player_id", ids).order("created_at", { ascending: false }),
    openRequests(sb),
    sb.from("clubs").select("id,name").in("id", hidden),
  ]);
  const videos = await Promise.all((v.data ?? []).map(async ({ path, ...x }) => ({ ...x, url: await viewUrl(sb, path) })));
  return json({
    loggedIn: true, today: todayJst(), players, videos, requests, invites: i.data ?? [], hiddenClubs: h.data ?? [],
    // 結果は、チームが「送る」を押すまで見せない
    entries: (e.data ?? []).map(({ result, notified_at, ...x }) => ({ ...x, result: notified_at ? result : null })),
  });
}

export async function POST(req: NextRequest) {
  if (!scoutReady()) return fail("not_found", 404);
  const uid = await guardianUid();
  if (!uid) return fail("LINEでログインしてください。", 401);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const sb = admin();
  const own = async (id: unknown) => {
    if (!isId(id)) return null;
    const { data } = await sb.from("scout_players").select("*").eq("id", id).eq("line_user_id", uid).maybeSingle();
    return data;
  };

  if (b.action === "save_player") {
    const pick = (v: unknown, list: string[]) => (list.includes(String(v)) ? String(v) : null);
    const f = {
      grade: pick(b.grade, GRADES), position: pick(b.position, POSITIONS), foot: pick(b.foot, FEET), prefecture: pick(b.prefecture, PREFS),
      guardian_name: clean(b.guardian_name, 40), guardian_email: clean(b.guardian_email, 120),
    };
    if (Object.values(f).some((x) => !x)) return fail("すべての項目を入力してください。");
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(f.guardian_email!)) return fail("メールアドレスの形を確認してください。");
    if (b.consent !== true) return fail("保護者の同意にチェックを入れてください。");
    const intro = cleanMultiline(b.intro, 200);
    if (hasContact(intro)) return fail("紹介文に、連絡先やURLは書けません。");
    const row = { ...f, intro, searchable: b.searchable === true, hidden_club_ids: (Array.isArray(b.hidden_club_ids) ? b.hidden_club_ids : []).filter(isId).slice(0, 20) };
    if (b.id) {
      if (!(await own(b.id))) return fail("見つかりません。", 404);
      const { error } = await sb.from("scout_players").update(row).eq("id", b.id as string).eq("line_user_id", uid);
      return error ? fail("保存できませんでした。", 500) : json({ ok: true });
    }
    const { count } = await sb.from("scout_players").select("id", { count: "exact", head: true }).eq("line_user_id", uid);
    if ((count ?? 0) >= 4) return fail("登録できるのは4人までです。");
    const { error } = await sb.from("scout_players").insert({ ...row, line_user_id: uid, code: randomBytes(4).toString("hex").toUpperCase(), consent_at: new Date().toISOString() });
    return error ? fail("保存できませんでした。", 500) : json({ ok: true });
  }

  if (b.action === "delete_player") {
    const p = await own(b.id);
    if (!p) return fail("見つかりません。", 404);
    const { data: vs, error: ve } = await sb.from("scout_videos").select("id,path").eq("player_id", p.id);
    if (ve || !(await removeVideos(sb, vs ?? []))) return fail("動画を消せませんでした。もう一度お試しください。", 500);
    const { error } = await sb.from("scout_players").delete().eq("id", p.id);
    return error ? fail("削除できませんでした。", 500) : json({ ok: true });
  }

  if (b.action === "upload_url") {
    const p = await own(b.player_id);
    if (!p) return fail("見つかりません。", 404);
    const sec = Math.round(Number(b.sec)), bytes = Number(b.bytes);
    const ext = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" }[String(b.mime)];
    if (!ext) return fail("MP4・MOV・WebMの動画を選んでください。");
    if (!(sec >= 1 && sec <= 90)) return fail("動画は90秒以内にしてください。");
    if (!(bytes > 0 && bytes <= 52428800)) return fail("動画は50MB以内にしてください。");
    const { count } = await sb.from("scout_videos").select("id", { count: "exact", head: true }).eq("player_id", p.id);
    if ((count ?? 0) >= MAX_VIDEOS) return fail(`動画は${MAX_VIDEOS}本までです。使わない動画を消してください。`);
    const path = `${p.id}/${newToken(18)}.${ext}`;
    const { data, error } = await sb.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) return fail("アップロードを始められませんでした。", 500);
    const { data: row, error: e2 } = await sb.from("scout_videos").insert({ player_id: p.id, path, label: clean(b.label, 30) ?? "プレー動画", sec, delete_on: addDays(todayJst(), KEEP_DAYS) }).select("id").single();
    return e2 ? fail("アップロードを始められませんでした。", 500) : json({ id: row.id, url: data.signedUrl });
  }

  if (b.action === "upload_done" || b.action === "delete_video") {
    if (!isId(b.id)) return fail("見つかりません。", 404);
    const { data: v } = await sb.from("scout_videos").select("id,path,player_id").eq("id", b.id).maybeSingle();
    if (!v || !(await own(v.player_id))) return fail("見つかりません。", 404);
    if (b.action === "delete_video") return (await removeVideos(sb, [v])) ? json({ ok: true }) : fail("動画を消せませんでした。もう一度お試しください。", 500);
    const { data: info, error } = await sb.storage.from(BUCKET).info(v.path);
    if (error || !info) return fail("動画が届いていません。もう一度お試しください。");
    await sb.from("scout_videos").update({ status: "ready" }).eq("id", v.id);
    return json({ ok: true });
  }

  if (b.action === "submit") {
    const p = await own(b.player_id);
    if (!p || !isId(b.request_id)) return fail("見つかりません。", 404);
    const r = (await openRequests(sb)).find((x) => x.id === b.request_id);
    if (!r) return fail("この募集は締め切られました。");
    if ((p.hidden_club_ids as string[]).includes(r.club_id)) return fail("「見せたくないチーム」に入れているチームです。");
    if (r.grade !== "指定なし" && r.grade !== p.grade) return fail(`この募集は${r.grade}が対象です。`);
    if (r.position !== "指定なし" && r.position !== p.position) return fail(`この募集は${r.position}が対象です。`);
    const vids = Array.isArray(b.videos) ? b.videos : [];
    if (vids.length !== r.items.length || !vids.every(isId)) return fail("お題ごとに動画を選んでください。");
    const uniq = [...new Set(vids as string[])];
    const { data: vs } = await sb.from("scout_videos").select("id,delete_on").eq("player_id", p.id).eq("status", "ready").in("id", uniq);
    if ((vs ?? []).length !== uniq.length) return fail("動画が見つかりません。選び直してください。");
    const { data: en, error } = await sb.from("scout_entries").insert({ request_id: r.id, player_id: p.id }).select("id").single();
    if (error) return fail(error.code === "23505" ? "この募集には応募済みです。" : "応募できませんでした。", error.code === "23505" ? 409 : 500);
    const { error: e2 } = await sb.from("scout_entry_videos").insert((vids as string[]).map((video_id, item) => ({ entry_id: en.id, item, video_id })));
    if (e2) { await sb.from("scout_entries").delete().eq("id", en.id); return fail("応募できませんでした。", 500); }
    // 選考が終わるまで残す（締切の30日後まで）
    const until = addDays(r.deadline, 30);
    for (const v of vs ?? []) if (v.delete_on < until) await sb.from("scout_videos").update({ delete_on: until }).eq("id", v.id);
    return json({ ok: true });
  }

  if (b.action === "withdraw") {
    if (!isId(b.id)) return fail("見つかりません。", 404);
    const { data: en } = await sb.from("scout_entries").select("id,player_id").eq("id", b.id).maybeSingle();
    if (!en || !(await own(en.player_id))) return fail("見つかりません。", 404);
    const { error } = await sb.from("scout_entries").delete().eq("id", en.id);
    return error ? fail("取り消せませんでした。", 500) : json({ ok: true });
  }

  if (b.action === "answer") {
    if (!isId(b.id) || !["accepted", "declined"].includes(String(b.answer))) return fail("見つかりません。", 404);
    const { data: iv } = await sb.from("scout_invites").select("id,player_id").eq("id", b.id).maybeSingle();
    if (!iv || !(await own(iv.player_id))) return fail("見つかりません。", 404);
    const { data: done } = await sb.from("scout_invites").update({ status: b.answer as string, answered_at: new Date().toISOString() }).eq("id", iv.id).eq("status", "pending").gte("reply_by", todayJst()).select("id");
    return done?.length ? json({ ok: true }) : fail("返事の期限が過ぎたか、返事済みです。");
  }

  if (b.action === "report") {
    const detail = cleanMultiline(b.detail, 1000);
    if (!detail) return fail("内容を書いてください。");
    const { error } = await sb.from("scout_reports").insert({ line_user_id: uid, club_id: isId(b.club_id) ? b.club_id : null, detail });
    if (error) return fail("送れませんでした。", 500);
    await notifyOperator("[動画スカウト] 保護者からの連絡", detail).catch(() => null);
    return json({ ok: true });
  }
  return fail("bad_request");
}
