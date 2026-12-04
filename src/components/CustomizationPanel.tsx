import { memo, useState } from 'react';
import { Check, RotateCcw, RotateCw, X } from 'lucide-react';
import {
  CHARACTER_PORTRAIT_SHEET,
  CHARACTER_PRESETS,
  COSMETIC_COLORS,
  getCharacterPreset,
} from '../game/config';
import type {
  AccessoryStyle,
  CharacterCustomization,
  CharacterId,
  CustomizePreviewAngle,
  Language,
  OutfitStyle,
} from '../game/types';
import type { Translations } from '../i18n/translations';

type CustomizeTab = 'character' | 'outfit' | 'accessory' | 'colors';

interface CustomizationPanelProps {
  t: Translations;
  lang: Language;
  customization: CharacterCustomization;
  previewAngle: CustomizePreviewAngle;
  onPreviewAngleChange: (angle: CustomizePreviewAngle) => void;
  onSelectCharacter: (characterId: CharacterId) => void;
  onChange: (patch: Partial<CharacterCustomization>) => void;
  onResetCharacter: () => void;
  onClose: () => void;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

/**
 * Live 3D character customization bottom sheet.
 * Leaves the upper viewport clear so the full 3D character stands visible from head to shoes.
 */
export const CustomizationPanel = memo(function CustomizationPanel({
  t,
  lang,
  customization,
  previewAngle,
  onPreviewAngleChange,
  onSelectCharacter,
  onChange,
  onResetCharacter,
  onClose,
}: CustomizationPanelProps) {
  const [activeTab, setActiveTab] = useState<CustomizeTab>('character');

  const activePreset = getCharacterPreset(customization.characterId);

  const tabs: { id: CustomizeTab; label: string }[] = [
    { id: 'character', label: t.tabCharacter },
    { id: 'outfit', label: t.tabOutfit },
    { id: 'accessory', label: t.tabAccessory },
    { id: 'colors', label: t.tabColors },
  ];

  const outfits: { id: OutfitStyle; label: string }[] = [
    { id: 'short_sleeve_tee', label: t.outfitTee },
    { id: 'runner_vest', label: t.outfitVest },
    { id: 'athletic_jacket', label: t.outfitJacket },
    { id: 'modest_hoodie', label: t.outfitHoodie },
  ];

  // Unified single-choice Accessories list (Sudanese Imma & Tagia + Headband, Glasses & Cap)
  const accessories: { id: AccessoryStyle; label: string }[] = [
    { id: 'imma', label: t.headgearImma },
    { id: 'tagia', label: t.headgearTagia },
    { id: 'headband', label: t.headgearHeadband },
    { id: 'sunglasses', label: t.headgearSunglasses },
    { id: 'medical_glasses', label: t.headgearMedicalGlasses },
    { id: 'low_cap', label: t.headgearLowCap },
    { id: 'round_shades', label: t.headgearRoundShades },
  ];

  const handleSelectAccessory = (accId: AccessoryStyle) => {
    const curHex = (customization.accessoryColor || '').toLowerCase();
    // Keep "عصابة سوداء" sleek black on first pick from default white, and Imma/Tagia crisp white on first pick from default black; preserve any other chosen color!
    if (accId === 'headband' && curHex === '#f8fafc') {
      onChange({ accessory: accId, accessoryColor: '#181a1f' });
      return;
    }
    if ((accId === 'imma' || accId === 'tagia') && curHex === '#181a1f') {
      onChange({ accessory: accId, accessoryColor: '#f8fafc' });
      return;
    }
    onChange({ accessory: accId });
  };

  const colorRows: {
    key: 'primaryColor' | 'pantsColor' | 'shoeColor' | 'accessoryColor';
    label: string;
    currentHex: string;
    swatches: typeof COSMETIC_COLORS.primary;
  }[] = [
    {
      key: 'primaryColor',
      label: t.shirtLabel,
      currentHex: customization.primaryColor,
      swatches: COSMETIC_COLORS.primary,
    },
    {
      key: 'pantsColor',
      label: t.pantsLabel,
      currentHex: customization.pantsColor,
      swatches: COSMETIC_COLORS.pants,
    },
    {
      key: 'shoeColor',
      label: t.shoeLabel,
      currentHex: customization.shoeColor,
      swatches: COSMETIC_COLORS.shoes,
    },
    {
      key: 'accessoryColor',
      label: t.accessoryColorLabel,
      currentHex: customization.accessoryColor || '#f8fafc',
      swatches: COSMETIC_COLORS.accessory,
    },
  ];

  const handleToggleView = () => {
    onPreviewAngleChange(previewAngle === 'front' ? 'rear' : 'front');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.customize}
      data-testid="customization-panel"
      className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between"
    >
      {/* Minimal non-occluding top bar keeping full-body 3D preview completely clear */}
      <div className="pointer-events-auto w-full max-w-xl mx-auto px-3.5 pt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid={`preview-angle-toggle-${previewAngle}`}
          onClick={handleToggleView}
          className="min-h-[40px] px-3.5 rounded-full bg-[#0b151a]/90 border border-white/12 text-[#e2e8f0] hover:bg-[#13222a] active:scale-[0.97] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all"
        >
          <RotateCw className="w-3.5 h-3.5 text-[#34d399]" aria-hidden="true" />
          <span>{previewAngle === 'front' ? t.previewRear : t.previewFront}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="w-10 h-10 rounded-full bg-[#0b151a]/90 border border-white/12 text-[#e2e8f0] hover:bg-[#13222a] active:scale-[0.97] flex items-center justify-center cursor-pointer transition-all"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom Sheet matching the 4 dark-slate + emerald reference screens */}
      <div className="pointer-events-auto w-full max-w-xl mx-auto rounded-t-[28px] bg-[#0d171c] border-t border-x border-white/10 shadow-[0_-18px_50px_rgba(0,0,0,0.82)] px-4 pt-3 pb-4 sm:px-5 sm:pb-5 flex flex-col gap-3.5 max-h-[47vh]">
        {/* Top sheet grab handle */}
        <div
          aria-hidden="true"
          className="w-11 h-1 rounded-full bg-white/18 mx-auto shrink-0"
        />

        {/* Segmented 4-Tab Bar */}
        <div
          role="tablist"
          aria-label={t.customize}
          className="grid grid-cols-4 gap-1 p-1.5 rounded-2xl bg-[#071014] border border-white/[0.06] shrink-0"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`customize-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[42px] px-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#112c27] border-[#25b580]/80 text-[#f8fafc]'
                    : 'bg-transparent border-transparent text-[#cbd5e1] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        <div className="flex-1 overflow-y-auto athar-scroll min-h-[168px] flex flex-col justify-center">
          {/* TAB 1: CHARACTER */}
          {activeTab === 'character' && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2.5">
                {CHARACTER_PRESETS.map((char) => {
                  const active = customization.characterId === char.id;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      data-testid={`select-character-${char.id}`}
                      aria-pressed={active}
                      onClick={() => onSelectCharacter(char.id)}
                      className={`relative flex flex-col items-center justify-center gap-1.5 px-2 py-3 rounded-2xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#122026] text-white'
                          : 'bg-[#101b21] border-white/10 text-[#cbd5e1] hover:border-white/22'
                      }`}
                      style={
                        active
                          ? { borderColor: char.badgeHex, borderWidth: '2px' }
                          : undefined
                      }
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 end-2 w-5 h-5 rounded-full bg-[#1fa876] text-[#051d14] flex items-center justify-center"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}

                      <span
                        aria-hidden="true"
                        className="w-13 h-13 sm:w-14 sm:h-14 rounded-full shrink-0 border-[2.5px] bg-no-repeat"
                        style={{
                          borderColor: char.badgeHex,
                          backgroundImage: `url(${CHARACTER_PORTRAIT_SHEET})`,
                          backgroundSize: '380% auto',
                          backgroundPosition: char.portraitPosition,
                        }}
                      />

                      <span className="text-sm sm:text-base font-extrabold leading-tight text-[#f8fafc] whitespace-nowrap">
                        {lang === 'ar' ? char.ar : char.en}
                      </span>
                      <span className="text-[11px] sm:text-xs font-semibold text-[#d4b054] whitespace-nowrap">
                        {lang === 'ar' ? char.valueAr : char.valueEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Suggested Values Panel for Selected Character */}
              <div className="rounded-2xl bg-[#0a1318] border border-white/[0.08] px-3.5 py-2.5 flex flex-col gap-2">
                <div className="text-xs font-bold text-[#94a3b8]">
                  <span>{t.suggestedValuesFor} </span>
                  <strong className="text-[#f8fafc]">
                    {lang === 'ar' ? activePreset.ar : activePreset.en}
                  </strong>
                </div>
                <div className="flex flex-col gap-1.5">
                  {activePreset.suggestedValues.map((val) => (
                    <div
                      key={val.titleEn}
                      className="flex items-center gap-2.5 text-xs"
                    >
                      <span className="px-2.5 py-0.5 rounded-full border border-[#d4af37]/55 bg-[#191d16] text-[#f0c75e] font-extrabold whitespace-nowrap shrink-0">
                        {lang === 'ar' ? val.titleAr : val.titleEn}
                      </span>
                      <span className="text-[#cbd5e1] truncate">
                        {lang === 'ar' ? val.descAr : val.descEn}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: OUTFIT (2x2 Grid — Backpack completely hidden) */}
          {activeTab === 'outfit' && (
            <div className="flex flex-col gap-2.5 py-1">
              <span className="text-xs font-bold text-[#94a3b8]">
                {t.outfitStyle}
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {outfits.map((item) => {
                  const active = customization.outfitStyle === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`outfit-${item.id}`}
                      aria-pressed={active}
                      onClick={() =>
                        onChange({ outfitStyle: item.id, backpack: 'none' })
                      }
                      className={`min-h-[50px] px-3 py-2.5 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#102d28] border-[#25b580] text-[#f8fafc]'
                          : 'bg-[#101c22] border-white/10 text-[#e2e8f0] hover:border-white/22'
                      }`}
                    >
                      {active && (
                        <Check
                          className="w-4 h-4 text-[#34d399] shrink-0 stroke-[2.75]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: UNIFIED ACCESSORIES (Imma, Tagia, Black Headband, Glasses & Cap) */}
          {activeTab === 'accessory' && (
            <div className="flex flex-col gap-2.5 py-1">
              <span className="text-xs font-bold text-[#94a3b8]">
                {t.headgear}
              </span>
              <div className="flex flex-wrap gap-2">
                {accessories.map((item) => {
                  const active = customization.accessory === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`accessory-${item.id}`}
                      aria-pressed={active}
                      onClick={() => handleSelectAccessory(item.id)}
                      className={`min-h-[44px] px-4 py-2 rounded-full border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#102d28] border-[#25b580] text-[#f8fafc]'
                          : 'bg-[#101c22] border-white/12 text-[#e2e8f0] hover:border-white/24'
                      }`}
                    >
                      {active && (
                        <Check
                          className="w-4 h-4 text-[#34d399] shrink-0 stroke-[2.75]"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: COLORS (Top, Pants, Shoes & Accessory Color) */}
          {activeTab === 'colors' && (
            <div className="flex flex-col gap-2.5 py-1">
              {colorRows.map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="text-xs sm:text-sm font-bold text-[#e2e8f0] whitespace-nowrap shrink-0 min-w-[66px]">
                    {row.label}
                  </span>
                  <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap justify-end">
                    {row.swatches.map((swatch) => {
                      const active =
                        row.currentHex.toLowerCase() ===
                        swatch.hex.toLowerCase();
                      const light = isLightHex(swatch.hex);
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          data-testid={`color-${row.key}-${swatch.id}`}
                          aria-label={`${row.label}: ${lang === 'ar' ? swatch.ar : swatch.en}`}
                          aria-pressed={active}
                          onClick={() =>
                            onChange({ [row.key]: swatch.hex })
                          }
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                            active
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0d171c] scale-105'
                              : 'border border-white/15 hover:scale-105'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {active && (
                            <Check
                              className={`w-4 h-4 stroke-[3] ${
                                light ? 'text-[#0d171c]' : 'text-white'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions: Primary Save CTA (auto-saved) + Reset Character Defaults */}
        <div className="flex items-center gap-2.5 pt-2.5 border-t border-white/[0.06] shrink-0">
          <button
            type="button"
            data-testid="customize-save-btn"
            onClick={onClose}
            className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#1da877] hover:bg-[#22bc85] active:scale-[0.98] text-[#041d14] font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 whitespace-nowrap transition-all cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.8]" aria-hidden="true" />
            <span>{t.saveAppearance}</span>
          </button>

          <button
            type="button"
            data-testid="customize-reset-btn"
            onClick={onResetCharacter}
            className="min-h-[48px] px-4 sm:px-5 rounded-2xl bg-[#101c22] hover:bg-[#172830] active:scale-[0.98] border border-white/14 text-[#e2e8f0] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{t.resetAppearance}</span>
          </button>
        </div>
      </div>
    </div>
  );
});
