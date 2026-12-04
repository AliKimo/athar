import { memo, useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Rocket,
  ShoppingBag,
  Sparkles,
  Ticket,
  X,
  Zap,
} from 'lucide-react';
import {
  POWERUP_DEFS,
  SKILL_UPGRADE_BONUS_PER_LEVEL_S,
  SKILL_UPGRADE_MAX_LEVEL,
  STORE_CONSUMABLES,
  UPGRADEABLE_SKILLS,
} from '../game/config';
import { getSkillUpgradeCost, getUpgradedPowerUpDuration } from '../game/rules';
import type {
  Language,
  SaveData,
  StoreConsumableDef,
  StoreConsumableId,
  UpgradeableSkillId,
} from '../game/types';
import type { Translations } from '../i18n/translations';
import { PowerUpIcon } from './PowerUpIcon';

type StoreTab = 'upgrades' | 'consumables';

interface ShopModalProps {
  t: Translations;
  lang: Language;
  save: SaveData;
  onUpgradeSkill: (skillId: UpgradeableSkillId) => boolean;
  onBuyConsumable: (consumableId: StoreConsumableId) => boolean;
  onClose: () => void;
}

export const ShopModal = memo(function ShopModal({
  t,
  lang,
  save,
  onUpgradeSkill,
  onBuyConsumable,
  onClose,
}: ShopModalProps) {
  const [activeTab, setActiveTab] = useState<StoreTab>('upgrades');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 1800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const showSuccess = (label: string) => {
    setNotice(label);
  };

  const handleUpgrade = (skillId: UpgradeableSkillId) => {
    if (onUpgradeSkill(skillId)) {
      const def = POWERUP_DEFS[skillId];
      showSuccess(`${t.upgradeBtn}: ${lang === 'ar' ? def.ar : def.en}`);
    }
  };

  const handleConsumable = (item: StoreConsumableDef) => {
    if (onBuyConsumable(item.id)) {
      showSuccess(`${t.buyBtn}: ${lang === 'ar' ? item.ar : item.en}`);
    }
  };

  const renderConsumableIcon = (item: StoreConsumableDef) => {
    if (item.kind === 'hoverboard') {
      return (
        <div className="w-11 h-11 rounded-xl bg-[#072b28] border border-[#2dd4bf]/45 flex items-center justify-center shrink-0">
          <PowerUpIcon type="hoverboard" size={22} />
        </div>
      );
    }
    if (item.kind === 'headstart') {
      return (
        <div className="w-11 h-11 rounded-xl bg-[#0c253a] border border-[#38bdf8]/45 flex items-center justify-center shrink-0">
          <Rocket className="w-5 h-5 text-[#38bdf8]" aria-hidden="true" />
        </div>
      );
    }
    return (
      <div className="w-11 h-11 rounded-xl bg-[#2a1f0a] border border-[#fbbf24]/45 flex items-center justify-center shrink-0">
        <Ticket className="w-5 h-5 text-[#fbbf24]" aria-hidden="true" />
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.storeTitle}
      data-ui-interactive="true"
      data-testid="store-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#040912]/80"
    >
      <div className="animate-modal-in w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl bg-[#08121e] border border-[#2dd4bf]/40 shadow-[0_26px_64px_rgba(0,0,0,0.88)] flex flex-col">
        {/* Sticky Header */}
        <div className="shrink-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-white/10 bg-[#07101b] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#0c2627] border border-[#fbbf24]/45 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-[#fbbf24]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-black text-[#f8fafc] leading-tight">
                {t.storeTitle}
              </h2>
              <p className="text-xs text-[#94a3b8] truncate mt-0.5">
                {t.storeBalanceHint}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              data-testid="store-values-balance"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0b2326] border border-[#2dd4bf]/40"
            >
              <Sparkles className="w-4 h-4 text-[#fbbf24] shrink-0" aria-hidden="true" />
              <span className="font-mono-num text-sm sm:text-base font-black text-[#f8fafc] tabular-nums">
                {save.valuesBalance.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              data-testid="store-close-btn"
              onClick={onClose}
              aria-label={t.close}
              className="w-11 h-11 rounded-xl bg-[#102033] hover:bg-[#19304a] active:scale-95 border border-white/14 flex items-center justify-center text-[#f8fafc] transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2-Tab Switcher */}
        <div className="shrink-0 px-4 sm:px-6 pt-3 pb-2 bg-[#08121e]">
          <div
            role="tablist"
            aria-label={t.storeTitle}
            className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#050c14] border border-white/10"
          >
            {(
              [
                { id: 'upgrades' as const, label: t.storeTabSkills, Icon: Zap },
                { id: 'consumables' as const, label: t.storeTabGear, Icon: Rocket },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`store-tab-${id}`}
                  onClick={() => setActiveTab(id)}
                  className={`min-h-[44px] px-2 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0e3431] border border-[#10b981]/75 text-[#f8fafc] shadow-[0_6px_16px_rgba(16,185,129,0.2)]'
                      : 'border border-transparent text-[#94a3b8] hover:text-[#e2e8f0] hover:bg-white/5'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#34d399]' : 'text-[#64748b]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {notice && (
            <div
              role="status"
              data-testid="store-purchase-notice"
              className="mt-2.5 px-3.5 py-2 rounded-xl bg-[#06382b] border border-[#34d399]/60 text-xs sm:text-sm font-bold text-[#a7f3d0] flex items-center gap-2"
            >
              <Check className="w-4 h-4 text-[#34d399] shrink-0" aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}
        </div>

        {/* Scrollable Tab Content */}
        <div className="flex-1 min-h-0 overflow-y-auto athar-scroll px-4 sm:px-6 pb-5 pt-2">
          {activeTab === 'upgrades' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {UPGRADEABLE_SKILLS.map((skillId) => {
                const def = POWERUP_DEFS[skillId];
                const level = save.skillUpgrades[skillId] ?? 0;
                const isMaxed = level >= SKILL_UPGRADE_MAX_LEVEL;
                const nextCost = getSkillUpgradeCost(level);
                const affordable =
                  nextCost !== null && save.valuesBalance >= nextCost;
                const currentDur = getUpgradedPowerUpDuration(
                  skillId,
                  save.skillUpgrades
                );
                const nextDur = isMaxed
                  ? currentDur
                  : currentDur + SKILL_UPGRADE_BONUS_PER_LEVEL_S;

                return (
                  <div
                    key={skillId}
                    data-testid={`store-skill-card-${skillId}`}
                    className="rounded-2xl bg-[#0d1a29] border border-white/12 p-4 flex flex-col justify-between gap-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: `${def.color}1e`,
                          borderColor: `${def.color}66`,
                        }}
                      >
                        <PowerUpIcon type={skillId} size={22} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm sm:text-base font-extrabold text-[#f8fafc] truncate">
                            {lang === 'ar' ? def.ar : def.en}
                          </h3>
                          <span className="font-mono-num text-xs font-extrabold text-[#fbbf24] shrink-0 tabular-nums">
                            {t.levelLabel} {level}/{SKILL_UPGRADE_MAX_LEVEL}
                          </span>
                        </div>
                        <p className="text-[11px] sm:text-xs text-[#94a3b8] leading-snug mt-0.5">
                          {lang === 'ar' ? def.descAr : def.descEn}
                        </p>
                      </div>
                    </div>

                    {/* 5-Segment Level Progress & Duration Readout */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                        <span className="font-mono-num text-[#cbd5e1]">
                          {currentDur.toFixed(1)}
                          {t.secondsShort}
                        </span>
                        {!isMaxed ? (
                          <span className="font-mono-num text-[#34d399]">
                            → {nextDur.toFixed(1)}
                            {t.secondsShort} (+{SKILL_UPGRADE_BONUS_PER_LEVEL_S}
                            {t.secondsShort})
                          </span>
                        ) : (
                          <span className="text-[#fbbf24] font-extrabold">
                            {t.maxLevelLabel}
                          </span>
                        )}
                      </div>

                      <div
                        aria-hidden="true"
                        className="grid grid-cols-5 gap-1.5"
                      >
                        {Array.from({ length: SKILL_UPGRADE_MAX_LEVEL }).map(
                          (_, idx) => {
                            const filled = idx < level;
                            return (
                              <span
                                key={idx}
                                className={`h-2 rounded-full transition-colors ${
                                  filled
                                    ? isMaxed
                                      ? 'bg-[#fbbf24]'
                                      : 'bg-[#10b981]'
                                    : 'bg-white/12'
                                }`}
                              />
                            );
                          }
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`store-upgrade-${skillId}`}
                      disabled={isMaxed || !affordable}
                      onClick={() => handleUpgrade(skillId)}
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 border transition-all ${
                        isMaxed
                          ? 'bg-[#082d26] border-[#10b981]/50 text-[#6ee7b7] cursor-default'
                          : affordable
                          ? 'bg-gradient-to-b from-[#10b981] to-[#059669] hover:from-[#14c98e] hover:to-[#0d825d] active:scale-[0.98] border-[#6ee7b7]/65 text-[#f8fafc] shadow-[0_8px_18px_rgba(16,185,129,0.24)] cursor-pointer'
                          : 'bg-[#101c2b] border-white/10 text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      {isMaxed ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>{t.maxLevelLabel}</span>
                        </>
                      ) : (
                        <>
                          <ArrowUpCircle className="w-4 h-4 shrink-0" />
                          <span>{t.upgradeBtn}</span>
                          <span className="inline-flex items-center gap-1 font-mono-num text-[#fde047] tabular-nums">
                            · {nextCost?.toLocaleString()}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'consumables' && (
            <div className="flex flex-col gap-3.5">
              {/* Clean 3-Column Current Inventory Strip */}
              <div className="grid grid-cols-3 rounded-2xl bg-[#0b1826] border border-[#2dd4bf]/28 py-3 text-center">
                <div className="flex flex-col items-center gap-0.5 px-2">
                  <span className="text-[11px] font-semibold text-[#94a3b8]">
                    {t.hoverboard}
                  </span>
                  <span
                    data-testid="store-stock-hoverboard"
                    className="font-mono-num text-lg font-black text-[#2dd4bf] tabular-nums"
                  >
                    {save.hoverboardCharges}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5 px-2 border-x border-white/10">
                  <span className="text-[11px] font-semibold text-[#94a3b8]">
                    {t.headstartBtn}
                  </span>
                  <span
                    data-testid="store-stock-headstart"
                    className="font-mono-num text-lg font-black text-[#38bdf8] tabular-nums"
                  >
                    {save.headstartCharges}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5 px-2">
                  <span className="text-[11px] font-semibold text-[#94a3b8]">
                    {t.ownedStockLabel} · {lang === 'ar' ? 'محاولة تانية' : 'Revives'}
                  </span>
                  <span
                    data-testid="store-stock-tickets"
                    className="font-mono-num text-lg font-black text-[#fbbf24] tabular-nums"
                  >
                    {save.reviveTickets}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {STORE_CONSUMABLES.map((item) => {
                  const affordable = save.valuesBalance >= item.priceValues;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#0d1a29] border border-white/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {renderConsumableIcon(item)}
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm sm:text-base font-extrabold text-[#f8fafc]">
                            {lang === 'ar' ? item.ar : item.en}
                          </h3>
                          <p className="text-xs text-[#94a3b8] leading-snug mt-1">
                            {lang === 'ar' ? item.descAr : item.descEn}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid={`store-buy-${item.id}`}
                        disabled={!affordable}
                        onClick={() => handleConsumable(item)}
                        className={`w-full sm:w-auto sm:min-w-[176px] shrink-0 min-h-[46px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 border transition-all ${
                          affordable
                            ? 'bg-gradient-to-b from-[#10b981] to-[#059669] hover:from-[#14c98e] hover:to-[#0d825d] active:scale-[0.98] border-[#6ee7b7]/65 text-[#f8fafc] shadow-[0_8px_18px_rgba(16,185,129,0.24)] cursor-pointer'
                            : 'bg-[#101c2b] border-white/10 text-[#64748b] cursor-not-allowed'
                        }`}
                      >
                        <Sparkles
                          className={`w-4 h-4 shrink-0 ${
                            affordable ? 'text-[#fde047]' : 'text-[#64748b]'
                          }`}
                        />
                        <span>
                          {affordable ? t.buyBtn : t.notEnoughValues}
                        </span>
                        <span className="font-mono-num tabular-nums">
                          · {item.priceValues.toLocaleString()}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
