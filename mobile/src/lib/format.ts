function parts(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return { y, m, d };
}

function isMonthRange(start: string, end: string) {
  const s = parts(start);
  const e = parts(end);
  const last = new Date(Date.UTC(e.y, e.m, 0)).getUTCDate();
  return s.d === 1 && e.d === last;
}

const WD = ["日", "月", "火", "水", "木", "金", "土"];

export function md(ymd: string, withWeekday = false) {
  if (!ymd) return "";
  const p = parts(ymd);
  const w = withWeekday ? `（${WD[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()]}）` : "";
  return `${p.m}/${p.d}${w}`;
}

// サイトの formatPeriod と同じ考え方
export function period(start: string, end: string) {
  if (!start) return "随時";
  if (end && isMonthRange(start, end)) {
    const s = parts(start);
    const e = parts(end);
    const months = (e.y - s.y) * 12 + (e.m - s.m) + 1;
    if (months >= 12) return "通年（随時受付）";
    if (months === 1) return `${s.m}月`;
    return `${s.m}月〜${e.m}月`;
  }
  if (end && end !== start) return `${md(start, true)}〜${md(end, true)}`;
  return md(start, true);
}

export function todayJst() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

// 締切までの日数（締切なしは null）
export function daysLeft(ymd: string): number | null {
  if (!ymd) return null;
  const a = Date.parse(`${todayJst()}T00:00:00Z`);
  const b = Date.parse(`${ymd}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}
