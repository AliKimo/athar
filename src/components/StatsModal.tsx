import { memo } from 'react';
import { X } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/config';
import type { Language, SaveData } from '../game/types';
import type { Translations } from '../i18n/translations';

interface StatsModalProps {
  t: Translations;
  lang: Language;
  save: SaveData;
  onClose: () => void;
}

export const StatsModal = memo(function StatsModal({ t, lang, save, onClose }: StatsModalProps) {
  const { stats } = save;
  const totalChoices = stats.totalPositiveChoices + stats.totalNegativeChoices;
  const positivePct =
    totalChoices > 0
      ? Math.round((stats.totalPositiveChoices / totalChoices) * 100)
      : 0;

  const unlockedTitles = ACHIEVEMENTS.filter((a) =>
    save.unlockedAchievements.includes(a.id)
  );

  const rows: { label: string; value: string; accent?: string }[] = [
    {
      label: t.valuesBalance,
      value: save.valuesBalance.toLocaleString(),
      accent: 'text-[#6ee7b7]',
    },
    {
      label: t.bestValuesRun,
      value: stats.bestValuesRun.toLocaleString(),
      accent: 'text-[#fcd34d]',
    },
    {
      label: t.bestMultiplierLabel,
      value: `×${stats.bestMultiplier.toFixed(1)}`,
      accent: 'text-[#e5c976]',
    },
    {
      label: t.bestDistance,
      value: `${stats.bestDistance.toLocaleString()}${t.metersUnit}`,
    },
    { label: t.bestStreak, value: String(stats.bestStreak) },
    { label: t.totalRuns, value: stats.totalRuns.toLocaleString() },
    {
      label: t.totalDistance,
      value: `${stats.totalDistance.toLocaleString()}${t.metersUnit}`,
    },
    {
      label: t.positiveChoices,
      value: stats.totalPositiveChoices.toLocaleString(),
      accent: 'text-[#34d399]',
    },
    {
      label: t.obstaclesAvoided,
      value: stats.totalObstaclesAvoided.toLocaleString(),
    },
    {
      label: t.positiveRatio,
      value: `${positivePct}%`,
      accent: 'text-[#6ee7b7]',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.stats}
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/72"
    >
      <div className="w-full max-w-lg max-h-[86vh] overflow-y-auto athar-scroll rounded-2xl bg-[#0c161e] border border-[#d4af37]/40 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.8)] flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#f7f4ec]">
            {t.stats}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-lg bg-white/8 hover:bg-white/15 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between py-2 border-b border-white/8 text-sm"
            >
              <span className="text-[#94a3b8]">{row.label}</span>
              <span
                className={`font-mono-num font-bold ${
                  row.accent ?? 'text-white'
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
          <h3 className="text-sm font-bold text-[#e5c976]">
            {t.unlockedTitles}
          </h3>
          {unlockedTitles.length === 0 ? (
            <p className="text-xs text-[#94a3b8]">{t.noTitlesYet}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6ee7b7] font-semibold">
              {unlockedTitles.map((item, idx) => (
                <span key={item.id}>
                  {idx > 0 && (
                    <span className="text-white/30 mx-1.5" aria-hidden="true">
                      ·
                    </span>
                  )}
                  {lang === 'ar' ? item.unlockTitleAr : item.unlockTitleEn}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
