import { memo } from 'react';
import { Award, Check, Lock, X } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/config';
import type { Language, SaveData } from '../game/types';
import type { Translations } from '../i18n/translations';

interface AchievementsModalProps {
  t: Translations;
  lang: Language;
  save: SaveData;
  onSelectTitle: (achievementId: string) => void;
  onClose: () => void;
}

export const AchievementsModal = memo(function AchievementsModal({
  t,
  lang,
  save,
  onSelectTitle,
  onClose,
}: AchievementsModalProps) {
  const unlockedSet = new Set(save.unlockedAchievements);

  const getMetricValue = (metric: (typeof ACHIEVEMENTS)[number]['metric']) => {
    switch (metric) {
      case 'total_honesty':
        return save.stats.totalHonesty;
      case 'total_trustworthiness':
        return save.stats.totalTrustworthiness;
      case 'best_distance':
        return save.stats.bestDistance;
      case 'total_positive':
        return save.stats.totalPositiveChoices;
      case 'clean_speech_run':
        return save.stats.cleanSpeechRuns;
      case 'total_kindness':
        return save.stats.totalKindness;
      case 'best_streak':
        return save.stats.bestStreak;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.achievements}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/72"
    >
      <div className="w-full max-w-2xl max-h-[86vh] overflow-y-auto athar-scroll rounded-2xl bg-[#0c161e] border border-[#d4af37]/40 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.8)] flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#f7f4ec]">
              {t.achievements}
            </h2>
            <p className="text-xs text-[#94a3b8] tabular-nums mt-0.5">
              {unlockedSet.size} / {ACHIEVEMENTS.length} {t.completed}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-lg bg-white/8 hover:bg-white/15 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = unlockedSet.has(ach.id);
            const current = Math.min(ach.target, getMetricValue(ach.metric));
            const isEquipped = save.selectedTitleId === ach.id;

            return (
              <div
                key={ach.id}
                className={`rounded-xl p-4 border flex flex-col justify-between gap-2.5 ${
                  unlocked
                    ? 'bg-[#0e2a23] border-[#34d399]/60'
                    : 'bg-white/[0.03] border-white/10'
                }`}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#f7f4ec] flex items-center gap-2">
                      {unlocked ? (
                        <Award className="w-4 h-4 text-[#fcd34d] shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#64748b] shrink-0" />
                      )}
                      <span>{lang === 'ar' ? ach.ar : ach.en}</span>
                    </h3>
                    <span className="font-mono-num text-xs text-[#e5c976]">
                      {current}/{ach.target}
                    </span>
                  </div>
                  <p className="text-xs text-[#cbd5e1]">
                    {lang === 'ar' ? ach.descAr : ach.descEn}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8 text-[11px]">
                  <span className="text-[#94a3b8]">
                    {lang === 'ar' ? ach.rewardAr : ach.rewardEn}
                  </span>
                  {unlocked && (
                    <button
                      type="button"
                      onClick={() => onSelectTitle(ach.id)}
                      className={`px-2.5 py-1 rounded-md font-bold flex items-center gap-1 cursor-pointer shrink-0 ${
                        isEquipped
                          ? 'bg-[#10b981]/25 text-[#6ee7b7]'
                          : 'bg-white/10 hover:bg-white/18 text-white'
                      }`}
                    >
                      {isEquipped && <Check className="w-3 h-3" />}
                      <span>{isEquipped ? t.selected : t.select}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
