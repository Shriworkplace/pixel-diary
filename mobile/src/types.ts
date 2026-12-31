export type Metric = 'mood' | 'sleep' | 'energy' | 'productivity' | 'habits';

export const MOODS = ['Great', 'Good', 'Okay', 'Bad', 'Awful'] as const;
export const MOOD_SYMBOLS = ['*', '+', '=', '−', '×'] as const;
export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export const DESIGN_PALETTE: [string, string, string, string, string] = [
  '#FFE66D', // Great (*)
  '#F2B441', // Good (+)
  '#7FA7A0', // Okay (=)
  '#3B6FB6', // Bad (−)
  '#4B2E83', // Awful (×)
];

export const PASTEL_PALETTE: [string, string, string, string, string] = [
  '#3CBF9D',
  '#9BD47A',
  '#FFCF62',
  '#FF9179',
  '#A58FE0',
];

export const DEFAULT_PALETTE: [string, string, string, string, string] = [...DESIGN_PALETTE];

/** Curated swatch options people can pick and assign to any mood. */
export const MOOD_COLOR_CHOICES = [
  '#FFE66D', // Sunshine
  '#F2B441', // Honey
  '#FF9F68', // Peach
  '#E86F5A', // Coral
  '#D95B8A', // Rose
  '#A58FE0', // Soft Violet
  '#4B2E83', // Deep Indigo
  '#3B6FB6', // Cobalt
  '#5EB1E5', // Sky
  '#7FA7A0', // Sage Teal
  '#3CBF9D', // Mint
  '#7CC47F', // Leaf
] as const;

export const MIN_HABITS = 1;
export const MAX_HABITS = 99;
export const DEFAULT_HABITS: string[] = ['Move', 'Read', 'Meditate'];
export const HABIT_SUGGESTIONS: string[] = [
  'Water',
  'Walk',
  'Journal',
  'Stretch',
  'No sugar',
  'Sleep early',
];

export interface DayEntry {
  mood: number | null; // 0 (Great) .. 4 (Awful)
  energy: number | null; // 1..5
  productivity: number | null; // 1..5
  sleep: number | null; // half-hours 0..48
  habits: boolean[]; // length matches journal.labels (1..6)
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
  | 'note'
  | 'sleep'
  | 'energy'
  | 'productivity'
  | 'habits';

export type GridStyle = 'classic' | 'monthly' | 'compact';
export type CellShape = 'rounded' | 'circle' | 'square';
export type CellDensity = 'compact' | 'comfortable' | 'large';
export type ThemeId = 'lavender' | 'midnight' | 'warm' | 'sage';
export type TabId = 'today' | 'year' | 'notes' | 'awards' | 'export' | 'customize';
export type StreakWidgetStyle = 'both' | 'mascot' | 'weekly';

export interface LayoutConfig {
  theme: ThemeId;
  accentColor: string;
  userName: string;
  onboardingComplete: boolean;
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
  showSymbols: boolean;
  startTab: 'today' | 'year' | 'notes';
  compactHeader: boolean;
}

export const DEFAULT_LAYOUT: LayoutConfig = {
  theme: 'warm',
  accentColor: '#4B2E83',
  userName: '',
  onboardingComplete: false,
  todayOrder: [
    'banner',
    'streak',
    'mood',
    'note',
    'habits',
    'sleep',
    'energy',
    'productivity',
  ],
  hiddenSections: [],
  gridStyle: 'classic',
  cellShape: 'rounded',
  cellDensity: 'comfortable',
  streakWidgetStyle: 'both',
  reminderEnabled: false,
  reminderTime: '20:00',
  showYearStats: true,
  showMoodMix: true,
  showSymbols: true,
  startTab: 'today',
  compactHeader: false,
};

export interface JournalData {
  version: number;
  palette: [string, string, string, string, string];
  labels: string[]; // 1..99 customizable daily habits
  days: Record<string, DayEntry>; // key: YYYY-MM-DD
  standaloneNotes: StandaloneNote[];
  streakRewards?: StreakReward[];
}

export const SECTION_META: Record<TodaySectionId, { label: string; description: string }> = {
  banner: { label: 'Year progress banner', description: 'Sunset header & days logged' },
  streak: { label: 'Streak card', description: 'Current streak & weekly dots' },
  mood: { label: 'Mood check-in', description: 'Pick how today felt' },
  note: { label: 'Daily note', description: 'Short reflection with #tags' },
  habits: { label: 'Daily habits', description: 'Up to 99 custom daily check-boxes' },
  sleep: { label: 'Sleep tracker', description: 'Hours slept last night' },
  energy: { label: 'Energy', description: '1 to 5 rating' },
  productivity: { label: 'Focus', description: '1 to 5 rating' },
};
