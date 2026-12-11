import { NextRequest, NextResponse } from "next/server";
import { anon, APP_PREFS } from "@/lib/app-api";

// iOSアプリ：クラブ検索（名前・都府県）。ids=a,b,c でお気に入りの取得にも使う
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 40);
  const pref = sp.get("pref") || "";
  const ids = (sp.get("ids") || "").split(",").filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 100);

  let query = anon()
    .from("clubs")
    .select("id,slug,name,prefecture,city,club_type,nearest_station")
    .eq("is_published", true)
    .order("name", { ascending: true })
    .limit(ids.length ? 100 : 60);
  if (ids.length) query = query.in("id", ids);
  else {
    if (APP_PREFS.includes(pref)) query = query.eq("prefecture", pref);
    if (q) query = query.or(`name.ilike.%${q.replace(/[%_,()]/g, "")}%,name_kana.ilike.%${q.replace(/[%_,()]/g, "")}%`);
  }
  const { data, error } = await query;
  if (error) console.error("[GET /api/app/clubs]", error);
  const items = (data ?? []).map((c) => ({
    id: c.id, slug: c.slug, name: c.name, prefecture: c.prefecture || "", city: c.city || "",
    station: c.nearest_station || "", is_jleague: c.club_type === "j_academy",
  }));
  return NextResponse.json({ items });
}
