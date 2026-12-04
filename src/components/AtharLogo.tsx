import { memo } from 'react';

interface AtharLogoProps {
  compact?: boolean;
}

/**
 * Bespoke inline SVG architectural emblem & Arabic-Latin lockup for أثر | ATHAR.
 * Uses geometric Islamic eight-pointed star geometry paired with a clean stepped path motif.
 */
export const AtharLogo = memo(function AtharLogo({ compact = false }: AtharLogoProps) {
  return (
    <div
      className={`flex flex-col items-center select-none ${
        compact ? 'gap-1' : 'gap-2.5'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <svg
          width={compact ? 40 : 58}
          height={compact ? 40 : 58}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="shrink-0 drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
        >
          {/* Outer octagonal architectural crest */}
          <polygon
            points="32,3 52,12 61,32 52,52 32,61 12,52 3,32 12,12"
            fill="#0b1815"
            stroke="#d4af37"
            strokeWidth="2.4"
          />
          {/* Rotated inner square forming an eight-point star motif */}
          <rect
            x="16"
            y="16"
            width="32"
            height="32"
            rx="2"
            stroke="#10b981"
            strokeWidth="2"
            fill="rgba(16,185,129,0.14)"
          />
          <rect
            x="16"
            y="16"
            width="32"
            height="32"
            rx="2"
            transform="rotate(45 32 32)"
            stroke="#d4af37"
            strokeWidth="1.6"
            fill="none"
          />
          {/* Ascending three-lane path chevron inside emblem */}
          <path
            d="M22 44 L32 22 L42 44 M27.5 39 L32 29 L36.5 39"
            stroke="#f4f1ea"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="17" r="2.6" fill="#d4af37" />
        </svg>

        <div className="flex flex-col items-start">
          <div className="flex items-baseline gap-2.5">
            <h1
              className={`font-black tracking-tight text-[#f7f4ec] hud-text-shadow leading-none ${
                compact ? 'text-3xl' : 'text-5xl sm:text-6xl'
              }`}
            >
              أثر
            </h1>
            <span
              className="h-7 w-[1.5px] bg-[#d4af37]/70 self-center"
              aria-hidden="true"
            />
            <span
              className={`font-extrabold tracking-[0.22em] text-[#e5c976] hud-text-shadow leading-none ${
                compact ? 'text-lg' : 'text-2xl sm:text-3xl'
              }`}
              style={{ fontFamily: 'var(--font-en)' }}
            >
              ATHAR
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
