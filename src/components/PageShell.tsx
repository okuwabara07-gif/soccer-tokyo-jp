import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";

export default function PageShell({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <main className="kf-container" style={{ padding: "24px 16px 56px", maxWidth: 720 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px" }}>{title}</h1>
        {lead && <p style={{ fontSize: 14, color: "var(--kf-muted)", margin: "0 0 18px", lineHeight: 1.8 }}>{lead}</p>}
        {children}
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
