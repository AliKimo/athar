import { Check, ShoppingBag, Sparkles, X } from 'lucide-react';
import { SHOP_ITEMS } from '../game/config';
import type { Language, SaveData, ShopItemDef } from '../game/types';
import type { Translations } from '../i18n/translations';

interface ShopModalProps {
  t: Translations;
  lang: Language;
  save: SaveData;
  onBuyOrEquip: (item: ShopItemDef) => void;
  onClose: () => void;
  embedded?: boolean;
}

export function ShopModal({
  t,
  lang,
  save,
  onBuyOrEquip,
  onClose,
  embedded = false,
}: ShopModalProps) {
  const ownedSet = new Set(save.ownedShopItems);

  const outfits = SHOP_ITEMS.filter((i) => i.category === 'outfit');
  const colors = SHOP_ITEMS.filter((i) => i.category === 'color');
  const boards = SHOP_ITEMS.filter((i) => i.category === 'hoverboard');

  const isEquipped = (item: ShopItemDef): boolean => {
    if (item.category === 'hoverboard' && item.patch.hoverboardStyle) {
      return save.customization.hoverboardStyle === item.patch.hoverboardStyle;
    }
    if (item.patch.primaryColor) {
      const outfitMatch = item.patch.outfitStyle
        ? save.customization.outfitStyle === item.patch.outfitStyle
        : true;
      return save.customization.primaryColor === item.patch.primaryColor && outfitMatch;
    }
    return false;
  };

  const renderSection = (title: string, items: ShopItemDef[]) => {
    if (items.length === 0) return null;
    return (
      <div className="flex flex-col gap-2.5">
        <h3 className="text-sm font-extrabold text-[#e5c976]">{title}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {items.map((item) => {
            const owned = ownedSet.has(item.id);
            const equipped = owned && isEquipped(item);
            const affordable = save.valuesBalance >= item.priceValues;

            return (
              <div
                key={item.id}
                className="rounded-xl bg-white/5 border border-white/10 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="w-9 h-9 rounded-lg border border-white/25 shrink-0 mt-0.5"
                    style={{ backgroundColor: item.previewHex }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#f7f4ec]">
                      {lang === 'ar' ? item.ar : item.en}
                    </div>
                    <p className="text-[11px] text-[#94a3b8] leading-snug mt-0.5">
                      {lang === 'ar' ? item.descAr : item.descEn}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!owned && !affordable}
                  onClick={() => onBuyOrEquip(item)}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                    equipped
                      ? 'bg-[#064e3b] border-[#34d399]/60 text-[#6ee7b7] cursor-default'
                      : owned
                      ? 'bg-white/10 hover:bg-white/16 border-white/20 text-white cursor-pointer'
                      : affordable
                      ? 'bg-[#0d6e52] hover:bg-[#108664] border-[#34d399]/60 text-white cursor-pointer'
                      : 'bg-white/5 border-white/10 text-[#64748b] cursor-not-allowed'
                  }`}
                >
                  {equipped ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.equipped}</span>
                    </>
                  ) : owned ? (
                    <span>{t.equip}</span>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#fcd34d]" />
                      <span>
                        {affordable
                          ? `${t.unlockWithValues} · ${item.priceValues}`
                          : `${t.notEnoughValues} (${item.priceValues})`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const content = (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-[#a7f3d0] bg-[#072b22]/80 border border-[#34d399]/30 rounded-xl px-3.5 py-2.5 leading-relaxed">
        {t.cosmeticOnlyHint}
      </p>
      {renderSection(t.shopOutfits, outfits)}
      {renderSection(t.shopColors, colors)}
      {renderSection(t.shopHoverboards, boards)}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.cosmeticsShop}
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/74"
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto athar-scroll rounded-2xl bg-[#0c161e] border border-[#d4af37]/40 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.8)] flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#d4af37]" />
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#f7f4ec]">
                {t.cosmeticsShop}
              </h2>
              <div className="flex items-center gap-2 text-xs mt-0.5 text-[#6ee7b7] font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span className="font-mono-num">
                  {save.valuesBalance.toLocaleString()} {t.valuesBalance}
                </span>
              </div>
            </div>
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
        {content}
      </div>
    </div>
  );
}
