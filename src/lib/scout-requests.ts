import type { SupabaseClient } from "@supabase/supabase-js";
import { todayJst } from "@/lib/partner";

export type OpenRequest = {
  id: string; club_id: string; kind: "odai" | "selection"; title: string; detail: string | null; grade: string; position: string; items: string[]; deadline: string;
  club: { name: string; slug: string; prefecture: string | null; intro: string | null } | null;
};
// 公開してよい項目だけ。承認が外れたチームのお題は出さない。
export async function openRequests(sb: SupabaseClient): Promise<OpenRequest[]> {
  const { data, error } = await sb.from("scout_requests")
    .select("id,club_id,kind,title,detail,grade,position,items,deadline,club:clubs(name,slug,prefecture,intro),account:club_accounts!inner(status,scout_status)")
    .eq("status", "open").gte("deadline", todayJst())
    .eq("account.status", "active").eq("account.scout_status", "approved")
    .order("deadline").limit(100);
  if (error) { console.error("[scout] openRequests", error.message); return []; }
  return (data ?? []).map((r) => { const { account, ...x } = r as Record<string, unknown>; void account; return x as unknown as OpenRequest; });
}
