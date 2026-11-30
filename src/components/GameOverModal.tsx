import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Compass,
  Home,
  Lightbulb,
  RotateCcw,
  Sparkles,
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
  onMainMenu: () => void;
}

export function GameOverModal({
  summary,
  t,
  lang,
  onRestart,
  onMainMenu,
}: GameOverModalProps) {
  const [shownValues, setShownValues] = useState(0);
  const [shownDistance, setShownDistance] = useState(0);

  useEffect(() => {
    const durationMs = 460;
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

  const reflection =
    summary.valuesEarned >= 60
      ? t.reflectionPositive
      : summary.valuesEarned >= 20
      ? t.reflectionBalanced
      : t.reflectionEncourage;

  const hasUnlocks =
    summary.newlyCompletedAchievements.length > 0 ||
    summary.newlyCompletedMissions.length > 0 ||
    summary.newlyUnlockedEnvironments.length > 0;

  const topValueLabel =
    lang === 'ar' ? summary.topMoralValueAr : summary.topMoralValueEn;
  const suggestedLabel =
    lang === 'ar' ? summary.suggestedValueAr : summary.suggestedValueEn;
  const causeLabel = getCrashCauseLabel(summary.crashCause, t);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.gameOverTitle}
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#040912]/78"
    >
      <div className="animate-modal-in w-full max-w-lg max-h-[92vh] overflow-hidden rounded-3xl bg-[#08121e] border border-[#fbbf24]/45 shadow-[0_26px_64px_rgba(0,0,0,0.86)] flex flex-col">
        {/* Scrollable Summary Content */}
        <div className="flex-1 min-h-0 overflow-y-auto athar-scroll p-5 sm:p-6 pb-4 flex flex-col gap-4">
          {/* Title & Crash Cause */}
        <div className="text-center flex flex-col items-center gap-1.5">
          <h2 className="text-2xl sm:text-3xl font-black text-[#f8fafc]">
            {t.gameOverTitle}
          </h2>
          {summary.isNewBest && (
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-xl bg-[#78350f]/60 border border-[#fbbf24]/70 text-xs sm:text-sm font-extrabold text-[#fde047]">
              <Trophy className="w-4 h-4" />
              <span>{t.newRecord}!</span>
            </div>
          )}
          {summary.crashCause && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#2a1714] border border-[#f97316]/45 text-xs font-bold text-[#fde68a]">
              <AlertTriangle className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
              <span>{causeLabel}</span>
            </div>
          )}
          <p className="text-xs sm:text-sm text-[#cbd5e1] mt-0.5">
            {reflection}
          </p>
        </div>

        {/* Hero Single-Currency Banner: رصيد القيم المكتسب */}
        <div className="rounded-2xl bg-gradient-to-l from-[#072b29]/95 to-[#0b1f2e]/95 border border-[#2dd4bf]/45 px-4 py-3.5 flex items-center justify-between gap-3 shadow-inner">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-[#99f6e4]">
              {t.valuesEarnedLabel}
            </span>
            <span className="font-mono-num text-3xl sm:text-4xl font-black text-[#34d399] tabular-nums">
              +{shownValues.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col items-end text-end">
            <span className="text-[11px] text-[#cbd5e1]">{t.bestScore}</span>
            <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#fbbf24] tabular-nums">
              {summary.bestValuesRun.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Core Run Stats Row: Distance, Best Multiplier, Correct Value Gates */}
        <div className="grid grid-cols-3 gap-2 border-y border-[#2dd4bf]/16 py-3 text-center">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-[#94a3b8]">{t.distance}</span>
            <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#f8fafc]">
              {shownDistance.toLocaleString()}
              {t.metersUnit}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 border-x border-white/10">
            <span className="text-[11px] text-[#94a3b8]">
              {t.bestMultiplierLabel}
            </span>
            <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#fbbf24]">
              ×{summary.bestMultiplier.toFixed(1)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-[#94a3b8]">
              {t.positiveGatesLabel}
            </span>
            <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#34d399]">
              {summary.positiveCollected}
            </span>
          </div>
        </div>

        {/* Top Chosen Value + Suggested Next Focus */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-2xl bg-[#092928]/85 border border-[#2dd4bf]/32 p-3 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[#2dd4bf] shrink-0 mt-0.5" />
            <div>
              <div className="text-[#99f6e4] text-[11px]">
                {t.topValueChosen}
              </div>
              <div className="font-extrabold text-[#f8fafc] text-sm mt-0.5">
                {topValueLabel ?? (lang === 'ar' ? 'الأمانة' : 'Trustworthiness')}
              </div>
            </div>
          </div>
          <div className="rounded-2xl bg-[#101f33]/92 border border-[#fbbf24]/30 p-3 flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-[#fbbf24] shrink-0 mt-0.5" />
            <div>
              <div className="text-[#fde68a] text-[11px]">
                {t.suggestedNextValue}
              </div>
              <div className="font-extrabold text-[#f8fafc] text-sm mt-0.5">
                {suggestedLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Compact Extra Breakdown */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:text-sm">
          <div className="flex items-center justify-between py-1 border-b border-white/8">
            <span className="text-[#94a3b8]">{t.longestStreak}</span>
            <span className="font-mono-num font-bold text-[#fbbf24]">
              {summary.longestStreak}
            </span>
          </div>
          <div className="flex items-center justify-between py-1 border-b border-white/8">
            <span className="text-[#94a3b8]">{t.obstaclesAvoided}</span>
            <span className="font-mono-num font-bold text-[#f8fafc]">
              {summary.obstaclesAvoided}
            </span>
          </div>
        </div>

        {/* Unlocks & Rewards Earned in This Run */}
        {hasUnlocks && (
          <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
            {summary.newlyCompletedAchievements.map((ach) => (
              <div
                key={ach.id}
                className="flex items-center gap-2.5 text-xs sm:text-sm text-[#fbbf24]"
              >
                <Award className="w-4 h-4 shrink-0" />
                <span className="font-bold">
                  {t.newAchievements}: {lang === 'ar' ? ach.ar : ach.en}
                </span>
              </div>
            ))}
            {summary.newlyCompletedMissions.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-2.5 text-xs sm:text-sm text-[#34d399]"
              >
                <Target className="w-4 h-4 shrink-0" />
                <span className="font-bold">
                  {t.completedMissions}: {lang === 'ar' ? m.ar : m.en} (+
                  {m.rewardValues} {t.valuesBalance})
                </span>
              </div>
            ))}
            {summary.newlyUnlockedEnvironments.map((env) => (
              <div
                key={env.id}
                className="flex items-center gap-2.5 text-xs sm:text-sm text-[#38bdf8]"
              >
                <Compass className="w-4 h-4 shrink-0" />
                <span className="font-bold">
                  {t.unlockedEnvironments}: {lang === 'ar' ? env.ar : env.en}
                </span>
              </div>
            ))}
          </div>
        )}

          <p className="text-[11px] text-[#94a3b8] text-center leading-relaxed">
            {t.disclaimerNote}
          </p>
        </div>

        {/* Pinned Footer Actions — Always Visible Without Scrolling */}
        <div
          data-testid="gameover-pinned-actions"
          className="shrink-0 px-5 sm:px-6 py-3.5 bg-[#060f19] border-t border-white/12 flex items-center gap-3"
        >
          <button
            type="button"
            data-start="true"
            data-testid="gameover-new-run-btn"
            onClick={onRestart}
            className="flex-1 py-3.5 px-4 rounded-2xl bg-gradient-to-b from-[#10b981] to-[#059669] hover:from-[#14c98e] hover:to-[#0d825d] active:scale-[0.98] text-[#f8fafc] font-extrabold text-base flex items-center justify-center gap-2 border border-[#6ee7b7]/65 shadow-[0_10px_24px_rgba(16,185,129,0.3)] transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.newRun}</span>
          </button>
          <button
            type="button"
            data-testid="gameover-main-menu-btn"
            onClick={onMainMenu}
            className="py-3.5 px-4 rounded-2xl bg-[#102033] hover:bg-[#172c45] active:scale-[0.98] text-[#f8fafc] font-bold text-sm flex items-center justify-center gap-2 border border-[#2dd4bf]/24 transition-all cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#99f6e4]" />
            <span>{t.mainMenu}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
