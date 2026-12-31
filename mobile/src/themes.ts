import { DESIGN_PALETTE, PASTEL_PALETTE, ThemeId } from './types';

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
  warm: {
    id: 'warm',
    name: 'Warm Paper',
    bg: '#FAF5EC',
    card: '#FFFDF8',
    cardAlt: '#F3ECE0',
    ink: '#221E28',
    muted: '#5D5663', // >= 6.1:1 on card/bg (WCAG AA+)
    line: '#E4DACB',
    blank: '#EDE4D6',
    pale: '#EFEAF8',
    isDark: false,
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender',
    bg: '#F6F5FB',
    card: '#FFFFFF',
    cardAlt: '#EEECF7',
    ink: '#221E33',
    muted: '#57536E', // >= 6.6:1 on card
    line: '#E0DDEC',
    blank: '#E9E7F2',
    pale: '#EDE7FA',
    isDark: false,
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Pixel',
    bg: '#11101B',
    card: '#1B1A2A',
    cardAlt: '#242238',
    ink: '#F4F2FA',
    muted: '#ABA7C4', // >= 6.8:1 on card
    line: '#2F2C47',
    blank: '#27253B',
    pale: '#2E2554',
    isDark: true,
  },
  sage: {
    id: 'sage',
    name: 'Sage Mist',
    bg: '#F1F6F3',
    card: '#FFFFFF',
    cardAlt: '#E6EFEA',
    ink: '#1A2D25',
    muted: '#4C6359', // >= 6.0:1 on card
    line: '#D4E2DA',
    blank: '#E1ECE6',
    pale: '#DFEBE5',
    isDark: false,
  },
};

export const ACCENT_PRESETS = [
  { name: 'Indigo', color: '#4B2E83' },
  { name: 'Violet', color: '#684DBE' },
  { name: 'Cobalt', color: '#2F5FA8' },
  { name: 'Emerald', color: '#1F7A63' },
  { name: 'Terracotta', color: '#B84A39' },
  { name: 'Berry', color: '#9E3868' },
];

export const PALETTE_PRESETS: {
  id: string;
  name: string;
  description: string;
  colors: [string, string, string, string, string];
}[] = [
  {
    id: 'classic',
    name: 'Classic Pixels',
    description: 'High-contrast design guide palette',
    colors: [...DESIGN_PALETTE],
  },
  {
    id: 'pastel',
    name: 'Soft Pastel',
    description: 'Gentle mint-to-lavender tones',
    colors: [...PASTEL_PALETTE],
  },
];

/** Compute WCAG relative luminance and return high-contrast ink color (#1B1826 or #FFFFFF). */
export function getReadableInk(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#1B1826';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum > 0.36 ? '#1B1826' : '#FFFFFF';
}
