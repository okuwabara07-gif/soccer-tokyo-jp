import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import SiteFooter from "@/components/SiteFooter";
import { PREFS, REGIONS, areaPath, areaStats, getAllClubs, seasonYear, yen, type AreaClub } from "@/lib/area";
import { pageMeta, SITE_URL } from "@/lib/seo";

// ジュニアユースの月謝の相場。各クラブの公式サイトで確認できた月会費（clubs.monthly_fee）だけを集計する。
// 月会費が分かっているクラブが少ない都道府県は数字を出さない（MIN_FEES 未満）。
export const revalidate = 3600;

const MIN_FEES = 3;

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : Math.round((s[s.length / 2 - 1] + s[s.length / 2]) / 2);
}

function feesOf(clubs: AreaClub[]): number[] {
  return clubs.map((c) => c.monthly_fee).filter((f): f is number => f != null && f > 0);
}

/** 集計の対象：街クラブ（Jリーグのアカデミー・学校の部活動は月謝の考え方が違うので除く） */
async function targetClubs(): Promise<AreaClub[]> {
  return (await getAllClubs()).filter((c) => c.club_type === "club");
}

export async function generateMetadata(): Promise<Metadata> {
  const clubs = await targetClubs();
  const n = feesOf(clubs).length;
  const year = seasonYear();
  return pageMeta(
    "/hiyou",
    `ジュニアユースの月謝の相場（${year}年度・都道府県別）｜${n}クラブの月会費から集計`,
    `中学生年代のサッカークラブ（ジュニアユース）${n}クラブの月会費を、各クラブの公式サイトの掲載内容から都道府県別に集計。中央値・安いクラブ・高いクラブの幅と、月謝以外にかかる費用の目安をまとめています。`
  );
}

export default async function HiyouPage() {
  const clubs = await targetClubs();
  const year = seasonYear();
  const all = feesOf(clubs);
  const allMedian = median(all);
  const bands = [
    { label: "8,000円未満", test: (f: number) => f < 8000 },
    { label: "8,000〜11,999円", test: (f: number) => f >= 8000 && f < 12000 },
    { label: "12,000〜15,999円", test: (f: number) => f >= 12000 && f < 16000 },
    { label: "16,000〜19,999円", test: (f: number) => f >= 16000 && f < 20000 },
    { label: "20,000円以上", test: (f: number) => f >= 20000 },
  ].map((b) => ({ label: b.label, count: all.filter(b.test).length }));

  const rows = PREFS.map((p) => {
    const list = clubs.filter((c) => c.prefecture === p.name);
    return { p, list, stats: areaStats(list) };
  }).filter((r) => r.stats.withFee >= MIN_FEES);

  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "ジュニアユースの月謝の相場", item: `${SITE_URL}/hiyou` },
    ],
  };

  return (
    <div style={{ background: "var(--kf-bg)", minHeight: "100vh", color: "var(--kf-text)" }}>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <main className="kf-container" style={{ padding: "20px 16px 56px", maxWidth: 900 }}>
        <nav style={{ fontSize: 12, color: "var(--kf-muted)", marginBottom: 8 }}>
          <Link href="/" style={{ color: "var(--kf-muted)" }}>ホーム</Link> ＞ ジュニアユースの月謝の相場
        </nav>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 8px" }}>ジュニアユースの月謝の相場（{year}年度・都道府県別）</h1>

        <div className="kf-card" style={{ padding: "12px 14px", margin: "0 0 16px", fontSize: 14, lineHeight: 1.8 }}>
          <p style={{ margin: 0 }}>
            このサイトに掲載している中学生年代のサッカークラブのうち、公式サイトで月会費を確認できた{all.length}クラブを集計しました。
            {allMedian != null && <>全体の中央値は<strong>{yen(allMedian)}</strong>です。</>}
            Jリーグのアカデミーと部活動は含めず、街クラブだけで集計しています（女子チームも含みません）。
          </p>
        </div>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>月会費の分布</h2>
          <div className="kf-card" style={{ padding: "12px 14px", fontSize: 14 }}>
            {bands.map((b) => (
              <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 8, margin: "4px 0" }}>
                <span style={{ width: 130, flexShrink: 0 }}>{b.label}</span>
                <span style={{ height: 12, borderRadius: 6, background: "var(--kf-primary)", width: `${all.length ? Math.max(2, (b.count / all.length) * 100) : 0}%`, maxWidth: "60%" }} />
                <span style={{ fontSize: 13, color: "var(--kf-muted)" }}>{b.count}クラブ</span>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>都道府県別の月会費</h2>
          <p style={{ fontSize: 12, color: "var(--kf-muted)", margin: "0 0 8px" }}>月会費が分かっているクラブが{MIN_FEES}件以上の都道府県だけを載せています。</p>
          {REGIONS.map((region) => {
            const rs = rows.filter((r) => r.p.region === region);
            if (!rs.length) return null;
            return (
              <div key={region} style={{ marginBottom: 14 }}>
                <h3 style={{ fontSize: 14, fontWeight: 800, margin: "0 0 6px" }}>{region}</h3>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 420 }}>
                    <thead>
                      <tr style={{ textAlign: "left", borderBottom: "1px solid var(--kf-border)" }}>
                        <th style={{ padding: "6px 4px" }}>都道府県</th>
                        <th style={{ padding: "6px 4px" }}>中央値</th>
                        <th style={{ padding: "6px 4px" }}>幅</th>
                        <th style={{ padding: "6px 4px" }}>件数</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rs.map(({ p, stats }) => (
                        <tr key={p.slug} style={{ borderBottom: "1px solid var(--kf-border)" }}>
                          <td style={{ padding: "6px 4px" }}><Link href={areaPath(p.slug)} style={{ color: "var(--kf-primary)" }}>{p.name}</Link></td>
                          <td style={{ padding: "6px 4px", fontWeight: 700 }}>{stats.feeMedian != null ? yen(stats.feeMedian) : "—"}</td>
                          <td style={{ padding: "6px 4px" }}>{stats.feeMin != null && stats.feeMax != null ? `${yen(stats.feeMin)}〜${yen(stats.feeMax)}` : "—"}</td>
                          <td style={{ padding: "6px 4px", color: "var(--kf-muted)" }}>{stats.withFee}/{stats.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>都道府県別：月会費が分かるクラブ（安い順）</h2>
          {rows.map(({ p, list }) => {
            const withFee = list.filter((c) => c.monthly_fee != null && c.monthly_fee > 0).sort((a, b) => (a.monthly_fee as number) - (b.monthly_fee as number));
            return (
              <details key={p.slug} style={{ marginBottom: 8 }}>
                <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 700 }}>{p.name}（{withFee.length}クラブ）</summary>
                <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                  {withFee.map((c) => (
                    <li key={c.id}>
                      {c.indexable ? <Link href={`/clubs/${c.slug}`} style={{ color: "var(--kf-primary)" }}>{c.name}</Link> : c.name}
                      {"　"}{yen(c.monthly_fee as number)}{c.city ? `（${c.city}）` : ""}
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </section>

        <section style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: "0 0 8px" }}>月謝のほかにかかる費用</h2>
          <ul style={{ fontSize: 14, lineHeight: 1.8, paddingLeft: "1.2em", margin: 0 }}>
            <li>入会金・年会費：入団時や毎年4月にまとめて払うクラブが多くあります。</li>
            <li>ユニフォーム・ウェア一式：入団時にそろえるクラブがほとんどです。</li>
            <li>遠征費・合宿費：県外の大会や夏の合宿は別に集金されます。上のカテゴリーのクラブほど回数が多くなりがちです。</li>
            <li>送迎・交通費：平日の練習場所まで通う電車代やガソリン代も、毎月の負担に入れて考えておくと安心です。</li>
          </ul>
          <p style={{ fontSize: 13, color: "var(--kf-muted)", margin: "8px 0 0" }}>
            金額はクラブページの「その他の費用」欄にある場合があります。正確な金額は必ず各クラブにご確認ください。
          </p>
        </section>

        <p style={{ fontSize: 12, color: "var(--kf-muted)", lineHeight: 1.7 }}>
          ※各クラブの公式サイトに載っている月会費をもとに集計しています（確認時期はクラブにより異なります）。学年や兄弟割引で変わることがあります。
          載っていないクラブや金額の誤りは<Link href="/clubs/apply" style={{ color: "var(--kf-primary)" }}>掲載申請・修正依頼</Link>からお知らせください。
        </p>
      </main>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
