// 一時的な取り込み口。作業用ブランチの確認環境だけで使い、本番へ出す前に必ず削除する。
import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { admin } from "@/lib/partner";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const HASH = "f7a7918adde8d45c15ebf5b4dceb7331e5086ecd4201839fe786045a0f9593a6";
const PUBLIC_HOST = /^(?!localhost$)(?!\d+(\.\d+){3}$)(?!.*\.(local|internal)$)[a-z0-9.-]+\.[a-z]{2,}$/i;
type Row = { name: string; prefecture: string; city: string; city_norm: string; gender?: string; block?: number | null; official_url?: string | null; source_url: string; source_period?: string | null; review_note?: string | null };

async function page(u: string) {
  if (!PUBLIC_HOST.test(new URL(u).hostname)) return null;
  const r = await fetch(u, { signal: AbortSignal.timeout(8000), headers: { "user-agent": "Mozilla/5.0 (soccer-selection.jp club info check)" } });
  if (!r.ok || !/html/.test(r.headers.get("content-type") ?? "html")) return { s: r.status, f: r.url, h: "" };
  const buf = Buffer.from(await r.arrayBuffer()).subarray(0, 900000);
  const cs = /charset=["']?([\w-]+)/i.exec((r.headers.get("content-type") ?? "") + buf.subarray(0, 3000).toString("latin1"))?.[1] ?? "utf-8";
  let h = ""; try { h = new TextDecoder(cs).decode(buf); } catch { h = buf.toString(); }
  return { s: r.status, f: r.url, h };
}
const text = (h: string) => h.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ").replace(/<\/(td|th|dt|dd|span|a)>/gi, " ").replace(/<(br|\/p|\/div|\/li|\/tr|\/h\d|\/section)[^>]*>/gi, "\n").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).normalize("NFKC").split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
const HIT = /(月会費|月謝|会費|入会金|入団金|年会費|月額)|(\d[\d,]{3,}\s*円)|([月火水木金土日][・、,\/ ].{0,24}\d{1,2}[:時])|([月火水木金土日]曜日?.{0,24}\d{1,2}[:時])|(練習場|活動場所|練習会場|トレーニング場所|練習日|活動日|活動曜日|練習時間|最寄)/;
const NAV = /ジュニアユース|中学|U-?1[35]|junior|jr|youth|概要|about|案内|入団|入会|会費|費用|月謝|練習|活動|スケジュール|schedule|募集|recruit|よくある|faq|guide|outline|info|team|チーム|クラブ/i;

async function crawl(u: string) {
  try {
    const top = await page(u);
    if (!top || !top.h) return { u, s: top?.s ?? -1 };
    const base = new URL(top.f);
    const links = new Map<string, number>();
    for (const m of top.h.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      try {
        const x = new URL(m[1].replace(/&amp;/g, "&"), base); x.hash = "";
        const label = m[2].replace(/<[^>]+>/g, "").trim();
        if (x.hostname !== base.hostname || x.href === base.href || /\.(pdf|jpe?g|png|gif|zip|docx?|xlsx?)$/i.test(x.pathname) || !/^https?:$/.test(x.protocol)) continue;
        let p = 0; const k = label + " " + decodeURI(x.pathname);
        if (/ジュニアユース|中学|U-?15|junior.?youth|jr.?youth|jy/i.test(k)) p += 5;
        if (/会費|費用|月謝|入団|入会|練習|概要|案内|募集|活動|よくある/.test(k)) p += 3;
        if (NAV.test(k)) p += 1;
        if (/news|blog|\d{4}\/\d{2}|coach|staff|コーチ|contact|privacy|result|結果/i.test(k)) p -= 3;
        if (p > 0) links.set(x.href, Math.max(p, links.get(x.href) ?? 0));
      } catch {}
    }
    const subs = [...links].sort((a, b) => b[1] - a[1]).slice(0, 7).map((x) => x[0]);
    const pages = [top, ...(await Promise.all(subs.map((s) => page(s).catch(() => null))))];
    const seen = new Set<string>(); const out: { p: string; l: string[] }[] = [];
    for (const pg of pages) {
      if (!pg?.h) continue;
      const L = text(pg.h), keep = new Set<number>();
      L.forEach((l, i) => { if (HIT.test(l) && l.length < 400) { keep.add(i); if (l.length < 14) { keep.add(i + 1); keep.add(i + 2); } } });
      const l = [...keep].sort((a, b) => a - b).map((i) => (L[i] ?? "").slice(0, 110)).filter((x) => x && !seen.has(x) && (seen.add(x), true)).slice(0, 14);
      if (l.length) out.push({ p: decodeURI(new URL(pg.f).pathname).slice(0, 60), l });
    }
    return { u, s: 200, out };
  } catch (e) { return { u, s: 0, e: String((e as Error).name) }; }
}

export async function POST(req: Request) {
  const h = createHash("sha256").update(req.headers.get("x-import-key") ?? "").digest();
  if (!timingSafeEqual(h, Buffer.from(HASH, "hex"))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json()) as { rows?: Row[]; crawl?: string[] };
  if (b.crawl) return NextResponse.json(await Promise.all(b.crawl.slice(0, 12).map(crawl)));
  const rows = (b.rows ?? []).map((r) => ({
    name: r.name, prefecture: r.prefecture, city: r.city, city_norm: r.city_norm, gender: r.gender === "girls" ? "girls" : "mixed", block: r.block ?? null,
    official_url: r.official_url ?? null, source_url: r.source_url, source_period: r.source_period ?? null, review_note: r.review_note ?? null, is_published: false,
  }));
  const { data, error } = await admin().from("u12_teams").upsert(rows, { onConflict: "prefecture,city,name", ignoreDuplicates: true }).select("id");
  return NextResponse.json({ sent: rows.length, inserted: data?.length ?? 0, error: error?.message ?? null });
}
