import React from 'react';

interface StreakMascotProps {
  loggedToday: boolean;
  streak: number;
  size?: number;
}

/**
 * Expressive Matiks-style streak mascot:
 * - Happy & vibrant when today is logged
 * - Sad, droopy, and worried when today's streak is still incomplete
 */
export const StreakMascot: React.FC<StreakMascotProps> = ({
  loggedToday,
  streak,
  size = 44,
}) => {
  const ink = '#2A2740';

  if (loggedToday) {
    return (
      <svg width={size} height={size} viewBox="0 0 44 44" fill="none">
        <circle cx="22" cy="22" r="20" fill="#3CBF9D" fillOpacity="0.18" />
        <circle cx="22" cy="22" r="16" fill="#3CBF9D" />
        {/* Happy ^ ^ eyes */}
        <path d="M14 19 L16.5 16.5 L19 19" stroke={ink} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M25 19 L27.5 16.5 L30 19" stroke={ink} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        {/* Big smile */}
        <path d="M15.5 24 Q22 30.5 28.5 24" stroke={ink} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        {/* Rosy cheeks */}
        <circle cx="13" cy="23.5" r="2" fill="#FF9179" fillOpacity="0.65" />
        <circle cx="31" cy="23.5" r="2" fill="#FF9179" fillOpacity="0.65" />
      </svg>
    );
  }

  // Incomplete / Sad / At-risk state
  const bg = streak > 0 ? '#FF9179' : '#B8B6C9';
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none">
      <circle cx="22" cy="22" r="20" fill={bg} fillOpacity="0.22" />
      <circle cx="22" cy="22" r="16" fill={bg} />
      {/* Worried slanted brows */}
      <path d="M13.5 15 L18 16.8" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M30.5 15 L26 16.8" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
      {/* Droopy eyes */}
      <circle cx="16.5" cy="19.5" r="1.8" fill={ink} />
      <circle cx="27.5" cy="19.5" r="1.8" fill={ink} />
      {/* Sad wavy frown */}
      <path d="M16 28 Q22 23 28 28" stroke={ink} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {/* Sweat / tear drop */}
      <path d="M33 13 C33 13 35.5 16 35.5 17.5 A2.5 2.5 0 1 1 30.5 17.5 C30.5 16 33 13 33 13 Z" fill="#6EC6FF" />
    </svg>
  );
};
