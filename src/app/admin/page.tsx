import Inbox from "./Inbox";

// 運営の受信箱。鍵はURLの # 以降（サーバーの記録に残らない）。確認はサーバー側で行う。
export default function AdminPage() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "20px 16px 56px", minHeight: "100vh", background: "#fff", color: "#16202c" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 12px" }}>運営の受信箱</h1>
      <Inbox />
    </main>
  );
}
