const KEY = "searchall.maker";
export interface MakerStats { day: number; streak: number; points: number; designed: boolean }
const empty: MakerStats = { day: -1, streak: 0, points: 0, designed: false };

export const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000);

export function readStats(): MakerStats {
  try {
    const s = { ...empty, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    return s.day >= 0 && dayNumber() - s.day > 1 ? { ...s, streak: 0 } : s;
  } catch { return empty; }
}

function write(s: MakerStats) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private browsing */ }
  return s;
}

export function recordAnswer(day: number, correct: boolean) {
  const s = readStats();
  if (s.day === day) return s;
  return write({ ...s, day, streak: s.day === day - 1 ? s.streak + 1 : 1, points: s.points + (correct ? 10 : 2) });
}
