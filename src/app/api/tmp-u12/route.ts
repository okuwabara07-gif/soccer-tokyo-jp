// 一時的な取り込み口。作業用ブランチの確認環境だけで使い、本番へ出す前に必ず削除する。
import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { admin } from "@/lib/partner";
import final2 from "./final2.json";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const HASH = "a3add53839c98da0e4c3820786d615a55b3492e188172e644e5d44dbd8a3c773";
// 未公開の下書きだけを直す。公開中の行には触れない
export async function POST(req: Request) {
  const h = createHash("sha256").update(req.headers.get("x-import-key") ?? "").digest();
  if (!timingSafeEqual(h, Buffer.from(HASH, "hex"))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { kind, from } = (await req.json()) as { kind: "city" | "period" | "clubs"; from: number };
  const sb = admin(); let n = 0; const errors: string[] = [];
  if (kind === "clubs") {
    const { data, error } = await sb.from("clubs").insert(final2.clubs).select("id");
    return NextResponse.json({ sent: final2.clubs.length, inserted: data?.length ?? 0, error: error?.message ?? null });
  }
  const jobs = kind === "city"
    ? final2.city.slice(from, from + 120).map((j) => ({ p: j.p, names: j.names, set: { city: j.c, city_norm: j.n, review_note: null as string | null } }))
    : final2.period.slice(from, from + 120).map((j) => ({ p: j.p, names: j.names, set: { source_period: "2025年度、2026年度の大会表でも確認" } }));
  for (const j of jobs) for (let i = 0; i < j.names.length; i += 60) {
    const { data, error } = await sb.from("u12_teams").update(j.set).eq("prefecture", j.p).eq("is_published", false).neq("city_norm", "stage").in("name", j.names.slice(i, i + 60)).select("id");
    if (error) errors.push(error.message); n += data?.length ?? 0;
  }
  return NextResponse.json({ jobs: jobs.length, updated: n, errors: errors.slice(0, 3) });
}
