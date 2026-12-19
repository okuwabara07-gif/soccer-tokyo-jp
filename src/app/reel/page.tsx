import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta(
  "/reel",
  "わが子リール｜少年サッカーの試合動画から、わが子のハイライトを作る | サッカーセレクション",
  "スマホで撮った少年サッカーの試合動画から、わが子の活躍場面だけを集めた縦型ハイライトを作るツール。AIが場面を探し、「見えたもの→選ぶプレー」の分岐カードとアドバイスを付けます。3本まで無料。"
);

const GREEN = "#0f6b3a", YELLOW = "#ffd21f", INK = "#10201a", SUB = "#4a5d52", LINE = "#d6e2d8";

const steps = [
  { n: "1", t: "動画を選ぶ", d: "スマホで撮った試合動画をそのまま選びます。動画は端末の中で処理し、サーバーには送りません。" },
  { n: "2", t: "場面を選ぶ", d: "再生しながら「ここ！」をタップ。ユニフォームの色と背番号を入れれば、AIが場面の候補を探します。" },
  { n: "3", t: "書き出す", d: "タイトル、キャプション、スロー、分岐カードを付けて、縦型の1本の動画にまとめます。" },
];

const features = [
  { t: "AIが場面を探す", d: "数秒ごとのコマをAIが見て、わが子がボールに関わった場面を候補に出します。" },
  { t: "見えたもので、えらぶ", d: "「前を向けたら → シュート」のような分岐カードを、場面の最後に重ねます。" },
  { t: "AIのアドバイス", d: "良かった点を先に伝え、次に試すことを小学生にわかる言葉で返します。" },
  { t: "ほかの子の顔をぼかす", d: "書き出すときに顔を見つけて、わが子以外の顔をモザイクにします。" },
];

export default function ReelLP() {
  return (
    <main style={{ background: "#f4f7f2", color: INK, fontFamily: '"Zen Kaku Gothic New","Hiragino Sans","Noto Sans JP",sans-serif' }}>
      <section style={{ background: GREEN, color: "#fff", padding: "32px 16px 40px" }}>
        <div style={{ maxWidth: 960, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 28, alignItems: "center" }}>
          <div>
            <p style={{ margin: 0, color: YELLOW, fontWeight: 700 }}>少年サッカーの保護者向け</p>
            <h1 style={{ fontSize: "clamp(32px,6vw,48px)", lineHeight: 1.1, margin: "8px 0 14px", fontWeight: 900 }}>わが子リール</h1>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.7, color: "#dcefe2" }}>
              スマホで撮った試合動画から、わが子の場面だけを集めた縦型ハイライトを作ります。AIが場面を探し、プレーの選び方まで添えます。
            </p>
            <Link href="/reel/app" style={{ display: "inline-flex", alignItems: "center", minHeight: 56, marginTop: 22, padding: "0 28px", borderRadius: 14, background: YELLOW, color: "#111", fontWeight: 900, fontSize: 18, textDecoration: "none" }}>
              無料で作ってみる（3本まで）
            </Link>
            <p style={{ margin: "10px 0 0", fontSize: 14, color: "#cfe3d5" }}>LINEでログインして使います</p>
          </div>
          <figure style={{ margin: 0, justifySelf: "center" }}>
            <video src="/reel/sample.mp4" poster="/reel/sample-poster.jpg" controls playsInline muted loop style={{ width: 240, aspectRatio: "9/16", borderRadius: 20, border: "4px solid #fff", background: "#000", display: "block" }} />
            <figcaption style={{ fontSize: 13, color: "#cfe3d5", marginTop: 8, textAlign: "center" }}>仕上がりの見本（イラストで再現）</figcaption>
          </figure>
        </div>
      </section>

      <section style={{ maxWidth: 960, margin: "0 auto", padding: "36px 16px" }}>
        <h2 style={{ fontSize: 26, margin: "0 0 18px" }}>3ステップでできます</h2>
        <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
          {steps.map((s) => (
            <li key={s.n} style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 16, padding: 18 }}>
              <span style={{ display: "inline-grid", placeItems: "center", width: 36, height: 36, borderRadius: 18, background: GREEN, color: "#fff", fontWeight: 900 }}>{s.n}</span>
              <h3 style={{ margin: "10px 0 6px", fontSize: 19 }}>{s.t}</h3>
              <p style={{ margin: 0, color: SUB, lineHeight: 1.7 }}>{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section style={{ background: "#fff", borderBlock: `1px solid ${LINE}` }}>
        <div style={{ maxWidth: 960, margin: "0 auto", padding: "36px 16px" }}>
          <h2 style={{ fontSize: 26, margin: "0 0 18px" }}>できること</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
            {features.map((f) => (
              <div key={f.t} style={{ borderLeft: `5px solid ${YELLOW}`, padding: "4px 0 4px 14px" }}>
                <h3 style={{ margin: "0 0 6px", fontSize: 18 }}>{f.t}</h3>
                <p style={{ margin: 0, color: SUB, lineHeight: 1.7 }}>{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 960, margin: "0 auto", padding: "36px 16px" }}>
        <h2 style={{ fontSize: 26, margin: "0 0 14px" }}>料金</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 14 }}>
          <div style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 16, padding: 20 }}>
            <p style={{ margin: 0, fontWeight: 700 }}>無料</p>
            <p style={{ margin: "6px 0", fontSize: 30, fontWeight: 900 }}>3本まで</p>
            <p style={{ margin: 0, color: SUB }}>AIの場面探し・アドバイスつき</p>
          </div>
          <div style={{ background: "#fff", border: `2px solid ${YELLOW}`, borderRadius: 16, padding: 20 }}>
            <p style={{ margin: 0, fontWeight: 700 }}>会員</p>
            <p style={{ margin: "6px 0", fontSize: 30, fontWeight: 900 }}>月500円から</p>
            <p style={{ margin: 0, color: SUB }}>4本目からも作り放題。セレクション締切のお知らせなども使えます。</p>
            <Link href="/member" style={{ display: "inline-block", marginTop: 10, color: GREEN, fontWeight: 700 }}>会員プランを見る</Link>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 44px" }}>
        <h2 style={{ fontSize: 22, margin: "0 0 10px" }}>使う前に</h2>
        <ul style={{ margin: 0, paddingLeft: 20, color: SUB, lineHeight: 1.8 }}>
          <li>AI機能を使うときだけ、切り出した静止画を数枚AIに送ります。動画そのものは送りません。</li>
          <li>SNSで公開するときは、写っているほかの子と保護者の了承を得てください。顔の自動ぼかしは、すべての顔を確実にぼかすものではありません。</li>
          <li>書き出しには、場面の長さとほぼ同じ時間がかかります。iPhoneはSafari、AndroidはChromeの最新版でお使いください。</li>
        </ul>
        <p style={{ marginTop: 18, fontSize: 15 }}>
          ご質問・不具合は <Link href="/contact" style={{ color: GREEN, fontWeight: 700 }}>お問い合わせ</Link> から。
          <span style={{ color: SUB }}>　<Link href="/terms" style={{ color: SUB }}>利用規約</Link>・<Link href="/privacy" style={{ color: SUB }}>プライバシーポリシー</Link></span>
        </p>
        <Link href="/reel/app" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 56, marginTop: 20, borderRadius: 14, background: GREEN, color: "#fff", fontWeight: 900, fontSize: 18, textDecoration: "none" }}>
          無料で作ってみる
        </Link>
      </section>
    </main>
  );
}
