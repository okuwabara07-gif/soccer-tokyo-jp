"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import NextSteps from "@/components/NextSteps";
import { useLineAuth } from "@/components/LineLogin";
import { MEMBER_PRICE } from "@/lib/plan";

const FEATURES = [
  "気になるクラブの新しい募集と締切を、LINEでお知らせ（30クラブまで）",
  "わが子リールを4本目からも作り放題",
  "AIによるチーム選びの提案",
  "AI診断を1日30回まで（足型の写真診断、ルールの質問）",
];

export default function MemberPage() {
  const router = useRouter();
  const { ready, loggedIn, name, login } = useLineAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [inviteStatus, setInviteStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [inviteMsg, setInviteMsg] = useState("");

  useEffect(() => {
    if (inviteStatus === "success") {
      const timer = setTimeout(() => { router.push("/mypage"); }, 2000);
      return () => clearTimeout(timer);
    }
  }, [inviteStatus, router]);

  const handleCheckout = async () => {
    if (!loggedIn) { login(); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/create-checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: "standard" }) });
      const data = await res.json();
      if (data.url) { window.location.href = data.url; return; }
      setError(res.status < 500 && data.error ? data.error : "決済ページを開けませんでした。もう一度お試しください。");
    } catch {
      setError("決済ページを開けませんでした。もう一度お試しください。");
    }
    setLoading(false);
  };

  const handleInviteCode = async () => {
    if (!loggedIn) { login(); return; }
    if (!inviteCode.trim()) return;
    setInviteStatus("loading");
    try {
      const res = await fetch("/api/use-invite-code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: inviteCode.trim() }) });
      const data = await res.json();
      if (res.ok) {
        setInviteStatus("success");
        setInviteMsg("✅ 招待コードが適用されました！会員として登録されました。");
      } else {
        setInviteStatus("error");
        setInviteMsg(data.error || "❌ 無効なコードです");
      }
    } catch {
      setInviteStatus("error");
      setInviteMsg("❌ エラーが発生しました");
    }
  };

  return (
    <main style={{ minHeight: "100vh", background: "#f8f8f6", fontFamily: "-apple-system,sans-serif" }}>
      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        <div style={{ background: "#0a0a0a", padding: "20px 16px 16px" }}>
          <button onClick={() => window.history.back()} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.4)", fontSize: 12, display: "block", marginBottom: 8, cursor: "pointer", padding: 0 }}>← 戻る</button>
          <h1 style={{ color: "white", fontSize: 22, fontWeight: 300, marginBottom: 4 }}>会員になる</h1>
          <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 11 }}>セレクションの締切を、LINEで受け取れます</p>
        </div>
        <div style={{ padding: 16 }}>

          {/* ログイン状態 */}
          {ready && !loggedIn && (
            <div style={{ background: "white", borderRadius: 14, border: "2px solid #06c755", padding: "14px 16px", marginBottom: 16 }}>
              <p style={{ fontSize: 13, fontWeight: 500, marginBottom: 8, color: "#067a3a" }}>登録・招待コードの利用にはLINEログインが必要です</p>
              <button onClick={login} style={{ width: "100%", padding: "12px", borderRadius: 10, border: "none", cursor: "pointer", fontSize: 14, fontWeight: 700, background: "#06c755", color: "#fff" }}>LINEでログイン</button>
            </div>
          )}
          {ready && loggedIn && (
            <div style={{ fontSize: 12, color: "#2e7d32", marginBottom: 12 }}>✓ LINEログイン中{name ? `（${name}）` : ""}</div>
          )}

          {inviteStatus !== "success" && (
            <div style={{ background: "white", borderRadius: 14, border: "2px solid #1a1a1a", padding: "18px 16px", marginBottom: 16 }}>
              <p style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>サッカーセレクション会員</p>
              <p style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.2, margin: "4px 0 2px" }}>¥{MEMBER_PRICE}<span style={{ fontSize: 14, fontWeight: 500, color: "#666" }}> / 月（税込）</span></p>
              <p style={{ fontSize: 13, color: "#666", margin: "0 0 14px", lineHeight: 1.7 }}>毎月自動で更新されます。解約はマイページからいつでもできます。</p>
              <ul style={{ listStyle: "none", margin: "0 0 16px", padding: 0 }}>{FEATURES.map((f) => <li key={f} style={{ fontSize: 14, lineHeight: 1.6, padding: "5px 0" }}>✓ {f}</li>)}</ul>
              <button onClick={handleCheckout} disabled={loading}
                style={{ width: "100%", minHeight: 48, borderRadius: 10, border: "none", cursor: "pointer", fontSize: 15, fontWeight: 700, background: "#1a1a1a", color: "white" }}>
                {loading ? "処理中..." : loggedIn ? `月${MEMBER_PRICE}円で会員になる` : "LINEログインして登録"}
              </button>
              <p aria-live="polite" style={{ fontSize: 13, color: "#c62828", margin: error ? "8px 0 0" : 0 }}>{error}</p>
              <p style={{ fontSize: 13, color: "#666", margin: "12px 0 0", lineHeight: 1.7 }}>先に試したい方は、<Link href="/mypage" style={{ color: "#168342" }}>マイページ</Link>からカード不要で3日間使えます。</p>
            </div>
          )}

          {/* 招待コード */}
          <div style={{ background: "white", borderRadius: 14, border: "2px solid #4CAF50", padding: "14px 16px", marginBottom: 16 }}>
            <p style={{ fontSize: 13, fontWeight: 500, marginBottom: 8, color: "#2e7d32" }}>🎟️ 招待コードをお持ちの方</p>
            <div style={{ display: "flex", gap: 8 }}>
              <input type="text" value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} placeholder="招待コードを入力"
                style={{ flex: 1, padding: "10px 12px", borderRadius: 8, border: "1px solid #ddd", fontSize: 13, outline: "none" }} />
              <button onClick={handleInviteCode} disabled={inviteStatus === "loading" || inviteStatus === "success"}
                style={{ padding: "10px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 500, background: "#4CAF50", color: "white", whiteSpace: "nowrap" }}>
                {inviteStatus === "loading" ? "確認中..." : "適用する"}
              </button>
            </div>
            {inviteMsg && <p style={{ fontSize: 12, marginTop: 8, color: inviteStatus === "success" ? "#2e7d32" : "#c62828" }}>{inviteMsg}</p>}
          </div>
          <NextSteps from="member" />
        </div>
      </div>
    </main>
  );
}
