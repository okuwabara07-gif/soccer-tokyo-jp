import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import { admin } from "@/lib/partner";
import { scoutReady } from "@/lib/scout";
import { openRequests } from "@/lib/scout-requests";
import { pageMeta } from "@/lib/seo";
import "./scout.css";

export const dynamic = "force-dynamic";
export const metadata = pageMeta("/scout", "動画スカウト｜チームの「見たい」に、プレー動画で応える | サッカーセレクション", "ジュニアユースなどのチームが見たいプレーをお題で出し、保護者が動画で応える非公開の動画選考。動画は確認済みのチームだけが見られ、連絡は保護者だけに届きます。");

const GUIDE = [
  { t: "FWなら", d: ["裏が空いていたら：動き出しから、受けてシュートまで", "寄せられたら：相手を背負って、味方に落とすまで"] },
  { t: "MFなら", d: ["前を向けたら：首を振ってから、次のパスまで", "囲まれたら：逃げる向きと、逆サイドへの展開"] },
  { t: "DFなら", d: ["1対1なら：寄せる速さと、止まる距離", "裏を狙われたら：下がり始める早さとカバー"] },
  { t: "GKなら", d: ["シュートなら：構えから、止めたあとの動きまで", "裏に出たら：飛び出す判断と、味方への声"] },
];
const day = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;

export default async function Page() {
  if (!scoutReady()) notFound();
  const requests = await openRequests(admin());
  return (
    <div style={{ background: "var(--kf-bg)" }}>
      <Header />
      <main className="sc">
        <section className="sc-hero"><div>
          <h1>チームの<wbr />「見たい」に、<wbr />プレー動画で<wbr />応える</h1>
          <p>チームが見たいプレーをお題で出し、保護者が動画で応募します。気に入ったチームから、練習会の招待が届きます。</p>
          <div className="sc-row"><Link className="sc-b" href="/scout/my">保護者の方：応募する</Link><Link className="sc-b g" href="/partner">チームの方：掲載する</Link></div>
        </div></section>
        <div className="sc-in">
          <h2>いま募集中のお題</h2>
          {requests.length === 0 && <p className="sc-box">募集中のお題はまだありません。先に選手の登録と動画の準備ができます。</p>}
          {requests.map((r) => (
            <article key={r.id} className="sc-box">
              <h3>{r.title}</h3>
              <p>{r.club ? <Link href={`/clubs/${r.club.slug}`} style={{ textDecoration: "underline" }}>{r.club.name}</Link> : null}　{r.club?.prefecture}</p>
              <p>対象：{r.grade}・{r.position}　締切：<b>{day(r.deadline)}</b></p>
              <ul>{r.items.map((x) => <li key={x}>{x}</li>)}</ul>
              {r.detail && <p className="sc-m" style={{ whiteSpace: "pre-line" }}>{r.detail}</p>}
              <Link className="sc-b p w" href={`/scout/my?r=${r.id}`}>このお題に応募する</Link>
            </article>
          ))}
          <h2>どんな動画を送ればいい？</h2>
          <p>うまくいった場面だけでなく、見えたもので選んだプレーが分かる動画が向いています。</p>
          {GUIDE.map((g) => <div key={g.t} className="sc-box"><h3>{g.t}</h3><ul>{g.d.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
          <div className="sc-box"><h3>撮り方</h3><ul>
            <li>遠くて見えないなら：少し高い場所から、横向きで</li>
            <li>追いかけて揺れるなら：引いて固定し、あとで場面を切り出す</li>
            <li>本人が分かりにくいなら：わが子リールの「提出用」で丸印を付ける</li>
            <li>ゴール場面がないなら：奪った場面や、受ける前の動きを選ぶ</li>
          </ul><Link className="sc-b w" href="/reel/app?mode=submit">試合動画から提出用を作る</Link></div>
          <h2>子どもを守るための決まり</h2>
          <ul>
            <li>動画は公開しません。運営が確認したチームだけが見られます。</li>
            <li>登録も返事も保護者だけ。子どもへ直接連絡する機能はありません。</li>
            <li>チームに見せるのは番号・学年・ポジションなど。名前と連絡先は、招待を受けたときだけ伝わります。</li>
            <li>今のチームなど、見せたくない相手を選べます。</li>
            <li>動画は90日、応募した場合は締切の30日後までに自動で消えます。いつでも自分で消せます。</li>
            <li>順位、いいね、公開コメントはありません。合否はチームが決め、AIは採点しません。</li>
          </ul>
        </div>
      </main>
      <SiteFooter /><BottomNav />
    </div>
  );
}
