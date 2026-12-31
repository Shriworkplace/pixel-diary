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

export const DEFAULT_HABITS: [string, string, string] = ['Move', 'Read', 'Meditate'];

/** Extra fixed colors (indices 6..11) appended to the 5 mood colors for the 16x16 pixel canvas. Index 0 = empty/eraser. */
export const PIXEL_EXTRA_COLORS = [
  '#222030', // Ink
  '#FFF8E7', // Paper
  '#E86F5A', // Coral
  '#5EB1E5', // Sky
  '#4EA375', // Leaf
  '#C85A99', // Berry
] as const;

export function getPixelDrawPalette(
  moodPalette: [string, string, string, string, string]
): string[] {
  return ['transparent', ...moodPalette, ...PIXEL_EXTRA_COLORS];
}

export const PIXEL_GRID_SIZE = 16;
export const PIXEL_COUNT = PIXEL_GRID_SIZE * PIXEL_GRID_SIZE; // 256

export interface DayEntry {
  mood: number | null; // 0 (Great) .. 4 (Awful)
  energy: number | null; // 1..5
  productivity: number | null; // 1..5
  sleep: number | null; // half-hours 0..48
  habits: [boolean, boolean, boolean];
  note: string;
  tags?: string[];
  /** 256 palette indices (16x16 grid); 0 = empty */
  pixels?: number[];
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
  | 'canvas'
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
  todayOrder: [
    'banner',
    'streak',
    'mood',
    'canvas',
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
  labels: [string, string, string];
  days: Record<string, DayEntry>; // key: YYYY-MM-DD
  standaloneNotes: StandaloneNote[];
  streakRewards?: StreakReward[];
}

export const SECTION_META: Record<TodaySectionId, { label: string; description: string }> = {
  banner: { label: 'Pixel Landscape', description: 'Sunset banner & year progress' },
  streak: { label: 'Streak & Reward Widget', description: 'Live streak, next badge & weekly dots' },
  mood: { label: 'Mood Check-in', description: '5 moods with color, face & symbol' },
  canvas: { label: '16×16 Pixel Canvas', description: 'Draw a tiny pixel memory for today' },
  note: { label: 'Daily Note', description: 'Quick reflection with #tags' },
  habits: { label: 'Daily Habits', description: '3 customizable habit toggles' },
  sleep: { label: 'Sleep Tracker', description: 'Half-hour sleep stepper & presets' },
  energy: { label: 'Energy Level', description: '1 to 5 energy rating' },
  productivity: { label: 'Productivity', description: '1 to 5 focus rating' },
};
