import { useState } from 'react';
import { GraduationCap, X } from 'lucide-react';
import type { GameSettings } from '../game/types';
import type { Translations } from '../i18n/translations';

interface SettingsModalProps {
  t: Translations;
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onReplayTutorial?: () => void;
  onResetProgress: () => void;
  onClose: () => void;
  embedded?: boolean;
}

export function SettingsModal({
  t,
  settings,
  onUpdate,
  onReplayTutorial,
  onResetProgress,
  onClose,
  embedded = false,
}: SettingsModalProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const body = (
    <div className="flex flex-col gap-5">
      {/* Language Toggle (Arabic default, English secondary) */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-[#e6e2d8]">
          {t.languageLabel}
        </span>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-white/6 border border-white/10">
          <button
            type="button"
            onClick={() => onUpdate({ language: 'ar' })}
            className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
              settings.language === 'ar'
                ? 'bg-[#0d6e52] text-white'
                : 'text-[#cbd5e1] hover:text-white'
            }`}
          >
            العربية
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ language: 'en' })}
            className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
              settings.language === 'en'
                ? 'bg-[#0d6e52] text-white'
                : 'text-[#cbd5e1] hover:text-white'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Audio Volume Sliders */}
      <div className="flex flex-col gap-3.5 border-y border-white/10 py-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[#e6e2d8]">{t.masterVolume}</span>
            <span className="font-mono-num text-xs text-[#e5c976]">
              {Math.round(settings.masterVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.masterVolume}
            onChange={(e) =>
              onUpdate({ masterVolume: parseFloat(e.target.value) })
            }
            className="accent-[#10b981] cursor-pointer"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[#e6e2d8]">{t.sfxVolume}</span>
            <span className="font-mono-num text-xs text-[#e5c976]">
              {Math.round(settings.sfxVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.sfxVolume}
            onChange={(e) =>
              onUpdate({ sfxVolume: parseFloat(e.target.value) })
            }
            className="accent-[#10b981] cursor-pointer"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[#e6e2d8]">{t.musicVolume}</span>
            <span className="font-mono-num text-xs text-[#e5c976]">
              {Math.round(settings.musicVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.musicVolume}
            onChange={(e) =>
              onUpdate({ musicVolume: parseFloat(e.target.value) })
            }
            className="accent-[#10b981] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
          <span className="text-sm text-[#e6e2d8]">{t.muteAll}</span>
          <input
            type="checkbox"
            checked={settings.muted}
            onChange={(e) => onUpdate({ muted: e.target.checked })}
            className="w-5 h-5 accent-[#10b981] cursor-pointer"
          />
        </label>
      </div>

      {/* Accessibility & Comfort Options */}
      <div className="flex flex-col gap-3 border-b border-white/10 pb-4">
        <h3 className="text-xs font-extrabold text-[#e5c976] tracking-wide">
          {t.accessibilityTitle}
        </h3>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm text-[#e6e2d8]">{t.largeText}</span>
          <input
            type="checkbox"
            data-testid="toggle-large-text"
            checked={settings.largeText}
            onChange={(e) => onUpdate({ largeText: e.target.checked })}
            className="w-5 h-5 accent-[#10b981] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm text-[#e6e2d8]">{t.highContrast}</span>
          <input
            type="checkbox"
            data-testid="toggle-high-contrast"
            checked={settings.highContrast}
            onChange={(e) => onUpdate({ highContrast: e.target.checked })}
            className="w-5 h-5 accent-[#10b981] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm text-[#e6e2d8]">{t.reduceCameraShake}</span>
          <input
            type="checkbox"
            data-testid="toggle-reduce-shake"
            checked={settings.reduceCameraShake}
            onChange={(e) => onUpdate({ reduceCameraShake: e.target.checked })}
            className="w-5 h-5 accent-[#10b981] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm text-[#e6e2d8]">{t.slowTrainingSpeed}</span>
          <input
            type="checkbox"
            data-testid="toggle-slow-speed"
            checked={settings.slowTrainingSpeed}
            onChange={(e) => onUpdate({ slowTrainingSpeed: e.target.checked })}
            className="w-5 h-5 accent-[#10b981] cursor-pointer"
          />
        </label>
      </div>

      {/* Touch Controls & Graphics Quality */}
      <div className="flex flex-col gap-3.5">
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm text-[#e6e2d8]">{t.touchOverlayLabel}</span>
          <input
            type="checkbox"
            checked={settings.showTouchControls}
            onChange={(e) =>
              onUpdate({ showTouchControls: e.target.checked })
            }
            className="w-5 h-5 accent-[#10b981] cursor-pointer"
          />
        </label>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-[#e6e2d8]">{t.graphicsQuality}</span>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white/6 border border-white/10">
            {(
              [
                { id: 'auto', label: t.qualityAuto },
                { id: 'high', label: t.qualityHigh },
                { id: 'balanced', label: t.qualityBalanced },
              ] as const
            ).map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onUpdate({ graphicsQuality: q.id })}
                className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  settings.graphicsQuality === q.id
                    ? 'bg-[#0d6e52] text-white'
                    : 'text-[#cbd5e1] hover:text-white'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Replay Quick Training */}
      {onReplayTutorial && (
        <button
          type="button"
          onClick={onReplayTutorial}
          className="w-full py-2.5 px-4 rounded-xl bg-[#072b22] hover:bg-[#0d4a3a] border border-[#34d399]/45 text-[#a7f3d0] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <GraduationCap className="w-4 h-4 shrink-0" />
          <span>{t.replayTutorial}</span>
        </button>
      )}

      {/* Reset Progress */}
      <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
        {!confirmingReset ? (
          <button
            type="button"
            onClick={() => setConfirmingReset(true)}
            className="text-xs font-semibold text-[#f87171] hover:text-[#fca5a5] cursor-pointer"
          >
            {t.resetProgress}
          </button>
        ) : (
          <div className="flex items-center gap-2 w-full justify-end">
            <button
              type="button"
              onClick={() => setConfirmingReset(false)}
              className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmingReset(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#991b1b] hover:bg-[#b91c1c] text-xs font-bold text-white cursor-pointer"
            >
              {t.resetConfirm}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return body;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.settings}
      data-ui-interactive="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/74"
    >
      <div className="w-full max-w-md max-h-[88vh] overflow-y-auto athar-scroll rounded-2xl bg-[#0c161e] border border-[#d4af37]/40 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)] flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#f7f4ec]">
            {t.settings}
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
        {body}
      </div>
    </div>
  );
}
