import { Home, Play, RotateCcw, Settings } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface PauseModalProps {
  t: Translations;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
}

export function PauseModal({
  t,
  onResume,
  onRestart,
  onOpenSettings,
  onExit,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.pausedTitle}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/68"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#0c161e] border border-[#d4af37]/40 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.75)] flex flex-col gap-5">
        <h2 className="text-2xl font-extrabold text-center text-[#f7f4ec]">
          {t.pausedTitle}
        </h2>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 px-4 rounded-xl bg-[#0d6e52] hover:bg-[#108664] text-white font-bold text-base flex items-center justify-center gap-2 border border-[#34d399]/50 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t.resume}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 rounded-xl bg-white/8 hover:bg-white/14 text-[#f4f1ea] font-semibold text-sm flex items-center justify-center gap-2 border border-white/12 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#e5c976]" />
            <span>{t.restart}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full py-2.5 px-4 rounded-xl bg-white/8 hover:bg-white/14 text-[#f4f1ea] font-semibold text-sm flex items-center justify-center gap-2 border border-white/12 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#e5c976]" />
            <span>{t.settings}</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="w-full py-2.5 px-4 rounded-xl bg-transparent hover:bg-white/8 text-[#cbd5e1] font-semibold text-sm flex items-center justify-center gap-2 border border-white/10 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{t.mainMenu}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
