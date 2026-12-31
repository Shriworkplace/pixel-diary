import React from 'react';
import { getMoodSymbol } from '../types';
import { getReadableInk } from '../themes';

interface MoodFaceProps {
  mood: number; // 0..4 classic faces, 5+ custom symbol badge
  color: string;
  size?: number;
}

export const MoodFace: React.FC<MoodFaceProps> = ({ mood, color, size = 38 }) => {
  const ink = getReadableInk(color);

  if (mood >= 5) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill={color} />
        <circle cx="20" cy="20" r="17.2" stroke={ink} strokeOpacity="0.16" strokeWidth="1.2" />
        <text
          x="20"
          y="25.5"
          textAnchor="middle"
          fill={ink}
          fontSize="16"
          fontWeight="700"
          fontFamily="inherit"
        >
          {getMoodSymbol(mood)}
        </text>
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill={color} />
      <circle cx="20" cy="20" r="17.2" stroke={ink} strokeOpacity="0.14" strokeWidth="1.2" />
      {mood === 0 ? (
        <>
          <path d="M11 16.5 L13.5 14 L16 16.5" stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 16.5 L26.5 14 L29 16.5" stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="14" cy="15.5" r="1.8" fill={ink} />
          <circle cx="26" cy="15.5" r="1.8" fill={ink} />
        </>
      )}

      {mood === 4 && (
        <>
          <path d="M11.5 11.5 L16 13" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28.5 11.5 L24 13" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {mood === 0 && (
        <path d="M13 22.5 Q20 29 27 22.5" stroke={ink} strokeWidth="2.3" strokeLinecap="round" fill="none" />
      )}
      {mood === 1 && (
        <path d="M14 23 Q20 27.5 26 23" stroke={ink} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      )}
      {mood === 2 && (
        <line x1="14.5" y1="24.5" x2="25.5" y2="24.5" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
      )}
      {mood === 3 && (
        <path d="M14.5 26 Q20 21.5 25.5 26" stroke={ink} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      )}
      {mood === 4 && (
        <path d="M14 27 Q20 21 26 27" stroke={ink} strokeWidth="2.3" strokeLinecap="round" fill="none" />
      )}
    </svg>
  );
};
