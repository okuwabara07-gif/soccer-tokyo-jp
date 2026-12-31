import { INSTAGRAM_URL } from "@/lib/positionVideos";

// LINEのトーク下に出すメニュー。画像か押した先を変えたら MENU_NAME の番号を上げる（上げないと入れ替わらない）
export const MENU_NAME = "soccer-uniform-v1";
export const MENU_IMAGE = "/line/menu-v1.jpg";
const W = 2500, H = 1686;

type Action = { type: "uri"; label: string; uri: string } | { type: "message"; label: string; text: string };
export function menuBody(site: string) {
  const actions: Action[] = [
    { type: "message", label: "募集を見る", text: "募集を見る" },
    { type: "uri", label: "クラブ検索", uri: `${site}/clubs` },
    { type: "uri", label: "締切通知", uri: `${site}/member` },
    { type: "message", label: "小学生のチーム", text: "小学生のチーム" },
    { type: "uri", label: "Instagram", uri: INSTAGRAM_URL },
    { type: "message", label: "質問する", text: "質問する" },
  ];
  const xs = [0, 833, 1666, W];
  const areas = actions.map((action, i) => {
    const c = i % 3, r = Math.floor(i / 3);
    return { bounds: { x: xs[c], y: r * (H / 2), width: xs[c + 1] - xs[c], height: H / 2 }, action };
  });
  return { size: { width: W, height: H }, selected: true, name: MENU_NAME, chatBarText: "メニュー", areas };
}

// 今のメニューが最新ならなにもしない。違うときだけ作って入れ替え、このコードが作った古いものを消す
export async function ensureMenu(site: string): Promise<"same" | "updated" | "skipped"> {
  const token = process.env.LINE_PARTNER_CHANNEL_ACCESS_TOKEN;
  if (!token) return "skipped";
  const auth = { Authorization: `Bearer ${token}` };
  const call = async (url: string, init: RequestInit = {}) => {
    const r = await fetch(url, { ...init, headers: { ...auth, ...init.headers }, cache: "no-store" });
    if (!r.ok) throw new Error(`line menu ${init.method ?? "GET"} ${new URL(url).pathname} ${r.status}`);
    return r;
  };
  const api = "https://api.line.me/v2/bot";
  const { richmenus } = (await (await call(`${api}/richmenu/list`)).json()) as { richmenus: { richMenuId: string; name: string }[] };
  const cur = await fetch(`${api}/user/all/richmenu`, { headers: auth, cache: "no-store" });
  const curId = cur.ok ? ((await cur.json()) as { richMenuId: string }).richMenuId : null;
  if (curId && richmenus.find((m) => m.richMenuId === curId)?.name === MENU_NAME) return "same";

  const img = await fetch(`${site}${MENU_IMAGE}`, { cache: "no-store" });
  if (!img.ok) throw new Error(`line menu image ${img.status}`);
  const { richMenuId } = (await (await call(`${api}/richmenu`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(menuBody(site)) })).json()) as { richMenuId: string };
  await call(`https://api-data.line.me/v2/bot/richmenu/${richMenuId}/content`, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: await img.arrayBuffer() });
  await call(`${api}/user/all/richmenu/${richMenuId}`, { method: "POST" });
  for (const m of richmenus) if (m.name.startsWith("soccer-uniform-")) await call(`${api}/richmenu/${m.richMenuId}`, { method: "DELETE" }).catch(() => null);
  return "updated";
}
