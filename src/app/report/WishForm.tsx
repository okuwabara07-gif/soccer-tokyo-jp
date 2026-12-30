"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const GRADES = ["小4", "小5", "小6", "その他"];
const WANTS = ["費用", "平日の練習", "募集の時期", "チームの雰囲気", "その他"];

function source() {
  const q = new URLSearchParams(window.location.search);
  return { utm_source: q.get("utm_source"), utm_medium: q.get("utm_medium"), utm_campaign: q.get("utm_campaign"), ref: document.referrer };
}
const post = (body: object) =>
  fetch("/api/report-wish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, ...source() }), keepalive: true });

export default function WishForm() {
  const started = useRef(false);
  const viewed = useRef(false);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    post({ event: "view" }).catch(() => {});
  }, []);
  const start = () => {
    if (started.current) return;
    started.current = true;
    post({ event: "start" }).catch(() => {});
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("busy");
    setError("");
    try {
      const r = await post({
        email: f.get("email"), grade: f.get("grade"), city: f.get("city"), want: f.get("want") || null, website_hp: f.get("website_hp"),
        clubs: String(f.get("clubs") || "").split(/[\n、,]/), agree: f.get("agree") === "on",
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "登録できませんでした。時間をおいてお試しください。");
      setState("done");
    } catch (x) {
      setError(x instanceof Error && !/fetch/i.test(x.message) ? x.message : "通信できませんでした。電波の良い所でもう一度お試しください。");
      setState("idle");
    }
  }

  if (state === "done")
    return (
      <div role="status" className="rw-done">
        <strong>登録しました</strong>
        <p>準備ができたら、登録したメールアドレスにお知らせします。</p>
        <Link href="/selection">いまの募集日程を見る</Link>
      </div>
    );

  return (
    <form onSubmit={submit} onFocus={start} className="rw-form">
      <label htmlFor="rw-email">メールアドレス</label>
      <input id="rw-email" name="email" type="email" required autoComplete="email" maxLength={200} />
      <fieldset>
        <legend>お子さんの学年</legend>
        <div className="rw-pick">{GRADES.map((g) => <label key={g}><input type="radio" name="grade" value={g} required /><span>{g}</span></label>)}</div>
      </fieldset>
      <label htmlFor="rw-city">住んでいる市区町村</label>
      <input id="rw-city" name="city" required maxLength={40} placeholder="例：調布市" autoComplete="address-level2" />
      <label htmlFor="rw-clubs">気になるクラブ（任意・5つまで）</label>
      <textarea id="rw-clubs" name="clubs" rows={3} maxLength={320} placeholder="1行に1クラブ" />
      <fieldset>
        <legend>一番知りたいこと（任意）</legend>
        <div className="rw-pick">{WANTS.map((w) => <label key={w}><input type="radio" name="want" value={w} /><span>{w}</span></label>)}</div>
      </fieldset>
      <div aria-hidden="true" style={{ position: "absolute", left: -9999 }}><input name="website_hp" tabIndex={-1} autoComplete="off" /></div>
      <label className="rw-agree">
        <input type="checkbox" name="agree" required />
        <span><Link href="/privacy" target="_blank">個人情報の取り扱い</Link>に同意します。レポートのお知らせと、内容を決めるための集計に使います。</span>
      </label>
      {error && <p role="alert" className="rw-err">{error}</p>}
      <button type="submit" disabled={state === "busy"}>{state === "busy" ? "送信中…" : "無料で希望登録する"}</button>
      <p className="rw-note">お金はかかりません。お子さんの名前も不要です。</p>
    </form>
  );
}
