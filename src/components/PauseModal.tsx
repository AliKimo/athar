import { memo } from 'react';
import { Home, Play, RotateCcw, Settings } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface PauseModalProps {
  t: Translations;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
}

export const PauseModal = memo(function PauseModal({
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
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#040912]/72"
    >
      <div className="animate-modal-in w-full max-w-sm rounded-3xl bg-[#08121e] border border-[#2dd4bf]/40 p-6 shadow-[0_24px_56px_rgba(0,0,0,0.82)] flex flex-col gap-5">
        <h2 className="text-2xl font-black text-center text-[#f8fafc]">
          {t.pausedTitle}
        </h2>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-b from-[#10b981] to-[#059669] hover:from-[#14c98e] hover:to-[#0d825d] active:scale-[0.98] text-[#f8fafc] font-extrabold text-base flex items-center justify-center gap-2 border border-[#6ee7b7]/65 shadow-[0_8px_22px_rgba(16,185,129,0.3)] transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t.resume}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 px-4 rounded-2xl bg-[#102033] hover:bg-[#172c45] active:scale-[0.98] text-[#f8fafc] font-bold text-sm flex items-center justify-center gap-2 border border-[#2dd4bf]/22 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#fbbf24]" />
            <span>{t.restart}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full py-3 px-4 rounded-2xl bg-[#102033] hover:bg-[#172c45] active:scale-[0.98] text-[#f8fafc] font-bold text-sm flex items-center justify-center gap-2 border border-[#2dd4bf]/22 transition-all cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#2dd4bf]" />
            <span>{t.settings}</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="w-full py-2.5 px-4 rounded-2xl bg-transparent hover:bg-white/8 active:scale-[0.98] text-[#cbd5e1] font-semibold text-sm flex items-center justify-center gap-2 border border-white/12 transition-all cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{t.mainMenu}</span>
          </button>
        </div>
      </div>
    </div>
  );
});
