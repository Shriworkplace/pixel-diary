import React from 'react';
import {
  BookOpen,
  Coffee,
  Film,
  Gamepad2,
  Gift,
  Leaf,
  Trophy,
  Utensils,
} from 'lucide-react';

export const REWARD_ICON_KEYS = [
  'coffee',
  'book',
  'film',
  'gamepad',
  'utensils',
  'gift',
  'trophy',
  'leaf',
] as const;

export type RewardIconKey = (typeof REWARD_ICON_KEYS)[number];

export const RewardIcon: React.FC<{ name: string; size?: number; color?: string }> = ({
  name,
  size = 18,
  color = 'currentColor',
}) => {
  switch (name) {
    case 'coffee':
      return <Coffee size={size} color={color} />;
    case 'book':
      return <BookOpen size={size} color={color} />;
    case 'film':
      return <Film size={size} color={color} />;
    case 'gamepad':
      return <Gamepad2 size={size} color={color} />;
    case 'utensils':
      return <Utensils size={size} color={color} />;
    case 'trophy':
      return <Trophy size={size} color={color} />;
    case 'leaf':
      return <Leaf size={size} color={color} />;
    case 'gift':
    default:
      return <Gift size={size} color={color} />;
  }
};
