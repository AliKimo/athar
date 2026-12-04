import { memo, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Compass,
  Home,
  RotateCcw,
  ShoppingBag,
  Target,
  Trophy,
} from 'lucide-react';
import type { Language, RunSummary } from '../game/types';
import {
  getCrashCauseLabel,
  type Translations,
} from '../i18n/translations';

interface GameOverModalProps {
  summary: RunSummary;
  t: Translations;
  lang: Language;
  onRestart: () => void;
  onOpenStore: () => void;
  onMainMenu: () => void;
}

export const GameOverModal = memo(function GameOverModal({
  summary,
  t,
  lang,
  onRestart,
  onOpenStore,
  onMainMenu,
}: GameOverModalProps) {
  const [shownValues, setShownValues] = useState(0);
  const [shownDistance, setShownDistance] = useState(0);

  useEffect(() => {
    const durationMs = 420;
    const startTime = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const tNorm = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - tNorm, 3);
      setShownValues(Math.round(summary.valuesEarned * eased));
      setShownDistance(Math.round(summary.distance * eased));
      if (tNorm < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [summary.valuesEarned, summary.distance]);

  const hasUnlocks =
    summary.newlyCompletedAchievements.length > 0 ||
    summary.newlyCompletedMissions.length > 0 ||
    summary.newlyUnlockedEnvironments.length > 0;

  const topValueLabel =
    lang === 'ar' ? summary.topMoralValueAr : summary.topMoralValueEn;
  const causeLabel = getCrashCauseLabel(summary.crashCause, t);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.gameOverTitle}
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#040912]/80"
    >
      <div className="animate-modal-in w-full max-w-md max-h-[90vh] overflow-hidden rounded-3xl bg-[#08121e] border border-[#2dd4bf]/40 shadow-[0_26px_64px_rgba(0,0,0,0.88)] flex flex-col">
        {/* Clean, Focused Summary Body */}
        <div className="flex-1 min-h-0 overflow-y-auto athar-scroll px-5 sm:px-6 pt-6 pb-5 flex flex-col gap-5">
          {/* Header: Title + Record / Crash Reason (Clean, Large, Unboxed) */}
          <div className="text-center flex flex-col items-center gap-2">
            <h2 className="text-2xl sm:text-3xl font-black text-[#f8fafc] leading-tight">
              {t.gameOverTitle}
            </h2>

            {summary.isNewBest && (
              <div className="inline-flex items-center gap-1.5 text-sm sm:text-base font-extrabold text-[#fde047]">
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.newRecord}!</span>
              </div>
            )}

            {summary.crashCause && (
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#fde68a]">
                <AlertTriangle
                  className="w-4 h-4 text-[#f97316] shrink-0"
                  aria-hidden="true"
                />
                <span>{causeLabel}</span>
              </div>
            )}
          </div>

          {/* Focal Anchor: Values Earned + Best Score */}
          <div className="rounded-2xl bg-[#0b1f2b] border border-[#2dd4bf]/35 px-5 py-4 flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-bold text-[#99f6e4]">
                {t.valuesEarnedLabel}
              </span>
              <span className="font-mono-num text-4xl sm:text-5xl font-black text-[#34d399] tabular-nums leading-none">
                +{shownValues.toLocaleString()}
              </span>
            </div>

            <div className="flex flex-col items-end text-end gap-1">
              <span className="text-sm font-semibold text-[#cbd5e1]">
                {t.bestScore}
              </span>
              <span className="font-mono-num text-xl sm:text-2xl font-extrabold text-[#fbbf24] tabular-nums leading-none">
                {summary.bestValuesRun.toLocaleString()}
              </span>
            </div>
          </div>

          {/* 2 Essential Run Metrics — Large, Crisp, Zero Clutter */}
          <div className="grid grid-cols-2 border-y border-white/12 py-4 text-center">
            <div className="flex flex-col items-center gap-1.5 px-2">
              <span className="text-sm font-semibold text-[#94a3b8]">
                {t.distance}
              </span>
              <span className="font-mono-num text-2xl sm:text-3xl font-black text-[#f8fafc] tabular-nums leading-none">
                {shownDistance.toLocaleString()}
                {t.metersUnit}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 px-2 border-s border-white/12">
              <span className="text-sm font-semibold text-[#94a3b8]">
                {t.positiveGatesLabel}
              </span>
              <span className="font-mono-num text-2xl sm:text-3xl font-black text-[#34d399] tabular-nums leading-none">
                {summary.positiveCollected}
              </span>
            </div>
          </div>

          {/* Single Quiet Line for Top Chosen Value (No Boxed Card Clutter) */}
          {topValueLabel && (
            <div className="flex items-center justify-center gap-2 text-sm sm:text-base">
              <span className="text-[#94a3b8] font-semibold">
                {t.topValueChosen}:
              </span>
              <span className="font-extrabold text-[#f8fafc]">
                {topValueLabel}
              </span>
            </div>
          )}

          {/* Unlocks & Rewards Earned in This Run (Only shown when earned) */}
          {hasUnlocks && (
            <div className="flex flex-col gap-2 pt-3 border-t border-white/10">
              {summary.newlyCompletedAchievements.map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-center gap-2 text-sm text-[#fbbf24]"
                >
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-bold">
                    {t.newAchievements}: {lang === 'ar' ? ach.ar : ach.en}
                  </span>
                </div>
              ))}
              {summary.newlyCompletedMissions.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-2 text-sm text-[#34d399]"
                >
                  <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-bold">
                    {t.completedMissions}: {lang === 'ar' ? m.ar : m.en} (+
                    {m.rewardValues})
                  </span>
                </div>
              ))}
              {summary.newlyUnlockedEnvironments.map((env) => (
                <div
                  key={env.id}
                  className="flex items-center gap-2 text-sm text-[#38bdf8]"
                >
                  <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-bold">
                    {t.unlockedEnvironments}: {lang === 'ar' ? env.ar : env.en}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pinned Thumb-Zone Footer: Full-Width Primary CTA + Equal 2-Col Secondary Row */}
        <div
          data-testid="gameover-pinned-actions"
          className="shrink-0 px-5 sm:px-6 py-4 bg-[#060f19] border-t border-white/12 flex flex-col gap-2.5"
        >
          <button
            type="button"
            data-start="true"
            data-testid="gameover-new-run-btn"
            onClick={onRestart}
            className="w-full min-h-[52px] py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#10b981] to-[#059669] hover:from-[#14c98e] hover:to-[#0d825d] active:scale-[0.98] text-[#f8fafc] font-black text-base sm:text-lg flex items-center justify-center gap-2.5 border border-[#6ee7b7]/65 shadow-[0_10px_24px_rgba(16,185,129,0.3)] transition-all cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.newRun}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5 w-full">
            <button
              type="button"
              data-testid="gameover-store-btn"
              onClick={onOpenStore}
              className="min-h-[48px] py-3 px-3 rounded-2xl bg-[#102033] hover:bg-[#19304a] active:scale-[0.98] text-[#f8fafc] font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 border border-[#fbbf24]/50 transition-all cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag
                className="w-4 h-4 text-[#fbbf24] shrink-0"
                aria-hidden="true"
              />
              <span>{t.storeTitle}</span>
            </button>

            <button
              type="button"
              data-testid="gameover-main-menu-btn"
              onClick={onMainMenu}
              className="min-h-[48px] py-3 px-3 rounded-2xl bg-[#102033] hover:bg-[#172c45] active:scale-[0.98] text-[#f8fafc] font-bold text-sm sm:text-base flex items-center justify-center gap-2 border border-[#2dd4bf]/28 transition-all cursor-pointer whitespace-nowrap"
            >
              <Home
                className="w-4 h-4 text-[#99f6e4] shrink-0"
                aria-hidden="true"
              />
              <span>{t.mainMenu}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
