export type Metric = 'mood' | 'sleep' | 'energy' | 'productivity' | 'habits';

export const MOODS = ['Great', 'Good', 'Okay', 'Bad', 'Awful'] as const;
export const MOOD_SYMBOLS = [
  '*', '+', '=', '−', '×',
  '◆', '▲', '●', '■', '✦',
  '◇', '△', '○', '□', '✧', '•',
] as const;
export const MIN_MOODS = 2;
export const MAX_MOODS = 16;
export const MOOD_KEY_SUGGESTIONS: string[] = [
  'Happy',
  'Energetic',
  'Calm',
  'Tired',
  'Anxious',
  'Motivated',
  'Angry',
  'Grateful',
];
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

export interface CustomTrackerKey {
  id: string;
  label: string;
  color: string;
}

export interface CustomTracker {
  id: string;
  title: string;
  multiSelect: boolean;
  keys: CustomTrackerKey[];
  /** dateKey (YYYY-MM-DD) -> selected key IDs */
  logs: Record<string, string[]>;
}

export const TRACKER_TEMPLATES: {
  id: string;
  title: string;
  multiSelect: boolean;
  keys: Omit<CustomTrackerKey, 'id'>[];
}[] = [
  {
    id: 'workouts',
    title: 'Workouts',
    multiSelect: true,
    keys: [
      { label: 'Cardio', color: '#E86F5A' },
      { label: 'Strength', color: '#3B6FB6' },
      { label: 'Yoga', color: '#7FA7A0' },
      { label: 'Walk', color: '#FFE66D' },
      { label: 'Rest day', color: '#A58FE0' },
    ],
  },
  {
    id: 'stress',
    title: 'Stress',
    multiSelect: false,
    keys: [
      { label: 'Calm', color: '#3CBF9D' },
      { label: 'Mild', color: '#FFE66D' },
      { label: 'Moderate', color: '#F2B441' },
      { label: 'High', color: '#E86F5A' },
      { label: 'Overwhelmed', color: '#4B2E83' },
    ],
  },
  {
    id: 'water',
    title: 'Water',
    multiSelect: false,
    keys: [
      { label: '8+ glasses', color: '#3B6FB6' },
      { label: '6–7 glasses', color: '#5EB1E5' },
      { label: '4–5 glasses', color: '#7FA7A0' },
      { label: 'Low', color: '#F2B441' },
    ],
  },
  {
    id: 'symptoms',
    title: 'Health & Symptoms',
    multiSelect: true,
    keys: [
      { label: 'Felt great', color: '#3CBF9D' },
      { label: 'Headache', color: '#E86F5A' },
      { label: 'Tired', color: '#A58FE0' },
      { label: 'Sore', color: '#F2B441' },
      { label: 'Sick', color: '#4B2E83' },
    ],
  },
  {
    id: 'reading',
    title: 'Reading',
    multiSelect: false,
    keys: [
      { label: '60+ min', color: '#4B2E83' },
      { label: '30–60 min', color: '#3B6FB6' },
      { label: '15–30 min', color: '#7FA7A0' },
      { label: 'A few pages', color: '#FFE66D' },
    ],
  },
  {
    id: 'social',
    title: 'Social',
    multiSelect: true,
    keys: [
      { label: 'Family', color: '#F2B441' },
      { label: 'Friends', color: '#FFE66D' },
      { label: 'Partner', color: '#D95B8A' },
      { label: 'Solo time', color: '#7FA7A0' },
    ],
  },
];

export interface DayEntry {
  mood: number | null; // 0 (Great) .. 4 (Awful)
  energy: number | null; // 1..5
  productivity: number | null; // 1..5
  sleep: number | null; // half-hours 0..48
  habits: boolean[]; // length matches journal.labels (1..99)
  note: string;
  tags?: string[];
  /** Optional compressed on-device JPEG data URL */
  photo?: string;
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
  | 'trackers'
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
    'trackers',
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
  palette: string[]; // 2..16 mood/pixel key colors
  moodLabels?: string[]; // 2..16 matching mood/pixel key names
  labels: string[]; // 1..99 customizable daily habits
  days: Record<string, DayEntry>; // key: YYYY-MM-DD
  standaloneNotes: StandaloneNote[];
  streakRewards?: StreakReward[];
  customTrackers?: CustomTracker[];
}

export function getMoodLabels(journal: Pick<JournalData, 'moodLabels' | 'palette'>): string[] {
  const count = Math.max(MIN_MOODS, journal.palette.length);
  if (Array.isArray(journal.moodLabels) && journal.moodLabels.length === count) {
    return journal.moodLabels;
  }
  return Array.from({ length: count }, (_, i) =>
    i < MOODS.length ? MOODS[i] : journal.moodLabels?.[i] || `Key ${i + 1}`
  );
}

export function getMoodSymbol(idx: number): string {
  return MOOD_SYMBOLS[idx % MOOD_SYMBOLS.length] ?? '•';
}

export const SECTION_META: Record<TodaySectionId, { label: string; description: string }> = {
  banner: { label: 'Year progress banner', description: 'Sunset header & days logged' },
  streak: { label: 'Streak card', description: 'Current streak & weekly dots' },
  mood: { label: 'Mood check-in', description: 'Pick how today felt' },
  trackers: { label: 'Custom pixel trackers', description: 'Pixa-style multi-key trackers' },
  note: { label: 'Daily note & photo', description: 'Reflection, #tags & photo memory' },
  habits: { label: 'Daily habits', description: 'Up to 99 custom daily check-boxes' },
  sleep: { label: 'Sleep tracker', description: 'Hours slept last night' },
  energy: { label: 'Energy', description: '1 to 5 rating' },
  productivity: { label: 'Focus', description: '1 to 5 rating' },
};
