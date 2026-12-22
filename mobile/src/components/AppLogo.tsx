import React from 'react';

export const AppLogo: React.FC<{ size?: number }> = ({ size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pdLogoGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#684DBE" />
        <stop offset="100%" stopColor="#432C94" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#pdLogoGrad)" />
    {/* Bookmark tab */}
    <path d="M27 2 H32 V10 L29.5 8 L27 10 Z" fill="#FFCF62" />
    {/* 3x2 Pixel Calendar Matrix */}
    <rect x="9" y="13" width="6" height="6" rx="1.8" fill="#3CBF9D" />
    <rect x="17" y="13" width="6" height="6" rx="1.8" fill="#9BD47A" />
    <rect x="25" y="13" width="6" height="6" rx="1.8" fill="#FFCF62" />
    <rect x="9" y="22" width="6" height="6" rx="1.8" fill="#A58FE0" />
    <rect x="17" y="22" width="6" height="6" rx="1.8" fill="#FF9179" />
    <rect x="25" y="22" width="6" height="6" rx="1.8" fill="#FFFFFF" fillOpacity="0.92" />
  </svg>
);
