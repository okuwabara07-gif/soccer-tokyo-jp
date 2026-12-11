import Constants from "expo-constants";

export const API_BASE: string = (Constants.expoConfig?.extra as { apiBase?: string } | undefined)?.apiBase ?? "https://soccer-selection.jp";

export type Selection = {
  id: string;
  club_id: string;
  slug: string;
  club_name: string;
  prefecture: string;
  city: string;
  is_jleague: boolean;
  selection_type: string;
  title: string;
  target_grade: string;
  event_date: string;
  event_date_end: string;
  event_time: string;
  venue: string;
  fee: number | null;
  capacity: string;
  requirements: string;
  apply_deadline: string;
  apply_url: string | null;
  source_url: string | null;
};

export type Club = {
  id: string;
  slug: string;
  name: string;
  prefecture: string;
  city: string;
  station: string;
  is_jleague: boolean;
};

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`通信に失敗しました（${res.status}）`);
  return (await res.json()) as T;
}

async function postJson(path: string, body: unknown): Promise<void> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`保存に失敗しました（${res.status}）`);
}

export async function fetchSelections(clubId?: string): Promise<Selection[]> {
  const q = clubId ? `?club=${encodeURIComponent(clubId)}` : "";
  return (await getJson<{ items: Selection[] }>(`/api/app/selections${q}`)).items;
}

export async function searchClubs(params: { q?: string; pref?: string; ids?: string[] }): Promise<Club[]> {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.pref) sp.set("pref", params.pref);
  if (params.ids?.length) sp.set("ids", params.ids.join(","));
  return (await getJson<{ items: Club[] }>(`/api/app/clubs?${sp.toString()}`)).items;
}

export async function registerDevice(body: {
  token: string; platform: string; prefectures: string[]; notify_new: boolean; notify_deadline: boolean; watches: string[];
}) {
  await postJson("/api/app/register", body);
}

export async function setWatch(token: string, clubId: string, watch: boolean) {
  await postJson("/api/app/watch", { token, club_id: clubId, watch });
}

export function siteUrl(path: string) {
  return `${API_BASE}${path}`;
}
