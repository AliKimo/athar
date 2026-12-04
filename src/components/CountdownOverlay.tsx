import { memo } from 'react';

interface CountdownOverlayProps {
  value: number;
}

export const CountdownOverlay = memo(function CountdownOverlay({ value }: CountdownOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center"
      aria-live="assertive"
    >
      <div
        key={value}
        className="animate-modal-in flex items-center justify-center w-28 h-28 rounded-full bg-[#08121e]/92 border-2 border-[#fbbf24] shadow-[0_14px_38px_rgba(0,0,0,0.68),0_0_24px_rgba(251,191,36,0.28)]"
      >
        <span className="font-mono-num text-6xl font-black text-[#f8fafc] hud-text-shadow">
          {value}
        </span>
      </div>
    </div>
  );
});
