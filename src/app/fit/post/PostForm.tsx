"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BRANDS, FITS, GRADES, INSTEPS, PAINS, TYPES, WIDTHS, has } from "@/lib/fit-options";
import { shrinkImage } from "@/lib/shrink-image";

const input: React.CSSProperties = { width: "100%", minHeight: 44, border: "1px solid var(--kf-border)", borderRadius: 10, padding: "8px 12px", fontSize: 16, background: "#fff", boxSizing: "border-box" };
const head: React.CSSProperties = { display: "block", fontSize: 14, fontWeight: 700, margin: "0 0 6px", padding: 0 };
const box: React.CSSProperties = { display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, lineHeight: 1.7, minHeight: 44 };
const tick: React.CSSProperties = { width: 22, height: 22, flex: "none", marginTop: 1 };
type Shot = "foot" | "shoe";

function Pick({ label, opts, value, set }: { label: string; opts: Record<string, string>; value: string; set: (v: string) => void }) {
  return (
    <fieldset style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
      <legend style={head}>{label}</legend>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {Object.entries(opts).map(([k, t]) => <button key={k} type="button" className="kf-chip" data-active={value === k} aria-pressed={value === k} onClick={() => set(k)} style={{ minHeight: 44, cursor: "pointer", fontSize: 14 }}>{t}</button>)}
      </div>
    </fieldset>
  );
}

export default function PostForm({ source, band }: { source: string; band: string }) {
  const [f, setF] = useState({ grade_band: has(GRADES, band) ? band : "", width: "", instep: "", foot_cm: "", brand: "", model: "", shoe_type: "", size_cm: "", fit: "", website_hp: "" });
  const [pains, setPains] = useState<string[]>([]);
  const [shots, setShots] = useState<Partial<Record<Shot, string>>>({});
  const [ok, setOk] = useState({ guardian: false, agree: false, photo_public: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [del, setDel] = useState("");
  const [copied, setCopied] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  // 足型診断で撮った写真を、このタブの中だけで引き継ぐ
  useEffect(() => {
    if (source !== "camera") return;
    try {
      const v = sessionStorage.getItem("fit-foot-photo");
      sessionStorage.removeItem("fit-foot-photo");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (v) setShots((p) => ({ ...p, foot: v }));
    } catch {}
  }, [source]);
  useEffect(() => { if (del) top.current?.scrollIntoView({ block: "center" }); }, [del]);

  async function shoot(k: Shot, file?: File) {
    if (!file) return;
    setErr("");
    try { const v = await shrinkImage(file); setShots((p) => ({ ...p, [k]: v })); } catch { setErr("写真を読み込めませんでした。別の写真でお試しください。"); }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    if (!f.grade_band || !f.width || !f.instep || !f.brand || !f.model.trim() || !f.shoe_type || !f.size_cm || !f.fit) return setErr("「任意」以外の項目をすべて入力してください。");
    if (!ok.guardian || !ok.agree) return setErr("保護者であることと、利用への同意にチェックしてください。");
    setBusy(true);
    try {
      const r = await fetch("/api/fit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, ...ok, pains, source, foot_photo: shots.foot, shoe_photo: shots.shoe }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.delete_path) setErr(d.error || "送信できませんでした。時間をおいてお試しください。");
      else setDel(location.origin + d.delete_path);
    } catch { setErr("通信できませんでした。電波の良い場所でもう一度お試しください。"); }
    setBusy(false);
  }

  if (del) return (
    <div ref={top} className="kf-card" style={{ padding: 20 }}>
      <h2 style={{ fontWeight: 800, fontSize: 18, margin: "0 0 8px" }}>記録を受け付けました</h2>
      <p style={{ fontSize: 14, lineHeight: 1.8, margin: "0 0 12px" }}>内容を確認してから図鑑に反映します。下のリンクを保存しておくと、いつでも自分で削除できます。この画面を閉じると、リンクは再表示できません。</p>
      <input readOnly aria-label="削除用リンク" value={del} onFocus={(e) => e.target.select()} style={{ ...input, marginBottom: 10 }} />
      <button type="button" className="kf-btn kf-btn--primary" style={{ minHeight: 48, width: "100%" }} onClick={() => navigator.clipboard.writeText(del).then(() => setCopied(true), () => setErr("コピーできませんでした。リンクを長押ししてコピーしてください。"))}>{copied ? "コピーしました" : "削除用リンクをコピー"}</button>
      {err && <p role="alert" style={{ color: "#b3261b", fontSize: 13 }}>{err}</p>}
      <p style={{ margin: "14px 0 0", textAlign: "center" }}><Link href="/fit" style={{ color: "var(--kf-primary)" }}>図鑑を見る</Link></p>
    </div>
  );

  const any = !!(shots.foot || shots.shoe);
  return (
    <form onSubmit={submit} style={{ background: "#fff", border: "1px solid var(--kf-border)", borderRadius: 14, padding: 18, display: "grid", gap: 20 }}>
      <Pick label="お子さんの学年" opts={GRADES} value={f.grade_band} set={set("grade_band")} />
      <Pick label="足の幅" opts={WIDTHS} value={f.width} set={set("width")} />
      <Pick label="足の甲" opts={INSTEPS} value={f.instep} set={set("instep")} />
      <div><label htmlFor="fc" style={head}>足の長さ cm（任意）</label><input id="fc" type="number" inputMode="decimal" step="0.1" min="12" max="32" style={input} value={f.foot_cm} onChange={(e) => set("foot_cm")(e.target.value)} placeholder="例：22.3" /></div>
      <Pick label="靴の種類" opts={TYPES} value={f.shoe_type} set={set("shoe_type")} />
      <div><label htmlFor="br" style={head}>ブランド</label><select id="br" style={input} value={f.brand} onChange={(e) => set("brand")(e.target.value)}><option value="">選んでください</option>{BRANDS.map((b) => <option key={b}>{b}</option>)}</select></div>
      <div><label htmlFor="mo" style={head}>モデル名</label><input id="mo" style={input} maxLength={50} value={f.model} onChange={(e) => set("model")(e.target.value)} placeholder="例：モナルシーダ NEO SELECT Jr" /></div>
      <div><label htmlFor="sz" style={head}>靴のサイズ cm</label><input id="sz" type="number" inputMode="decimal" step="0.5" min="14" max="32" style={input} value={f.size_cm} onChange={(e) => set("size_cm")(e.target.value)} placeholder="例：23.0" /></div>
      <Pick label="履いた感じ" opts={FITS} value={f.fit} set={set("fit")} />
      <fieldset style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        <legend style={head}>当たる・痛い場所（任意、複数可）</legend>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{Object.entries(PAINS).map(([k, t]) => <button key={k} type="button" className="kf-chip" data-active={pains.includes(k)} aria-pressed={pains.includes(k)} onClick={() => setPains((p) => p.includes(k) ? p.filter((x) => x !== k) : [...p, k])} style={{ minHeight: 44, cursor: "pointer", fontSize: 14 }}>{t}</button>)}</div>
      </fieldset>
      <div>
        <div style={head}>写真（任意）</div>
        <p style={{ fontSize: 13, color: "var(--kf-muted)", lineHeight: 1.7, margin: "0 0 8px" }}>足と靴だけを撮ってください。顔・名前・チーム名・家の様子が写った写真は掲載しません。位置情報は自動で消します。</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {(["foot", "shoe"] as const).map((k) => (
            <div key={k}>
              <label style={{ display: "grid", placeItems: "center", height: 130, border: "1px dashed var(--kf-muted)", borderRadius: 10, cursor: "pointer", overflow: "hidden", fontSize: 14, position: "relative" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {shots[k] ? <img src={shots[k]} alt={k === "foot" ? "選んだ足の写真" : "選んだ靴の写真"} style={{ width: "100%", height: 130, objectFit: "cover" }} /> : k === "foot" ? "足の写真を選ぶ" : "靴の写真を選ぶ"}
                <input type="file" accept="image/*" aria-label={k === "foot" ? "足の写真" : "靴の写真"} onChange={(e) => { shoot(k, e.target.files?.[0]); e.target.value = ""; }} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
              </label>
              {shots[k] && <button type="button" onClick={() => setShots((p) => ({ ...p, [k]: undefined }))} style={{ minHeight: 44, background: "none", border: 0, color: "var(--kf-muted)", textDecoration: "underline", cursor: "pointer" }}>写真を外す</button>}
            </div>
          ))}
        </div>
        {any && <label style={{ ...box, marginTop: 10 }}><input type="checkbox" style={tick} checked={ok.photo_public} onChange={(e) => setOk({ ...ok, photo_public: e.target.checked })} /><span>写真を図鑑で公開してよい（任意）。チェックしない場合、写真は公開せず、足型と靴の相性を調べるためだけに使います。</span></label>}
      </div>
      <input tabIndex={-1} aria-hidden="true" autoComplete="off" value={f.website_hp} onChange={(e) => set("website_hp")(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
      <div style={{ display: "grid", gap: 10 }}>
        <label style={box}><input type="checkbox" style={tick} checked={ok.guardian} onChange={(e) => setOk({ ...ok, guardian: e.target.checked })} /><span>18歳以上の保護者で、お子さんにも記録を送ることを伝えました</span></label>
        <label style={box}><input type="checkbox" style={tick} checked={ok.agree} onChange={(e) => setOk({ ...ok, agree: e.target.checked })} /><span>入力した内容（写真を除く）を、名前なしで図鑑に載せ、集計に使うことと、<a href="/privacy" target="_blank" rel="noopener" style={{ color: "var(--kf-primary)" }}>プライバシーポリシー</a>に同意します</span></label>
      </div>
      {err && <p role="alert" style={{ margin: 0, color: "#b3261b", fontSize: 14, fontWeight: 700 }}>{err}</p>}
      <button type="submit" disabled={busy} className="kf-btn kf-btn--primary" style={{ minHeight: 50, fontSize: 16 }}>{busy ? "送信しています…" : "記録を送る"}</button>
    </form>
  );
}
