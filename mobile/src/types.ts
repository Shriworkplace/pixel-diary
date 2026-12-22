export type Metric = 'mood' | 'sleep' | 'energy' | 'productivity' | 'habits';

export const MOODS = ['Great', 'Good', 'Okay', 'Low', 'Rough'] as const;
export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export const DEFAULT_PALETTE: [string, string, string, string, string] = [
  '#3CBF9D',
  '#9BD47A',
  '#FFCF62',
  '#FF9179',
  '#A58FE0',
];

export const DEFAULT_HABITS: [string, string, string] = ['Move', 'Read', 'Meditate'];

export interface DayEntry {
  mood: number | null; // 0..4
  energy: number | null; // 1..5
  productivity: number | null; // 1..5
  sleep: number | null; // half-hours 0..48
  habits: [boolean, boolean, boolean];
  note: string;
  tags?: string[];
}

export interface StandaloneNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  color: 'default' | 'lavender' | 'mint' | 'amber' | 'coral';
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface StreakReward {
  id: string;
  title: string;
  targetDays: number;
  icon: string;
  claimedAt: string | null;
  createdAt: string;
}

export type TodaySectionId =
  | 'banner'
  | 'streak'
  | 'mood'
  | 'sleep'
  | 'energy'
  | 'productivity'
  | 'habits'
  | 'note';

export type GridStyle = 'classic' | 'monthly' | 'compact';
export type CellShape = 'rounded' | 'circle' | 'square';
export type CellDensity = 'compact' | 'comfortable' | 'large';
export type ThemeId = 'lavender' | 'midnight' | 'warm' | 'sage';
export type TabId = 'today' | 'year' | 'notes' | 'awards' | 'customize';
export type StreakWidgetStyle = 'both' | 'mascot' | 'weekly';

export interface LayoutConfig {
  theme: ThemeId;
  accentColor: string;
  todayOrder: TodaySectionId[];
  hiddenSections: TodaySectionId[];
  gridStyle: GridStyle;
  cellShape: CellShape;
  cellDensity: CellDensity;
  streakWidgetStyle: StreakWidgetStyle;
  reminderEnabled: boolean;
  reminderTime: string; // HH:mm
  showYearStats: boolean;
  showMoodMix: boolean;
  startTab: 'today' | 'year' | 'notes';
  compactHeader: boolean;
}

export const DEFAULT_LAYOUT: LayoutConfig = {
  theme: 'lavender',
  accentColor: '#684DBE',
  todayOrder: ['banner', 'streak', 'mood', 'sleep', 'energy', 'productivity', 'habits', 'note'],
  hiddenSections: [],
  gridStyle: 'classic',
  cellShape: 'rounded',
  cellDensity: 'comfortable',
  streakWidgetStyle: 'both',
  reminderEnabled: false,
  reminderTime: '20:00',
  showYearStats: true,
  showMoodMix: true,
  startTab: 'today',
  compactHeader: false,
};

export interface JournalData {
  version: number;
  palette: [string, string, string, string, string];
  labels: [string, string, string];
  days: Record<string, DayEntry>; // key: YYYY-MM-DD
  standaloneNotes: StandaloneNote[];
  streakRewards?: StreakReward[];
}

export const SECTION_META: Record<TodaySectionId, { label: string; description: string }> = {
  banner: { label: 'Pixel Landscape', description: 'Sunset banner & year progress' },
  streak: { label: 'Streak & Reward Widget', description: 'Live streak, next badge & reward progress' },
  mood: { label: 'Mood Check-in', description: '5 expressive mood faces' },
  sleep: { label: 'Sleep Tracker', description: 'Half-hour sleep stepper & presets' },
  energy: { label: 'Energy Level', description: '1 to 5 energy rating' },
  productivity: { label: 'Productivity', description: '1 to 5 focus rating' },
  habits: { label: 'Daily Habits', description: '3 customizable habit toggles' },
  note: { label: 'Daily Note', description: 'Quick reflection for the day' },
};
