// 足と靴の記録の選択肢。画面とサーバーの両方で使う。
export const GRADES = { g12: "小1〜2", g34: "小3〜4", g56: "小5〜6", jh: "中学生", hs: "高校生以上" } as const;
export const WIDTHS = { narrow: "細め", normal: "標準", wide: "幅広" } as const;
export const INSTEPS = { low: "甲低め", normal: "甲は標準", high: "甲高" } as const;
export const TYPES = { spike: "スパイク", turf: "トレシュー" } as const;
export const FITS = { small: "きつい・小さい", just: "ぴったり", large: "ゆるい・大きい" } as const;
export const PAINS = { little: "小指", big: "親指", instep: "甲", heel: "かかと", arch: "土踏まず" } as const;
export const BRANDS = ["ミズノ", "アシックス", "ナイキ", "アディダス", "プーマ", "ニューバランス", "アンブロ", "デスポルチ", "その他"];
export const MIN_GROUP = 5; // これより少ない集計は出さない
export const CONSENT_VERSION = "2026-12-26";

export type PublicFit = {
  id: string; grade_band: keyof typeof GRADES; width: keyof typeof WIDTHS; instep: keyof typeof INSTEPS;
  foot_cm: number | null; brand: string; model: string; shoe_type: keyof typeof TYPES; size_cm: number;
  fit: keyof typeof FITS; pains: string[]; hasFoot: boolean; hasShoe: boolean;
};
export const has = (o: object, k: unknown): k is string => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
