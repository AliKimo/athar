import { useState } from 'react';
import {
  Check,
  Compass,
  Lock,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { ENVIRONMENTS } from '../game/config';
import type {
  EnvironmentId,
  GameSettings,
  Language,
  SaveData,
  ShopItemDef,
} from '../game/types';
import type { Translations } from '../i18n/translations';
import { SettingsModal } from './SettingsModal';
import { ShopModal } from './ShopModal';

type AppearanceTab = 'cosmetics' | 'worlds' | 'settings';

interface AppearanceHubModalProps {
  t: Translations;
  lang: Language;
  save: SaveData;
  onBuyOrEquip: (item: ShopItemDef) => void;
  onOpenCustomize: () => void;
  onSelectEnvironment: (envId: EnvironmentId) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onReplayTutorial: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function AppearanceHubModal({
  t,
  lang,
  save,
  onBuyOrEquip,
  onOpenCustomize,
  onSelectEnvironment,
  onUpdateSettings,
  onReplayTutorial,
  onResetProgress,
  onClose,
}: AppearanceHubModalProps) {
  const [tab, setTab] = useState<AppearanceTab>('cosmetics');
  const unlockedEnvSet = new Set<EnvironmentId>(save.unlockedEnvironments);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.appearanceAndSettings}
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#040912]/76"
    >
      <div className="animate-modal-in w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[#08121e] border border-[#fbbf24]/38 shadow-[0_26px_64px_rgba(0,0,0,0.86)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2dd4bf]/16 shrink-0">
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-[#f8fafc]">
              {t.appearanceAndSettings}
            </h2>
            <div className="flex items-center gap-2 text-xs text-[#5eead4] mt-0.5 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-[#fde047]" />
              <span>{t.valuesBalance}:</span>
              <strong className="font-mono-num text-[#f8fafc]">
                {save.valuesBalance.toLocaleString()}
              </strong>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-xl bg-[#102033] hover:bg-[#172c45] active:scale-95 flex items-center justify-center text-[#f8fafc] border border-white/12 cursor-pointer transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean 4-action Tab Bar (Cosmetics, Live 3D Customize, Worlds, Settings) */}
        <div className="grid grid-cols-4 gap-1.5 p-2 bg-[#060e18] border-b border-[#2dd4bf]/14 shrink-0">
          <button
            type="button"
            data-testid="tab-cosmetics"
            onClick={() => setTab('cosmetics')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              tab === 'cosmetics'
                ? 'bg-[#0f766e] text-[#f8fafc] shadow-sm'
                : 'text-[#cbd5e1] hover:bg-white/8'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span className="truncate">{t.cosmeticsShop}</span>
          </button>

          <button
            type="button"
            data-testid="tab-customize"
            onClick={onOpenCustomize}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold text-[#fbbf24] hover:bg-white/8 transition-all cursor-pointer"
          >
            <Shirt className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span className="truncate">{t.customize}</span>
          </button>

          <button
            type="button"
            data-testid="tab-worlds"
            onClick={() => setTab('worlds')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              tab === 'worlds'
                ? 'bg-[#0f766e] text-[#f8fafc] shadow-sm'
                : 'text-[#cbd5e1] hover:bg-white/8'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span className="truncate">{t.environments}</span>
          </button>

          <button
            type="button"
            data-testid="tab-settings"
            onClick={() => setTab('settings')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              tab === 'settings'
                ? 'bg-[#0f766e] text-[#f8fafc] shadow-sm'
                : 'text-[#cbd5e1] hover:bg-white/8'
            }`}
          >
            <Settings className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span className="truncate">{t.settings}</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto athar-scroll p-4 sm:p-5">
          {tab === 'cosmetics' && (
            <ShopModal
              t={t}
              lang={lang}
              save={save}
              onBuyOrEquip={onBuyOrEquip}
              onClose={onClose}
              embedded
            />
          )}

          {tab === 'worlds' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ENVIRONMENTS.map((env) => {
                const isUnlocked = unlockedEnvSet.has(env.id);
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
                        <h3 className="text-sm sm:text-base font-bold text-[#f7f4ec]">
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
                        {lang === 'ar'
                          ? env.unlockLabelAr
                          : env.unlockLabelEn}
                      </span>
                      {isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectEnvironment(env.id)}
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
          )}

          {tab === 'settings' && (
            <SettingsModal
              t={t}
              settings={save.settings}
              onUpdate={onUpdateSettings}
              onReplayTutorial={onReplayTutorial}
              onResetProgress={onResetProgress}
              onClose={onClose}
              embedded
            />
          )}
        </div>
      </div>
    </div>
  );
}
