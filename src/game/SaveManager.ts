import {
  CHARACTER_PRESETS,
  DAILY_CHALLENGES,
  DAILY_REWARD_SCHEDULE,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_SETTINGS,
  getCharacterPreset,
  SHOP_ITEMS,
} from './config';
import type {
  AccessoryStyle,
  CharacterCustomization,
  CharacterId,
  DailyChallengeState,
  EnvironmentId,
  GameSettings,
  SaveData,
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
    permanentMultiplier: 1.0,
    ownedShopItems: [],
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
    settings: { ...DEFAULT_SETTINGS },
    selectedTitleId: null,
  };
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
            ? Math.max(0, parsed.hoverboardCharges)
            : def.hoverboardCharges,
        permanentMultiplier:
          typeof parsed.permanentMultiplier === 'number'
            ? Math.max(computedPermMult, parsed.permanentMultiplier)
            : computedPermMult,
        ownedShopItems: Array.isArray(parsed.ownedShopItems)
          ? parsed.ownedShopItems
          : [],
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
        customization:
          parsed.customization &&
          typeof (parsed.customization as Partial<CharacterCustomization>)
            .characterId === 'string'
            ? {
                ...getCharacterPreset(
                  (parsed.customization as Partial<CharacterCustomization>)
                    .characterId
                ).customization,
                ...parsed.customization,
              }
            : {
                ...def.customization,
                hoverboardStyle:
                  parsed.customization?.hoverboardStyle ??
                  def.customization.hoverboardStyle,
              },
        characterAccessories: {
          ...def.characterAccessories,
          ...(parsed.characterAccessories ?? {}),
          ...(parsed.customization?.characterId && parsed.customization?.accessory
            ? {
                [parsed.customization.characterId]: parsed.customization.accessory,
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
    const savedAccessory: AccessoryStyle =
      data.characterAccessories?.[characterId] ?? preset.customization.accessory;
    const next: SaveData = {
      ...data,
      customization: {
        ...preset.customization,
        accessory: savedAccessory,
        hoverboardStyle: data.customization.hoverboardStyle,
      },
      characterAccessories: {
        ...(data.characterAccessories ?? {}),
        [characterId]: savedAccessory,
      },
    };
    SaveManager.save(next);
    return next;
  }

  static updateCustomization(
    data: SaveData,
    patch: Partial<CharacterCustomization>
  ): SaveData {
    const nextCustomization: CharacterCustomization = {
      ...data.customization,
      ...patch,
    };
    const nextCharAccessories: Partial<Record<CharacterId, AccessoryStyle>> = {
      ...(data.characterAccessories ?? {}),
    };
    if (patch.accessory !== undefined) {
      nextCharAccessories[nextCustomization.characterId] = patch.accessory;
    }
    const next: SaveData = {
      ...data,
      customization: nextCustomization,
      characterAccessories: nextCharAccessories,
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
