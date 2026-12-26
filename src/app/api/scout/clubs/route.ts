import { NextRequest } from "next/server";
import { admin, clean } from "@/lib/partner";
import { fail, guardianUid, json, scoutReady } from "@/lib/scout";

export const dynamic = "force-dynamic";
// 「見せたくないチーム」を選ぶための検索
export async function GET(req: NextRequest) {
  if (!scoutReady()) return fail("not_found", 404);
  if (!(await guardianUid())) return fail("login", 401);
  const q = (clean(req.nextUrl.searchParams.get("q"), 40) ?? "").replace(/[%_\\]/g, "");
  if (q.length < 2) return json({ clubs: [] });
  const { data } = await admin().from("clubs").select("id,name,prefecture").ilike("name", `%${q}%`).limit(10);
  return json({ clubs: data ?? [] });
}
