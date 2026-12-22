import { DayEntry, JournalData, Metric, MOODS } from './types';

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

export function addDays(key: string, delta: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function isEntryEmpty(e?: DayEntry): boolean {
  if (!e) return true;
  return (
    e.mood === null &&
    e.energy === null &&
    e.productivity === null &&
    e.sleep === null &&
    !e.habits[0] &&
    !e.habits[1] &&
    !e.habits[2] &&
    e.note.trim() === ''
  );
}

export function emptyEntry(): DayEntry {
  return {
    mood: null,
    energy: null,
    productivity: null,
    sleep: null,
    habits: [false, false, false],
    note: '',
    tags: [],
  };
}

export function formatSleep(halfHours: number): string {
  const h = halfHours / 2;
  return Number.isInteger(h) ? `${h} h` : `${h.toFixed(1)} h`;
}

export function getMetricBucket(metric: Metric, entry?: DayEntry): number | null {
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
    case 'habits':
      return entry.habits.filter(Boolean).length;
  }
}

export function getMetricColor(
  metric: Metric,
  bucket: number | null,
  palette: [string, string, string, string, string],
  blankColor: string
): string {
  if (bucket === null) return blankColor;
  if (metric === 'habits') {
    // 0..3 mapped cleanly to palette colors (3=great, 2=good, 1=okay, 0=rough/muted)
    const map = [4, 2, 1, 0];
    return palette[map[Math.min(3, Math.max(0, bucket))]];
  }
  return palette[Math.min(4, Math.max(0, bucket))];
}

export function getMetricLegend(metric: Metric): string[] {
  switch (metric) {
    case 'mood':
      return [...MOODS];
    case 'sleep':
      return ['< 5 h', '5–5.5 h', '6–6.5 h', '7–7.5 h', '8+ h'];
    case 'habits':
      return ['0 of 3', '1 of 3', '2 of 3', '3 of 3'];
    default:
      return ['1 / 5', '2 / 5', '3 / 5', '4 / 5', '5 / 5'];
  }
}

export interface YearStats {
  loggedDays: number;
  totalDays: number;
  bestStreak: number;
  currentStreak: number;
  avgSleep: string;
  topMood: string;
  moodCounts: [number, number, number, number, number];
}

export function computeYearStats(journal: JournalData, year: number): YearStats {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const totalDays = isLeap ? 366 : 365;
  let loggedDays = 0;
  let bestStreak = 0;
  let running = 0;
  let sleepSum = 0;
  let sleepCount = 0;
  const moodCounts: [number, number, number, number, number] = [0, 0, 0, 0, 0];

  const start = new Date(year, 0, 1);
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = toDateKey(d);
    const entry = journal.days[key];
    if (entry && !isEntryEmpty(entry)) {
      loggedDays++;
      running++;
      if (running > bestStreak) bestStreak = running;
      if (entry.sleep !== null) {
        sleepSum += entry.sleep / 2;
        sleepCount++;
      }
      if (entry.mood !== null && entry.mood >= 0 && entry.mood < 5) {
        moodCounts[entry.mood]++;
      }
    } else {
      running = 0;
    }
  }

  // Current streak ending today (or yesterday if today isn't logged yet)
  let currentStreak = 0;
  const todayKey = toDateKey(new Date());
  let cursor = todayKey;
  if (isEntryEmpty(journal.days[cursor])) {
    cursor = addDays(cursor, -1);
  }
  while (!isEntryEmpty(journal.days[cursor])) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  const avgSleep = sleepCount > 0 ? `${(sleepSum / sleepCount).toFixed(1)} h` : '—';
  let topMood = '—';
  let maxMood = 0;
  for (let i = 0; i < 5; i++) {
    if (moodCounts[i] > maxMood) {
      maxMood = moodCounts[i];
      topMood = MOODS[i];
    }
  }

  return {
    loggedDays,
    totalDays,
    bestStreak,
    currentStreak,
    avgSleep,
    topMood,
    moodCounts,
  };
}
