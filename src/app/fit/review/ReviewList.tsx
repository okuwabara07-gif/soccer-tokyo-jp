"use client";
import { useCallback, useEffect, useState } from "react";
import type { FitRow } from "@/lib/fit";
import { FITS, GRADES, INSTEPS, PAINS, TYPES, WIDTHS } from "@/lib/fit-options";

// 鍵はURLの # 以降から読む（サーバーの記録に残らない）。写真も鍵をヘッダーに付けて読み込む。
function Photo({ id, kind }: { id: string; kind: "foot" | "shoe" }) {
  const [src, setSrc] = useState("");
  const [ng, setNg] = useState(false);
  useEffect(() => {
    let url = "", off = false;
    fetch(`/api/fit/photo/${id}/${kind}`, { headers: { "x-review-key": location.hash.slice(1) }, cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(); return r.blob(); })
      .then((b) => { if (!off) { url = URL.createObjectURL(b); setSrc(url); } })
      .catch(() => { if (!off) setNg(true); });
    return () => { off = true; if (url) URL.revokeObjectURL(url); };
  }, [id, kind]);
  if (ng) return <span>写真を読み込めませんでした</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt={kind === "foot" ? "足" : "靴"} style={{ width: "48%", objectFit: "contain" }} /> : <span>読み込み中…</span>;
}

export default function ReviewList() {
  const [rows, setRows] = useState<FitRow[] | null>(null);
  const [msg, setMsg] = useState("読み込んでいます…");
  const call = useCallback(async (extra: object = {}) => {
    try {
      const r = await fetch("/api/fit/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: location.hash.slice(1), ...extra }) });
      const d = await r.json();
      if (r.ok) { setRows(d.rows); setMsg(""); } else setMsg(d.error);
    } catch { setMsg("通信できませんでした。"); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { call(); }, [call]);
  const btn = (id: string, action: string, label: string, bg: string) => <button type="button" onClick={() => { if (action !== "reject" || confirm("掲載せず、写真も消します。よろしいですか？")) call({ id, action }); }} style={{ minHeight: 44, padding: "0 14px", border: 0, borderRadius: 10, background: bg, color: "#fff", fontWeight: 700, cursor: "pointer" }}>{label}</button>;
  return (
    <>
      {msg && <p role="status">{msg}</p>}
      {rows?.length === 0 && <p>確認待ちの記録はありません。</p>}
      {rows?.map((r) => (
        <article key={r.id} style={{ border: "1px solid #d5d9de", borderRadius: 12, padding: 12, marginBottom: 14, background: "#fff" }}>
          <b>{r.status === "pending" ? "【確認待ち】" : "【掲載中】"}{r.brand} {r.model}</b>
          <p style={{ fontSize: 14, lineHeight: 1.8, margin: "4px 0" }}>{TYPES[r.shoe_type]}・{Number(r.size_cm).toFixed(1)}cm・{FITS[r.fit]}／{GRADES[r.grade_band]}・{WIDTHS[r.width]}・{INSTEPS[r.instep]}{r.pains.length ? `／当たる：${r.pains.map((p) => PAINS[p as keyof typeof PAINS]).join("・")}` : ""}<br />写真の公開：{r.foot_path || r.shoe_path ? (r.photo_public ? "同意あり" : "非公開") : "写真なし"}</p>
          <div style={{ display: "flex", gap: 8 }}>{(["foot", "shoe"] as const).map((k) => r[`${k}_path`] && <Photo key={k} id={r.id} kind={k} />)}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            {r.status === "pending" && btn(r.id, "approve", r.photo_public ? "写真つきで載せる" : "載せる", "#168342")}
            {r.photo_public && btn(r.id, "private", "写真なしで載せる", "#4b5563")}
            {btn(r.id, "reject", r.status === "pending" ? "載せない" : "取り下げる", "#b3261b")}
          </div>
        </article>
      ))}
    </>
  );
}
