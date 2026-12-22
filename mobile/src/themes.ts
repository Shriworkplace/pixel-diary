import { ThemeId } from './types';

export interface ThemeTokens {
  id: ThemeId;
  name: string;
  bg: string;
  card: string;
  cardAlt: string;
  ink: string;
  muted: string;
  line: string;
  blank: string;
  pale: string;
  isDark: boolean;
}

export const THEMES: Record<ThemeId, ThemeTokens> = {
  lavender: {
    id: 'lavender',
    name: 'Lavender',
    bg: '#F7F7FC',
    card: '#FFFFFF',
    cardAlt: '#F2F0FA',
    ink: '#2A2740',
    muted: '#6A697F',
    line: '#E6E5EF',
    blank: '#EDEDF4',
    pale: '#F0ECFE',
    isDark: false,
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Pixel',
    bg: '#12121D',
    card: '#1B1B2B',
    cardAlt: '#242438',
    ink: '#F2F1FA',
    muted: '#9D9BB8',
    line: '#2D2D44',
    blank: '#26263A',
    pale: '#2B244D',
    isDark: true,
  },
  warm: {
    id: 'warm',
    name: 'Warm Paper',
    bg: '#FAF6F0',
    card: '#FFFFFF',
    cardAlt: '#F5EFE6',
    ink: '#332924',
    muted: '#7D6E65',
    line: '#EAE0D5',
    blank: '#F0E8DE',
    pale: '#F8EBE0',
    isDark: false,
  },
  sage: {
    id: 'sage',
    name: 'Sage Mist',
    bg: '#F2F7F4',
    card: '#FFFFFF',
    cardAlt: '#E9F2EC',
    ink: '#1E3329',
    muted: '#5D7569',
    line: '#DCE8E0',
    blank: '#E5EFE8',
    pale: '#E2F2E8',
    isDark: false,
  },
};

export const ACCENT_PRESETS = [
  { name: 'Violet', color: '#684DBE' },
  { name: 'Emerald', color: '#2B9E7E' },
  { name: 'Coral', color: '#E0604E' },
  { name: 'Cobalt', color: '#3B6FD9' },
  { name: 'Amber', color: '#D9822B' },
  { name: 'Rose', color: '#C94A7C' },
];
