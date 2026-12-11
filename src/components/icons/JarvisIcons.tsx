import React from 'react';

export const JarvisLogoMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <circle cx="20" cy="20" r="18" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.4" />
    <path
      d="M20 5.5A14.5 14.5 0 0 1 34.5 20"
      stroke="#dcff3c"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M20 34.5A14.5 14.5 0 0 1 5.5 20"
      stroke="currentColor"
      strokeOpacity="0.85"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <polygon
      points="20,10.5 27.5,20 20,29.5 12.5,20"
      stroke="currentColor"
      strokeWidth="1.5"
      fill="rgba(220,255,60,0.12)"
    />
    <circle cx="20" cy="20" r="2.6" fill="#dcff3c" />
  </svg>
);

export const AstronautIcon: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="14" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" />
    <circle cx="24" cy="22" r="10.5" stroke="currentColor" strokeWidth="1.6" />
    <rect x="17" y="17.5" width="14" height="8.5" rx="4.25" fill="rgba(220,255,60,0.16)" stroke="#dcff3c" strokeWidth="1.5" />
    <path d="M13.5 36.5C15.2 32.5 19.2 30.5 24 30.5C28.8 30.5 32.8 32.5 34.5 36.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M29 14.5L32.5 11" stroke="#dcff3c" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const SatelliteDishIcon: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="14" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" />
    <rect x="20.5" y="19.5" width="7" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
    <rect x="10" y="21.5" width="7.5" height="5" rx="1" stroke="#dcff3c" strokeWidth="1.4" fill="rgba(220,255,60,0.14)" />
    <rect x="30.5" y="21.5" width="7.5" height="5" rx="1" stroke="#dcff3c" strokeWidth="1.4" fill="rgba(220,255,60,0.14)" />
    <path d="M17.5 24H20.5M27.5 24H30.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M24 19.5V14.5M21 14.5H27" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M19 32.5C21.5 34.5 26.5 34.5 29 32.5" stroke="#dcff3c" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const HazardThermalIcon: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="14" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" />
    <path
      d="M24 11L35 15.5V23.5C35 30.2 30.2 35.4 24 37.5C17.8 35.4 13 30.2 13 23.5V15.5L24 11Z"
      stroke="currentColor"
      strokeWidth="1.6"
      fill="rgba(255,255,255,0.03)"
    />
    <path d="M24 17.5V26.5" stroke="#dcff3c" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="24" cy="29.5" r="2.2" fill="#dcff3c" />
  </svg>
);

export const ExpeditionPlanetIcon: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="14" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" />
    <circle cx="24" cy="24" r="8.5" stroke="currentColor" strokeWidth="1.6" fill="rgba(255,255,255,0.04)" />
    <ellipse
      cx="24"
      cy="24"
      rx="15.5"
      ry="4.8"
      transform="rotate(-22 24 24)"
      stroke="#dcff3c"
      strokeWidth="1.5"
    />
    <circle cx="27.5" cy="21" r="1.8" fill="#dcff3c" />
  </svg>
);
