import { CustomTracker, DayEntry, getMoodLabels, getMoodSymbol, JournalData, Metric, MOODS } from './types';

export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** UTC day index to avoid daylight-saving off-by-one errors. */
export function dayNumber(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/**
 * Logging window rule: users can only log/edit Today, Yesterday, and Day before yesterday.
 * Tomorrow (and future days) and days older than 2 days ago are locked (read-only).
 */
export function getDateLogStatus(
  dateKey: string,
  todayKey: string = toDateKey(new Date())
): 'editable' | 'future' | 'too_old' {
  const diff = dayNumber(todayKey) - dayNumber(dateKey);
  if (diff < 0) return 'future';
  if (diff > 2) return 'too_old';
  return 'editable';
}

export function canLogDate(
  dateKey: string,
  todayKey: string = toDateKey(new Date())
): boolean {
  return getDateLogStatus(dateKey, todayKey) === 'editable';
}

export function getRelativeDayLabel(
  dateKey: string,
  todayKey: string = toDateKey(new Date())
): string {
  const diff = dayNumber(todayKey) - dayNumber(dateKey);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff === 2) return 'Day before yesterday';
  if (diff === -1) return 'Tomorrow';
  return formatDisplayDate(dateKey).split(',')[0];
}

export function formatDisplayDate(key: string): string {
  const d = parseDateKey(key);
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortDate(key: string): string {
  const d = parseDateKey(key);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatAccessibleDate(key: string, entry?: DayEntry, moodLabels: string[] = [...MOODS]): string {
  const base = formatDisplayDate(key);
  if (!entry || isEntryEmpty(entry)) return `${base}, empty`;
  const parts: string[] = [];
  if (entry.mood !== null) parts.push(moodLabels[entry.mood] ?? `Key ${entry.mood + 1}`);
  if (entry.note.trim()) parts.push('has note');
  if (entry.sleep !== null) parts.push(`sleep ${formatSleep(entry.sleep)}`);
  return parts.length ? `${base}, ${parts.join(', ')}` : `${base}, logged`;
}

export function addDays(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function normalizeHabits(habits: boolean[] | undefined, count: number): boolean[] {
  const out = new Array<boolean>(count).fill(false);
  if (Array.isArray(habits)) {
    for (let i = 0; i < Math.min(count, habits.length); i++) {
      out[i] = Boolean(habits[i]);
    }
  }
  return out;
}

export function isEntryEmpty(e?: DayEntry): boolean {
  if (!e) return true;
  const anyHabit = Array.isArray(e.habits) && e.habits.some(Boolean);
  return (
    e.mood === null &&
    e.energy === null &&
    e.productivity === null &&
    e.sleep === null &&
    !anyHabit &&
    e.note.trim() === '' &&
    !e.photo
  );
}

/** Build a CSS background for 1..4+ selected colors (diagonal split pixel like Pixa!). */
export function buildSplitPixelBackground(colors: string[], fallback: string): string {
  if (colors.length === 0) return fallback;
  if (colors.length === 1) return colors[0];
  if (colors.length === 2) {
    return `linear-gradient(135deg, ${colors[0]} 0% 50%, ${colors[1]} 50% 100%)`;
  }
  if (colors.length === 3) {
    return `conic-gradient(from -30deg, ${colors[0]} 0deg 120deg, ${colors[1]} 120deg 240deg, ${colors[2]} 240deg 360deg)`;
  }
  const slice = colors.slice(0, 4);
  const step = 360 / slice.length;
  const stops = slice
    .map((c, i) => `${c} ${(i * step).toFixed(1)}deg ${((i + 1) * step).toFixed(1)}deg`)
    .join(', ');
  return `conic-gradient(${stops})`;
}

/** Resize & compress an uploaded day photo on-device so localStorage stays fast and private. */
export function compressDayPhoto(file: File, maxDim = 640, quality = 0.76): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      if (typeof reader.result === 'string') img.src = reader.result;
      else reject(new Error('Invalid image data'));
    };
    reader.readAsDataURL(file);
  });
}

export function computeMonthlyLoggedCounts(journal: JournalData, year: number): number[] {
  const counts = new Array<number>(12).fill(0);
  const prefix = `${year}-`;
  for (const [key, entry] of Object.entries(journal.days)) {
    if (!key.startsWith(prefix) || isEntryEmpty(entry)) continue;
    const m = Number(key.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) counts[m]++;
  }
  return counts;
}

export function computeTrackerStats(tracker: CustomTracker, year: number) {
  const prefix = `${year}-`;
  const counts: Record<string, number> = {};
  for (const k of tracker.keys) counts[k.id] = 0;
  let loggedDays = 0;
  const monthly = new Array<number>(12).fill(0);
  const dates: string[] = [];

  for (const [dateKey, selectedIds] of Object.entries(tracker.logs)) {
    if (!dateKey.startsWith(prefix) || !Array.isArray(selectedIds) || selectedIds.length === 0) {
      continue;
    }
    const valid = selectedIds.filter((id) => id in counts);
    if (valid.length === 0) continue;
    loggedDays++;
    dates.push(dateKey);
    const m = Number(dateKey.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) monthly[m]++;
    for (const id of valid) counts[id]++;
  }

  const streak = computeStreak(dates, toDateKey(new Date()));
  return { loggedDays, counts, monthly, bestStreak: streak.best, currentStreak: streak.current };
}

export function emptyEntry(habitCount = 3): DayEntry {
  return {
    mood: null,
    energy: null,
    productivity: null,
    sleep: null,
    habits: new Array<boolean>(habitCount).fill(false),
    note: '',
    tags: [],
  };
}

export function formatSleep(halfHours: number): string {
  const h = halfHours / 2;
  return Number.isInteger(h) ? `${h} h` : `${h.toFixed(1)} h`;
}

export function getMetricBucket(
  metric: Metric,
  entry?: DayEntry,
  habitCount = 3,
  habitIndex: number | null = null
): number | null {
  if (!entry || isEntryEmpty(entry)) return null;
  switch (metric) {
    case 'mood':
      return entry.mood;
    case 'energy':
      return entry.energy !== null ? entry.energy - 1 : null;
    case 'productivity':
      return entry.productivity !== null ? entry.productivity - 1 : null;
    case 'sleep': {
      if (entry.sleep === null) return null;
      const n = entry.sleep;
      if (n <= 9) return 0;
      if (n <= 11) return 1;
      if (n <= 13) return 2;
      if (n <= 15) return 3;
      return 4;
    }
    case 'habits': {
      const normalized = normalizeHabits(entry.habits, habitCount);
      if (habitIndex !== null && habitIndex >= 0 && habitIndex < habitCount) {
        return normalized[habitIndex] ? 1 : 0;
      }
      return normalized.filter(Boolean).length;
    }
  }
}

export function getMetricSymbol(
  metric: Metric,
  bucket: number | null,
  habitIndex: number | null = null
): string | null {
  if (bucket === null) return null;
  if (metric === 'mood') return getMoodSymbol(Math.max(0, bucket));
  if (metric === 'habits') {
    if (habitIndex !== null) return bucket === 1 ? '✓' : '·';
    if (bucket <= 9) return String(Math.max(0, bucket));
    return '•';
  }
  return String(Math.min(5, Math.max(1, bucket + 1)));
}

export function getMetricColor(
  metric: Metric,
  bucket: number | null,
  palette: string[],
  blankColor: string,
  habitCount = 3,
  habitIndex: number | null = null
): string {
  if (bucket === null) return blankColor;
  const p = (i: number) => palette[Math.min(palette.length - 1, Math.max(0, i))] ?? blankColor;
  if (metric === 'habits') {
    if (habitIndex !== null) {
      return bucket === 1 ? p(0) : blankColor;
    }
    const max = Math.max(1, habitCount);
    const ratio = bucket / max;
    if (bucket <= 0) return p(4);
    if (ratio >= 1) return p(0);
    if (ratio >= 0.67) return p(1);
    if (ratio >= 0.34) return p(2);
    return p(3);
  }
  if (metric === 'mood') {
    return p(bucket);
  }
  const reversed = 4 - Math.min(4, Math.max(0, bucket));
  return p(reversed);
}

export function getMetricLegend(
  metric: Metric,
  habitCount = 3,
  habitIndex: number | null = null,
  moodLabels: string[] = [...MOODS]
): { label: string; symbol: string; bucket: number }[] {
  switch (metric) {
    case 'mood':
      return moodLabels.map((label, i) => ({ label, symbol: getMoodSymbol(i), bucket: i }));
    case 'sleep':
      return [
        { label: '< 5 h', symbol: '1', bucket: 0 },
        { label: '5–5.5 h', symbol: '2', bucket: 1 },
        { label: '6–6.5 h', symbol: '3', bucket: 2 },
        { label: '7–7.5 h', symbol: '4', bucket: 3 },
        { label: '8+ h', symbol: '5', bucket: 4 },
      ];
    case 'habits': {
      if (habitIndex !== null) {
        return [
          { label: 'Done', symbol: '✓', bucket: 1 },
          { label: 'Not done', symbol: '·', bucket: 0 },
        ];
      }
      if (habitCount <= 6) {
        return Array.from({ length: habitCount + 1 }, (_, i) => ({
          label: `${i} / ${habitCount}`,
          symbol: String(i),
          bucket: i,
        }));
      }
      // Compact 5-tier legend when tracking 7..99 habits
      return [
        { label: '0%', symbol: '0', bucket: 0 },
        { label: '1–33%', symbol: '·', bucket: Math.max(1, Math.round(habitCount * 0.2)) },
        { label: '34–66%', symbol: '=', bucket: Math.max(1, Math.round(habitCount * 0.5)) },
        { label: '67–99%', symbol: '+', bucket: Math.max(1, Math.round(habitCount * 0.8)) },
        { label: '100%', symbol: '★', bucket: habitCount },
      ];
    }
    default:
      return [
        { label: '1 / 5', symbol: '1', bucket: 0 },
        { label: '2 / 5', symbol: '2', bucket: 1 },
        { label: '3 / 5', symbol: '3', bucket: 2 },
        { label: '4 / 5', symbol: '4', bucket: 3 },
        { label: '5 / 5', symbol: '5', bucket: 4 },
      ];
  }
}

/** Pure streak computation (UTC arithmetic, ignores future dates). */
export function computeStreak(
  dates: Iterable<string>,
  today: string
): { current: number; best: number; lastDate: string | null } {
  const now = dayNumber(today);
  const unique = new Set<string>();
  for (const d of dates) {
    if (dayNumber(d) <= now) unique.add(d);
  }
  const sorted = Array.from(unique).sort();

  let run = 0;
  let best = 0;
  let prev: number | null = null;
  for (const date of sorted) {
    const day = dayNumber(date);
    run = prev !== null && day === prev + 1 ? run + 1 : 1;
    if (run > best) best = run;
    prev = day;
  }

  const alive = prev !== null && now - prev <= 1;
  return {
    current: alive ? run : 0,
    best,
    lastDate: sorted.length === 0 ? null : sorted[sorted.length - 1],
  };
}

export interface YearStats {
  loggedDays: number;
  totalDays: number;
  bestStreak: number;
  currentStreak: number;
  avgSleep: string;
  topMood: string;
  moodCounts: number[];
}

export function computeYearStats(journal: JournalData, year: number): YearStats {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const totalDays = isLeap ? 366 : 365;
  const moodLabels = getMoodLabels(journal);
  const moodCountLen = Math.max(moodLabels.length, journal.palette.length);
  let loggedDays = 0;
  let sleepSum = 0;
  let sleepCount = 0;
  const moodCounts = new Array<number>(moodCountLen).fill(0);
  const yearDates: string[] = [];

  const todayKey = toDateKey(new Date());
  const start = new Date(year, 0, 1);
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = toDateKey(d);
    const entry = journal.days[key];
    if (entry && !isEntryEmpty(entry)) {
      loggedDays++;
      yearDates.push(key);
      if (entry.sleep !== null) {
        sleepSum += entry.sleep / 2;
        sleepCount++;
      }
      if (entry.mood !== null && entry.mood >= 0 && entry.mood < moodCountLen) {
        moodCounts[entry.mood]++;
      }
    }
  }

  const allLoggedDates = Object.keys(journal.days).filter((k) => !isEntryEmpty(journal.days[k]));
  const yearStreak = computeStreak(yearDates, todayKey);
  const globalStreak = computeStreak(allLoggedDates, todayKey);

  const avgSleep = sleepCount > 0 ? `${(sleepSum / sleepCount).toFixed(1)} h` : '—';
  let topMood = '—';
  let maxMood = 0;
  for (let i = 0; i < moodCounts.length; i++) {
    if (moodCounts[i] > maxMood) {
      maxMood = moodCounts[i];
      topMood = moodLabels[i] ?? `Key ${i + 1}`;
    }
  }

  return {
    loggedDays,
    totalDays,
    bestStreak: yearStreak.best,
    currentStreak: globalStreak.current,
    avgSleep,
    topMood,
    moodCounts,
  };
}
