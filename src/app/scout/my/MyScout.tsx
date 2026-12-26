"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FEET, GRADES, POSITIONS } from "@/lib/scout-options";
import type { OpenRequest } from "@/lib/scout-requests";

type Player = { id: string; code: string; grade: string; position: string; prefecture: string; foot: string; intro: string | null; guardian_name: string; guardian_email: string; searchable: boolean; hidden_club_ids: string[] };
type Video = { id: string; player_id: string; label: string; sec: number; delete_on: string; url: string | null };
type Entry = { id: string; player_id: string; request_id: string; result: string | null; request: { title: string; club: { name: string } | null } };
type Invite = { id: string; player_id: string; club_id: string; kind: string; event_date: string; event_time: string; venue: string; reply_by: string; status: string; club: { name: string } | null };
type Club = { id: string; name: string; prefecture?: string };
type Data = { loggedIn: boolean; today: string; players: Player[]; videos: Video[]; requests: OpenRequest[]; entries: Entry[]; invites: Invite[]; hiddenClubs: Club[] };

const day = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;
async function post(body: Record<string, unknown>) {
  try {
    const r = await fetch("/api/scout/my", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json();
    return r.ok ? { ok: true as const, ...j } : { ok: false as const, error: String(j.error) };
  } catch { return { ok: false as const, error: "通信できませんでした。電波を確かめて、もう一度お試しください。" }; }
}
// わが子リール（/reel/app）の「提出用」で作った動画を受け取る
function takeDraft(): Promise<File | null> {
  return new Promise((res) => {
    const o = indexedDB.open("kf_scout", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("draft");
    o.onerror = () => res(null);
    o.onsuccess = () => {
      const s = o.result.transaction("draft", "readwrite").objectStore("draft");
      const g = s.get("v");
      g.onsuccess = () => { const b = g.result as Blob | undefined; s.delete("v"); res(b ? new File([b], "teishutsu", { type: b.type }) : null); };
      g.onerror = () => res(null);
    };
  });
}
const lengthOf = (f: File) => new Promise<number>((res) => {
  const v = document.createElement("video"), u = URL.createObjectURL(f);
  const end = (n: number) => { URL.revokeObjectURL(u); res(n); };
  v.preload = "metadata"; v.onerror = () => end(0);
  v.onloadedmetadata = () => {
    if (Number.isFinite(v.duration)) return end(v.duration);
    // Chromeの録画は長さが入っていないので、最後まで送って調べる
    v.ondurationchange = () => { if (Number.isFinite(v.duration)) end(v.duration); };
    v.currentTime = 1e7;
  };
  v.src = u;
});

export default function MyScout({ want, prefs }: { want: string; prefs: string[] }) {
  const [d, setD] = useState<Data | null>(null);
  const [pid, setPid] = useState("");
  const [edit, setEdit] = useState<"" | "new" | "edit">("");
  const [msg, setMsg] = useState("");
  const [draft, setDraft] = useState<File | null>(null);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/scout/my", { cache: "no-store" });
      if (!r.ok) throw 0;
      setD(await r.json());
    } catch { setMsg("読み込めませんでした。ページを開き直してください。"); }
  }, []);
  useEffect(() => { void (async () => { await load(); setDraft(await takeDraft()); })(); }, [load]);
  const act = async (b: Record<string, unknown>, ok: string) => { const r = await post(b); setMsg(r.ok ? ok : r.error); if (r.ok) await load(); return r.ok; };

  if (!d) return <p role="status">{msg || "読み込み中…"}</p>;
  if (!d.loggedIn) return (
    <><h1>保護者ページ</h1><p>保護者の方のLINEでログインしてください。</p>
      <a className="sc-b p w" href={`/api/auth/line/login?redirect=${encodeURIComponent(`/scout/my${want ? `?r=${want}` : ""}`)}`}>LINEでログイン</a>
      <p><Link href="/scout" style={{ textDecoration: "underline" }}>動画スカウトの決まりを読む</Link></p></>
  );
  const p = d.players.find((x) => x.id === pid) ?? d.players[0];
  if (!p || edit) return <PlayerForm p={edit === "edit" ? p : undefined} prefs={prefs} hidden={d.hiddenClubs} back={p ? () => setEdit("") : undefined} done={async () => { setEdit(""); setMsg("保存しました。"); await load(); }} />;

  const videos = d.videos.filter((v) => v.player_id === p.id), entries = d.entries.filter((e) => e.player_id === p.id), invites = d.invites.filter((i) => i.player_id === p.id);
  const fits = d.requests.filter((r) => (r.grade === "指定なし" || r.grade === p.grade) && (r.position === "指定なし" || r.position === p.position) && !p.hidden_club_ids.includes(r.club_id) && !entries.some((e) => e.request_id === r.id)).sort((a, b) => Number(b.id === want) - Number(a.id === want));
  return (
    <>
      <h1>保護者ページ</h1>
      {d.players.length > 1 && <label>選手<select value={p.id} onChange={(e) => setPid(e.target.value)}>{d.players.map((x) => <option key={x.id} value={x.id}>{x.grade}・{x.position}（{x.code}）</option>)}</select></label>}
      <div className="sc-box"><h3>{p.grade}・{p.position}（番号 {p.code}）</h3><p>{p.searchable ? "確認済みの有料プランのチームからも、さがせる状態です" : "応募したチームだけが見られます"}</p>
        <div className="sc-row"><button className="sc-b" onClick={() => setEdit("edit")}>登録内容を変える</button><button className="sc-b" onClick={() => setEdit("new")}>きょうだいを追加</button></div></div>
      <p className="sc-s" role="status">{msg}</p>

      {invites.length > 0 && <h2>届いた招待</h2>}
      {invites.map((i) => <InviteCard key={i.id} i={i} late={i.reply_by < d.today} act={act} />)}

      <h2>動画（{videos.length}/10本）</h2>
      <Upload key={p.id} player={p.id} draft={draft} done={async () => { setDraft(null); setMsg("動画を追加しました。"); await load(); }} />
      {videos.map((v) => <div key={v.id} className="sc-box"><h3>{v.label}</h3><p className="sc-m">{v.sec}秒・{day(v.delete_on)}を過ぎると自動で消えます</p>{v.url && <video src={v.url} controls playsInline preload="none" />}<div className="sc-row"><Danger label="この動画を消す" ask="応募先からも見られなくなります。消しますか？" go={() => act({ action: "delete_video", id: v.id }, "動画を消しました。")} /></div></div>)}

      <h2>応募できるお題</h2>
      {fits.length === 0 && <p className="sc-box">いま{p.grade}・{p.position}が応募できるお題はありません。</p>}
      {fits.map((r) => <Submit key={r.id} r={r} videos={videos} open={r.id === want} go={(vids) => act({ action: "submit", player_id: p.id, request_id: r.id, videos: vids }, "応募しました。結果はこのページとメールでお知らせします。")} />)}

      {entries.length > 0 && <h2>応募したお題</h2>}
      {entries.map((e) => <div key={e.id} className="sc-box"><h3>{e.request?.title}</h3><p>{e.request?.club?.name}</p><p><b>{e.result === "passed" ? "通過" : e.result === "declined" ? "今回は見送り" : "選考中"}</b></p>
        {e.result === "passed" && <p>チームから招待が届くと、このページに表示されます。</p>}
        {!e.result && <div className="sc-row"><Danger label="応募を取り消す" ask="チームは動画を見られなくなります。取り消しますか？" go={() => act({ action: "withdraw", id: e.id }, "応募を取り消しました。")} /></div>}</div>)}

      <h2>困ったとき</h2>
      <Report act={act} />
      <div className="sc-row"><Danger label="この選手の登録をすべて消す" ask="登録・動画・応募・招待がすべて消え、元に戻せません。消しますか？" go={() => act({ action: "delete_player", id: p.id }, "すべて消しました。")} /></div>
    </>
  );
}

function Danger({ label, ask, go }: { label: string; ask: string; go: () => Promise<unknown> }) {
  const [on, setOn] = useState(false), [busy, setBusy] = useState(false);
  if (!on) return <button className="sc-b d" onClick={() => setOn(true)}>{label}</button>;
  return <div role="group" aria-label={label}><p>{ask}</p><div className="sc-row"><button className="sc-b d" disabled={busy} onClick={async () => { setBusy(true); await go(); setBusy(false); setOn(false); }}>はい</button><button className="sc-b" onClick={() => setOn(false)}>やめる</button></div></div>;
}

function InviteCard({ i, late, act }: { i: Invite; late: boolean; act: (b: Record<string, unknown>, ok: string) => Promise<boolean> }) {
  return <div className="sc-box"><h3>{i.club?.name}から{i.kind}の招待</h3><p>{day(i.event_date)} {i.event_time}<br />会場：{i.venue}</p>
    {i.status !== "pending" ? <p><b>{i.status === "accepted" ? "受けると返事をしました" : "お断りしました"}</b></p> : late ? <p>返事の期限が過ぎました。</p> : <>
      <p>返事の期限：{day(i.reply_by)}</p><p className="sc-m">受けると、保護者のお名前とメールアドレスがこのチームに伝わります。</p>
      <div className="sc-row"><button className="sc-b p" onClick={() => act({ action: "answer", id: i.id, answer: "accepted" }, "受けると返事をしました。")}>受ける</button><button className="sc-b" onClick={() => act({ action: "answer", id: i.id, answer: "declined" }, "お断りの返事をしました。")}>断る</button></div></>}
    <details style={{ marginTop: 10 }}><summary>このチームのことを運営に知らせる</summary><Report club={i.club_id} act={act} /></details></div>;
}

function Report({ club, act }: { club?: string; act: (b: Record<string, unknown>, ok: string) => Promise<boolean> }) {
  const [t, setT] = useState("");
  return <form onSubmit={async (e) => { e.preventDefault(); if (await act({ action: "report", club_id: club, detail: t }, "運営に送りました。")) setT(""); }}><label>運営に知らせる<textarea rows={3} maxLength={1000} required value={t} onChange={(e) => setT(e.target.value)} /></label><button className="sc-b" style={{ marginTop: 8 }}>送る</button></form>;
}

function Upload({ player, draft, done }: { player: string; draft: File | null; done: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null), [label, setLabel] = useState(""), [st, setSt] = useState(""), [pc, setPc] = useState(-1);
  const f = file ?? draft;
  async function send() {
    if (!f) return;
    setSt("動画を確認しています…"); setPc(0);
    const sec = await lengthOf(f);
    const stop = (m: string) => { setSt(m); setPc(-1); };
    if (!sec) return stop("この動画は読み込めませんでした。別の動画を選んでください。");
    if (Math.round(sec) > 90) return stop(`${Math.round(sec)}秒あります。90秒以内にしてください。わが子リールの「提出用」で切り出せます。`);
    if (f.size > 52428800) return stop(`${Math.ceil(f.size / 1048576)}MBあります。50MBまで送れます。わが子リールの「提出用」で軽くできます。`);
    const mime = f.type.split(";")[0];
    const u = await post({ action: "upload_url", player_id: player, sec: Math.max(1, Math.round(sec)), bytes: f.size, mime, label });
    if (!u.ok) return stop(u.error);
    setSt("送っています。このページを閉じないでください。");
    const ok = await new Promise<boolean>((res) => { const x = new XMLHttpRequest(); x.open("PUT", u.url); x.setRequestHeader("Content-Type", mime); x.upload.onprogress = (e) => setPc(Math.round((e.loaded / e.total) * 100)); x.onload = () => res(x.status < 300); x.onerror = () => res(false); x.send(f); });
    const r = ok ? await post({ action: "upload_done", id: u.id }) : null;
    if (!r?.ok) { await post({ action: "delete_video", id: u.id }); return stop("送れませんでした。もう一度お試しください。"); }
    setFile(null); setLabel(""); stop(""); await done();
  }
  return <div className="sc-box"><h3>動画を追加</h3><p className="sc-m">90秒・50MBまで。横向きがおすすめです。ほかの子の顔や名前が分からない動画にしてください。</p>
    {draft && !file && <p><b>わが子リールで作った提出用の動画があります。</b></p>}
    <label>動画を選ぶ<input type="file" accept="video/mp4,video/quicktime,video/webm" style={{ display: "block", width: "100%", minHeight: 48, marginTop: 4 }} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
    <label>動画の題名<input value={label} maxLength={30} placeholder="例：右サイドの1対1" onChange={(e) => setLabel(e.target.value)} /></label>
    <p role="status" className={pc < 0 && st ? "sc-e" : ""}>{st}{pc > 0 ? ` ${pc}%` : ""}</p>
    <button className="sc-b p w" disabled={!f || pc >= 0} onClick={send}>この動画を追加する</button>
    <Link className="sc-b w" href="/reel/app?mode=submit">試合動画から提出用を作る</Link></div>;
}

function Submit({ r, videos, open, go }: { r: OpenRequest; videos: Video[]; open: boolean; go: (v: string[]) => Promise<boolean> }) {
  const [v, setV] = useState<string[]>(r.items.map(() => "")), [ok, setOk] = useState(false), [busy, setBusy] = useState(false);
  return <details className="sc-box" open={open}><summary><b>{r.title}</b>　{r.club?.name}　締切 {day(r.deadline)}</summary>
    {r.detail && <p style={{ whiteSpace: "pre-line" }}>{r.detail}</p>}
    {videos.length === 0 ? <p>先に、上の「動画を追加」から動画を入れてください。</p> : <>
      {r.items.map((x, n) => <label key={x}>{x}<select value={v[n]} onChange={(e) => setV(v.map((y, k) => (k === n ? e.target.value : y)))}><option value="">動画を選ぶ</option>{videos.map((y) => <option key={y.id} value={y.id}>{y.label}（{y.sec}秒）</option>)}</select></label>)}
      <label className="ck"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>この動画と、番号・学年・ポジション・都道府県・利き足・紹介文を{r.club?.name}に見せることに同意します</span></label>
      <button className="sc-b p w" disabled={!ok || busy || v.some((x) => !x)} onClick={async () => { setBusy(true); await go(v); setBusy(false); }}>応募する</button></>}
  </details>;
}

function PlayerForm({ p, prefs, hidden, back, done }: { p?: Player; prefs: string[]; hidden: Club[]; back?: () => void; done: () => Promise<void> }) {
  const [f, setF] = useState({ grade: p?.grade ?? "", position: p?.position ?? "", foot: p?.foot ?? "", prefecture: p?.prefecture ?? "", intro: p?.intro ?? "", guardian_name: p?.guardian_name ?? "", guardian_email: p?.guardian_email ?? "", searchable: p?.searchable ?? false, consent: false });
  const [hide, setHide] = useState<Club[]>(p ? hidden.filter((h) => p.hidden_club_ids.includes(h.id)) : []);
  const [q, setQ] = useState(""), [found, setFound] = useState<Club[] | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const sel = (k: "grade" | "position" | "foot" | "prefecture", t: string, list: string[]) => <label>{t}<select required value={f[k]} onChange={set(k)}><option value="">選ぶ</option>{list.map((x) => <option key={x}>{x}</option>)}</select></label>;
  async function find() { const r = await fetch(`/api/scout/clubs?q=${encodeURIComponent(q)}`).catch(() => null); setFound(r?.ok ? (await r.json()).clubs : []); }
  async function save(e: FormEvent) { e.preventDefault(); setBusy(true); const r = await post({ action: "save_player", id: p?.id, ...f, hidden_club_ids: hide.map((h) => h.id) }); setBusy(false); if (r.ok) await done(); else setErr(r.error); }
  return <form onSubmit={save}><h1>{p ? "登録内容を変える" : "選手を登録する"}</h1><p>保護者の方が入力してください。お子さんの名前や学校名は聞きません。</p>
    {sel("grade", "学年", GRADES)}{sel("position", "ポジション", POSITIONS)}{sel("foot", "利き足", FEET)}{sel("prefecture", "お住まいの都道府県", prefs)}
    <label>紹介文（任意・200字まで）<textarea rows={3} maxLength={200} value={f.intro} onChange={set("intro")} placeholder="例：左サイドでの1対1が得意です" /></label><p className="sc-m">名前・学校名・練習場所・連絡先は書かないでください。</p>
    <label>保護者のお名前<input required autoComplete="name" maxLength={40} value={f.guardian_name} onChange={set("guardian_name")} /></label>
    <label>保護者のメールアドレス<input required type="email" autoComplete="email" maxLength={120} value={f.guardian_email} onChange={set("guardian_email")} /></label><p className="sc-m">お名前とメールは、招待を受けたチームにだけ伝わります。</p>
    <div className="sc-box"><h3>見せたくないチーム</h3><p className="sc-m">今のチームなどを選ぶと、動画も登録も見えなくなります。</p>
      {hide.map((h) => <div key={h.id} className="sc-row" style={{ alignItems: "center" }}><span>{h.name}</span><button type="button" className="sc-b" onClick={() => setHide(hide.filter((x) => x.id !== h.id))}>外す</button></div>)}
      <label>チーム名でさがす（2文字以上）<input value={q} onChange={(e) => setQ(e.target.value)} /></label><button type="button" className="sc-b" style={{ marginTop: 8 }} onClick={find}>さがす</button>
      {found?.length === 0 && <p>見つかりませんでした。</p>}<div className="sc-row">{found?.filter((c) => !hide.some((h) => h.id === c.id)).map((c) => <button type="button" className="sc-b" key={c.id} onClick={() => setHide([...hide, c])}>{c.name}（{c.prefecture}）を追加</button>)}</div></div>
    <label className="ck"><input type="checkbox" checked={f.searchable} onChange={(e) => setF({ ...f, searchable: e.target.checked })} /><span>応募していない確認済みのチームにも、選手をさがす画面で動画を見せる（あとで変えられます）</span></label>
    <label className="ck"><input type="checkbox" required checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /><span>私は保護者です。子ども本人とも話し、<a href="/scout" target="_blank" style={{ textDecoration: "underline" }}>決まり</a>と<a href="/privacy" target="_blank" style={{ textDecoration: "underline" }}>プライバシーポリシー</a>に同意します</span></label>
    <p className="sc-e" role="alert">{err}</p><button className="sc-b p w" disabled={busy}>{busy ? "保存中…" : "保存する"}</button>{back && <button type="button" className="sc-b w" onClick={back}>やめる</button>}</form>;
}
