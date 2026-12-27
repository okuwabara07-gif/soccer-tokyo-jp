// サイト全体の「次の一歩」。どのページからでも次へ進め、最後は「親の1年」に戻る輪にする。
// 知る（親の1年）→ そろえる（用品・比較）→ 学ぶ（本）→ 備える（会員）→ 確かめる（チーム・口コミ）→ 知る
export type Step = { label: string; note: string; href: string };

const S = {
  oya: { label: "親の1年を体験する", note: "お金、送迎、土日祝。小6の1年を10分で", href: "/life/oya" },
  life: { label: "子どもの人生を体験する", note: "年長から70歳までを5分で", href: "/life" },
  timing: { label: "今月そろえるものを見る", note: "買う時期の目安と、価格の比較", href: "/goods" },
  hikaku: { label: "靴の価格を比べる", note: "Amazon・楽天・Yahoo!へ進めます", href: "/hikaku" },
  shoes: { label: "学年別に靴を選ぶ", note: "価格と口コミの位置が分かる地図", href: "/shoes" },
  fit: { label: "近い足型の子の感想を見る", note: "保護者が送った履き心地の記録", href: "/fit" },
  okane: { label: "お金と当番と進路の本を読む", note: "親の疑問100に答えるKindle本", href: "/books/okane-toban-shinro" },
  note: { label: "親子ノートで話してみる", note: "書いて、話すための交換ノート", href: "/books/oyako-soccer-note" },
  tenha: { label: "親の心得の本を読む", note: "払ったお金と期待に悩んだときに", href: "/books/tenha-pitch" },
  member: { label: "締切をLINEで受け取る", note: "会員は月500円から", href: "/member" },
  selection: { label: "セレクションの日程を見る", note: "募集中の情報を地域から探せます", href: "/selection" },
  reviews: { label: "保護者の口コミを読む・書く", note: "送迎、費用、雰囲気の声", href: "/reviews" },
} satisfies Record<string, Step>;

// 先頭が一番すすめたい次の一歩
export const NEXT_STEPS = {
  goods: [S.hikaku, S.okane, S.oya],
  hikaku: [S.fit, S.okane, S.oya],
  shoes: [S.fit, S.timing, S.member],
  fit: [S.shoes, S.timing, S.oya],
  books: [S.oya, S.timing, S.member],
  okane: [S.oya, S.timing, S.member],
  note: [S.oya, S.tenha, S.selection],
  tenha: [S.oya, S.note, S.reviews],
  column: [S.oya, S.timing, S.member],
  selection: [S.member, S.okane, S.timing],
  reviews: [S.oya, S.okane, S.selection],
  member: [S.selection, S.oya, S.timing],
  mypage: [S.timing, S.oya, S.note],
  footCheck: [S.shoes, S.fit, S.member],
  manga: [S.note, S.oya, S.life],
} satisfies Record<string, Step[]>;

export type NextKey = keyof typeof NEXT_STEPS;
