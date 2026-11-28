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
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/76"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto athar-scroll rounded-2xl bg-[#0c161e] border border-[#d4af37]/45 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.82)] flex flex-col gap-4">
        {/* Title & Crash Cause */}
        <div className="text-center flex flex-col items-center gap-1.5">
          <h2 className="text-2xl sm:text-3xl font-black text-[#f7f4ec]">
            {t.gameOverTitle}
          </h2>
          {summary.isNewBest && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#78350f]/55 border border-[#fcd34d]/60 text-xs sm:text-sm font-extrabold text-[#fcd34d]">
              <Trophy className="w-4 h-4" />
              <span>{t.newRecord}!</span>
            </div>
          )}
          {summary.crashCause && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#271b16] border border-[#f59e0b]/40 text-xs font-bold text-[#fde68a]">
              <AlertTriangle className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
              <span>{causeLabel}</span>
            </div>
          )}
          <p className="text-xs sm:text-sm text-[#cbd5e1] mt-0.5">
            {reflection}
          </p>
        </div>

        {/* Hero Single-Currency Banner: رصيد القيم المكتسب */}
        <div className="rounded-xl bg-[#072b22]/90 border border-[#34d399]/40 px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-[#a7f3d0]">
              {t.valuesEarnedLabel}
            </span>
            <span className="font-mono-num text-3xl sm:text-4xl font-black text-[#6ee7b7] tabular-nums">
              +{summary.valuesEarned.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col items-end text-end">
            <span className="text-[11px] text-[#cbd5e1]">{t.bestScore}</span>
            <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#fcd34d] tabular-nums">
              {summary.bestValuesRun.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Core Run Stats Row: Distance, Best Multiplier, Correct Value Gates */}
        <div className="grid grid-cols-3 gap-2 border-y border-white/10 py-3 text-center">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-[#94a3b8]">{t.distance}</span>
            <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#f7f4ec]">
              {summary.distance.toLocaleString()}
              {t.metersUnit}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 border-x border-white/10">
            <span className="text-[11px] text-[#94a3b8]">
              {t.bestMultiplierLabel}
            </span>
            <span className="font-mono-num text-lg sm:text-xl font-extrabold text-[#fcd34d]">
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
          <div className="rounded-xl bg-[#072b22]/75 border border-[#34d399]/30 p-3 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
            <div>
              <div className="text-[#a7f3d0] text-[11px]">
                {t.topValueChosen}
              </div>
              <div className="font-extrabold text-white text-sm mt-0.5">
                {topValueLabel ?? (lang === 'ar' ? 'الأمانة' : 'Trustworthiness')}
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-[#1a2233]/90 border border-[#e5c976]/30 p-3 flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-[#fcd34d] shrink-0 mt-0.5" />
            <div>
              <div className="text-[#fde68a] text-[11px]">
                {t.suggestedNextValue}
              </div>
              <div className="font-extrabold text-white text-sm mt-0.5">
                {suggestedLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Compact Extra Breakdown */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:text-sm">
          <div className="flex items-center justify-between py-1 border-b border-white/6">
            <span className="text-[#94a3b8]">{t.longestStreak}</span>
            <span className="font-mono-num font-bold text-[#e5c976]">
              {summary.longestStreak}
            </span>
          </div>
          <div className="flex items-center justify-between py-1 border-b border-white/6">
            <span className="text-[#94a3b8]">{t.obstaclesAvoided}</span>
            <span className="font-mono-num font-bold text-white">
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
                className="flex items-center gap-2.5 text-xs sm:text-sm text-[#fcd34d]"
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
                className="flex items-center gap-2.5 text-xs sm:text-sm text-[#6ee7b7]"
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
                className="flex items-center gap-2.5 text-xs sm:text-sm text-[#7dd3fc]"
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

        {/* Actions */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="flex-1 py-3.5 px-4 rounded-xl bg-[#0d6e52] hover:bg-[#108664] text-white font-bold text-base flex items-center justify-center gap-2 border border-[#34d399]/55 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.newRun}</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="py-3.5 px-4 rounded-xl bg-white/8 hover:bg-white/14 text-[#f4f1ea] font-semibold text-sm flex items-center justify-center gap-2 border border-white/12 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{t.mainMenu}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
