import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { activeSelections, service, type AppSelection } from "@/lib/app-api";
import { todayJst } from "@/lib/club-quality";

// iOSアプリのプッシュ通知（Vercel Cron から1日1回。Authorization: Bearer CRON_SECRET）
// 1) 新しい募集：お気に入りクラブは1件ずつ、選んだ都府県の分はまとめて1通
// 2) 締切・開催の3日前：お気に入りクラブの募集だけ
// 送った通知は app_push_log に残し、同じ募集で二度送らない。
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Device = { expo_token: string; prefectures: string[]; notify_new: boolean; notify_deadline: boolean };
type Msg = { to: string; title: string; body: string; data: Record<string, string>; sound: "default"; log: { selection_id: string; kind: string }[] };

const NEW_WINDOW_DAYS = 3;

function addDays(ymd: string, n: number) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function md(ymd: string) {
  const [, m, d] = ymd.split("-");
  return `${Number(m)}/${Number(d)}`;
}

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = service();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 500 });
  const dryRun = req.nextUrl.searchParams.get("dry") === "1";

  const { data: devs } = await sb.from("app_devices").select("expo_token,prefectures,notify_new,notify_deadline").eq("active", true).neq("platform", "line"); // LINE会員は cron/member-remind が担当
  const devices = (devs ?? []) as Device[];
  if (devices.length === 0) return NextResponse.json({ ok: true, sent: 0, note: "no devices" });

  const { data: w } = await sb.from("app_watches").select("expo_token,club_id");
  const watches = new Map<string, Set<string>>();
  for (const r of w ?? []) {
    if (!watches.has(r.expo_token)) watches.set(r.expo_token, new Set());
    watches.get(r.expo_token)!.add(r.club_id);
  }

  const all = await activeSelections();
  const today = todayJst();
  const since = new Date(Date.now() - NEW_WINDOW_DAYS * 86400000).toISOString();
  const { data: fresh } = await sb.from("selections").select("id").eq("status", "published").gte("created_at", since);
  const freshIds = new Set((fresh ?? []).map((r) => r.id));
  const newOnes = all.filter((s) => freshIds.has(s.id));
  const in3 = addDays(today, 3);
  const soon = all.filter((s) => (s.apply_deadline ? s.apply_deadline === in3 : s.event_date === in3));

  const { data: logs } = await sb.from("app_push_log").select("expo_token,selection_id,kind").gte("sent_at", new Date(Date.now() - 60 * 86400000).toISOString());
  const sent = new Set((logs ?? []).map((l) => `${l.expo_token}|${l.selection_id}|${l.kind}`));
  const fresh1 = (t: string, s: AppSelection, kind: string) => !sent.has(`${t}|${s.id}|${kind}`);

  const msgs: Msg[] = [];
  for (const d of devices) {
    const fav = watches.get(d.expo_token) ?? new Set<string>();
    if (d.notify_new) {
      const favNew = newOnes.filter((s) => fav.has(s.club_id) && fresh1(d.expo_token, s, "new"));
      for (const s of favNew.slice(0, 3)) {
        msgs.push({
          to: d.expo_token, sound: "default",
          title: `${s.club_name}が募集を公開`,
          body: `${s.title || s.selection_type || "セレクション"}${s.event_date ? `（${md(s.event_date)}〜）` : ""}`,
          data: { selectionId: s.id },
          log: [{ selection_id: s.id, kind: "new" }],
        });
      }
      const areaNew = newOnes.filter((s) => !fav.has(s.club_id) && d.prefectures.includes(s.prefecture) && fresh1(d.expo_token, s, "new"));
      if (areaNew.length === 1) {
        const s = areaNew[0];
        msgs.push({
          to: d.expo_token, sound: "default",
          title: `新しい募集：${s.club_name}`,
          body: `${s.prefecture}${s.city ? ` ${s.city}` : ""}・${s.title || s.selection_type || "セレクション"}`,
          data: { selectionId: s.id },
          log: [{ selection_id: s.id, kind: "new" }],
        });
      } else if (areaNew.length > 1) {
        const prefs = [...new Set(areaNew.map((s) => s.prefecture))].join("・");
        msgs.push({
          to: d.expo_token, sound: "default",
          title: `${prefs}で新しい募集が${areaNew.length}件`,
          body: areaNew.slice(0, 3).map((s) => s.club_name).join("、") + (areaNew.length > 3 ? " ほか" : ""),
          data: { screen: "list" },
          log: areaNew.map((s) => ({ selection_id: s.id, kind: "new" })),
        });
      }
    }
    if (d.notify_deadline) {
      for (const s of soon.filter((s) => fav.has(s.club_id) && fresh1(d.expo_token, s, "deadline")).slice(0, 3)) {
        msgs.push({
          to: d.expo_token, sound: "default",
          title: s.apply_deadline ? `締切まであと3日：${s.club_name}` : `開催まであと3日：${s.club_name}`,
          body: s.apply_deadline ? `申込締切は${md(s.apply_deadline)}です` : `${md(s.event_date)}に開催${s.venue ? `（${s.venue}）` : ""}`,
          data: { selectionId: s.id },
          log: [{ selection_id: s.id, kind: "deadline" }],
        });
      }
    }
  }

  if (dryRun) return NextResponse.json({ ok: true, dryRun: true, count: msgs.length, sample: msgs.slice(0, 5).map(({ log: _l, ...m }) => m) });
  const result = await send(sb, msgs);
  return NextResponse.json({ ok: true, ...result });
}

async function send(sb: SupabaseClient, msgs: Msg[]) {
  let ok = 0, failed = 0, disabled = 0;
  for (let i = 0; i < msgs.length; i += 100) {
    const batch = msgs.slice(i, i + 100);
    const res = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
      },
      body: JSON.stringify(batch.map(({ log: _l, ...m }) => m)),
    });
    const json = await res.json().catch(() => null);
    const tickets: { status: string; details?: { error?: string } }[] = json?.data ?? [];
    const logRows: { expo_token: string; selection_id: string; kind: string }[] = [];
    const dead: string[] = [];
    batch.forEach((m, j) => {
      const t = tickets[j];
      if (t?.status === "ok") {
        ok++;
        for (const l of m.log) logRows.push({ expo_token: m.to, ...l });
      } else {
        failed++;
        if (t?.details?.error === "DeviceNotRegistered") dead.push(m.to);
      }
    });
    if (logRows.length) await sb.from("app_push_log").upsert(logRows, { onConflict: "expo_token,selection_id,kind" });
    if (dead.length) {
      disabled += dead.length;
      await sb.from("app_devices").update({ active: false }).in("expo_token", [...new Set(dead)]);
    }
  }
  return { sent: ok, failed, disabled };
}
