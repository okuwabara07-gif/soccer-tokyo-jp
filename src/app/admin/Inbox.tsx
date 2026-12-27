"use client";
import { useCallback, useEffect, useState } from "react";
import type { InboxRow } from "@/app/api/admin/inbox/route";

const when = (s: string) => new Date(s).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default function Inbox() {
  const [rows, setRows] = useState<InboxRow[] | null>(null);
  const [fit, setFit] = useState(0);
  const [showDone, setShowDone] = useState(false);
  const [msg, setMsg] = useState("読み込んでいます…");
  const call = useCallback(async (extra: object = {}) => {
    try {
      const r = await fetch("/api/admin/inbox", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: location.hash.slice(1), ...extra }) });
      const d = await r.json();
      if (r.ok) { setRows(d.rows); setFit(d.fitPending); setMsg(""); } else setMsg(d.error);
    } catch { setMsg("通信できませんでした。"); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { call(); }, [call]);
  const list = rows?.filter((r) => showDone || r.status === "new") ?? [];
  const btn = { minHeight: 44, padding: "0 16px", borderRadius: 10, border: "1px solid #b9c1ca", background: "#fff", color: "#16202c", fontWeight: 700, fontSize: 14, cursor: "pointer" } as const;
  return (
    <>
      {msg && <p role="status" style={{ fontSize: 15 }}>{msg}</p>}
      {rows && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          <button type="button" style={btn} aria-pressed={showDone} onClick={() => setShowDone(!showDone)}>{showDone ? "未対応だけ見る" : "対応済みも見る"}</button>
          <button type="button" style={btn} onClick={() => { location.href = `/fit/review${location.hash}`; }}>足と靴の確認（{fit}件待ち）</button>
        </div>
      )}
      {rows && list.length === 0 && <p style={{ fontSize: 15 }}>{showDone ? "連絡はまだありません。" : "未対応の連絡はありません。"}</p>}
      {list.map((r) => (
        <article key={r.from + r.id} style={{ borderTop: "1px solid #d5d9de", padding: "14px 0" }}>
          <div style={{ fontSize: 13, color: "#55606c" }}>{r.kind}・{when(r.created_at)}{r.status === "done" && "・対応済み"}</div>
          <h2 style={{ fontSize: 16, fontWeight: 800, margin: "4px 0", overflowWrap: "anywhere" }}>{r.subject}</h2>
          <p style={{ fontSize: 14, lineHeight: 1.8, margin: "0 0 8px", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{r.body}</p>
          {r.reply && <p style={{ fontSize: 14, margin: "0 0 10px", overflowWrap: "anywhere" }}>返信先：{r.reply}</p>}
          <button type="button" style={btn} onClick={() => call({ id: r.id, from: r.from, action: r.status === "new" ? "done" : "reopen" })}>{r.status === "new" ? "対応済みにする" : "未対応に戻す"}</button>
        </article>
      ))}
    </>
  );
}
