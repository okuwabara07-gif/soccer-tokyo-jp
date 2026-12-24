// わが子のサッカータイプ占い（/uranai）のデータ。
// 入力はすべてブラウザ内だけで使い、送信・保存しない。
// 表現ルール：結果の保証（「プロになれる」等）や能力の判定に見える言い方はしない。

export type TypeId =
  | "shireito"
  | "goal"
  | "shugoshin"
  | "teppeki"
  | "dribbler"
  | "mood"
  | "shokunin"
  | "speed";

export type UranaiType = {
  id: TypeId;
  name: string;
  catch: string;
  color: string;
  mark: string; // 結果カードに大きく出す1文字
  about: string;
  goodAt: string[];
  positions: { label: string; href: string }[];
  koekake: string[];
  ngWord: string;
  column: { label: string; href: string };
};

export const TYPES: Record<TypeId, UranaiType> = {
  shireito: {
    id: "shireito",
    name: "司令塔タイプ",
    catch: "まわりがよく見えている、チームの頭脳",
    color: "#168342",
    mark: "司",
    about:
      "遊びのルールを決めたり、友だちの動きを先読みしたりするのが得意な一面がありそう。ボールを持ったときに「次にどこへ出すか」を考えるのが楽しいタイプです。",
    goodAt: ["味方を生かすパス", "試合の流れを読むこと", "声で味方を動かすこと"],
    positions: [{ label: "MF（ミッドフィルダー）", href: "/position" }],
    koekake: ["「今のパス、よく見つけたね」と“見えていたこと”をほめる", "結果より「何を考えてそうしたの？」と聞いてみる"],
    ngWord: "「もっと自分で行けばいいのに」",
    column: { label: "サッカーの判断力を育てる練習", href: "/column/handan-ryoku" },
  },
  goal: {
    id: "goal",
    name: "ゴールハンタータイプ",
    catch: "ゴール前でいちばん燃える、チームの点取り屋",
    color: "#E5484D",
    mark: "点",
    about:
      "勝ち負けに強くこだわり、目立つ場面でこそ力が出る一面がありそう。外しても次のチャンスを狙い続けられる気持ちの強さが持ち味です。",
    goodAt: ["シュートを打つ勇気", "ゴール前へ飛び込む動き", "悔しさをパワーに変えること"],
    positions: [{ label: "FW（フォワード）", href: "/position" }],
    koekake: ["外したときこそ「打ったのがえらい」と声をかける", "点を取った日より、取れなかった日の話を聞いてあげる"],
    ngWord: "「なんで決めないの」",
    column: { label: "試合で緊張する子への声かけ", href: "/column/mental-kinchou" },
  },
  shugoshin: {
    id: "shugoshin",
    name: "守護神タイプ",
    catch: "最後の砦を任せたくなる、チームの守り神",
    color: "#2563EB",
    mark: "守",
    about:
      "怖がらずにボールに飛びついたり、後ろからみんなを励ましたりする一面がありそう。チームを後ろから支えることにやりがいを感じるタイプです。",
    goodAt: ["シュートへの反応", "後ろからのコーチング（声かけ）", "ピンチでも落ち着くこと"],
    positions: [{ label: "GK（ゴールキーパー）", href: "/position" }],
    koekake: ["止めた場面だけでなく「声がよく出てたね」とほめる", "失点のあとは、まず気持ちを切り替える話から"],
    ngWord: "「今のは止められたでしょ」",
    column: { label: "少年サッカーのGKガイド", href: "/column/position-gk" },
  },
  teppeki: {
    id: "teppeki",
    name: "鉄壁ディフェンダータイプ",
    catch: "相手の嫌なところに必ずいる、チームの壁",
    color: "#0F766E",
    mark: "壁",
    about:
      "人の動きをよく観察して、先回りするのが得意な一面がありそう。派手さより「ピンチを止めた」ときにうれしさを感じるタイプです。",
    goodAt: ["1対1の守備", "相手の動きを読むこと", "最後まであきらめない粘り"],
    positions: [{ label: "DF（ディフェンダー）", href: "/position" }],
    koekake: ["「あの場面、よく戻ったね」と目立たないプレーを見つけて伝える", "失点を一人のせいにしない話し方をする"],
    ngWord: "「守ってばかりでつまらなくない？」",
    column: { label: "8人制のポジションの役割", href: "/column/position-erabikata" },
  },
  dribbler: {
    id: "dribbler",
    name: "ドリブラータイプ",
    catch: "ボールを持つとワクワクが止まらない、チームの魔法使い",
    color: "#9333EA",
    mark: "技",
    about:
      "器用で、新しい技をまねするのが好きな一面がありそう。相手をかわした瞬間がいちばん楽しいタイプです。",
    goodAt: ["細かいボールタッチ", "1対1で仕掛けること", "新しい技を覚えること"],
    positions: [
      { label: "FW（フォワード）", href: "/position" },
      { label: "MF（ミッドフィルダー）", href: "/position" },
    ],
    koekake: ["取られても「仕掛けたのがいいね」とチャレンジをほめる", "「今日いちばんうまくいった技は？」と聞いてみる"],
    ngWord: "「ドリブルしすぎ、早くパスして」",
    column: { label: "自宅でできるサッカー自主練", href: "/column/self-training-home" },
  },
  mood: {
    id: "mood",
    name: "ムードメーカータイプ",
    catch: "いるだけでチームが明るくなる、チームの太陽",
    color: "#E0AF20",
    mark: "陽",
    about:
      "友だちを励ましたり、場を盛り上げたりするのが自然にできる一面がありそう。チームが苦しいときほど存在が光るタイプです。",
    goodAt: ["仲間への声かけ", "チームの雰囲気づくり", "どのポジションにもなじむこと"],
    positions: [
      { label: "MF（ミッドフィルダー）", href: "/position" },
      { label: "DF（ディフェンダー）", href: "/position" },
    ],
    koekake: ["「みんなを元気にしてたね」と、プレー以外のよさも伝える", "本人が落ち込んでいる日は、聞き役に回る"],
    ngWord: "「しゃべってないで集中しなさい」",
    column: { label: "やる気がない・やめたい子への対応", href: "/column/mental-motivation" },
  },
  shokunin: {
    id: "shokunin",
    name: "職人タイプ",
    catch: "コツコツ積み上げる、チームの努力家",
    color: "#7C5A2A",
    mark: "匠",
    about:
      "できるまで同じことを何度も繰り返せる一面がありそう。目立たなくても、ていねいなプレーでチームを支えるタイプです。",
    goodAt: ["正確なキックやトラップ", "決めたことを続けること", "ミスの少ないプレー"],
    positions: [
      { label: "DF（ディフェンダー）", href: "/position" },
      { label: "MF（ミッドフィルダー）", href: "/position" },
    ],
    koekake: ["「前よりここがうまくなったね」と小さな変化を言葉にする", "練習しすぎの日は「今日は休もう」と声をかける"],
    ngWord: "「もっと目立たないと」",
    column: { label: "練習量とオーバーユース（使いすぎ）", href: "/column/overuse-training-load-kids" },
  },
  speed: {
    id: "speed",
    name: "スピードスタータイプ",
    catch: "スペースを見つけたら一直線、チームの切り込み隊長",
    color: "#EA580C",
    mark: "速",
    about:
      "かけっこが好きで、思い立ったらまず動く一面がありそう。前が空いた瞬間に走り出せる思い切りのよさが持ち味です。",
    goodAt: ["裏へ抜け出す動き", "攻守の切り替えの速さ", "最後まで走り切ること"],
    positions: [
      { label: "FW（フォワード）", href: "/position" },
      { label: "DF（ディフェンダー）", href: "/position" },
    ],
    koekake: ["「あそこに走ったのがいいね」と走ったコースをほめる", "スピード以外のよさも見つけて伝える"],
    ngWord: "「走ってばかりで考えてない」",
    column: { label: "ケガ予防のウォームアップ「FIFA 11+」", href: "/column/fifa-11-plus-kids-warmup" },
  },
};

export type Question = {
  q: string;
  options: { label: string; types: [TypeId, TypeId] }[];
};

export const QUESTIONS: Question[] = [
  {
    q: "友だちと遊んでいるとき、お子さんは？",
    options: [
      { label: "遊びのルールを決めて仕切る", types: ["shireito", "mood"] },
      { label: "いちばん目立ちたがる", types: ["goal", "dribbler"] },
      { label: "みんなの様子をよく見ている", types: ["teppeki", "shireito"] },
      { label: "ひとつの遊びを黙々と続ける", types: ["shokunin", "shugoshin"] },
    ],
  },
  {
    q: "ゲームや勝負で負けたとき、どうなる？",
    options: [
      { label: "悔しがって「もう1回！」", types: ["goal", "speed"] },
      { label: "どうすれば勝てるか考え出す", types: ["shireito", "shokunin"] },
      { label: "まわりを励まし始める", types: ["mood", "shugoshin"] },
      { label: "何も言わずに練習を始める", types: ["shokunin", "teppeki"] },
    ],
  },
  {
    q: "いちばん得意そうなのは？",
    options: [
      { label: "かけっこ・走ること", types: ["speed", "teppeki"] },
      { label: "手先や足先の細かい動き", types: ["dribbler", "shireito"] },
      { label: "高い所やボールに飛びつくこと", types: ["shugoshin", "teppeki"] },
      { label: "大きな声を出すこと", types: ["mood", "shugoshin"] },
    ],
  },
  {
    q: "試合のあと、うれしそうに話すのは？",
    options: [
      { label: "ゴールを決めたこと", types: ["goal", "dribbler"] },
      { label: "いいパスが通ったこと", types: ["shireito", "mood"] },
      { label: "ピンチを止めたこと", types: ["teppeki", "shugoshin"] },
      { label: "練習した技ができたこと", types: ["shokunin", "dribbler"] },
    ],
  },
  {
    q: "ボールを持ったら、まず何をしそう？",
    options: [
      { label: "前へ全力でダッシュ", types: ["speed", "goal"] },
      { label: "相手をかわしにいく", types: ["dribbler", "speed"] },
      { label: "パスを出す味方を探す", types: ["shireito", "mood"] },
      { label: "取られないように落ち着いてキープ", types: ["shokunin", "teppeki"] },
    ],
  },
];

/** 回答（各問の選択肢番号）からタイプを決める。1つ目のタイプに2点、2つ目に1点。同点は最後の質問の答えを優先。 */
export function decideType(answers: number[]): TypeId {
  const score: Partial<Record<TypeId, number>> = {};
  answers.forEach((a, i) => {
    const [t1, t2] = QUESTIONS[i].options[a].types;
    score[t1] = (score[t1] ?? 0) + 2;
    score[t2] = (score[t2] ?? 0) + 1;
  });
  const last = QUESTIONS[QUESTIONS.length - 1].options[answers[answers.length - 1]].types;
  const order: TypeId[] = [...last, ...(Object.keys(TYPES) as TypeId[])];
  let best: TypeId = order[0];
  for (const t of order) if ((score[t] ?? 0) > (score[best] ?? 0)) best = t;
  return best;
}

export const LUCKY_PRACTICE: { practice: string; item: string }[] = [
  { practice: "利き足と反対の足で壁当て10回", item: "きれいに洗ったすねあて" },
  { practice: "ボールを10回リフティング（太ももOK）", item: "お気に入りのタオル" },
  { practice: "家族とパス交換をして、5本連続で止める", item: "水筒" },
  { practice: "ボールを足の裏で転がしながら、家の前を1往復", item: "ちょうど良い長さに結んだスパイクのひも" },
  { practice: "試合の動画を1本、家族と一緒に見る", item: "ノートとえんぴつ" },
  { practice: "いつもより丁寧にストレッチを5分", item: "ストレッチ用のマット" },
  { practice: "インサイドキックで、目印に向けて10本", item: "目印にするペットボトル" },
  { practice: "1分間、ボールにたくさんさわる", item: "空気を入れ直したボール" },
  { practice: "早く寝て、ぐっすり眠る", item: "お気に入りのパジャマ" },
  { practice: "ゴールキーパーをやってみる", item: "手袋" },
  { practice: "チームの友だちのいいところを1つ言ってみる", item: "チームのユニフォーム" },
  { practice: "朝ごはんをしっかり食べてから練習へ", item: "おにぎり" },
];

/** 誕生月と今月から「今月のラッキー練習」を選ぶ（毎月変わる） */
export function luckyFor(birthMonth: number, now = new Date()): { practice: string; item: string; month: number } {
  const month = now.getMonth() + 1;
  const i = (birthMonth * 7 + month * 5) % LUCKY_PRACTICE.length;
  return { ...LUCKY_PRACTICE[i], month };
}

export const PREF_OPTIONS = [
  { slug: "tokyo", name: "東京都" },
  { slug: "kanagawa", name: "神奈川県" },
  { slug: "saitama", name: "埼玉県" },
  { slug: "chiba", name: "千葉県" },
  { slug: "ibaraki", name: "茨城県" },
  { slug: "tochigi", name: "栃木県" },
  { slug: "gunma", name: "群馬県" },
  { slug: "yamanashi", name: "山梨県" },
  { slug: "osaka", name: "大阪府" },
  { slug: "hyogo", name: "兵庫県" },
  { slug: "kyoto", name: "京都府" },
  { slug: "shiga", name: "滋賀県" },
  { slug: "nara", name: "奈良県" },
  { slug: "wakayama", name: "和歌山県" },
];
