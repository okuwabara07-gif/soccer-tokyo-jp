// 一時的な取り込み口。作業用ブランチの確認環境だけで使い、本番へ出す前に必ず削除する。
import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { admin } from "@/lib/partner";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const HASH = "691383ecf216b39ee54c4452e35354208f7321f982c0fec636c8da358351214d";
const PUBLIC_HOST = /^(?!localhost$)(?!\d+(\.\d+){3}$)(?!.*\.(local|internal)$)[a-z0-9.-]+\.[a-z]{2,}$/i;

type Row = { name: string; prefecture: string; city: string; city_norm: string; gender?: string; block?: number | null; official_url?: string | null; source_url: string; source_period?: string | null; review_note?: string | null };

async function check(u: string) {
  try {
    if (!PUBLIC_HOST.test(new URL(u).hostname)) return { u, s: -1 };
    const r = await fetch(u, { signal: AbortSignal.timeout(8000), headers: { "user-agent": "Mozilla/5.0 (soccer-selection.jp link check)" } });
    const buf = Buffer.from(await r.arrayBuffer()).subarray(0, 60000);
    const cs = /charset=["']?([\w-]+)/i.exec((r.headers.get("content-type") ?? "") + buf.toString("latin1"))?.[1] ?? "utf-8";
    let html = ""; try { html = new TextDecoder(cs).decode(buf); } catch { html = buf.toString(); }
    return { u, s: r.status, f: r.url, t: (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 80) };
  } catch (e) { return { u, s: 0, t: String((e as Error).name) }; }
}

export async function POST(req: Request) {
  const h = createHash("sha256").update(req.headers.get("x-import-key") ?? "").digest();
  if (!timingSafeEqual(h, Buffer.from(HASH, "hex"))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json()) as { rows?: Row[]; check?: string[] };
  if (b.check) return NextResponse.json(await Promise.all(b.check.slice(0, 40).map(check)));
  const rows = (b.rows ?? []).map((r) => ({
    name: r.name, prefecture: r.prefecture, city: r.city, city_norm: r.city_norm, gender: r.gender === "girls" ? "girls" : "mixed", block: r.block ?? null,
    official_url: r.official_url ?? null, source_url: r.source_url, source_period: r.source_period ?? null, review_note: r.review_note ?? null, is_published: false,
  }));
  const { data, error } = await admin().from("u12_teams").upsert(rows, { onConflict: "prefecture,city,name", ignoreDuplicates: true }).select("id");
  return NextResponse.json({ sent: rows.length, inserted: data?.length ?? 0, error: error?.message ?? null });
}
