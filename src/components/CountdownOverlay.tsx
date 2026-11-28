interface CountdownOverlayProps {
  value: number;
}

export function CountdownOverlay({ value }: CountdownOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center"
      aria-live="assertive"
    >
      <div className="flex items-center justify-center w-28 h-28 rounded-full bg-[#09131a]/88 border-2 border-[#d4af37] shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
        <span className="font-mono-num text-6xl font-black text-[#f7f4ec] hud-text-shadow">
          {value}
        </span>
      </div>
    </div>
  );
}
