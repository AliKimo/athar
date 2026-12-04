import { memo } from 'react';
import type { PowerUpType } from '../game/types';

interface PowerUpIconProps {
  type: PowerUpType;
  size?: number;
}

/**
 * Code-authored inline SVG HUD icons matched 1:1 with in-world power-ups.
 */
export const PowerUpIcon = memo(function PowerUpIcon({ type, size = 22 }: PowerUpIconProps) {
  switch (type) {
    case 'shield':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2.5L4.5 5.8V11.6C4.5 16.5 7.7 20.6 12 22C16.3 20.6 19.5 16.5 19.5 11.6V5.8L12 2.5Z"
            fill="#0c3c54"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M12 5.2V18.6" stroke="#bae6fd" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'magnet':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M6 4V11.5C6 14.8 8.7 17.5 12 17.5C15.3 17.5 18 14.8 18 11.5V4"
            stroke="#10b981"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <rect x="4" y="3" width="4" height="3.5" rx="1" fill="#d4af37" />
          <rect x="16" y="3" width="4" height="3.5" rx="1" fill="#d4af37" />
        </svg>
      );
    case 'speed_boost':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z"
            fill="#78350f"
            stroke="#f59e0b"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'score_multiplier':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <polygon
            points="12,2.5 14.9,8.4 21.4,9.3 16.7,13.9 17.8,20.4 12,17.3 6.2,20.4 7.3,13.9 2.6,9.3 9.1,8.4"
            fill="#574108"
            stroke="#d4af37"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <text
            x="12"
            y="14.5"
            textAnchor="middle"
            fill="#fef3c7"
            fontSize="8"
            fontWeight="800"
            fontFamily="monospace"
          >
            2x
          </text>
        </svg>
      );
    case 'second_chance':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 20.5C12 20.5 4 15.2 4 9.2C4 6.5 6.1 4.5 8.6 4.5C10.2 4.5 11.4 5.3 12 6.5C12.6 5.3 13.8 4.5 15.4 4.5C17.9 4.5 20 6.5 20 9.2C20 15.2 12 20.5 12 20.5Z"
            fill="#5e1334"
            stroke="#ec4899"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'flight':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3 14.5C5.5 10.5 9 8.5 12 8.5C15 8.5 18.5 10.5 21 14.5L17.5 15.5C15.8 13.5 14 12.6 12 12.6C10 12.6 8.2 13.5 6.5 15.5L3 14.5Z"
            fill="#92400e"
            stroke="#fbbf24"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M12 5V17.5" stroke="#fef3c7" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9.5 7.5L12 5L14.5 7.5" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'hoverboard':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="3"
            y="10"
            width="18"
            height="4.8"
            rx="2.4"
            fill="#134e4a"
            stroke="#2dd4bf"
            strokeWidth="1.9"
          />
          <path d="M6.5 17.5H17.5" stroke="#5eead4" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 12.4H15" stroke="#ccfbf1" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'focus_mode':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#1e1b4b" stroke="#818cf8" strokeWidth="2" />
          <circle cx="12" cy="12" r="3.5" fill="#c7d2fe" />
          <path d="M12 2V5M12 19V22M2 12H5M19 12H22" stroke="#818cf8" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'high_jump':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            fill="#3b0764"
            stroke="#a855f7"
            strokeWidth="1.8"
          />
          <path
            d="M7.5 11.5L12 7L16.5 11.5"
            stroke="#f3e8ff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 16.5L12 12L16.5 16.5"
            stroke="#d8b4fe"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
});
