import { memo } from 'react';
import {
  GraduationCap,
  Play,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { AtharLogo } from './AtharLogo';
import { ACHIEVEMENTS } from '../game/config';
import { canAffordAnyStorePurchase } from '../game/rules';
import type { Language, MenuModal, SaveData } from '../game/types';
import type { Translations } from '../i18n/translations';

interface MainMenuProps {
  t: Translations;
  lang: Language;
  save: SaveData;
  onPlay: () => void;
  onStartTraining: () => void;
  onOpenModal: (modal: MenuModal) => void;
}

export const MainMenu = memo(function MainMenu({
  t,
  lang,
  save,
  onPlay,
  onStartTraining,
  onOpenModal,
}: MainMenuProps) {
  const unlockedTitle = save.unlockedAchievements.length
    ? ACHIEVEMENTS.find(
        (a) =>
          a.id ===
          (save.selectedTitleId ??
            save.unlockedAchievements[save.unlockedAchievements.length - 1])
      )
    : null;

  const showStoreAffordBadge = canAffordAnyStorePurchase(save);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-7">
      {/* Subtle deep-navy top scrim strictly over upper sky */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-56 -z-10"
        style={{
          background:
            'linear-gradient(to bottom, rgba(8, 18, 30, 0.86) 0%, rgba(8, 18, 30, 0.44) 58%, rgba(8, 18, 30, 0) 100%)',
        }}
      />
      {/* Subtle deep-navy bottom scrim strictly over bottom controls */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-64 -z-10"
        style={{
          background:
            'linear-gradient(to top, rgba(8, 18, 30, 0.94) 0%, rgba(8, 18, 30, 0.52) 60%, rgba(8, 18, 30, 0) 100%)',
        }}
      />

      {/* Clean Upper Title & Unified «رصيد القيم» Strip */}
      <header className="animate-modal-in flex flex-col items-center text-center gap-2 pt-1">
        <AtharLogo />
        <p className="text-xs sm:text-base text-[#f1f5f9] max-w-md hud-text-shadow font-semibold">
          {t.philosophy}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 px-4 py-1.5 rounded-2xl bg-[#08121e]/78 border border-[#2dd4bf]/28 text-xs sm:text-sm text-[#e2e8f0] shadow-[0_8px_20px_rgba(0,0,0,0.42)] mt-0.5">
          <span className="inline-flex items-center gap-1 font-extrabold text-[#5eead4]">
            <Sparkles className="w-3.5 h-3.5 text-[#fde047] shrink-0" aria-hidden="true" />
            <span>{t.valuesBalance}:</span>
            <strong className="font-mono-num text-[#f8fafc]">
              {save.valuesBalance.toLocaleString()}
            </strong>
          </span>
          <span aria-hidden="true" className="text-white/30">·</span>
          <span className="tabular-nums">
            {t.bestScore}:{' '}
            <strong className="font-mono-num text-[#fbbf24]">
              {save.stats.bestValuesRun.toLocaleString()}
            </strong>
          </span>
          {unlockedTitle && (
            <>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="text-[#6ee7b7] font-semibold">
                {lang === 'ar'
                  ? unlockedTitle.unlockTitleAr
                  : unlockedTitle.unlockTitleEn}
              </span>
            </>
          )}
        </div>
      </header>

      {/* Center viewport remains completely clear for the live 3D rear-view runner */}

      {/* Simplified Mobile-Portrait Bottom Action Stack */}
      <footer className="animate-modal-in flex flex-col items-center gap-2.5 pb-1 pointer-events-auto w-full max-w-sm mx-auto">
        <div className="flex items-stretch gap-2.5 w-full">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="flex-1 flex items-center justify-center gap-2.5 px-5 py-3.5 min-h-[52px] rounded-2xl bg-gradient-to-b from-[#10b981] to-[#059669] hover:from-[#14c98e] hover:to-[#0d825d] active:scale-[0.97] text-[#f8fafc] font-black text-lg sm:text-xl tracking-wide border border-[#6ee7b7]/70 shadow-[0_12px_30px_rgba(16,185,129,0.36),0_6px_16px_rgba(0,0,0,0.55)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fbbf24]"
          >
            <Play className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">{t.play}</span>
          </button>

          <button
            type="button"
            data-testid="menu-store-btn"
            onClick={() => onOpenModal('shop')}
            className="shrink-0 flex items-center justify-center gap-2 px-4 py-3.5 min-h-[52px] rounded-2xl bg-[#0b1c2c]/95 hover:bg-[#132c42] active:scale-[0.97] text-[#f8fafc] font-extrabold text-sm sm:text-base border border-[#fbbf24]/55 shadow-[0_10px_24px_rgba(0,0,0,0.5)] transition-all cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-5 h-5 text-[#fbbf24] shrink-0" aria-hidden="true" />
            <span>{t.storeTitle}</span>
            {showStoreAffordBadge && (
              <Sparkles
                aria-hidden="true"
                className="w-3.5 h-3.5 text-[#34d399] shrink-0"
              />
            )}
          </button>
        </div>

        {/* Appearance & Settings Action */}
        <nav aria-label={t.mainMenu} className="w-full">
          <button
            type="button"
            data-testid="menu-appearance-btn"
            onClick={() => onOpenModal('appearance')}
            className="w-full flex items-center justify-center gap-2 px-3 py-3 min-h-[46px] rounded-2xl bg-[#08121e]/92 hover:bg-[#102136] active:scale-[0.98] text-xs sm:text-sm font-bold text-[#f8fafc] border border-[#fbbf24]/28 shadow-[0_8px_22px_rgba(0,0,0,0.45)] transition-all cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal
              className="w-4 h-4 text-[#fbbf24] shrink-0"
              aria-hidden="true"
            />
            <span>{t.appearanceAndSettings}</span>
          </button>
        </nav>

        {/* Subtle Quick Training action */}
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            data-testid="menu-training-btn"
            onClick={onStartTraining}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#99f6e4] hover:text-white hud-text-shadow cursor-pointer py-1 px-2 transition-colors"
          >
            <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.quickTraining}</span>
          </button>
        </div>
      </footer>
    </div>
  );
});
