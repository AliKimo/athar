import { memo } from 'react';
import { Settings, Shirt, Sparkles, X } from 'lucide-react';
import type {
  GameSettings,
  SaveData,
} from '../game/types';
import type { Translations } from '../i18n/translations';
import { SettingsModal } from './SettingsModal';

interface AppearanceHubModalProps {
  t: Translations;
  save: SaveData;
  onOpenCustomize: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onReplayTutorial: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const AppearanceHubModal = memo(function AppearanceHubModal({
  t,
  save,
  onOpenCustomize,
  onUpdateSettings,
  onReplayTutorial,
  onResetProgress,
  onClose,
}: AppearanceHubModalProps) {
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

        {/* Focused 2-action Bar: Character Customization + Settings */}
        <div className="grid grid-cols-2 gap-2 p-2.5 bg-[#060e18] border-b border-[#2dd4bf]/14 shrink-0">
          <button
            type="button"
            data-testid="tab-customize"
            onClick={onOpenCustomize}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold text-[#fbbf24] bg-[#102033]/70 hover:bg-[#162b44] border border-[#fbbf24]/30 transition-all cursor-pointer"
          >
            <Shirt className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.customize}</span>
          </button>

          <div
            data-testid="tab-settings"
            aria-current="page"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold bg-[#0f766e] text-[#f8fafc] shadow-sm border border-[#2dd4bf]/30"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.settings}</span>
          </div>
        </div>

        {/* Scrollable Body (Settings) */}
        <div className="flex-1 overflow-y-auto athar-scroll p-4 sm:p-5">
          <SettingsModal
            t={t}
            settings={save.settings}
            onUpdate={onUpdateSettings}
            onReplayTutorial={onReplayTutorial}
            onResetProgress={onResetProgress}
            onClose={onClose}
            embedded
          />
        </div>
      </div>
    </div>
  );
});
