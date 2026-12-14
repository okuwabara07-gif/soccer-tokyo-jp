// Instagram Graph API の Business Discovery で、掲載クラブの公式インスタから
// プロフィールと最近の投稿の文面が無料で読めるかを試す（読み取りのみ・DBには書かない）。
// 公開リポジトリのログに出るので、出力は件数とアカウント名（クラブの公開アカウント）だけ。投稿の文面は出さない。
// 必要: INSTAGRAM_ACCOUNT_ID, META_ACCESS_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
import fs from "node:fs";

const { INSTAGRAM_ACCOUNT_ID: IG, META_ACCESS_TOKEN: TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: SRK } = process.env;
const PREFS = (process.env.PREFS || "東京都,神奈川県,埼玉県,千葉県,大阪府").split(",").map((s) => s.trim()).filter(Boolean);
const PER_PREF = Number(process.env.PER_PREF || 8);
const summary = (s) => { console.log(s); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, s + "\n"); };

const missing = [["INSTAGRAM_ACCOUNT_ID", IG], ["META_ACCESS_TOKEN", TOKEN], ["SUPABASE_URL", SUPABASE_URL], ["SUPABASE_SERVICE_ROLE_KEY", SRK]].filter(([, v]) => !v).map(([k]) => k);
if (missing.length) { summary(`❌ シークレット未設定: ${missing.join(", ")}`); process.exit(1); }

const tokenKind = TOKEN.startsWith("IGAA") ? "Instagramログイン型（IGAA）" : "Facebookログイン型";
const API = TOKEN.startsWith("IGAA") ? "https://graph.instagram.com/v21.0" : "https://graph.facebook.com/v21.0";
summary(`## Business Discovery お試し\n- トークン: ${tokenKind}\n- 対象: ${PREFS.join("・")}（各${PER_PREF}件）\n`);

const handle = (u) => {
  const m = String(u || "").match(/instagram\.com\/([A-Za-z0-9._]+)/);
  return m ? m[1].replace(/\/$/, "") : null;
};

const KEYS = { 練習日: /(月|火|水|木|金|土|日)曜|練習日|練習時間/, 会場: /グラウンド|グランド|会場|練習場/, 募集: /セレクション|練習会|体験|募集/, 費用: /月謝|会費|費用|円/ };

let ok = 0, ng = 0, firstErr = "";
const hits = Object.fromEntries(Object.keys(KEYS).map((k) => [k, 0]));
const rows = [];
for (const pref of PREFS) {
  const q = new URLSearchParams({ select: "name,instagram", is_published: "eq.true", prefecture: `eq.${pref}`, instagram: "not.is.null", limit: String(PER_PREF), order: "last_checked_at.asc.nullsfirst" });
  const r = await fetch(`${SUPABASE_URL}/rest/v1/clubs?${q}`, { headers: { apikey: SRK, Authorization: `Bearer ${SRK}` } });
  const clubs = r.ok ? await r.json() : [];
  for (const c of clubs) {
    const u = handle(c.instagram);
    if (!u) continue;
    const fields = `business_discovery.username(${u}){username,biography,website,media_count,media.limit(12){caption,timestamp}}`;
    const res = await fetch(`${API}/${IG}?${new URLSearchParams({ fields, access_token: TOKEN })}`);
    const j = await res.json().catch(() => ({}));
    if (!res.ok || j.error || !j.business_discovery) {
      ng++;
      if (!firstErr) firstErr = (j.error && `${j.error.code}/${j.error.error_subcode || "-"} ${j.error.message}`) || `HTTP ${res.status}`;
      rows.push(`| ${pref} | @${u} | ✗ |  |`);
      continue;
    }
    ok++;
    const bd = j.business_discovery;
    const text = [bd.biography || "", ...(bd.media?.data || []).map((m) => m.caption || "")].join("\n");
    const found = Object.entries(KEYS).filter(([, re]) => re.test(text)).map(([k]) => k);
    found.forEach((k) => hits[k]++);
    const latest = bd.media?.data?.[0]?.timestamp?.slice(0, 10) || "";
    rows.push(`| ${pref} | @${u} | ✓ ${latest} | ${found.join("・")} |`);
    await new Promise((s) => setTimeout(s, 400));
  }
}
summary(`- 読めた: ${ok}件 ／ 読めない: ${ng}件${firstErr ? `（最初のエラー: ${firstErr}）` : ""}`);
summary(`- 文面に含まれていた件数: ${Object.entries(hits).map(([k, v]) => `${k} ${v}`).join("、")}\n`);
summary(`| 都府県 | アカウント | 取得（最新投稿日） | 含まれていた情報 |\n|---|---|---|---|\n${rows.join("\n")}`);
