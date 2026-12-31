import { JournalData } from './types';
import { computeStreak, isEntryEmpty, toDateKey } from './utils';

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'emerald' | 'cosmic';

export interface BadgeDef {
  id: string;
  title: string;
  subtitle: string;
  tier: BadgeTier;
  current: number;
  target: number;
  unlocked: boolean;
  icon: 'flame' | 'spark' | 'shield' | 'crown' | 'gem' | 'note' | 'check' | 'star';
}

export interface GlobalStreakStats {
  currentStreak: number;
  bestStreak: number;
  totalLoggedDays: number;
  totalNotes: number;
  perfectHabitDays: number;
  loggedToday: boolean;
}

export function computeGlobalStats(journal: JournalData): GlobalStreakStats {
  const keys = Object.keys(journal.days)
    .filter((k) => !isEntryEmpty(journal.days[k]))
    .sort();

  const totalLoggedDays = keys.length;
  let totalNotes = journal.standaloneNotes?.length ?? 0;
  let perfectHabitDays = 0;

  const habitCount = Math.max(1, journal.labels.length);
  for (const k of keys) {
    const e = journal.days[k];
    if (e.note.trim().length > 0) totalNotes++;
    let done = 0;
    for (let i = 0; i < habitCount; i++) {
      if (e.habits[i]) done++;
    }
    if (done === habitCount) perfectHabitDays++;
  }

  const todayKey = toDateKey(new Date());
  const loggedToday = !isEntryEmpty(journal.days[todayKey]);
  const streak = computeStreak(keys, todayKey);

  return {
    currentStreak: streak.current,
    bestStreak: streak.best,
    totalLoggedDays,
    totalNotes,
    perfectHabitDays,
    loggedToday,
  };
}

export function computeBadges(stats: GlobalStreakStats): BadgeDef[] {
  const sBest = Math.max(stats.bestStreak, stats.currentStreak);
  return [
    {
      id: 'first-pixel',
      title: 'First Pixel',
      subtitle: 'Log your very first day',
      tier: 'bronze',
      current: Math.min(1, stats.totalLoggedDays),
      target: 1,
      unlocked: stats.totalLoggedDays >= 1,
      icon: 'star',
    },
    {
      id: 'spark-3',
      title: '3-Day Spark',
      subtitle: 'Reach a 3-day streak',
      tier: 'bronze',
      current: Math.min(3, sBest),
      target: 3,
      unlocked: sBest >= 3,
      icon: 'spark',
    },
    {
      id: 'week-warrior',
      title: 'Week Warrior',
      subtitle: 'Reach a 7-day streak',
      tier: 'silver',
      current: Math.min(7, sBest),
      target: 7,
      unlocked: sBest >= 7,
      icon: 'flame',
    },
    {
      id: 'fortnight-focus',
      title: 'Fortnight Focus',
      subtitle: 'Reach a 14-day streak',
      tier: 'gold',
      current: Math.min(14, sBest),
      target: 14,
      unlocked: sBest >= 14,
      icon: 'shield',
    },
    {
      id: 'monthly-master',
      title: 'Monthly Master',
      subtitle: 'Reach a 30-day streak',
      tier: 'emerald',
      current: Math.min(30, sBest),
      target: 30,
      unlocked: sBest >= 30,
      icon: 'crown',
    },
    {
      id: 'century-club',
      title: 'Century Legend',
      subtitle: 'Reach a 100-day streak',
      tier: 'cosmic',
      current: Math.min(100, sBest),
      target: 100,
      unlocked: sBest >= 100,
      icon: 'gem',
    },
    {
      id: 'habit-hero',
      title: 'Habit Hero',
      subtitle: 'Complete all your daily habits on 7 days',
      tier: 'silver',
      current: Math.min(7, stats.perfectHabitDays),
      target: 7,
      unlocked: stats.perfectHabitDays >= 7,
      icon: 'check',
    },
    {
      id: 'note-keeper',
      title: 'Chronicler',
      subtitle: 'Write 10 daily or quick notes',
      tier: 'gold',
      current: Math.min(10, stats.totalNotes),
      target: 10,
      unlocked: stats.totalNotes >= 10,
      icon: 'note',
    },
  ];
}

export const TIER_STYLES: Record<BadgeTier, { bg: string; border: string; label: string; glow: string }> = {
  bronze: {
    bg: 'linear-gradient(135deg, #D98A5C 0%, #9E542D 100%)',
    border: '#E5A982',
    label: 'Bronze',
    glow: 'rgba(217, 138, 92, 0.25)',
  },
  silver: {
    bg: 'linear-gradient(135deg, #9EAEC7 0%, #5F6D85 100%)',
    border: '#D4DCEC',
    label: 'Silver',
    glow: 'rgba(142, 158, 184, 0.28)',
  },
  gold: {
    bg: 'linear-gradient(135deg, #F2B441 0%, #C77C18 100%)',
    border: '#FFE66D',
    label: 'Gold',
    glow: 'rgba(242, 180, 65, 0.35)',
  },
  emerald: {
    bg: 'linear-gradient(135deg, #3CBF9D 0%, #1C7C66 100%)',
    border: '#72DFC2',
    label: 'Emerald',
    glow: 'rgba(60, 191, 157, 0.32)',
  },
  cosmic: {
    bg: 'linear-gradient(135deg, #7452C9 0%, #4B2E83 100%)',
    border: '#B8A4FF',
    label: 'Cosmic',
    glow: 'rgba(75, 46, 131, 0.38)',
  },
};

export interface WeekDayStatus {
  label: string;
  dateKey: string;
  completed: boolean;
  color: string | null;
  isToday: boolean;
}

export function getCurrentWeekDays(journal: JournalData): WeekDayStatus[] {
  const today = new Date();
  const todayKey = toDateKey(today);
  // Monday = 0 .. Sunday = 6
  const dayOfWeek = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - dayOfWeek);

  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const result: WeekDayStatus[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = toDateKey(d);
    const entry = journal.days[key];
    const completed = Boolean(entry && !isEntryEmpty(entry));
    const color =
      completed && entry?.mood !== null && entry?.mood !== undefined
        ? journal.palette[entry.mood] ?? journal.palette[0]
        : null;
    result.push({
      label: labels[i],
      dateKey: key,
      completed,
      color,
      isToday: key === todayKey,
    });
  }

  return result;
}
