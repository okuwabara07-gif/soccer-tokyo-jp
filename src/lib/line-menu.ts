import { INSTAGRAM_URL } from "@/lib/positionVideos";

// LINEのトーク下に出すメニュー（保護者用・クラブ用をタブで切り替え）。
// 画像か押した先を変えたら VERSION を上げる（上げないと入れ替わらない）
const VERSION = "v2";
const PREFIX = "soccer-menu-";
const W = 2500, H = 1686, TAB = 230;
export type MenuKey = "parent" | "club";
export const MENU_KEYS: MenuKey[] = ["parent", "club"];
export const menuName = (k: MenuKey) => `${PREFIX}${VERSION}-${k}`;
export const menuImage = (k: MenuKey) => `/line/menu-${VERSION}-${k}.jpg`;
export const aliasId = (k: MenuKey) => `soccer-${k}`;

type Action =
  | { type: "uri"; label: string; uri: string }
  | { type: "message"; label: string; text: string }
  | { type: "richmenuswitch"; label: string; richMenuAliasId: string; data: string };
type Area = { bounds: { x: number; y: number; width: number; height: number }; action: Action };

// 左に4つ、右下に2つ
const SLOTS = [
  { x: 40, y: 270, width: 1400, height: 344 }, { x: 40, y: 614, width: 1400, height: 344 },
  { x: 40, y: 958, width: 1400, height: 344 }, { x: 40, y: 1302, width: 1400, height: 384 },
  { x: 1500, y: 958, width: 1000, height: 344 }, { x: 1500, y: 1302, width: 1000, height: 384 },
];

export function menuBody(k: MenuKey, site: string) {
  const say = (label: string, text = label): Action => ({ type: "message", label, text });
  const go = (label: string, uri: string): Action => ({ type: "uri", label, uri });
  const actions: Record<MenuKey, Action[]> = {
    parent: [say("募集を見る"), go("クラブをさがす", `${site}/clubs`), go("マイページ", `${site}/mypage`), say("小学生のチーム"), go("Instagram", INSTAGRAM_URL), say("質問する")],
    club: [say("無料で掲載する", "チーム掲載の登録"), say("募集をのせる"), say("管理ページ"), go("特典と料金", `${site}/partner`), go("掲載のきまり", `${site}/partner#rules`), say("運営に相談")],
  };
  const tabs: Area[] = [
    { bounds: { x: 0, y: 0, width: W / 2, height: TAB }, action: { type: "richmenuswitch", label: "保護者の方", richMenuAliasId: aliasId("parent"), data: "menu=parent" } },
    { bounds: { x: W / 2, y: 0, width: W / 2, height: TAB }, action: { type: "richmenuswitch", label: "クラブ・チームの方", richMenuAliasId: aliasId("club"), data: "menu=club" } },
  ];
  return { size: { width: W, height: H }, selected: true, name: menuName(k), chatBarText: "メニュー", areas: [...tabs, ...actions[k].map((action, i) => ({ bounds: SLOTS[i], action }))] };
}

// 今のメニューが最新ならなにもしない。違うときだけ2枚を作って入れ替え、このコードが作った古いものを消す。
// 途中で失敗したときは今のメニューが残る（最後に既定を切り替えるため）
export async function ensureMenu(site: string): Promise<"same" | "updated" | "skipped"> {
  const token = process.env.LINE_PARTNER_CHANNEL_ACCESS_TOKEN;
  if (!token) return "skipped";
  const auth = { Authorization: `Bearer ${token}` };
  const api = "https://api.line.me/v2/bot";
  const call = async (method: string, url: string, body?: object | ArrayBuffer) => {
    const bin = body instanceof ArrayBuffer;
    const r = await fetch(url, {
      method, cache: "no-store",
      headers: { ...auth, ...(body ? { "Content-Type": bin ? "image/jpeg" : "application/json" } : {}) },
      body: body ? (bin ? body : JSON.stringify(body)) : undefined,
    });
    if (!r.ok) throw new Error(`line menu ${method} ${new URL(url).pathname} ${r.status}`);
    return r;
  };
  const old = ((await (await call("GET", `${api}/richmenu/list`)).json()) as { richmenus: { richMenuId: string; name: string }[] }).richmenus;
  const cur = await fetch(`${api}/user/all/richmenu`, { headers: auth, cache: "no-store" });
  const curId = cur.ok ? ((await cur.json()) as { richMenuId: string }).richMenuId : null;
  if (curId && old.find((m) => m.richMenuId === curId)?.name === menuName("parent")) return "same";

  const { aliases } = (await (await call("GET", `${api}/richmenu/alias/list`)).json()) as { aliases: { richMenuAliasId: string }[] };
  const ids = {} as Record<MenuKey, string>;
  for (const k of MENU_KEYS) {
    const img = await fetch(`${site}${menuImage(k)}`, { cache: "no-store" });
    if (!img.ok) throw new Error(`line menu image ${k} ${img.status}`);
    ids[k] = ((await (await call("POST", `${api}/richmenu`, menuBody(k, site))).json()) as { richMenuId: string }).richMenuId;
    await call("POST", `https://api-data.line.me/v2/bot/richmenu/${ids[k]}/content`, await img.arrayBuffer());
  }
  for (const k of MENU_KEYS) {
    if (aliases.some((a) => a.richMenuAliasId === aliasId(k))) await call("POST", `${api}/richmenu/alias/${aliasId(k)}`, { richMenuId: ids[k] });
    else await call("POST", `${api}/richmenu/alias`, { richMenuAliasId: aliasId(k), richMenuId: ids[k] });
  }
  await call("POST", `${api}/user/all/richmenu/${ids.parent}`);
  for (const m of old) if (m.name.startsWith(PREFIX)) await call("DELETE", `${api}/richmenu/${m.richMenuId}`).catch(() => null);
  return "updated";
}
