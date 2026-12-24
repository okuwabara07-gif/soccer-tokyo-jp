"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import LineAddPanel from "@/components/LineAddPanel";
import { TYPES, QUESTIONS, decideType, luckyFor, PREF_OPTIONS, type TypeId } from "@/lib/uranai";

const SITE = "https://soccer-selection.jp";
type Step = "start" | "q" | "month" | "result";

export default function UranaiClient({ initialType }: { initialType: TypeId | null }) {
  const [step, setStep] = useState<Step>(initialType ? "result" : "start");
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [birthMonth, setBirthMonth] = useState<number | null>(null);
  const [pref, setPref] = useState("");
  const [typeId, setTypeId] = useState<TypeId | null>(initialType);
  const [shared, setShared] = useState(!!initialType); // 共有URLから来た（自分で占っていない）
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step, qi]);

  const choose = (i: number) => {
    const next = [...answers.slice(0, qi), i];
    setAnswers(next);
    if (qi < QUESTIONS.length - 1) setQi(qi + 1);
    else setStep("month");
  };

  const finish = () => {
    setTypeId(decideType(answers));
    setShared(false);
    setStep("result");
  };

  const restart = () => {
    setAnswers([]);
    setQi(0);
    setBirthMonth(null);
    setTypeId(null);
    setShared(false);
    window.history.replaceState(null, "", "/uranai");
    setStep("q");
  };

  const t = typeId ? TYPES[typeId] : null;
  const shareUrl = t ? `${SITE}/uranai?t=${t.id}` : `${SITE}/uranai`;
  const shareText = t ? `うちの子は「${t.name}」でした！ ${t.catch}｜わが子のサッカータイプ占い` : "";
  const lucky = birthMonth ? luckyFor(birthMonth) : null;
  const prefName = PREF_OPTIONS.find((p) => p.slug === pref)?.name;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 560 }}>
        {step === "start" && (
          <>
            <div style={{ borderRadius: "var(--kf-radius-lg)", overflow: "hidden", background: "linear-gradient(135deg,#168342,#0F6A34)", color: "#fff", padding: "28px 22px", marginBottom: 16, position: "relative" }}>
              <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.9, marginBottom: 6 }}>保護者向け・1分でできる</div>
              <h1 style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.35, margin: 0 }}>わが子の<br />サッカータイプ占い</h1>
              <p style={{ fontSize: 14, lineHeight: 1.8, margin: "12px 0 0", opacity: 0.95 }}>
                ふだんの様子についての5つの質問から、8つのタイプのどれに近いかを占います。合いそうなポジションや、今日から使える声かけのヒントもわかります。
              </p>
              <div style={{ position: "absolute", right: -18, bottom: -26, fontSize: 120, fontWeight: 900, opacity: 0.08 }}>⚽</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 18 }}>
              {Object.values(TYPES).map((x) => (
                <div key={x.id} style={{ background: "var(--kf-surface)", border: "1px solid var(--kf-border)", borderRadius: 12, padding: "10px 4px", textAlign: "center" }}>
                  <div style={{ width: 34, height: 34, margin: "0 auto 4px", borderRadius: "50%", background: x.color, color: "#fff", fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>{x.mark}</div>
                  <div style={{ fontSize: 10, fontWeight: 700, lineHeight: 1.3 }}>{x.name.replace("タイプ", "")}</div>
                </div>
              ))}
            </div>
            <button onClick={() => setStep("q")} className="kf-btn kf-btn--primary" style={{ width: "100%", padding: "16px", fontSize: 17, fontWeight: 800 }}>
              占ってみる
            </button>
            <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.7, marginTop: 14 }}>
              お子さんの名前や生年月日は入力しません。答えはこの画面の中だけで使い、どこにも送信・保存しません。
            </p>
          </>
        )}

        {step === "q" && (
          <>
            <Progress now={qi + 1} total={QUESTIONS.length + 1} />
            <div className="kf-card" style={{ padding: 20 }}>
              <div style={{ fontSize: 13, color: "var(--kf-primary)", fontWeight: 800, marginBottom: 6 }}>Q{qi + 1}</div>
              <h2 style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.5, margin: "0 0 16px" }}>{QUESTIONS[qi].q}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {QUESTIONS[qi].options.map((o, i) => (
                  <button key={o.label} onClick={() => choose(i)} className={`kf-btn ${answers[qi] === i ? "kf-btn--primary" : "kf-btn--ghost"}`} style={{ padding: "14px 16px", textAlign: "left", fontWeight: 700, fontSize: 15 }}>
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
            {qi > 0 && (
              <button onClick={() => setQi(qi - 1)} style={backBtn}>← ひとつ前の質問へ</button>
            )}
          </>
        )}

        {step === "month" && (
          <>
            <Progress now={QUESTIONS.length + 1} total={QUESTIONS.length + 1} />
            <div className="kf-card" style={{ padding: 20 }}>
              <div style={{ fontSize: 13, color: "var(--kf-primary)", fontWeight: 800, marginBottom: 6 }}>さいごに</div>
              <h2 style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.5, margin: "0 0 6px" }}>お子さんの誕生月は？</h2>
              <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "0 0 14px" }}>「今月のラッキー練習」を占います（タイプには影響しません）</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <button key={m} onClick={() => setBirthMonth(m)} className={`kf-btn ${birthMonth === m ? "kf-btn--primary" : "kf-btn--ghost"}`} style={{ padding: "12px 0", fontWeight: 700 }}>
                    {m}月
                  </button>
                ))}
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 800, margin: "20px 0 8px" }}>お住まいの地域（任意）</h3>
              <select value={pref} onChange={(e) => setPref(e.target.value)} style={{ width: "100%", padding: "12px", borderRadius: 10, border: "1px solid var(--kf-border)", fontSize: 15, background: "#fff" }}>
                <option value="">選ばない</option>
                {PREF_OPTIONS.map((p) => (
                  <option key={p.slug} value={p.slug}>{p.name}</option>
                ))}
              </select>
              <button onClick={finish} disabled={!birthMonth} className="kf-btn kf-btn--primary" style={{ width: "100%", padding: "15px", fontSize: 16, fontWeight: 800, marginTop: 20, opacity: birthMonth ? 1 : 0.5 }}>
                結果を見る
              </button>
            </div>
            <button onClick={() => { setQi(QUESTIONS.length - 1); setStep("q"); }} style={backBtn}>← ひとつ前の質問へ</button>
          </>
        )}

        {step === "result" && t && (
          <>
            {shared && <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "0 0 10px" }}>友だちから届いた占い結果です</p>}
            <div style={{ borderRadius: "var(--kf-radius-lg)", background: t.color, color: "#fff", padding: "26px 22px", textAlign: "center", boxShadow: "var(--kf-shadow)" }}>
              <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.9 }}>{shared ? "この子は…" : "お子さんは…"}</div>
              <div style={{ width: 84, height: 84, margin: "12px auto", borderRadius: "50%", background: "rgba(255,255,255,.18)", border: "3px solid rgba(255,255,255,.7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 900 }}>{t.mark}</div>
              <h1 style={{ fontSize: 26, fontWeight: 900, margin: "0 0 6px" }}>{t.name}</h1>
              <p style={{ fontSize: 15, fontWeight: 700, margin: 0, lineHeight: 1.6 }}>{t.catch}</p>
            </div>

            {shared ? (
              <div className="kf-card" style={{ padding: 20, marginTop: 14, textAlign: "center" }}>
                <p style={{ fontSize: 15, fontWeight: 700, margin: "0 0 12px" }}>うちの子は何タイプ？ 1分で占えます</p>
                <button onClick={restart} className="kf-btn kf-btn--primary" style={{ width: "100%", padding: "15px", fontSize: 16, fontWeight: 800 }}>うちの子も占ってみる</button>
              </div>
            ) : null}

            <Section title="こんな一面がありそう">
              <p style={pText}>{t.about}</p>
              <ul style={{ margin: "10px 0 0", paddingLeft: 20, lineHeight: 1.9, fontSize: 15 }}>
                {t.goodAt.map((g) => <li key={g}>{g}</li>)}
              </ul>
            </Section>

            <Section title="合いそうなポジション">
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {t.positions.map((p) => (
                  <Link key={p.label} href={p.href} className="kf-chip" style={{ padding: "8px 14px", borderRadius: 999, background: "var(--kf-primary-soft)", color: "var(--kf-primary-dark)", fontWeight: 800, fontSize: 14, textDecoration: "none" }}>{p.label} →</Link>
                ))}
              </div>
              <p style={{ fontSize: 12, color: "var(--kf-muted)", margin: "10px 0 0", lineHeight: 1.7 }}>小学生のうちは、いろいろなポジションを経験することで得意なことが見つかることも多いです。</p>
            </Section>

            {!shared && (
              <>
                <Section title="今日から使える声かけ">
                  <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9, fontSize: 15 }}>
                    {t.koekake.map((k) => <li key={k}>{k}</li>)}
                  </ul>
                  <div style={{ marginTop: 12, background: "#FFF5F5", borderRadius: 10, padding: "10px 12px", fontSize: 14 }}>
                    <b style={{ color: "var(--kf-danger)" }}>言いがちだけど控えたいひと言：</b>{t.ngWord}
                  </div>
                </Section>

                {lucky && (
                  <Section title={`${lucky.month}月のラッキー練習`}>
                    <p style={{ ...pText, fontWeight: 800, fontSize: 16 }}>{lucky.practice}</p>
                    <p style={{ ...pText, marginTop: 6 }}>ラッキーアイテム：{lucky.item}</p>
                  </Section>
                )}

                <Section title="あわせて読みたい">
                  <Link href={t.column.href} style={linkRow}>{t.column.label} →</Link>
                  {pref && prefName ? (
                    <Link href={`/area/${pref}`} style={linkRow}>{prefName}のジュニアユース一覧を見る →</Link>
                  ) : (
                    <Link href="/area" style={linkRow}>地域からジュニアユースを探す →</Link>
                  )}
                  <Link href="/life" style={linkRow}>サッカー人生シミュレーターで遊ぶ →</Link>
                </Section>

                <div className="kf-card" style={{ padding: 20, marginTop: 14 }}>
                  <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", textAlign: "center" }}>結果をシェアする</h2>
                  <a href={`https://line.me/R/share?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" style={{ display: "block", background: "#06C755", color: "#fff", textAlign: "center", fontWeight: 800, padding: "14px", borderRadius: 999, textDecoration: "none", fontSize: 15 }}>LINEで送る</a>
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="kf-btn kf-btn--ghost" style={{ flex: 1, padding: "12px", textAlign: "center", fontWeight: 700 }}>Xでポスト</a>
                    <button onClick={copy} className="kf-btn kf-btn--ghost" style={{ flex: 1, padding: "12px", fontWeight: 700 }}>{copied ? "コピーしました" : "リンクをコピー"}</button>
                  </div>
                  <p style={{ fontSize: 12, color: "var(--kf-muted)", margin: "10px 0 0", textAlign: "center" }}>シェアされるのはタイプ名だけです</p>
                </div>

                <button onClick={restart} className="kf-btn kf-btn--ghost" style={{ width: "100%", padding: "13px", marginTop: 14, fontWeight: 700 }}>きょうだいも占う・もう一度占う</button>
              </>
            )}

            <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.8, marginTop: 18 }}>
              ※この占いは遊びです。能力や将来を判定するものではありません。性格や得意なプレーは、成長や経験とともに変わっていきます。
            </p>
            <LineAddPanel message="セレクション情報や子育てのヒントをLINEでお届けします" />
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function Progress({ now, total }: { now: number; total: number }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--kf-muted)", marginBottom: 6 }}>
        <span>わが子のサッカータイプ占い</span>
        <span>{now} / {total}</span>
      </div>
      <div style={{ height: 6, background: "var(--kf-border)", borderRadius: 999 }}>
        <div style={{ width: `${(now / total) * 100}%`, height: "100%", background: "var(--kf-primary)", borderRadius: 999, transition: "width .25s" }} />
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="kf-card" style={{ padding: 20, marginTop: 14 }}>
      <h2 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 10px", paddingLeft: 10, borderLeft: "4px solid var(--kf-primary)" }}>{title}</h2>
      {children}
    </section>
  );
}

const pText: React.CSSProperties = { fontSize: 15, lineHeight: 1.8, margin: 0 };
const backBtn: React.CSSProperties = { background: "none", border: "none", color: "var(--kf-primary)", cursor: "pointer", fontSize: 14, marginTop: 14, padding: 0 };
const linkRow: React.CSSProperties = { display: "block", padding: "12px 0", borderBottom: "1px solid var(--kf-border)", color: "var(--kf-primary-dark)", fontWeight: 700, textDecoration: "none", fontSize: 15 };
