import React, { useId } from 'react';

interface AppLogoProps {
  size?: number;
  className?: string;
}

/**
 * Pixel Diary brand mark: deep indigo squircle holding a warm paper diary
 * with a gold bookmark ribbon and a crisp 3x3 mood-pixel mosaic.
 */
export const AppLogo: React.FC<AppLogoProps> = ({ size = 32, className }) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `pd-bg-${uid}`;
  const pageId = `pd-pg-${uid}`;
  const ribbonId = `pd-rb-${uid}`;
  const clipId = `pd-cp-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Pixel Diary logo"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6645AD" />
          <stop offset="55%" stopColor="#4B2E83" />
          <stop offset="100%" stopColor="#321C5C" />
        </linearGradient>
        <linearGradient id={pageId} x1="14" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="100%" stopColor="#F5ECE0" />
        </linearGradient>
        <linearGradient id={ribbonId} x1="40" y1="6" x2="48" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE66D" />
          <stop offset="100%" stopColor="#E5A22E" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="13" y="11" width="38" height="42" rx="7.5" />
        </clipPath>
      </defs>

      {/* Outer indigo badge */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />

      {/* Soft stacked page edge */}
      <rect x="14.5" y="14" width="36.5" height="41" rx="7" fill="#26144A" fillOpacity="0.32" />
      <rect x="13" y="13" width="38" height="41" rx="7.5" fill="#E4D7C4" />

      {/* Main cream diary cover */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="13" y="11" width="38" height="42" rx="7.5" fill={`url(#${pageId})`} />
        {/* Left bound spine */}
        <rect x="13" y="11" width="8.5" height="42" fill="#E9DEC9" />
        <line x1="21.5" y1="11" x2="21.5" y2="53" stroke="#D5C6AE" strokeWidth="1" />
        {/* Subtle binding stitches */}
        <rect x="15.6" y="19" width="3.2" height="2" rx="1" fill="#C4B297" />
        <rect x="15.6" y="31" width="3.2" height="2" rx="1" fill="#C4B297" />
        <rect x="15.6" y="43" width="3.2" height="2" rx="1" fill="#C4B297" />
      </g>

      {/* Gold bookmark ribbon peeking at top right */}
      <path d="M40.5 7 H47.5 V21 L44 18.2 L40.5 21 Z" fill={`url(#${ribbonId})`} />
      <path d="M40.5 7 H42.5 V19.5 L40.5 21 Z" fill="#FFF3A8" fillOpacity="0.55" />

      {/* Crisp 3x3 Year-in-Pixels mood mosaic */}
      {/* Row 1 */}
      <rect x="25.2" y="24.5" width="6.2" height="6.2" rx="1.8" fill="#FFE66D" />
      <rect x="33.1" y="24.5" width="6.2" height="6.2" rx="1.8" fill="#F2B441" />
      <rect x="41" y="24.5" width="6.2" height="6.2" rx="1.8" fill="#7FA7A0" />

      {/* Row 2 */}
      <rect x="25.2" y="32.4" width="6.2" height="6.2" rx="1.8" fill="#F2B441" />
      <rect x="33.1" y="32.4" width="6.2" height="6.2" rx="1.8" fill="#7FA7A0" />
      <rect x="41" y="32.4" width="6.2" height="6.2" rx="1.8" fill="#3B6FB6" />

      {/* Row 3 */}
      <rect x="25.2" y="40.3" width="6.2" height="6.2" rx="1.8" fill="#3B6FB6" />
      <rect x="33.1" y="40.3" width="6.2" height="6.2" rx="1.8" fill="#4B2E83" />
      {/* Active "today" pixel with subtle crisp star/dot highlight */}
      <rect x="41" y="40.3" width="6.2" height="6.2" rx="1.8" fill="#FFE66D" />
      <circle cx="44.1" cy="43.4" r="1.15" fill="#4B2E83" />

      {/* Subtle spark dot top-left */}
      <path
        d="M9.5 11.5 L10.35 13.65 L12.5 14.5 L10.35 15.35 L9.5 17.5 L8.65 15.35 L6.5 14.5 L8.65 13.65 Z"
        fill="#FFE66D"
        fillOpacity="0.9"
      />
    </svg>
  );
};
