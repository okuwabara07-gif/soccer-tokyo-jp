// 小学生年代（U-12）のチーム一覧（/u12/[pref]/[city]）。中学年代の clubs とは表もページも分ける。
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { MIN_CLUBS_FOR_INDEX } from "@/lib/area";
import { U12_CITY_SLUGS } from "@/lib/u12-city-slugs";

export type U12Team = {
  id: string; name: string; city: string; city_norm: string; gender: "mixed" | "girls"; block: number | null;
  official_url: string | null; source_url: string; source_period: string | null; is_published: boolean;
};
export type U12City = { norm: string; label: string; teams: U12Team[] };

const COLS = "id,name,city,city_norm,gender,block,official_url,source_url,source_period,is_published";

export const getU12Teams = cache(async (prefName: string): Promise<U12Team[]> => {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const out: U12Team[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from("u12_teams").select(COLS).eq("prefecture", prefName).eq("is_published", true).order("name").order("id").range(from, from + 999);
    if (error) throw new Error(`u12_teams: ${error.message}`);
    out.push(...(data as U12Team[]));
    if (data.length < 1000) return out;
  }
});

/** 活動する市区町村をまだ確認できていないチームのまとまり */
export const U12_NO_CITY = "確認中";

export function groupU12(teams: U12Team[]): U12City[] {
  const m = new Map<string, U12City>();
  for (const t of teams) {
    const g = m.get(t.city_norm) ?? { norm: t.city_norm, label: t.city, teams: [] };
    g.teams.push(t);
    m.set(t.city_norm, g);
  }
  return [...m.values()].sort((a, b) => Number(a.norm === U12_NO_CITY) - Number(b.norm === U12_NO_CITY) || b.teams.length - a.teams.length || a.norm.localeCompare(b.norm, "ja"));
}

// 市区町村ページのURL。日本語のままだと、ビルド後に初めて開かれたページが500になる（Next の x-next-cache-tags に日本語が入るため）のでローマ字にする。
// ここに無い市区町村は個別ページを作らず、都県ページにまとめて載せる。
const CITY_SLUG: Record<string, Record<string, string>> = {
  tokyo: {
    千代田: "chiyoda", 中央: "chuo", 港: "minato", 新宿: "shinjuku", 文京: "bunkyo", 台東: "taito", 墨田: "sumida", 江東: "koto",
    品川: "shinagawa", 目黒: "meguro", 大田: "ota", 世田谷: "setagaya", 渋谷: "shibuya", 中野: "nakano", 杉並: "suginami", 豊島: "toshima",
    北: "kita", 荒川: "arakawa", 板橋: "itabashi", 練馬: "nerima", 足立: "adachi", 葛飾: "katsushika", 江戸川: "edogawa",
    八王子: "hachioji", 立川: "tachikawa", 武蔵野: "musashino", 三鷹: "mitaka", 青梅: "ome", 府中: "fuchu", 昭島: "akishima", 調布: "chofu",
    町田: "machida", 小金井: "koganei", 小平: "kodaira", 日野: "hino", 東村山: "higashimurayama", 国分寺: "kokubunji", 国立: "kunitachi",
    福生: "fussa", 狛江: "komae", 東大和: "higashiyamato", 清瀬: "kiyose", 東久留米: "higashikurume", 武蔵村山: "musashimurayama",
    多摩: "tama", 稲城: "inagi", 羽村: "hamura", あきる野: "akiruno", 西東京: "nishitokyo", 瑞穂: "mizuho", 日の出: "hinode",
  },
  saitama: { "さいたま": "saitama", "川越": "kawagoe", "熊谷": "kumagaya", "川口": "kawaguchi", "行田": "gyoda", "秩父": "chichibu", "所沢": "tokorozawa", "飯能": "hanno", "加須": "kazo", "本庄": "honjo", "東松山": "higashimatsuyama", "春日部": "kasukabe", "狭山": "sayama", "羽生": "hanyu", "鴻巣": "konosu", "深谷": "fukaya", "上尾": "ageo", "草加": "soka", "越谷": "koshigaya", "蕨": "warabi", "戸田": "toda", "入間": "iruma", "朝霞": "asaka", "志木": "shiki", "和光": "wako", "新座": "niiza", "桶川": "okegawa", "久喜": "kuki", "北本": "kitamoto", "八潮": "yashio", "富士見": "fujimi", "三郷": "misato", "蓮田": "hasuda", "坂戸": "sakado", "幸手": "satte", "鶴ヶ島": "tsurugashima", "日高": "hidaka", "吉川": "yoshikawa", "ふじみ野": "fujimino", "白岡": "shiraoka", "伊奈": "ina", "三芳": "miyoshi", "毛呂山": "moroyama", "越生": "ogose", "滑川": "namegawa", "嵐山": "ranzan", "小川": "ogawa", "川島": "kawajima", "吉見": "yoshimi", "鳩山": "hatoyama", "ときがわ": "tokigawa", "横瀬": "yokoze", "皆野": "minano", "長瀞": "nagatoro", "小鹿野": "ogano", "東秩父": "higashichichibu", "美里": "misato-machi", "神川": "kamikawa", "上里": "kamisato", "寄居": "yorii", "宮代": "miyashiro", "杉戸": "sugito", "松伏": "matsubushi" },
  chiba: { "千葉": "chiba", "市川・浦安": "ichikawa-urayasu", "松戸・流山・野田": "matsudo-nagareyama-noda", "柏・我孫子・鎌ケ谷ほか": "kashiwa-abiko-kamagaya", "船橋・習志野": "funabashi-narashino", "八千代・佐倉・成田ほか": "yachiyo-sakura-narita", "東金・茂原・銚子ほか": "togane-mobara-choshi", "市原・木更津・君津ほか": "ichihara-kisarazu-kimitsu" },
  osaka: { "豊能": "toyono", "三島": "mishima", "大阪": "osaka-city", "北河内": "kitakawachi", "中河内": "nakakawachi", "南河内": "minamikawachi", "泉北": "senboku", "泉南": "sennan" },
  kanagawa: { "横浜": "yokohama", "川崎": "kawasaki", "相模原": "sagamihara", "藤沢": "fujisawa", "茅ヶ崎": "chigasaki", "平塚": "hiratsuka", "厚木": "atsugi", "大和": "yamato", "座間": "zama", "海老名": "ebina", "綾瀬": "ayase", "伊勢原": "isehara", "秦野": "hadano", "小田原": "odawara", "横須賀": "yokosuka", "三浦": "miura", "鎌倉": "kamakura", "逗子": "zushi", "葉山": "hayama", "寒川": "samukawa", "足柄上郡": "ashigarakami", "中郡": "naka" },
  hyogo: { "神戸": "kobe", "明石": "akashi", "東播": "toban", "北播磨": "kitaharima", "尼崎": "amagasaki", "北摂": "hokusetsu" },
  aichi: { "名古屋市千種": "nagoya-chikusa", "名古屋市東": "nagoya-higashi", "名古屋市北": "nagoya-kita", "名古屋市西": "nagoya-nishi", "名古屋市中村": "nagoya-nakamura", "名古屋市中": "nagoya-naka", "名古屋市昭和": "nagoya-showa", "名古屋市瑞穂": "nagoya-mizuho", "名古屋市熱田": "nagoya-atsuta", "名古屋市中川": "nagoya-nakagawa", "名古屋市港": "nagoya-minato", "名古屋市南": "nagoya-minami", "名古屋市守山": "nagoya-moriyama", "名古屋市緑": "nagoya-midori", "名古屋市名東": "nagoya-meito", "名古屋市天白": "nagoya-tempaku", "豊橋": "toyohashi", "豊川": "toyokawa", "田原": "tahara", "蒲郡": "gamagori", "新城": "shinshiro", "東三河": "higashi-mikawa", "西三河": "nishi-mikawa", "西尾": "nishio", "岡崎": "okazaki", "刈谷": "kariya", "豊田": "toyota", "みよし": "miyoshi", "知立": "chiryu", "幸田": "kota", "安城": "anjo", "高浜": "takahama", "碧南": "hekinan", "東浦": "higashiura", "半田": "handa", "東海": "tokai", "武豊": "taketoyo", "大府": "obu", "阿久比": "agui", "知多": "chita", "知多地区": "chita-area", "南知多": "minamichita", "春日井": "kasugai", "日進": "nisshin", "豊明": "toyoake", "瀬戸": "seto", "東尾張": "higashi-owari", "小牧": "komaki", "清須": "kiyosu", "尾張旭": "owariasahi", "東郷": "togo", "北名古屋": "kitanagoya", "一宮": "ichinomiya", "愛西": "aisai", "弥富": "yatomi", "江南": "konan", "大口": "oguchi", "あま": "ama", "稲沢": "inazawa", "岩倉": "iwakura", "津島": "tsushima", "扶桑": "fuso", "犬山": "inuyama" },
  fukuoka: { "福岡": "fukuoka-city", "志免": "shime", "太宰府": "dazaifu", "北九州": "kitakyushu", "飯塚": "iizuka", "直方": "nogata", "久留米": "kurume", "大野城": "onojo", "新宮": "shingu", "福岡地区": "fukuoka-area", "筑前地区": "chikuzen", "筑後地区": "chikugo", "筑豊地区": "chikuho", "北九州地区": "kitakyushu-area" },
};
export const citySlug = (pref: string, norm: string): string | undefined => CITY_SLUG[pref]?.[norm] ?? U12_CITY_SLUGS[pref]?.[norm];
export const u12Path = (pref: string, norm?: string) => (norm ? `/u12/${pref}/${citySlug(pref, norm)}` : `/u12/${pref}`);
export const u12Indexable = (pref: string, g: U12City) => g.teams.length >= MIN_CLUBS_FOR_INDEX && !!citySlug(pref, g.norm);

/** 都県ごとの補足。名簿を取れていない地域は、件数ゼロと誤解されないよう書いておく */
export const U12_PREF_NOTE: Record<string, string> = {
  tokyo: "練馬区は区の団体一覧などで確認できたチームだけです。小金井市・清瀬市・西東京市・東久留米市は、いま名簿を確認しているため掲載していません。",
  chiba: "県協会第4種委員会のチーム紹介（2022年度の加入分まで）がもとで、県のブロック分けに沿ってまとめています。いまの活動状況は各チームにご確認ください。",
  osaka: "府協会の地区分けに沿ってまとめています。2024年度の府大会の参加チームに、2026年度のリーグで確認できたチームを加えました。",
  hyogo: "東播は加古川・高砂など、北播磨は三木・小野など、北摂は伊丹・宝塚・川西などの地区です。ほかの地域は、全日本U-12サッカー選手権の県大会（2025年度）の出場チームを加えています。チーム名の一部は大会表の略称のままです。",
  aichi: "名簿に活動する市町村の記載がないチームは、「東三河地区」のように協会の地区でまとめています。",
  kanagawa: "横浜市以外は、県大会の組み合わせ表にある略称で掲載しています。正式なチーム名は各チームにご確認ください。所属の市を確認できないチームは「神奈川県内」にまとめています。",
  fukuoka: "県協会のサイトにページがあるチームと、県大会に出場したチームを掲載しています。市町村がわからないチームは「福岡地区」のように協会の地区でまとめています。",
};

const CUP_NOTE = "全日本U-12サッカー選手権の都道府県大会に出場したチームをもとにしているため、出場していないチームは載っていないことがあります。市区町村は、協会の名簿かチーム名の地名から判断できたものだけを分けています。";
export const u12Note = (pref: string) => U12_PREF_NOTE[pref] ?? CUP_NOTE;

/** 一覧のまとまりの呼び方。名簿が市区町村別でない府県だけ変える */
const U12_UNIT: Record<string, string> = { osaka: "地区", chiba: "地域", hyogo: "市・地区", aichi: "市町村・地区", fukuoka: "市町村・地区" };
export const u12Unit = (pref: string) => U12_UNIT[pref] ?? "市区町村";

export function hostLabel(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "公式サイト"; }
}
