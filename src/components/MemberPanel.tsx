"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Remind = { active: boolean; friend: boolean | null; clubs: { slug: string; name: string }[] };
type Sub = { has: boolean; canceling: boolean; until: string | null };
const FRIEND_URL = "https://line.me/R/ti/p/@641jwqts";
const post = (url: string, body: object) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// マイページ：締切のお知らせの設定と、月額会員の解約
export default function MemberPanel() {
  const [rem, setRem] = useState<Remind | null>(null);
  const [sub, setSub] = useState<Sub | null>(null);
  const [msg, setMsg] = useState("");
  const [subMsg, setSubMsg] = useState("");
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/remind?friend=1", { cache: "no-store" }).then((x) => x.json()).catch(() => null);
    if (r && Array.isArray(r.clubs)) setRem(r);
  }, []);
  useEffect(() => {
    // 表示後に本人の設定を読み込む
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    fetch("/api/subscription", { cache: "no-store" }).then((x) => x.json()).then((s) => { if (typeof s.has === "boolean") setSub(s); }).catch(() => {});
  }, [load]);

  const remove = async (slug: string) => {
    const r = await post("/api/remind", { slug, on: false });
    setMsg(r.ok ? "お知らせを止めました。" : "変更できませんでした。もう一度お試しください。");
    if (r.ok) load();
  };
  const test = async () => {
    setBusy(true); setMsg("");
    const r = await post("/api/remind", { test: true }).catch(() => null);
    setMsg(r?.ok ? "LINEに確認の1通を送りました。" : r?.status === 429 ? "確認できるのは1日3回までです。" : "送れませんでした。公式LINEを友だち追加してから、もう一度お試しください。");
    setBusy(false);
  };
  const change = async (action: "cancel" | "resume") => {
    setBusy(true); setSubMsg("");
    const r = await post("/api/subscription", { action }).catch(() => null);
    const d = r?.ok ? await r.json() : null;
    if (d) { setSub(d); setSubMsg(action === "cancel" ? "解約を受け付けました。" : "継続に戻しました。"); }
    else setSubMsg("手続きできませんでした。お問い合わせからご連絡ください。");
    setAsk(false); setBusy(false);
  };

  if (!rem?.active && !sub?.has && !rem?.clubs.length) return null;
  const until = sub?.until ? new Date(sub.until).toLocaleDateString("ja-JP") : "";
  const btn = { padding: "10px 16px", minHeight: 44, fontSize: 14, cursor: "pointer" } as const;

  return (
    <div style={{ display: "grid", gap: 12, marginBottom: 18 }}>
      {rem && (rem.active || rem.clubs.length > 0) && (
        <section className="kf-card" style={{ padding: 18 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 8px" }}>締切のお知らせ（LINE）</h2>
          {rem.active && rem.friend === false && (
            <p style={{ fontSize: 14, margin: "0 0 12px", lineHeight: 1.7 }}>
              まだ届きません。先に公式LINEを友だち追加してください。<br />
              <a href={FRIEND_URL} target="_blank" rel="noopener noreferrer" className="kf-btn kf-btn--primary" style={{ ...btn, marginTop: 8 }}>友だち追加する</a>
            </p>
          )}
          {rem.clubs.length === 0 ? (
            <p style={{ fontSize: 14, margin: 0, lineHeight: 1.7 }}>お知らせするクラブが、まだありません。<Link href="/clubs" style={{ color: "var(--kf-primary)" }}>クラブを探す</Link></p>
          ) : (
            <>
              <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "0 0 6px", lineHeight: 1.7 }}>新しい募集が載ったとき、締切の7日前と3日前にお知らせします。</p>
              {rem.clubs.map((c) => (
                <div key={c.slug} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, borderTop: "1px solid var(--kf-border)", fontSize: 14 }}>
                  <Link href={`/clubs/${c.slug}`} style={{ color: "inherit", padding: "12px 0" }}>{c.name}</Link>
                  <button type="button" onClick={() => remove(c.slug)} aria-label={`${c.name}のお知らせを止める`} style={{ border: "none", background: "none", color: "var(--kf-muted)", textDecoration: "underline", minHeight: 44, cursor: "pointer", whiteSpace: "nowrap" }}>止める</button>
                </div>
              ))}
            </>
          )}
          {rem.active && <button type="button" onClick={test} disabled={busy} className="kf-btn kf-btn--ghost" style={{ ...btn, marginTop: 12 }}>届くか確認する</button>}
          <p aria-live="polite" style={{ fontSize: 13, margin: "8px 0 0" }}>{msg}</p>
        </section>
      )}
      {sub?.has && (
        <section className="kf-card" style={{ padding: 18 }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 8px" }}>月額会員の契約</h2>
          <p style={{ fontSize: 14, margin: "0 0 10px" }}>{sub.canceling ? `${until}で終わります。それまでは使えます。` : `次の更新日は${until}です。`}</p>
          {sub.canceling ? <button type="button" onClick={() => change("resume")} disabled={busy} className="kf-btn kf-btn--ghost" style={btn}>解約を取り消す</button>
            : ask ? (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" onClick={() => change("cancel")} disabled={busy} className="kf-btn kf-btn--primary" style={btn}>{until}で解約する</button>
                <button type="button" onClick={() => setAsk(false)} className="kf-btn kf-btn--ghost" style={btn}>続ける</button>
              </div>
            ) : <button type="button" onClick={() => setAsk(true)} className="kf-btn kf-btn--ghost" style={btn}>解約する</button>}
          <p aria-live="polite" style={{ fontSize: 13, margin: "8px 0 0" }}>{subMsg}</p>
        </section>
      )}
    </div>
  );
}
