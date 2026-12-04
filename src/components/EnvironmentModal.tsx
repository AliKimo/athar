import { memo } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { ENVIRONMENTS } from '../game/config';
import type { EnvironmentId, Language, SaveData } from '../game/types';
import type { Translations } from '../i18n/translations';

interface EnvironmentModalProps {
  t: Translations;
  lang: Language;
  save: SaveData;
  onSelect: (envId: EnvironmentId) => void;
  onClose: () => void;
}

export const EnvironmentModal = memo(function EnvironmentModal({
  t,
  lang,
  save,
  onSelect,
  onClose,
}: EnvironmentModalProps) {
  const unlockedSet = new Set<EnvironmentId>(save.unlockedEnvironments);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.environments}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/72"
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto athar-scroll rounded-2xl bg-[#0c161e] border border-[#d4af37]/40 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.8)] flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#f7f4ec]">
              {t.environments}
            </h2>
            <p className="text-xs text-[#94a3b8] tabular-nums mt-0.5">
              {t.totalDistance}: {save.stats.totalDistance.toLocaleString()}
              {t.metersUnit}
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
          {ENVIRONMENTS.map((env) => {
            const isUnlocked = unlockedSet.has(env.id);
            const isSelected = save.selectedEnvironment === env.id;
            return (
              <div
                key={env.id}
                className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#0e2a23] border-[#34d399]/70'
                    : isUnlocked
                    ? 'bg-white/5 border-white/12'
                    : 'bg-white/[0.02] border-white/8 opacity-80'
                }`}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#f7f4ec]">
                      {lang === 'ar' ? env.ar : env.en}
                    </h3>
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/25"
                      style={{ backgroundColor: env.accentHex }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs text-[#cbd5e1] leading-relaxed">
                    {lang === 'ar' ? env.descAr : env.descEn}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                  <span className="text-[11px] text-[#94a3b8]">
                    {lang === 'ar' ? env.unlockLabelAr : env.unlockLabelEn}
                  </span>
                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onSelect(env.id)}
                      disabled={isSelected}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                        isSelected
                          ? 'bg-[#10b981]/20 text-[#6ee7b7] cursor-default'
                          : 'bg-[#0d6e52] hover:bg-[#108664] text-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                      <span>{isSelected ? t.selected : t.select}</span>
                    </button>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-semibold text-[#94a3b8]">
                      <Lock className="w-3.5 h-3.5" />
                      <span>{t.locked}</span>
                    </span>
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
