"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type State = { loggedIn: boolean; active: boolean; clubs: { slug: string }[] };

// 1画面に何個並んでも、状態の問い合わせは1回だけ
let cache: Promise<State> | null = null;
const load = () => (cache ??= fetch("/api/remind", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ loggedIn: false, active: false, clubs: [] })));

const MSG: Record<string, string> = { max: "登録できるのは30クラブまでです。", member: "会員になると使えます。", login: "もう一度ログインしてください。" };

export default function RemindButton({ slug }: { slug: string }) {
  const [st, setSt] = useState<State | null>(null);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let live = true;
    load().then((s) => { if (live) { setSt(s); setOn((s.clubs ?? []).some((c) => c.slug === slug)); } });
    return () => { live = false; };
  }, [slug]);

  const style = { padding: "8px 14px", fontSize: 13, minHeight: 44 };
  if (!st?.active) return <Link href="/member" className="kf-btn kf-btn--ghost" style={style}>締切をLINEで受け取る</Link>;

  const toggle = async () => {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/remind", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, on: !on }) });
      const d = await r.json();
      if (r.ok) { setOn(!on); cache = null; setMsg(on ? "お知らせを止めました。" : "登録しました。"); }
      else setMsg(MSG[d.error] ?? "保存できませんでした。もう一度お試しください。");
    } catch { setMsg("保存できませんでした。もう一度お試しください。"); }
    setBusy(false);
  };

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <button type="button" onClick={toggle} disabled={busy} aria-pressed={on} className={`kf-btn ${on ? "kf-btn--primary" : "kf-btn--ghost"}`} style={{ ...style, cursor: "pointer" }}>
        {on ? "お知らせ中（押すと停止）" : "締切をLINEで受け取る"}
      </button>
      <span aria-live="polite" style={{ fontSize: 13 }}>{msg}{msg === "登録しました。" && <Link href="/mypage" style={{ marginLeft: 6, color: "var(--kf-primary)" }}>届くか確認する</Link>}</span>
    </span>
  );
}
