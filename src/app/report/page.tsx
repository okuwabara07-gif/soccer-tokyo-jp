import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import { pageMeta } from "@/lib/seo";
import WishForm from "./WishForm";

// 候補クラブ比較レポートの希望登録（販売前）。商品がまだ無いので、検索結果には出さない。
export const metadata = pageMeta(
  "/report",
  "気になるクラブを、代わりに調べて比べます | サッカーセレクション",
  "ジュニアユースの候補を3〜5クラブ選ぶと、1年目の費用、平日の練習、募集の状況を1つの表にまとめます。希望登録は無料です。",
  { noindex: true }
);

const css = `
.rw{--ink:#13251b;--line:#c9d6cc;max-width:640px;padding:28px 16px 64px;color:var(--ink);font-size:16px;line-height:1.85}
.rw h1{font-size:clamp(27px,7.6vw,38px);line-height:1.4;font-weight:800;margin:0 0 14px;text-wrap:balance}
.rw h1 span{display:inline-block}
.rw h2{font-size:20px;font-weight:800;margin:44px 0 10px;line-height:1.5}
.rw p{margin:0 0 12px}.rw a{color:var(--kf-primary-dark)}
.rw-go{display:block;text-align:center;background:var(--kf-primary-dark);color:#fff!important;font-weight:800;padding:14px;border-radius:8px;text-decoration:none;margin:20px 0 6px}
.rw-note{font-size:13px;color:#55635a}
.rw-table{width:100%;border-collapse:collapse;background:#fff;font-size:15px;font-variant-numeric:tabular-nums}
.rw-table caption{text-align:left;font-size:13px;color:#55635a;padding-bottom:6px}
.rw-table th,.rw-table td{border-bottom:1px solid var(--line);padding:10px 8px;text-align:right;white-space:nowrap}
.rw-table th:first-child{text-align:left;font-weight:500}
.rw-table .sum>*{font-weight:800;border-bottom:3px double var(--ink)}
.rw-table .gap>*{background:#fff3c4;font-weight:800}
.rw ul{list-style:disc;padding-left:1.3em;margin:0 0 12px}.rw li{margin:4px 0}
.rw-form{background:#fff;border:1px solid var(--line);border-radius:12px;padding:20px 16px;position:relative;overflow:hidden}
.rw-form>label,.rw-form legend{display:block;font-weight:700;font-size:15px;margin:18px 0 6px}.rw-form>label:first-child{margin-top:0}
.rw-form fieldset{border:0;padding:0;margin:18px 0 0}.rw-form legend{margin-top:0;padding:0}
.rw-form input[type=email],.rw-form input:not([type]),.rw-form textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:11px 12px;border:1px solid #8a9b90;border-radius:8px;background:#fff;color:var(--ink)}
.rw-pick{display:flex;flex-wrap:wrap;gap:8px}.rw-pick label{position:relative}
.rw-pick input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.rw-pick span{display:block;padding:9px 16px;border:1px solid #8a9b90;border-radius:8px}
.rw-pick input:checked+span{background:var(--kf-primary-dark);border-color:var(--kf-primary-dark);color:#fff;font-weight:700}
.rw-pick input:focus-visible+span,.rw-form button:focus-visible,.rw-go:focus-visible{outline:3px solid var(--kf-accent);outline-offset:2px}
.rw-form .rw-agree{display:flex;gap:10px;font-weight:400;font-size:14px;line-height:1.7;align-items:flex-start}.rw-agree input{width:20px;height:20px;flex:none;margin-top:2px}
.rw-form button{width:100%;margin:18px 0 8px;padding:15px;border:0;border-radius:8px;background:var(--kf-primary-dark);color:#fff;font:inherit;font-weight:800;cursor:pointer}.rw-form button:disabled{opacity:.6}
.rw-err{color:#a3261d;font-weight:700;margin-top:12px!important}
.rw-done{background:var(--kf-primary-soft);border-radius:12px;padding:22px 18px}.rw-done strong{font-size:20px}
.rw details{border-bottom:1px solid var(--line);padding:12px 0}.rw summary{font-weight:700;cursor:pointer}.rw details p{margin:8px 0 0}
`;

export default function ReportPage() {
  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh" }}>
      <style>{css}</style>
      <Header />
      <main className="kf-container rw">
        <h1>気になるクラブを、<span>代わりに調べて</span><span>比べます。</span></h1>
        <p>ジュニアユースの候補を3〜5クラブ選んでください。月会費だけでなく、1年目にかかるお金、平日の練習、募集の状況を1つの表にまとめます。</p>
        <a className="rw-go" href="#wish">無料で希望登録する</a>
        <p className="rw-note">レポートは準備中です。いまは希望登録だけを受け付けています。</p>

        <h2>月会費だけでは、1年分が見えません</h2>
        <table className="rw-table">
          <caption>調布・三鷹エリアの2クラブの例（2026年12月に確認）</caption>
          <thead><tr><th scope="col"><span className="sr-only">費用</span></th><th scope="col">Aクラブ</th><th scope="col">Bクラブ</th></tr></thead>
          <tbody>
            <tr><th scope="row">月会費</th><td>10,900円</td><td>12,000円</td></tr>
            <tr><th scope="row">月会費×12</th><td>130,800円</td><td>144,000円</td></tr>
            <tr><th scope="row">入会金</th><td>5,500円</td><td>3,000円</td></tr>
            <tr><th scope="row">年会費</th><td>14,200円</td><td>12,000円</td></tr>
            <tr className="sum"><th scope="row">1年目</th><td>150,500円</td><td>159,000円</td></tr>
            <tr className="gap"><th scope="row">月会費×12との差</th><td>+19,700円</td><td>+15,000円</td></tr>
          </tbody>
        </table>
        <p className="rw-note" style={{ marginTop: 8 }}>合宿、ウェア、遠征の費用は含みません。月会費が安いAクラブとの差は、月会費だけなら年13,200円、入会金と年会費を足すと8,500円に縮まります。</p>

        <h2>レポートの中身</h2>
        <ul>
          <li>選んだ3〜5クラブの比較表（月会費、練習日と時間、場所、所属リーグ）</li>
          <li>1年目にかかるお金（入会金、年会費、合宿など）</li>
          <li>募集の状況と、次に確認すること</li>
          <li>クラブにそのまま送れる問い合わせ文</li>
        </ul>
        <p>各クラブの公式サイトと公式SNSを確認します。公開されていない項目は「未確認」と書き、推測では埋めません。</p>
        <p><strong>予定価格 2,980円（税込）</strong><br />希望登録をしても、購入の義務はありません。</p>

        <h2 id="wish" style={{ scrollMarginTop: 80 }}>希望登録（無料）</h2>
        <WishForm />

        <h2>よくある質問</h2>
        <details><summary>合格しやすいクラブが分かりますか？</summary><p>分かりません。合格率や選考の傾向は扱っていません。</p></details>
        <details><summary>関東以外でも頼めますか？</summary><p>全国が対象です。公式サイトで公開されている情報が少ないクラブは、「未確認」が増えることがあります。</p></details>
        <details><summary>情報はいつのものですか？</summary><p>レポートを作るときに確認し、クラブごとに確認日を書きます。申し込む前に、必ず各クラブの最新の案内をご確認ください。</p></details>
        <details><summary>登録を取り消せますか？</summary><p>お問い合わせページからご連絡ください。登録した情報を削除します。</p></details>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
