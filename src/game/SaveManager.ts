import {
  CHARACTER_PRESETS,
  DAILY_CHALLENGES,
  DAILY_REWARD_SCHEDULE,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_SETTINGS,
  DEFAULT_SKILL_UPGRADES,
  getCharacterPreset,
  HOVERBOARD_SKINS,
  SHOP_ITEMS,
  SKILL_UPGRADE_MAX_LEVEL,
  STORE_CONSUMABLES,
  UPGRADEABLE_SKILLS,
} from './config';
import { getSkillUpgradeCost } from './rules';
import type {
  AccessoryStyle,
  CharacterCustomization,
  CharacterId,
  DailyChallengeState,
  EnvironmentId,
  GameSettings,
  SaveData,
  SkillUpgradeLevels,
  StoreConsumableId,
  UpgradeableSkillId,
} from './types';

const STORAGE_KEY = 'athar_runner_save_v3';
const LEGACY_KEYS = ['athar_runner_save_v2', 'athar_runner_save_v1'];

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDailyChallengeState(dateKey = getTodayDateKey()): DailyChallengeState {
  return {
    dateKey,
    progress: {},
    claimedIds: [],
  };
}

export function createDefaultSave(): SaveData {
  return {
    version: 3,
    valuesBalance: 50, // Unified single currency & bank: «رصيد القيم»
    hoverboardCharges: 2,
    headstartCharges: 0,
    reviveTickets: 0,
    skillUpgrades: { ...DEFAULT_SKILL_UPGRADES },
    permanentMultiplier: 1.0,
    ownedShopItems: ['board_sapphire_aero'],
    lastDailyClaimDate: null,
    dailyStreak: 0,
    dailyChallenges: createDailyChallengeState(),
    tutorialCompleted: false,
    stats: {
      bestDistance: 0,
      bestValuesRun: 0,
      bestMultiplier: 1.0,
      bestStreak: 0,
      totalRuns: 0,
      totalDistance: 0,
      totalPositiveChoices: 0,
      totalNegativeChoices: 0,
      totalObstaclesAvoided: 0,
      totalHonesty: 0,
      totalTrustworthiness: 0,
      totalKindness: 0,
      totalCharity: 0,
      cleanSpeechRuns: 0,
      totalQuizzesCorrect: 0,
    },
    unlockedEnvironments: ['modern_urban', 'traditional_souq'],
    selectedEnvironment: 'modern_urban',
    unlockedAchievements: [],
    completedMissions: [],
    missionProgress: {},
    customization: { ...DEFAULT_CUSTOMIZATION },
    characterAccessories: {
      mohammed: CHARACTER_PRESETS[0].customization.accessory,
      omar: CHARACTER_PRESETS[1].customization.accessory,
      ali: CHARACTER_PRESETS[2].customization.accessory,
    },
    characterAccessoryColors: {
      mohammed: CHARACTER_PRESETS[0].customization.accessoryColor,
      omar: CHARACTER_PRESETS[1].customization.accessoryColor,
      ali: CHARACTER_PRESETS[2].customization.accessoryColor,
    },
    settings: { ...DEFAULT_SETTINGS },
    selectedTitleId: null,
  };
}

const VALID_ACTIVE_ACCESSORIES: ReadonlySet<string> = new Set([
  'imma',
  'tagia',
  'headband',
  'sunglasses',
  'medical_glasses',
  'low_cap',
  'round_shades',
  'sport_cap',
  'hood_up',
  'none',
]);

function sanitizeAccessory(
  raw: unknown,
  fallback: AccessoryStyle
): AccessoryStyle {
  if (typeof raw !== 'string') return fallback;
  // Migrate removed Ski Goggles and Sport Visor gracefully
  if (raw === 'ski_goggles' || raw === 'sport_visor') return fallback;
  return VALID_ACTIVE_ACCESSORIES.has(raw) ? (raw as AccessoryStyle) : fallback;
}

export class SaveManager {
  static getTodayDateKey = getTodayDateKey;

  static load(): SaveData {
    try {
      const raw =
        window.localStorage.getItem(STORAGE_KEY) ??
        LEGACY_KEYS.map((k) => window.localStorage.getItem(k)).find(Boolean) ??
        null;
      if (!raw) return createDefaultSave();

      const parsed = JSON.parse(raw) as Partial<SaveData> &
        Record<string, unknown> & {
          stats?: Partial<SaveData['stats']> & {
            bestMoralScore?: number;
            bestCombinedScore?: number;
          };
        };
      const def = createDefaultSave();
      const today = getTodayDateKey();

      const completedMissions = Array.isArray(parsed.completedMissions)
        ? parsed.completedMissions
        : [];
      const computedPermMult = Math.max(
        1.0,
        Math.round((1.0 + completedMissions.length * 0.2) * 10) / 10
      );

      // Cleanly normalize environment IDs (convert legacy illuminated_tunnel -> school_campus)
      const normalizeEnv = (env: string): EnvironmentId =>
        env === 'illuminated_tunnel'
          ? 'school_campus'
          : (env as EnvironmentId);

      const unlockedEnvs = Array.isArray(parsed.unlockedEnvironments)
        ? Array.from(
            new Set<EnvironmentId>([
              'modern_urban',
              'traditional_souq',
              ...parsed.unlockedEnvironments.map((e) => normalizeEnv(String(e))),
            ])
          )
        : def.unlockedEnvironments;

      const selectedEnvironment = parsed.selectedEnvironment
        ? normalizeEnv(String(parsed.selectedEnvironment))
        : def.selectedEnvironment;

      // Reset daily challenges automatically when a new day starts
      const dailyChallenges: DailyChallengeState =
        parsed.dailyChallenges && parsed.dailyChallenges.dateKey === today
          ? {
              dateKey: today,
              progress: { ...(parsed.dailyChallenges.progress ?? {}) },
              claimedIds: Array.isArray(parsed.dailyChallenges.claimedIds)
                ? parsed.dailyChallenges.claimedIds
                : [],
            }
          : createDailyChallengeState(today);

      const migratedBalance =
        typeof parsed.valuesBalance === 'number'
          ? Math.max(0, Math.round(parsed.valuesBalance))
          : def.valuesBalance;

      const migratedBestValues =
        typeof parsed.stats?.bestValuesRun === 'number'
          ? parsed.stats.bestValuesRun
          : Math.max(0, parsed.stats?.bestMoralScore ?? 0);

      return {
        version: 3,
        valuesBalance: migratedBalance,
        hoverboardCharges:
          typeof parsed.hoverboardCharges === 'number'
            ? Math.max(0, Math.floor(parsed.hoverboardCharges))
            : def.hoverboardCharges,
        headstartCharges:
          typeof parsed.headstartCharges === 'number'
            ? Math.max(0, Math.floor(parsed.headstartCharges))
            : def.headstartCharges,
        reviveTickets:
          typeof parsed.reviveTickets === 'number'
            ? Math.max(0, Math.floor(parsed.reviveTickets))
            : def.reviveTickets,
        skillUpgrades: (() => {
          const out: SkillUpgradeLevels = { ...DEFAULT_SKILL_UPGRADES };
          const rawUp = parsed.skillUpgrades as Partial<Record<string, unknown>> | undefined;
          if (rawUp && typeof rawUp === 'object') {
            for (const skill of UPGRADEABLE_SKILLS) {
              const v = rawUp[skill];
              if (typeof v === 'number' && Number.isFinite(v)) {
                out[skill] = Math.max(0, Math.min(SKILL_UPGRADE_MAX_LEVEL, Math.floor(v)));
              }
            }
          }
          return out;
        })(),
        permanentMultiplier:
          typeof parsed.permanentMultiplier === 'number'
            ? Math.max(computedPermMult, parsed.permanentMultiplier)
            : computedPermMult,
        ownedShopItems: Array.from(
          new Set([
            'board_sapphire_aero',
            ...(Array.isArray(parsed.ownedShopItems) ? parsed.ownedShopItems : []),
          ])
        ),
        lastDailyClaimDate: parsed.lastDailyClaimDate ?? null,
        dailyStreak:
          typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
        dailyChallenges,
        tutorialCompleted: Boolean(parsed.tutorialCompleted),
        stats: {
          ...def.stats,
          ...(parsed.stats ?? {}),
          bestValuesRun: migratedBestValues,
        },
        unlockedEnvironments: unlockedEnvs,
        selectedEnvironment,
        unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
          ? parsed.unlockedAchievements
          : [],
        completedMissions,
        missionProgress: parsed.missionProgress ?? {},
        customization: (() => {
          const parsedCust = parsed.customization as Partial<CharacterCustomization> | undefined;
          const charId =
            parsedCust && typeof parsedCust.characterId === 'string'
              ? parsedCust.characterId
              : def.customization.characterId;
          const preset = getCharacterPreset(charId);
          const merged: CharacterCustomization =
            parsedCust && typeof parsedCust.characterId === 'string'
              ? {
                  ...preset.customization,
                  ...parsedCust,
                }
              : {
                  ...def.customization,
                  hoverboardStyle:
                    parsedCust?.hoverboardStyle ?? def.customization.hoverboardStyle,
                };
          merged.accessory = sanitizeAccessory(
            merged.accessory,
            preset.customization.accessory
          );
          if (!merged.accessory || merged.accessory === 'none') {
            merged.accessory = preset.customization.accessory;
          }
          if (!merged.accessoryColor || typeof merged.accessoryColor !== 'string') {
            merged.accessoryColor = preset.customization.accessoryColor;
          }
          merged.backpack = 'none';
          merged.hoverboardStyle = 'sapphire_aero';
          return merged;
        })(),
        characterAccessories: (() => {
          const out: Partial<Record<CharacterId, AccessoryStyle>> = {
            ...def.characterAccessories,
          };
          const rawMap = parsed.characterAccessories ?? {};
          for (const preset of CHARACTER_PRESETS) {
            if (rawMap[preset.id] !== undefined) {
              out[preset.id] = sanitizeAccessory(
                rawMap[preset.id],
                preset.customization.accessory
              );
            }
          }
          if (
            parsed.customization?.characterId &&
            parsed.customization?.accessory &&
            parsed.customization.accessory !== 'none'
          ) {
            const cId = parsed.customization.characterId as CharacterId;
            out[cId] = sanitizeAccessory(
              parsed.customization.accessory,
              getCharacterPreset(cId).customization.accessory
            );
          }
          return out;
        })(),
        characterAccessoryColors: {
          ...def.characterAccessoryColors,
          ...(parsed.characterAccessoryColors ?? {}),
          ...(parsed.customization?.characterId &&
          typeof parsed.customization?.accessoryColor === 'string'
            ? {
                [parsed.customization.characterId]:
                  parsed.customization.accessoryColor,
              }
            : {}),
        },
        settings: {
          ...def.settings,
          ...(parsed.settings ?? {}),
        },
        selectedTitleId: parsed.selectedTitleId ?? null,
      };
    } catch {
      return createDefaultSave();
    }
  }

  static save(data: SaveData): void {
    try {
      // Ensure zero legacy gem keys persist
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      for (const oldKey of LEGACY_KEYS) {
        window.localStorage.removeItem(oldKey);
      }
    } catch {
      // Ignore quota / privacy mode storage errors cleanly
    }
  }

  static canClaimDailyReward(data: SaveData): boolean {
    return data.lastDailyClaimDate !== getTodayDateKey();
  }

  static claimDailyReward(data: SaveData): {
    next: SaveData;
    claimed: boolean;
    valuesAwarded: number;
    dayIndex: number;
  } {
    const today = getTodayDateKey();
    if (data.lastDailyClaimDate === today) {
      return {
        next: data,
        claimed: false,
        valuesAwarded: 0,
        dayIndex: Math.max(1, data.dailyStreak),
      };
    }

    const nextStreak = (data.dailyStreak % DAILY_REWARD_SCHEDULE.length) + 1;
    const reward =
      DAILY_REWARD_SCHEDULE[nextStreak - 1] ?? DAILY_REWARD_SCHEDULE[0];

    const next: SaveData = {
      ...data,
      valuesBalance: data.valuesBalance + reward.values,
      lastDailyClaimDate: today,
      dailyStreak: nextStreak,
    };
    SaveManager.save(next);
    return {
      next,
      claimed: true,
      valuesAwarded: reward.values,
      dayIndex: nextStreak,
    };
  }

  static claimDailyChallenge(
    data: SaveData,
    challengeId: string
  ): { next: SaveData; claimed: boolean; rewardValues: number } {
    const today = getTodayDateKey();
    const def = DAILY_CHALLENGES.find((c) => c.id === challengeId);
    if (!def) return { next: data, claimed: false, rewardValues: 0 };

    const dc =
      data.dailyChallenges.dateKey === today
        ? data.dailyChallenges
        : createDailyChallengeState(today);

    if (dc.claimedIds.includes(challengeId)) {
      return { next: data, claimed: false, rewardValues: 0 };
    }
    const current = dc.progress[challengeId] ?? 0;
    if (current < def.target) {
      return { next: data, claimed: false, rewardValues: 0 };
    }

    const next: SaveData = {
      ...data,
      valuesBalance: data.valuesBalance + def.rewardValues,
      dailyChallenges: {
        ...dc,
        claimedIds: [...dc.claimedIds, challengeId],
      },
    };
    SaveManager.save(next);
    return { next, claimed: true, rewardValues: def.rewardValues };
  }

  static purchaseShopItem(
    data: SaveData,
    itemId: string
  ): { next: SaveData; success: boolean } {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return { next: data, success: false };

    if (data.ownedShopItems.includes(itemId)) {
      // Already owned -> equip cosmetic appearance patch
      const next: SaveData = {
        ...data,
        customization: { ...data.customization, ...item.patch },
      };
      SaveManager.save(next);
      return { next, success: true };
    }

    if (data.valuesBalance < item.priceValues) {
      return { next: data, success: false };
    }

    const next: SaveData = {
      ...data,
      valuesBalance: data.valuesBalance - item.priceValues,
      ownedShopItems: Array.from(new Set([...data.ownedShopItems, itemId])),
      customization: { ...data.customization, ...item.patch },
    };
    SaveManager.save(next);
    return { next, success: true };
  }

  static spendValuesBalance(
    data: SaveData,
    amount: number
  ): { next: SaveData; ok: boolean } {
    if (data.valuesBalance < amount) return { next: data, ok: false };
    const next: SaveData = {
      ...data,
      valuesBalance: data.valuesBalance - amount,
    };
    SaveManager.save(next);
    return { next, ok: true };
  }

  static upgradeSkill(
    data: SaveData,
    skillId: UpgradeableSkillId
  ): { next: SaveData; success: boolean; newLevel: number } {
    const current = Math.max(0, Math.floor(data.skillUpgrades?.[skillId] ?? 0));
    const cost = getSkillUpgradeCost(current);
    if (cost === null || data.valuesBalance < cost) {
      return { next: data, success: false, newLevel: current };
    }
    const newLevel = Math.min(SKILL_UPGRADE_MAX_LEVEL, current + 1);
    const next: SaveData = {
      ...data,
      valuesBalance: data.valuesBalance - cost,
      skillUpgrades: {
        ...DEFAULT_SKILL_UPGRADES,
        ...(data.skillUpgrades ?? {}),
        [skillId]: newLevel,
      },
    };
    SaveManager.save(next);
    return { next, success: true, newLevel };
  }

  static buyStoreConsumable(
    data: SaveData,
    consumableId: StoreConsumableId
  ): { next: SaveData; success: boolean } {
    const def = STORE_CONSUMABLES.find((c) => c.id === consumableId);
    if (!def || data.valuesBalance < def.priceValues) {
      return { next: data, success: false };
    }
    const next: SaveData = {
      ...data,
      valuesBalance: data.valuesBalance - def.priceValues,
      hoverboardCharges:
        def.kind === 'hoverboard'
          ? data.hoverboardCharges + def.quantity
          : data.hoverboardCharges,
      headstartCharges:
        def.kind === 'headstart'
          ? data.headstartCharges + def.quantity
          : data.headstartCharges,
      reviveTickets:
        def.kind === 'revive_ticket'
          ? data.reviveTickets + def.quantity
          : data.reviveTickets,
    };
    SaveManager.save(next);
    return { next, success: true };
  }

  static buyOrEquipHoverboardSkin(
    data: SaveData,
    skinId: string
  ): { next: SaveData; success: boolean; purchased: boolean } {
    const skin = HOVERBOARD_SKINS.find((s) => s.id === skinId);
    if (!skin) return { next: data, success: false, purchased: false };

    const isOwned =
      skin.priceValues === 0 || data.ownedShopItems.includes(skin.id);
    if (isOwned) {
      const next: SaveData = {
        ...data,
        ownedShopItems: Array.from(new Set([...data.ownedShopItems, skin.id])),
        customization: {
          ...data.customization,
          hoverboardStyle: skin.style,
        },
      };
      SaveManager.save(next);
      return { next, success: true, purchased: false };
    }

    if (data.valuesBalance < skin.priceValues) {
      return { next: data, success: false, purchased: false };
    }

    const next: SaveData = {
      ...data,
      valuesBalance: data.valuesBalance - skin.priceValues,
      ownedShopItems: Array.from(new Set([...data.ownedShopItems, skin.id])),
      customization: {
        ...data.customization,
        hoverboardStyle: skin.style,
      },
    };
    SaveManager.save(next);
    return { next, success: true, purchased: true };
  }

  static consumeHeadstart(data: SaveData): { next: SaveData; ok: boolean } {
    if (data.headstartCharges <= 0) return { next: data, ok: false };
    const next: SaveData = {
      ...data,
      headstartCharges: Math.max(0, data.headstartCharges - 1),
    };
    SaveManager.save(next);
    return { next, ok: true };
  }

  static consumeReviveTicket(data: SaveData): { next: SaveData; ok: boolean } {
    if (data.reviveTickets <= 0) return { next: data, ok: false };
    const next: SaveData = {
      ...data,
      reviveTickets: Math.max(0, data.reviveTickets - 1),
    };
    SaveManager.save(next);
    return { next, ok: true };
  }

  static markTutorialCompleted(data: SaveData): SaveData {
    if (data.tutorialCompleted) return data;
    const next: SaveData = { ...data, tutorialCompleted: true };
    SaveManager.save(next);
    return next;
  }

  static updateSettings(data: SaveData, patch: Partial<GameSettings>): SaveData {
    const next: SaveData = {
      ...data,
      settings: { ...data.settings, ...patch },
    };
    SaveManager.save(next);
    return next;
  }

  static selectCharacter(data: SaveData, characterId: CharacterId): SaveData {
    const preset = getCharacterPreset(characterId);
    const savedAccessory: AccessoryStyle = sanitizeAccessory(
      data.characterAccessories?.[characterId],
      preset.customization.accessory
    );
    const savedAccessoryColor: string =
      data.characterAccessoryColors?.[characterId] ??
      preset.customization.accessoryColor;
    const next: SaveData = {
      ...data,
      customization: {
        ...preset.customization,
        accessory: savedAccessory,
        accessoryColor: savedAccessoryColor,
        hoverboardStyle: 'sapphire_aero',
      },
      characterAccessories: {
        ...(data.characterAccessories ?? {}),
        [characterId]: savedAccessory,
      },
      characterAccessoryColors: {
        ...(data.characterAccessoryColors ?? {}),
        [characterId]: savedAccessoryColor,
      },
    };
    SaveManager.save(next);
    return next;
  }

  static updateCustomization(
    data: SaveData,
    patch: Partial<CharacterCustomization>
  ): SaveData {
    const targetCharId = patch.characterId ?? data.customization.characterId;
    const preset = getCharacterPreset(targetCharId);
    const sanitizedPatch: Partial<CharacterCustomization> = { ...patch };
    if (sanitizedPatch.accessory !== undefined) {
      sanitizedPatch.accessory = sanitizeAccessory(
        sanitizedPatch.accessory,
        preset.customization.accessory
      );
    }
    const nextCustomization: CharacterCustomization = {
      ...data.customization,
      ...sanitizedPatch,
      hoverboardStyle: 'sapphire_aero',
    };
    const nextCharAccessories: Partial<Record<CharacterId, AccessoryStyle>> = {
      ...(data.characterAccessories ?? {}),
    };
    if (sanitizedPatch.accessory !== undefined) {
      nextCharAccessories[nextCustomization.characterId] =
        sanitizedPatch.accessory;
    }
    const nextCharAccessoryColors: Partial<Record<CharacterId, string>> = {
      ...(data.characterAccessoryColors ?? {}),
    };
    if (sanitizedPatch.accessoryColor !== undefined) {
      nextCharAccessoryColors[nextCustomization.characterId] =
        sanitizedPatch.accessoryColor;
    }
    const next: SaveData = {
      ...data,
      customization: nextCustomization,
      characterAccessories: nextCharAccessories,
      characterAccessoryColors: nextCharAccessoryColors,
    };
    SaveManager.save(next);
    return next;
  }

  static resetCharacterCustomization(data: SaveData): SaveData {
    const preset = getCharacterPreset(data.customization.characterId);
    const nextCustomization: CharacterCustomization = {
      ...preset.customization,
      backpack: 'none',
      hoverboardStyle: 'sapphire_aero',
    };
    const next: SaveData = {
      ...data,
      customization: nextCustomization,
      characterAccessories: {
        ...(data.characterAccessories ?? {}),
        [preset.id]: preset.customization.accessory,
      },
      characterAccessoryColors: {
        ...(data.characterAccessoryColors ?? {}),
        [preset.id]: preset.customization.accessoryColor,
      },
    };
    SaveManager.save(next);
    return next;
  }

  static reset(): SaveData {
    const fresh = createDefaultSave();
    SaveManager.save(fresh);
    return fresh;
  }
}
