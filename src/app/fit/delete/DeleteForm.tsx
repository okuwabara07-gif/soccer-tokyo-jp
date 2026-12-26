"use client";
import { useState } from "react";
export default function DeleteForm() {
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/fit/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: location.hash.slice(1) }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setDone(true); setMsg("削除しました。図鑑の表示からも数分以内に消えます。"); } else setMsg(d.error || "削除できませんでした。");
    } catch { setMsg("通信できませんでした。もう一度お試しください。"); }
    setBusy(false);
  }
  return <>{!done && <button type="button" onClick={run} disabled={busy} className="kf-btn" style={{ minHeight: 50, width: "100%", background: "#b3261b", color: "#fff", fontSize: 16 }}>{busy ? "削除しています…" : "この記録を削除する"}</button>}{msg && <p role="status" style={{ fontSize: 14, fontWeight: 700 }}>{msg}</p>}</>;
}
