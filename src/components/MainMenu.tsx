import {
  GraduationCap,
  Play,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react';
import { AtharLogo } from './AtharLogo';
import {
  ACHIEVEMENTS,
  CHARACTER_PORTRAIT_SHEET,
  CHARACTER_PRESETS,
  DAILY_CHALLENGES,
  ENVIRONMENTS,
} from '../game/config';
import { SaveManager } from '../game/SaveManager';
import type {
  CharacterId,
  Language,
  MenuModal,
  SaveData,
} from '../game/types';
import type { Translations } from '../i18n/translations';

interface MainMenuProps {
  t: Translations;
  lang: Language;
  save: SaveData;
  onPlay: () => void;
  onStartTraining: () => void;
  onSelectCharacter: (characterId: CharacterId) => void;
  onOpenModal: (modal: MenuModal) => void;
}

export function MainMenu({
  t,
  lang,
  save,
  onPlay,
  onStartTraining,
  onSelectCharacter,
  onOpenModal,
}: MainMenuProps) {
  const activeEnv =
    ENVIRONMENTS.find((e) => e.id === save.selectedEnvironment) ??
    ENVIRONMENTS[0];
  const unlockedTitle = save.unlockedAchievements.length
    ? ACHIEVEMENTS.find(
        (a) =>
          a.id ===
          (save.selectedTitleId ??
            save.unlockedAchievements[save.unlockedAchievements.length - 1])
      )
    : null;

  const hasDailyReward = SaveManager.canClaimDailyReward(save);
  const hasClaimableChallenge = DAILY_CHALLENGES.some(
    (c) =>
      (save.dailyChallenges.progress[c.id] ?? 0) >= c.target &&
      !save.dailyChallenges.claimedIds.includes(c.id)
  );
  const showChallengesBadge = hasDailyReward || hasClaimableChallenge;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-7">
      {/* Subtle top scrim strictly over upper sky */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-56 -z-10"
        style={{
          background:
            'linear-gradient(to bottom, rgba(7, 13, 18, 0.84) 0%, rgba(7, 13, 18, 0.45) 58%, rgba(7, 13, 18, 0) 100%)',
        }}
      />
      {/* Subtle bottom scrim strictly over bottom controls */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-60 -z-10"
        style={{
          background:
            'linear-gradient(to top, rgba(7, 13, 18, 0.92) 0%, rgba(7, 13, 18, 0.5) 60%, rgba(7, 13, 18, 0) 100%)',
        }}
      />

      {/* Clean Upper Title & Unified «رصيد القيم» Strip (Zero Gems, Zero Pills) */}
      <header className="flex flex-col items-center text-center gap-2 pt-1">
        <AtharLogo />
        <p className="text-xs sm:text-base text-[#e6e2d8] max-w-md hud-text-shadow font-medium">
          {t.philosophy}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#cbd5e1] hud-text-shadow mt-0.5">
          <span className="inline-flex items-center gap-1 font-extrabold text-[#6ee7b7]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.valuesBalance}:</span>
            <strong className="font-mono-num text-white">
              {save.valuesBalance.toLocaleString()}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {t.bestScore}:{' '}
            <strong className="font-mono-num text-[#fcd34d]">
              {save.stats.bestValuesRun.toLocaleString()}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#e5c976]">
            {lang === 'ar' ? activeEnv.ar : activeEnv.en}
          </span>
          {unlockedTitle && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#a7f3d0] font-semibold">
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
      <footer className="flex flex-col items-center gap-2.5 pb-1 pointer-events-auto w-full max-w-sm mx-auto">
        {/* Compact 3-Character Selector: محمد · عمر · علي */}
        <div
          role="radiogroup"
          aria-label={t.chooseCharacter}
          className="grid grid-cols-3 gap-2 w-full"
        >
          {CHARACTER_PRESETS.map((char) => {
            const isActive = save.customization.characterId === char.id;
            const label = lang === 'ar' ? char.ar : char.en;
            return (
              <button
                key={char.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                data-testid={`select-char-${char.id}`}
                onClick={() => onSelectCharacter(char.id)}
                className={`flex items-center justify-center gap-2 px-2.5 py-2 rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0e2a23]/95 border-[#34d399] text-white shadow-[0_6px_18px_rgba(16,185,129,0.28)]'
                    : 'bg-[#0b151e]/88 border-white/15 text-[#cbd5e1] hover:bg-[#132432]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full shrink-0 border-2 bg-no-repeat"
                  style={{
                    borderColor: isActive ? '#34d399' : char.badgeHex,
                    backgroundImage: `url(${CHARACTER_PORTRAIT_SHEET})`,
                    backgroundSize: '380% auto',
                    backgroundPosition: char.portraitPosition,
                  }}
                />
                <span className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onPlay}
          className="w-full flex items-center justify-center gap-3 px-7 py-3.5 rounded-2xl bg-[#0d6e52] hover:bg-[#108664] active:scale-[0.98] text-white font-black text-lg sm:text-xl tracking-wide border border-[#34d399]/65 shadow-[0_12px_32px_rgba(0,0,0,0.6)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4af37]"
        >
          <Play className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{t.play}</span>
        </button>

        {/* Focused 2-Button Secondary Row */}
        <nav
          aria-label={t.mainMenu}
          className="grid grid-cols-2 gap-2.5 w-full"
        >
          <button
            type="button"
            data-testid="menu-challenges-btn"
            onClick={() => onOpenModal('challenges')}
            className="relative flex items-center justify-center gap-2 px-3 py-3 min-h-[46px] rounded-xl bg-[#0b151e]/92 hover:bg-[#132432] text-xs sm:text-sm font-bold text-[#f4f1ea] border border-white/15 shadow-[0_8px_22px_rgba(0,0,0,0.45)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Target
              className="w-4 h-4 text-[#34d399] shrink-0"
              aria-hidden="true"
            />
            <span>{t.challengesAndValues}</span>
            {showChallengesBadge && (
              <span
                aria-label={t.dailyReward}
                className="w-2 h-2 rounded-full bg-[#34d399] shrink-0"
              />
            )}
          </button>

          <button
            type="button"
            data-testid="menu-appearance-btn"
            onClick={() => onOpenModal('appearance')}
            className="flex items-center justify-center gap-2 px-3 py-3 min-h-[46px] rounded-xl bg-[#0b151e]/92 hover:bg-[#132432] text-xs sm:text-sm font-bold text-[#f4f1ea] border border-white/15 shadow-[0_8px_22px_rgba(0,0,0,0.45)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal
              className="w-4 h-4 text-[#e5c976] shrink-0"
              aria-hidden="true"
            />
            <span>{t.appearanceAndSettings}</span>
          </button>
        </nav>

        {/* Subtle Quick Training action & 1-line control hint */}
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            data-testid="menu-training-btn"
            onClick={onStartTraining}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#a7f3d0] hover:text-white hud-text-shadow cursor-pointer py-1 px-2"
          >
            <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.quickTraining}</span>
          </button>
          <p className="text-[11px] text-[#cbd5e1]/85 text-center hud-text-shadow">
            <span className="hidden sm:inline">{t.controlsHintDesktop}</span>
            <span className="sm:hidden">{t.controlsHintMobile}</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
