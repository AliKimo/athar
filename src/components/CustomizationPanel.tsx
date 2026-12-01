import { EyeOff, Glasses, HardHat, RotateCw, ShieldOff, SunMedium, X } from 'lucide-react';
import {
  CHARACTER_PORTRAIT_SHEET,
  CHARACTER_PRESETS,
  COSMETIC_COLORS,
} from '../game/config';
import type {
  AccessoryStyle,
  BackpackStyle,
  CharacterCustomization,
  CharacterId,
  CustomizePreviewAngle,
  Language,
  OutfitStyle,
} from '../game/types';
import type { Translations } from '../i18n/translations';

interface CustomizationPanelProps {
  t: Translations;
  lang: Language;
  customization: CharacterCustomization;
  previewAngle: CustomizePreviewAngle;
  onPreviewAngleChange: (angle: CustomizePreviewAngle) => void;
  onSelectCharacter: (characterId: CharacterId) => void;
  onChange: (patch: Partial<CharacterCustomization>) => void;
  onClose: () => void;
}

/**
 * Live 3D character customization dock.
 * Anchored at top/bottom so the central 3D character preview remains clearly visible from all angles.
 */
export function CustomizationPanel({
  t,
  lang,
  customization,
  previewAngle,
  onPreviewAngleChange,
  onSelectCharacter,
  onChange,
  onClose,
}: CustomizationPanelProps) {
  const outfits: { id: OutfitStyle; label: string }[] = [
    { id: 'short_sleeve_tee', label: t.outfitTee },
    { id: 'athletic_jacket', label: t.outfitJacket },
    { id: 'modest_hoodie', label: t.outfitHoodie },
    { id: 'runner_vest', label: t.outfitVest },
  ];

  const backpacks: { id: BackpackStyle; label: string }[] = [
    { id: 'none', label: t.backpackNone },
    { id: 'slim_pack', label: t.backpackSlim },
    { id: 'sport_bag', label: t.backpackSport },
  ];

  const eyeAccessories: {
    id: AccessoryStyle;
    label: string;
    icon: typeof EyeOff;
  }[] = [
    { id: 'headband', label: t.headgearHeadband, icon: EyeOff },
    { id: 'sunglasses', label: t.headgearSunglasses, icon: SunMedium },
    { id: 'medical_glasses', label: t.headgearMedicalGlasses, icon: Glasses },
    { id: 'low_cap', label: t.headgearLowCap, icon: HardHat },
    { id: 'none', label: t.headgearNone, icon: ShieldOff },
  ];

  const previewAngles: { id: CustomizePreviewAngle; label: string }[] = [
    { id: 'front', label: t.previewFront },
    { id: 'rear', label: t.previewRear },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.customize}
      data-testid="customization-panel"
      className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-3 sm:p-5"
    >
      {/* Top quiet header keeping the 3D character center clear */}
      <div className="flex items-center justify-between gap-2 pointer-events-auto max-w-4xl w-full mx-auto px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#0c161e]/92 border border-[#d4af37]/35">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-base sm:text-xl font-extrabold text-[#f7f4ec] truncate">
            {t.customize}
          </h2>
          <span className="text-xs text-[#94a3b8] hidden md:inline truncate">
            · {t.rearViewNotice}
          </span>
        </div>

        {/* Live 3D View Angle Toggle (Front / Rear only) */}
        <div className="flex items-center gap-1 bg-white/6 p-1 rounded-lg border border-white/10">
          <RotateCw className="w-3.5 h-3.5 text-[#94a3b8] mx-1 hidden sm:inline" aria-hidden="true" />
          {previewAngles.map((ang) => {
            const active = previewAngle === ang.id;
            return (
              <button
                key={ang.id}
                type="button"
                data-testid={`preview-angle-${ang.id}`}
                onClick={() => onPreviewAngleChange(ang.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0d6e52] text-white'
                    : 'text-[#cbd5e1] hover:bg-white/10'
                }`}
              >
                {ang.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-sm font-semibold text-white cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
          <span>{t.back}</span>
        </button>
      </div>

      {/* Bottom compact customization tray leaving upper ~58% clear for 3D preview */}
      <div className="pointer-events-auto max-w-4xl w-full mx-auto rounded-2xl bg-[#0c161e]/94 border border-white/15 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.75)] max-h-[46vh] overflow-y-auto athar-scroll flex flex-col gap-4">
        {/* Character Preset Switcher */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-[#e5c976]">
            {t.chooseCharacter}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {CHARACTER_PRESETS.map((char) => {
              const active = customization.characterId === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  data-testid={`select-character-${char.id}`}
                  onClick={() => onSelectCharacter(char.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-start transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0d6e52]/90 border-[#34d399] text-white'
                      : 'bg-white/6 border-white/12 text-[#cbd5e1] hover:bg-white/12'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-9 h-9 rounded-full shrink-0 border-2 bg-no-repeat"
                    style={{
                      borderColor: active ? '#fcd34d' : char.badgeHex,
                      backgroundImage: `url(${CHARACTER_PORTRAIT_SHEET})`,
                      backgroundSize: '380% auto',
                      backgroundPosition: char.portraitPosition,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold truncate">
                      {lang === 'ar' ? char.ar : char.en}
                    </div>
                    <div className="text-[10px] text-white/75 truncate hidden sm:block">
                      {lang === 'ar' ? char.descAr : char.descEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Eye-Hiding Head Accessories (4 Reference Designs + None) */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-[#e5c976]">
            {t.headgear}
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {eyeAccessories.map((item) => {
              const Icon = item.icon;
              const active = customization.accessory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`accessory-${item.id}`}
                  aria-pressed={active}
                  onClick={() => onChange({ accessory: item.id })}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0d6e52] border-[#34d399] text-white shadow-[0_0_16px_rgba(52,211,153,0.28)]'
                      : 'bg-white/6 border-white/12 text-[#cbd5e1] hover:bg-white/12'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1 border-t border-white/10">
          {/* Outfit Style */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#cbd5e1]">
              {t.outfitStyle}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {outfits.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChange({ outfitStyle: item.id })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    customization.outfitStyle === item.id
                      ? 'bg-[#0d6e52] border-[#34d399] text-white'
                      : 'bg-white/6 border-white/10 text-[#cbd5e1] hover:bg-white/12'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Backpack */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#cbd5e1]">
              {t.backpack}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {backpacks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChange({ backpack: item.id })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    customization.backpack === item.id
                      ? 'bg-[#0d6e52] border-[#34d399] text-white'
                      : 'bg-white/6 border-white/10 text-[#cbd5e1] hover:bg-white/12'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Color */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#cbd5e1]">
              {t.primaryColor}
            </span>
            <div className="flex flex-wrap gap-2">
              {COSMETIC_COLORS.primary.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`${t.primaryColor}: ${lang === 'ar' ? c.ar : c.en}`}
                  onClick={() => onChange({ primaryColor: c.hex })}
                  className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition-transform ${
                    customization.primaryColor === c.hex
                      ? 'border-[#d4af37] scale-110'
                      : 'border-white/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Accent Color */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#cbd5e1]">
              {t.accentColor}
            </span>
            <div className="flex flex-wrap gap-2">
              {COSMETIC_COLORS.accent.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`${t.accentColor}: ${lang === 'ar' ? c.ar : c.en}`}
                  onClick={() => onChange({ accentColor: c.hex })}
                  className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition-transform ${
                    customization.accentColor === c.hex
                      ? 'border-white scale-110'
                      : 'border-white/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Pants & Shoes */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#cbd5e1]">
              {t.pantsColor} / {t.shoeColor}
            </span>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex gap-1.5">
                {COSMETIC_COLORS.pants.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`${t.pantsColor}: ${lang === 'ar' ? c.ar : c.en}`}
                    onClick={() => onChange({ pantsColor: c.hex })}
                    className={`w-7 h-7 rounded-md border-2 cursor-pointer ${
                      customization.pantsColor === c.hex
                        ? 'border-[#d4af37]'
                        : 'border-white/20'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
              <span className="text-white/25">|</span>
              <div className="flex gap-1.5">
                {COSMETIC_COLORS.shoes.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`${t.shoeColor}: ${lang === 'ar' ? c.ar : c.en}`}
                    onClick={() => onChange({ shoeColor: c.hex })}
                    className={`w-7 h-7 rounded-md border-2 cursor-pointer ${
                      customization.shoeColor === c.hex
                        ? 'border-[#d4af37]'
                        : 'border-white/20'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
