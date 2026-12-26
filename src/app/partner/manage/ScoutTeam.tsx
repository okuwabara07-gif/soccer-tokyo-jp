"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { GRADES, INVITES, POSITIONS } from "@/lib/scout-options";
import "../../scout/scout.css";

type Req = { id: string; kind: string; title: string; grade: string; position: string; deadline: string; status: string; entries: { id: string; result: string | null; notified_at: string | null }[] };
type Inv = { id: string; kind: string; event_date: string; event_time: string; venue: string; status: string; player: Card | null; guardian: { name: string; email: string } | null };
type Card = { id?: string; code: string; grade: string; position: string; prefecture?: string; foot?: string; intro?: string | null };
type Entry = { id: string; result: string | null; notified_at: string | null; player: Card; videos: { item: number; score: number | null; video_id: string }[] };
type Found = Card & { videos: { id: string; label: string; sec: number }[] };
type Home = { requests: Req[]; invites: Inv[]; paid: boolean };
const day = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`;

async function api(body: Record<string, unknown>) {
  try {
    const r = await fetch("/api/scout/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json();
    return r.ok ? { ok: true as const, ...j } : { ok: false as const, error: j.error === "locked" ? "時間が過ぎました。ページを開き直して、確認番号を入れてください。" : String(j.error) };
  } catch { return { ok: false as const, error: "通信できませんでした。もう一度お試しください。" }; }
}
type Say = (m: string) => void;

export default function ScoutTeam({ token }: { token: string }) {
  const [gate, setGate] = useState<{ scout: string; unlocked: boolean } | null>(null);
  const [msg, setMsg] = useState(""), [agree, setAgree] = useState(false), [code, setCode] = useState(""), [sent, setSent] = useState("");
  const look = useCallback(async () => { const r = await api({ action: "status", token }); if (r.ok) setGate(r as unknown as { scout: string; unlocked: boolean }); else setMsg(r.error); }, [token]);
  useEffect(() => { void (async () => { await look(); })(); }, [look]);
  const status = <p className="sc-s" role="status">{msg}</p>;
  if (!gate) return <div className="sc">{msg ? status : <p>読み込み中…</p>}</div>;
  if (gate.scout === "none") return <div className="sc"><h2>動画スカウトを使う</h2><p>見たいプレーをお題で出すと、保護者から動画が届きます。子どもの動画を扱うため、運営がチームの確認をしてから始まります。</p>
    <div className="sc-box"><h3>約束ごと</h3><ul><li>動画は選考だけに使い、保存・録画・転送をしません</li><li>選手本人へ直接連絡しません。連絡先を聞き出しません</li><li>所属チームのある選手への声かけは、協会・連盟の決まりを守ります</li><li>確認番号は、選考を担当する大人だけで使います</li></ul>
      <label className="ck"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>チームの責任者として守ります</span></label></div>
    {status}<button className="sc-b p w" disabled={!agree} onClick={async () => { const r = await api({ action: "apply", token, agree }); if (r.ok) await look(); else setMsg(r.error); }}>利用を申し込む</button></div>;
  if (gate.scout === "applied") return <div className="sc"><p className="sc-box">申し込みを受け付けました。運営がチームの確認をしています。</p></div>;
  if (!gate.unlocked) return <div className="sc"><h2>確認番号を入れる</h2><p>登録しているLINEかメールに、6けたの番号を送ります。</p>
    <button className="sc-b w" onClick={async () => { const r = await api({ action: "send_code", token }); setMsg(r.ok ? "" : r.error); if (r.ok) setSent(r.to); }}>{sent ? "番号をもう一度送る" : "番号を送る"}</button>
    {sent && <form onSubmit={async (e) => { e.preventDefault(); const r = await api({ action: "verify", token, code }); setMsg(r.ok ? "" : r.error); if (r.ok) await look(); }}><p>{sent}に送りました。10分以内に入力してください。</p><label>確認番号<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value)} /></label><button className="sc-b p w">開く</button></form>}{status}</div>;
  return <Room />;
}

function Room() {
  const [h, setH] = useState<Home | null>(null), [view, setView] = useState<"list" | "new" | "search" | "invites">("list"), [open, setOpen] = useState(""), [msg, setMsg] = useState("");
  const load = useCallback(async () => { const r = await api({ action: "home" }); if (r.ok) setH(r as unknown as Home); else setMsg(r.error); }, []);
  useEffect(() => { void (async () => { await load(); })(); }, [load]);
  if (!h) return <div className="sc"><p role="status">{msg || "読み込み中…"}</p></div>;
  if (open) return <div className="sc"><Entries id={open} back={() => { setOpen(""); void load(); }} /></div>;
  return <div className="sc"><div className="sc-row" style={{ marginTop: 18 }}>{([["list", "お題と応募"], ["new", "お題を出す"], ["search", "選手をさがす"], ["invites", "招待"]] as const).map(([k, t]) => <button key={k} className="sc-b" aria-pressed={view === k} onClick={() => { setMsg(""); setView(k); }}>{t}</button>)}</div>
    <p className="sc-s" role="status">{msg}</p>
    {view === "list" && (h.requests.length === 0 ? <p className="sc-box">まだお題がありません。「お題を出す」から始められます。</p> : h.requests.map((r) => <div key={r.id} className="sc-box"><h3>{r.title}</h3><p>{r.grade}・{r.position}　締切 {day(r.deadline)}{r.status === "closed" ? "（締切済み）" : ""}</p><p><b>応募 {r.entries.length}人</b>、未判定 {r.entries.filter((e) => !e.result).length}人</p>
      <div className="sc-row"><button className="sc-b p" onClick={() => setOpen(r.id)}>応募を見る</button>{r.status === "open" && <button className="sc-b" onClick={async () => { const x = await api({ action: "close_request", id: r.id }); setMsg(x.ok ? "締め切りました。" : x.error); await load(); }}>いま締め切る</button>}</div></div>))}
    {view === "new" && <NewRequest done={async () => { await load(); setView("list"); setMsg("お題を出しました。"); }} />}
    {view === "search" && (h.paid ? <Search /> : <p className="sc-box">選手をさがす機能は、スタンダードプランから使えます。お題は無料プランでも同時に1件出せます。</p>)}
    {view === "invites" && (h.invites.length === 0 ? <p className="sc-box">まだ招待を送っていません。</p> : h.invites.map((i) => <div key={i.id} className="sc-box"><h3>{i.player ? `${i.player.code}　${i.player.grade}・${i.player.position}` : "登録を消した選手"}</h3><p>{i.kind}　{day(i.event_date)} {i.event_time}　{i.venue}</p><p><b>{{ pending: "返事待ち", accepted: "参加", declined: "辞退" }[i.status]}</b></p>{i.guardian && <p>保護者：{i.guardian.name}　{i.guardian.email}</p>}</div>))}
  </div>;
}

function NewRequest({ done }: { done: () => Promise<void> }) {
  const [f, setF] = useState({ kind: "odai", title: "", detail: "", grade: "小6", position: "指定なし", deadline: "", i0: "", i1: "", i2: "" }), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  async function go(e: FormEvent) { e.preventDefault(); setBusy(true); const r = await api({ action: "create_request", ...f, items: [f.i0, f.i1, f.i2] }); setBusy(false); if (r.ok) await done(); else setErr(r.error); }
  return <form onSubmit={go}><label>種類<select value={f.kind} onChange={set("kind")}><option value="odai">見たいプレーのお題</option><option value="selection">セレクションの一次選考</option></select></label>
    <label>題名<input required maxLength={60} value={f.title} onChange={set("title")} placeholder="例：左足のクロスを見たい" /></label>
    <label>対象の学年<select value={f.grade} onChange={set("grade")}>{[...GRADES, "指定なし"].map((x) => <option key={x}>{x}</option>)}</select></label><label>ポジション<select value={f.position} onChange={set("position")}>{["指定なし", ...POSITIONS].map((x) => <option key={x}>{x}</option>)}</select></label>
    <label>見たいプレー1<input required maxLength={40} value={f.i0} onChange={set("i0")} placeholder="例：1対1の守備を30秒" /></label><label>見たいプレー2（任意）<input maxLength={40} value={f.i1} onChange={set("i1")} /></label><label>見たいプレー3（任意）<input maxLength={40} value={f.i2} onChange={set("i2")} /></label>
    <label>補足（任意）<textarea rows={3} maxLength={400} value={f.detail} onChange={set("detail")} /></label><label>締切（45日以内）<input type="date" required value={f.deadline} onChange={set("deadline")} /></label>
    <p className="sc-m">お題は動画スカウトのページに公開されます。</p><p className="sc-e" role="alert">{err}</p><button className="sc-b p w" disabled={busy}>お題を出す</button></form>;
}

function Watch({ id, title }: { id: string; title: string }) {
  const [url, setUrl] = useState(""), [err, setErr] = useState("");
  if (url) return <video src={url} controls playsInline controlsList="nodownload" aria-label={title} onError={() => { setUrl(""); setErr("もう一度「動画を見る」を押してください。"); }} />;
  return <><button className="sc-b" onClick={async () => { const r = await api({ action: "watch", video_id: id }); if (r.ok && r.url) setUrl(r.url); else setErr(r.ok ? "開けませんでした。" : r.error); }}>動画を見る</button>{err && <p className="sc-e">{err}</p>}</>;
}
const Info = ({ p }: { p: Card }) => <><h3>{p.code}　{p.grade}・{p.position}</h3><p>{p.prefecture}・利き足 {p.foot}</p>{p.intro && <p style={{ whiteSpace: "pre-line" }}>{p.intro}</p>}</>;

function Entries({ id, back }: { id: string; back: () => void }) {
  const [d, setD] = useState<{ request: { title: string; items: string[] }; entries: Entry[] } | null>(null), [msg, setMsg] = useState("");
  const say: Say = setMsg;
  const load = useCallback(async () => { const r = await api({ action: "entries", id }); if (r.ok) setD(r as unknown as typeof d); else setMsg(r.error); }, [id]);
  useEffect(() => { void (async () => { await load(); })(); }, [load]);
  const act = async (b: Record<string, unknown>) => { const r = await api(b); setMsg(r.ok ? "" : r.error); if (r.ok) await load(); };
  const wait = d?.entries.filter((e) => e.result && !e.notified_at).length ?? 0;
  return <><button className="sc-b" style={{ marginTop: 18 }} onClick={back}>一覧に戻る</button><h2>{d?.request.title}</h2><p className="sc-m">合否はチームの方が決めてください。AIは採点しません。</p>
    {d?.entries.length === 0 && <p className="sc-box">まだ応募がありません。</p>}
    {d?.entries.map((e) => <section key={e.id} className="sc-box"><Info p={e.player} />
      {d.request.items.map((x, n) => { const v = e.videos.find((y) => y.item === n); return <div key={n} style={{ marginTop: 14 }}><p><b>{x}</b></p>{v ? <><Watch id={v.video_id} title={x} /><div className="sc-row" role="group" aria-label={`${x}の評価`}>{["もう一歩", "良い", "とても良い"].map((t, k) => <button key={t} className="sc-b" aria-pressed={v.score === k + 1} disabled={!!e.notified_at} onClick={() => act({ action: "score", entry_id: e.id, item: n, score: k + 1 })}>{t}</button>)}</div></> : <p>保護者が動画を消しました。</p>}</div>; })}
      <p style={{ marginTop: 16 }}><b>判定</b>{e.notified_at ? "（連絡済み）" : ""}</p><div className="sc-row">{[["passed", "通過"], ["declined", "見送り"]].map(([k, t]) => <button key={k} className="sc-b" aria-pressed={e.result === k} disabled={!!e.notified_at} onClick={() => act({ action: "decide", entry_id: e.id, result: k })}>{t}</button>)}</div>
      {e.result !== "declined" && <InviteForm player={e.player.id!} say={say} />}</section>)}
    <p className="sc-s" role="status">{msg}</p>
    <button className="sc-b p w" disabled={!wait} onClick={async () => { const r = await api({ action: "notify", id }); setMsg(r.ok ? `${r.count}人の結果を保護者ページに出しました。メールは${r.mailed}件送れました。` : r.error); await load(); }}>{wait ? `${wait}人の結果を保護者へ送る` : "送る結果はありません"}</button></>;
}

function InviteForm({ player, say }: { player: string; say: Say }) {
  const [f, setF] = useState({ kind: INVITES[0], event_date: "", event_time: "", venue: "", reply_by: "" }), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return <details style={{ marginTop: 14 }}><summary><b>招待を送る</b></summary><form onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await api({ action: "invite", player_id: player, ...f }); setBusy(false); const m = r.ok ? (r.mailed ? "招待を送りました。" : "招待を保護者ページに出しました。メールは送れませんでした。") : r.error; setNote(m); say(""); }}>
    <label>内容<select value={f.kind} onChange={set("kind")}>{INVITES.map((x) => <option key={x}>{x}</option>)}</select></label><label>開催日<input type="date" required value={f.event_date} onChange={set("event_date")} /></label><label>時間<input required maxLength={30} value={f.event_time} onChange={set("event_time")} placeholder="例：18:30-20:30" /></label><label>会場<input required maxLength={60} value={f.venue} onChange={set("venue")} /></label><label>返事の期限<input type="date" required value={f.reply_by} onChange={set("reply_by")} /></label>
    <button className="sc-b p w" disabled={busy}>保護者に招待を送る</button><p role="status"><b>{note}</b></p></form></details>;
}

function Search() {
  const [f, setF] = useState({ grade: "", position: "" }), [list, setList] = useState<Found[] | null>(null), [err, setErr] = useState("");
  return <><form onSubmit={async (e) => { e.preventDefault(); const r = await api({ action: "search", ...f }); setErr(r.ok ? "" : r.error); if (r.ok) setList(r.players); }}><label>学年<select value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })}><option value="">すべて</option>{GRADES.map((x) => <option key={x}>{x}</option>)}</select></label><label>ポジション<select value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })}><option value="">すべて</option>{POSITIONS.map((x) => <option key={x}>{x}</option>)}</select></label><button className="sc-b p w">さがす</button></form><p className="sc-e" role="status">{err}</p>
    {list?.length === 0 && <p className="sc-box">条件に合う選手はいません。</p>}
    {list?.map((p) => <section key={p.id} className="sc-box"><Info p={p} />{p.videos.map((v) => <div key={v.id} style={{ marginTop: 12 }}><p><b>{v.label}</b>（{v.sec}秒）</p><Watch id={v.id} title={v.label} /></div>)}<InviteForm player={p.id!} say={() => {}} /></section>)}</>;
}
