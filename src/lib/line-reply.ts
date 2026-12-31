import type { AppSelection } from "@/lib/app-api";
import { INSTAGRAM_URL } from "@/lib/positionVideos";

// 保護者からのLINEに自動で返す文面。ここは送受信をせず、文面を組み立てるだけ（試験しやすくするため）。
type Pref = { slug: string; name: string };
export type Topic = "pref" | "deadline" | "u12" | "girls" | "search" | "notice" | "shoes" | "cost" | "mochimono" | "reviews" | "rate" | "life" | "team" | "talk" | "insta" | "ask" | "hello" | "other";

const CITY: [RegExp, string][] = [
  [/横浜|川崎|相模原|湘南|藤沢|横須賀/, "kanagawa"], [/さいたま|大宮|浦和|川口|川越|所沢/, "saitama"], [/船橋|柏|松戸|市川|幕張/, "chiba"],
  [/世田谷|練馬|八王子|町田|江戸川|足立|23区/, "tokyo"], [/神戸|西宮|姫路|尼崎/, "hyogo"], [/堺市|豊中|吹田|枚方|高槻/, "osaka"],
  [/名古屋|豊田市|岡崎/, "aichi"], [/札幌/, "hokkaido"], [/仙台/, "miyagi"], [/北九州|博多/, "fukuoka"], [/浜松/, "shizuoka"],
];

const norm = (s: string) => s.normalize("NFKC").trim();

export function findPref(raw: string, prefs: readonly Pref[]): Pref | null {
  const t = norm(raw);
  // 「東京都」に「京都」が含まれるので、東京を先に見る
  if (/東京/.test(t)) return prefs.find((p) => p.slug === "tokyo") ?? null;
  const hit = prefs.find((p) => t.includes(p.name === "北海道" ? p.name : p.name.slice(0, -1)));
  if (hit) return hit;
  const city = CITY.find(([re]) => re.test(t));
  return city ? prefs.find((p) => p.slug === city[1]) ?? null : null;
}

const RULES: [Topic, RegExp][] = [
  ["talk", /運営に相談|問い合わせ|問合せ|苦情|クレーム|退会|解約|返金|間違って|間違い|誤り|削除|消して|個人情報|いじめ|暴力/],
  ["team", /掲載|管理ページ|募集を(のせ|載せ|出し)|(チーム|クラブ)(の)?(登録|責任者|関係者|代表)|(監督|コーチ|代表)です|クラブ・チームの方/],
  ["rate", /合格率|受かる|倍率|合否|落ち/],
  ["mochimono", /持ち物|もちもの|服装|何を持/],
  ["cost", /費用|月謝|月会費|会費|いくら|料金|お金/],
  ["shoes", /スパイク|トレシュー|シューズ|靴|足型/],
  ["reviews", /口コミ|評判|レビュー/],
  ["notice", /通知|お知らせ|リマインド|教えてほしい時|会員/],
  ["life", /4\.?5万|シミュレーター|ゲーム|あそぶ|遊ぶ/],
  ["girls", /女子|女の子|娘|なでしこ|レディース/],
  ["deadline", /締切|締め切り|しめきり|期限|近い|今月|来月/],
  ["u12", /小学生|小[1-6一二三四五六]|少年団|U-?1?[0-2](?!\d)|ジュニア(?!ユース)|低学年|高学年|年長|園児/i],
  ["search", /セレクション|練習会|体験|募集|チーム|クラブ|ジュニアユース|探|中学|U-?1[3-5]/i],
  ["insta", /インスタ|instagram/i],
  ["ask", /^質問(する|したい|です|があります)?[。!！]?$/],
  ["hello", /^(こんにちは|こんばんは|おはよう|はじめまして|初めまして|メニュー|使い方|はじめ|ありがとう)/],
];

export function topicOf(raw: string, prefs: readonly Pref[]): Topic {
  const t = norm(raw);
  const rule = RULES.find(([, re]) => re.test(t))?.[0];
  // 県名があれば県の募集を返す。ただし持ち物・費用など、県に関係なく答えが決まるものはそちらを優先する
  if (findPref(t, prefs) && (!rule || ["search", "deadline", "hello"].includes(rule))) return "pref";
  return rule ?? "other";
}

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
const left = (d: string, today: string) => Math.round((Date.parse(d) - Date.parse(today)) / 86400000);

// 始まっている募集・随時の募集は、日にちが決まっているものの後ろに並べる
const sortKey = (s: AppSelection, today: string) => { const d = s.apply_deadline || s.event_date; return !d ? "9999" : d < today ? "9998" : d; };

// 申込締切が過ぎた募集は出さない。締切（なければ開催日）が近い順
export function pickOpen(all: AppSelection[], today: string, pref?: string) {
  return all
    .filter((s) => (!pref || s.prefecture === pref) && (!s.apply_deadline || s.apply_deadline >= today))
    .sort((a, b) => sortKey(a, today).localeCompare(sortKey(b, today)));
}

// 同じクラブが並ばないよう1クラブ1件にする
function rows(list: AppSelection[], site: string, today: string) {
  const first = list.filter((s, i) => list.findIndex((x) => x.slug === s.slug) === i).slice(0, 3);
  return first.map((s) => {
    const day = s.apply_deadline || s.event_date;
    const n = day ? left(day, today) : null;
    const same = list.filter((x) => x.slug === s.slug).length - 1;
    const when = n === null ? "随時受付（日程は公式で確認）" : n < 0 ? "開催期間中" : `${s.apply_deadline ? "申込締切" : "開催"} ${md(day)}${n <= 14 ? `（${n === 0 ? "今日" : `あと${n}日`}）` : ""}`;
    return `■ ${s.club_name}\n${s.title || s.selection_type || "セレクション"}${s.target_grade ? `\n対象：${s.target_grade}` : ""}\n${when}${same ? `（ほかに${same}件）` : ""}\n${site}/clubs/${s.slug}`;
  }).join("\n\n");
}

const CHECK = "申し込みの前に、クラブの公式情報もご確認ください。";

export function replyText(topic: Topic, raw: string, c: { site: string; prefs: readonly Pref[]; all: AppSelection[]; today: string; price: number }): string {
  const { site } = c;
  const pref = findPref(raw, c.prefs);
  switch (topic) {
    case "pref": {
      const p = pref!;
      const list = pickOpen(c.all, c.today, p.name);
      return list.length
        ? `${p.name}の募集は、いま${list.length}件あります。日にちが近い順です。\n\n${rows(list, site, c.today)}\n\n${p.name}の一覧\n${site}/selection/${p.slug}\n\n${CHECK}`
        : `${p.name}で、いま受付中の募集はまだ見つかっていません。\n\n${p.name}のクラブ一覧\n${site}/area/${p.slug}\n\n小学生のチーム\n${site}/u12/${p.slug}`;
    }
    case "deadline": {
      const list = pickOpen(c.all, c.today).filter((s) => s.apply_deadline);
      return list.length ? `申込締切が近い募集です。\n\n${rows(list, site, c.today)}\n\n全国の一覧\n${site}/selection\n\n都道府県名を送ると、その地域だけをお返しします。` : `締切が決まっている募集は、いまありません。\n${site}/selection`;
    }
    case "u12":
      return `${pref ? `${pref.name}の小学生チームはこちらです。\n${site}/u12/${pref.slug}` : `小学生向けの募集は、こちらの一覧にまとめています。\n${site}/selection\n\nチームを探すときは「神奈川 小学生」のように、都道府県名をつけて送ってください。`}`;
    case "girls": return `女子チームはこちらで探せます（中学生年代）。\n${site}/clubs/girls\n\n募集の日程は、都道府県名を送っていただくとお返しします。`;
    case "search": return `お住まいの都道府県を送ってください（例：神奈川）。\n受付中の募集を、日にちが近い順にお返しします。\n\n全国の一覧\n${site}/selection`;
    case "notice": return `気になるクラブを登録すると、新しい募集と締切をLINEでお知らせします（会員・月${c.price}円、いつでも解約できます）。\n${site}/member\n\n登録ずみの方の設定\n${site}/mypage`;
    case "shoes": return `足の形に合うスパイクの傾向を、無料で診断できます。\n${site}/foot-check`;
    case "cost": return `クラブにかかる費用のまとめです。\n${site}/hiyou\n\nクラブごとの月会費は、分かっているものをクラブのページにのせています。\n${site}/clubs`;
    case "mochimono": return `セレクション当日の持ち物はこちらです。\n${site}/selection/mochimono`;
    case "reviews": return `保護者の口コミはこちらです。\n${site}/reviews`;
    case "rate": return `合格率や合否の傾向は、正確な情報がないためのせていません。\n募集の日程と対象は、都道府県名を送っていただくとお返しします（例：埼玉）。`;
    case "life": return `サッカー人生シミュレーター「4.5万分の1」です。年長から70歳までを5分ほどで体験できます（無料）。\n${site}/life`;
    case "talk": return "ご連絡ありがとうございます。内容をこのトークに送ってください。運営が確認して、このトークでお返事します。お返事まで日数がかかることがあります。";
    case "insta": return `セレクションの情報は、Instagramでもお届けしています。\n${INSTAGRAM_URL}`;
    case "ask": return "知りたいことを、そのまま送ってください。すぐに自動でお返しします。\n\n例\n・神奈川\n・締切が近い募集\n・神奈川 小学生\n・月謝はいくら？\n・当日の持ち物\n・女子チーム\n\n運営からの返事が必要なときは「運営に相談」と送ってください。";
    case "hello": return "サッカーセレクションです。お住まいの都道府県を送ってください（例：東京）。受付中の募集を、日にちが近い順にお返しします。";
    default: return "うまく読み取れませんでした。都道府県名（例：千葉）を送るか、下のボタンから選んでください。運営からの返事が必要なときは「運営に相談」を押してください。";
  }
}

const BUTTONS: [string, string][] = [
  ["東京", "東京の募集"], ["神奈川", "神奈川の募集"], ["埼玉", "埼玉の募集"], ["千葉", "千葉の募集"], ["大阪", "大阪の募集"], ["兵庫", "兵庫の募集"],
  ["締切が近い募集", "締切が近い募集"], ["小学生のチーム", "小学生のチーム"], ["女子チーム", "女子チーム"], ["締切をお知らせ", "締切のお知らせ"],
  ["持ち物", "当日の持ち物"], ["クラブ・チームの方", "チーム掲載の登録"], ["運営に相談", "運営に相談"],
];
export const quickReply = () => ({ items: BUTTONS.map(([label, text]) => ({ type: "action", action: { type: "message", label, text } })) });

// メニューやボタンから送られた言葉。登録ずみのチームの方が押しても、管理ページではなく押した内容どおりに返すため（「チーム掲載の登録」は除く）
export const isMenuText = (t: string) => t === "募集を見る" || BUTTONS.some(([, text]) => text === t && text !== "チーム掲載の登録");
