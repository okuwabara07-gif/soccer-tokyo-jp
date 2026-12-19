// 募集の対象学年（selections.target_grade の自由記述）から、
// 小学生向け（U-12以下：Jクラブのアドバンスクラス・スクール選抜など）か、
// 中学生年代（ジュニアユース）向けかを判定する。
// 「現小6」「小学6年生」は新中1の募集なのでジュニアユース側に入れる。

const U12_PATTERN = /(?:小学?|小学校)\s*[1-5１-５](?![0-9０-９])|U-?(?:[6-9]|1[0-2])(?![0-9])/;

export type GradeBand = "u15" | "u12";

export function gradeBand(targetGrade: string | null | undefined): GradeBand {
  return targetGrade && U12_PATTERN.test(targetGrade) ? "u12" : "u15";
}

export const GRADE_BAND_LABEL: Record<GradeBand, string> = {
  u15: "中学生（ジュニアユース）",
  u12: "小学生（U-12以下）",
};
