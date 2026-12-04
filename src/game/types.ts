export type Language = 'ar' | 'en';

export type LaneIndex = -1 | 0 | 1; // -1 = Left, 0 = Center, 1 = Right

export type GameState =
  | 'loading'
  | 'title'
  | 'countdown'
  | 'playing'
  | 'paused'
  | 'recovering'
  | 'crashing'
  | 'second_chance'
  | 'gameover';

export type MenuModal =
  | 'none'
  | 'appearance' // Unified Hub: Appearance, Cosmetics Unlock (Values Balance), Worlds, Settings
  | 'missions'
  | 'achievements'
  | 'customize'
  | 'shop'
  | 'environments'
  | 'stats'
  | 'settings';

export type PlayerActionState =
  | 'idle'
  | 'running'
  | 'lane_changing'
  | 'jumping'
  | 'falling'
  | 'landing'
  | 'sliding'
  | 'flying'
  | 'hoverboard'
  | 'collision'
  | 'recovering'
  | 'gameover';

export type JumpVariant = 'J1' | 'J2' | 'J3' | 'J4' | 'J5' | 'J6' | 'J7' | 'J8' | 'J9';

export type RollVariant = 'R1' | 'R2' | 'R3' | 'R4' | 'R5';

export type GridCellType =
  | 'empty'
  | 'coin'
  | 'low'
  | 'overhead'
  | 'fullBlock'
  | 'ramp'
  | 'pit';

export interface FairnessCounters {
  OVERLAP_RESOLVED: number;
  SPAWN_REJECTED: number;
  UNFAIR_PATTERN_REJECTED: number;
  CHUNK_RETRIES: number;
}

export interface FairnessSelfTestResult {
  rowsTested: number;
  unsolvableRows: number;
  vehicleOverlaps: number;
  frustumSpawns: number;
  minObservedGap: number;
  requiredMinGap: number;
  minObservedReactionTime: number;
  requiredMinReactionTime: number;
  overlapResolvedCounter: number;
  spawnRejectedCounter: number;
  unfairPatternRejectedCounter: number;
  chunkRetriesCounter: number;
  passed: boolean;
}

export interface DebugTelemetry {
  seed: number;
  counters: FairnessCounters;
  reactionTimeS: number;
  activeMovingVehicles: number;
  minVehicleGap: number | null;
  activeJumpVariant: JumpVariant | null;
  activeRollVariant: RollVariant | null;
  overlayEnabled: boolean;
  autoplayEnabled: boolean;
  autoplaySpeedMult: number;
  autoplayElapsedS: number;
  autoplayNearMisses: number;
}

export type ObstacleKind =
  | 'low_barrier'
  | 'construction_barrier'
  | 'wooden_crates'
  | 'stone_block'
  | 'parked_vehicle'
  | 'overhead_barrier'
  | 'low_tunnel'
  | 'road_gap'
  | 'moving_vehicle'
  | 'parked_bus'
  | 'moving_bus'
  | 'parked_truck'
  | 'moving_truck'
  | 'bus_with_ramp';

export type ObstacleAvoidance = 'jump' | 'slide' | 'dodge' | 'jump_or_dodge' | 'ramp';

export type CrashCauseKey =
  | 'barrier'
  | 'crate'
  | 'vehicle'
  | 'overhead'
  | 'gap'
  | 'stumble';

export interface ObstacleSpec {
  kind: ObstacleKind;
  avoidance: ObstacleAvoidance;
  width: number;
  height: number;
  length: number;
  minY: number; // Bottom collision height (for overhead barriers, > 1.05 so slide passes underneath)
  speed?: number; // Approaching speed for moving vehicles/buses/trucks
  roofY?: number; // Walkable top surface Y (for buses, trucks, bus_with_ramp)
  rampLength?: number; // Front inclined ramp length at +Z end of bus_with_ramp
  crashCause: CrashCauseKey;
}

export type MoralCategory =
  | 'honesty'
  | 'trustworthiness'
  | 'parents'
  | 'kindness'
  | 'charity'
  | 'patience'
  | 'humility'
  | 'sincerity'
  | 'tawakkul'
  | 'good_companion'
  | 'speech'
  | 'cooperation'
  | 'compassion'
  | 'forgiveness'
  | 'loyalty'
  | 'respect'
  | 'helping'
  | 'lying'
  | 'backbiting'
  | 'cheating'
  | 'injustice'
  | 'arrogance'
  | 'betrayal'
  | 'envy'
  | 'mockery'
  | 'wastefulness'
  | 'harm'
  | 'selfishness'
  | 'broken_promise';

export interface MoralValueDef {
  id: MoralCategory;
  ar: string;
  en: string;
  score: number; // Positive > 0; non-preferred gates reset streak without harsh deduction
  isPositive: boolean;
  isSpeechRelated?: boolean;
  isKindnessRelated?: boolean;
  isRare?: boolean;
  counterPositiveId?: MoralCategory;
  powerUp?: PowerUpType;
  powerLabelAr?: string;
  powerLabelEn?: string;
}

export type PowerUpType =
  | 'high_jump'
  | 'shield'
  | 'magnet'
  | 'flight'
  | 'hoverboard'
  | 'speed_boost'
  | 'score_multiplier'
  | 'second_chance'
  | 'focus_mode';

export interface PowerUpDef {
  type: PowerUpType;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
  duration: number; // seconds
  color: string;
  hex: number;
}

export interface ActivePowerUp {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export type EnvironmentId =
  | 'modern_urban'
  | 'traditional_souq'
  | 'green_park'
  | 'school_campus'
  | 'night_city'
  | 'desert_road'
  | 'old_city'
  | 'future_city';

export interface EnvironmentDef {
  id: EnvironmentId;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
  unlockDistance: number;
  unlockLabelAr: string;
  unlockLabelEn: string;
  skyColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  accentHex: string;
}

export interface StageDef {
  index: number;
  ar: string;
  en: string;
  minDistance: number;
  baseSpeed: number;
  maxSpeed: number;
  obstacleInterval: number;
  moralChance: number;
  multiObstacleChance: number;
  movingObstacleChance: number;
}

export type CharacterId = 'mohammed' | 'omar' | 'ali';
export type HairStyle = 'short_combed' | 'curly_short' | 'cap_tucked';
export type OutfitStyle =
  | 'short_sleeve_tee'
  | 'athletic_jacket'
  | 'modest_hoodie'
  | 'runner_vest';
export type BackpackStyle = 'none' | 'slim_pack' | 'sport_bag';
export type AccessoryStyle =
  | 'none'
  | 'imma'
  | 'tagia'
  | 'sunglasses'
  | 'headband'
  | 'medical_glasses'
  | 'low_cap'
  | 'round_shades'
  | 'sport_cap'
  | 'hood_up';
export type CustomizePreviewAngle = 'front' | 'side' | 'rear';
export type HoverboardStyle =
  | 'emerald_glide'
  | 'golden_sand'
  | 'sapphire_aero'
  | 'crimson_spark'
  | 'pearl_dawn'
  | 'midnight_teal';

export type UpgradeableSkillId =
  | 'magnet'
  | 'shield'
  | 'flight'
  | 'high_jump'
  | 'score_multiplier'
  | 'hoverboard';

export type SkillUpgradeLevels = Record<UpgradeableSkillId, number>;

export type StoreConsumableId =
  | 'hoverboard_1'
  | 'headstart_1'
  | 'revive_ticket_1';

export interface StoreConsumableDef {
  id: StoreConsumableId;
  kind: 'hoverboard' | 'headstart' | 'revive_ticket';
  quantity: number;
  priceValues: number;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
  accentHex: string;
  badgeAr?: string;
  badgeEn?: string;
}

export interface HoverboardSkinDef {
  id: string;
  style: HoverboardStyle;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
  priceValues: number;
  deckHex: string;
  trimHex: string;
  glowHex: string;
}

export interface CharacterCustomization {
  characterId: CharacterId;
  skinColor: string;
  hairColor: string;
  hairStyle: HairStyle;
  shirtStripeColor: string | null;
  cuffColor: string;
  outfitStyle: OutfitStyle;
  primaryColor: string;
  accentColor: string;
  pantsColor: string;
  shoeColor: string;
  backpack: BackpackStyle;
  accessory: AccessoryStyle;
  accessoryColor: string;
  hoverboardStyle: HoverboardStyle;
}

export interface CharacterSuggestedValue {
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}

export interface CharacterPresetDef {
  id: CharacterId;
  ar: string;
  en: string;
  valueAr: string;
  valueEn: string;
  descAr: string;
  descEn: string;
  suggestedValues: CharacterSuggestedValue[];
  portraitPosition: string;
  badgeHex: string;
  customization: CharacterCustomization;
}

export interface ShopItemDef {
  id: string;
  category: 'outfit' | 'color' | 'hoverboard' | 'pack';
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
  priceValues: number; // Cost in unified «رصيد القيم» (strictly cosmetic, zero gameplay advantage)
  previewHex: string;
  patch: Partial<CharacterCustomization>;
}

export interface MoralQuizQuestion {
  id: string;
  relatedValueId: MoralCategory;
  questionAr: string;
  questionEn: string;
  optionsAr: [string, string, string];
  optionsEn: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanationAr: string;
  explanationEn: string;
}

export interface MissionDef {
  id: string;
  ar: string;
  en: string;
  metric:
    | 'positive_collected'
    | 'negative_avoided'
    | 'distance'
    | 'honesty_collected'
    | 'trustworthiness_collected'
    | 'charity_collected'
    | 'no_collision_distance'
    | 'streak_reached'
    | 'values_earned'
    | 'quiz_correct';
  target: number;
  rewardValues: number; // Reward paid directly into unified «رصيد القيم»
}

export interface DailyChallengeDef {
  id: string;
  ar: string;
  en: string;
  metric:
    | 'values_earned'
    | 'trustworthiness_collected'
    | 'no_collision_distance'
    | 'quiz_correct'
    | 'positive_collected';
  target: number;
  rewardValues: number;
}

export interface DailyChallengeState {
  dateKey: string; // YYYY-MM-DD
  progress: Record<string, number>;
  claimedIds: string[];
}

export interface AchievementDef {
  id: string;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
  metric:
    | 'total_honesty'
    | 'total_trustworthiness'
    | 'best_distance'
    | 'total_positive'
    | 'clean_speech_run'
    | 'total_kindness'
    | 'best_streak';
  target: number;
  rewardAr: string;
  rewardEn: string;
  unlockTitleAr: string;
  unlockTitleEn: string;
}

export interface GameSettings {
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  muted: boolean;
  language: Language;
  showTouchControls: boolean;
  graphicsQuality: 'auto' | 'high' | 'balanced';
  // Accessibility options
  largeText: boolean;
  highContrast: boolean;
  reduceCameraShake: boolean;
  slowTrainingSpeed: boolean;
}

export interface PlayerStats {
  bestDistance: number;
  bestValuesRun: number; // Best «رصيد القيم» earned in a single run
  bestMultiplier: number;
  bestStreak: number;
  totalRuns: number;
  totalDistance: number;
  totalPositiveChoices: number;
  totalNegativeChoices: number;
  totalObstaclesAvoided: number;
  totalHonesty: number;
  totalTrustworthiness: number;
  totalKindness: number;
  totalCharity: number;
  cleanSpeechRuns: number;
  totalQuizzesCorrect: number;
}

export interface SaveData {
  version: number;
  valuesBalance: number; // Unified single currency & score bank: «رصيد القيم»
  hoverboardCharges: number;
  headstartCharges: number;
  reviveTickets: number;
  skillUpgrades: SkillUpgradeLevels;
  permanentMultiplier: number;
  ownedShopItems: string[];
  lastDailyClaimDate: string | null; // YYYY-MM-DD
  dailyStreak: number;
  dailyChallenges: DailyChallengeState;
  tutorialCompleted: boolean;
  stats: PlayerStats;
  unlockedEnvironments: EnvironmentId[];
  selectedEnvironment: EnvironmentId;
  unlockedAchievements: string[];
  completedMissions: string[];
  missionProgress: Record<string, number>;
  customization: CharacterCustomization;
  characterAccessories?: Partial<Record<CharacterId, AccessoryStyle>>;
  characterAccessoryColors?: Partial<Record<CharacterId, string>>;
  settings: GameSettings;
  selectedTitleId: string | null;
}

export interface MoralFeedbackEvent {
  id: number;
  ar: string;
  en: string;
  delta: number;
  isPositive: boolean;
  streakBonus?: number;
  powerAr?: string;
  powerEn?: string;
  timestamp: number;
}

export interface StreakCelebrationEvent {
  id: number;
  milestone: 3 | 5 | 10 | 20;
  timestamp: number;
}

export interface VehicleWarning {
  lane: LaneIndex;
  distance: number;
}

export type TutorialStep = 'lane' | 'jump' | 'slide' | 'gate' | 'done';

export interface RunSummary {
  distance: number;
  valuesEarned: number; // Unified «رصيد القيم» earned in this run
  bestMultiplier: number;
  permanentMultiplier: number;
  positiveCollected: number;
  negativeCollected: number;
  obstaclesAvoided: number;
  collisions: number;
  longestStreak: number;
  bestValuesRun: number;
  isNewBest: boolean;
  crashCause: CrashCauseKey | null;
  stageReached: StageDef;
  newlyCompletedAchievements: AchievementDef[];
  newlyCompletedMissions: MissionDef[];
  newlyUnlockedEnvironments: EnvironmentDef[];
  cleanSpeechRun: boolean;
  topMoralValueAr: string | null;
  topMoralValueEn: string | null;
  suggestedValueAr: string;
  suggestedValueEn: string;
}

export interface FloatingNearMissPopup {
  id: number;
  amount: number;
  screenX: number; // 0..1 normalized viewport X over player
  screenY: number; // 0..1 normalized viewport Y over player
  timestamp: number;
}

export interface HUDState {
  gameState: GameState;
  countdownValue: number;
  valuesScore: number; // Unified single run counter: «رصيد القيم»
  distance: number;
  multiplier: number;
  permanentMultiplier: number;
  streak: number;
  speed: number;
  speedRatio: number; // 0..1 progress across speed curve
  speedLinesIntensity: number; // 0..1 anime peripheral speed lines intensity
  stage: StageDef;
  currentZone: EnvironmentDef;
  activePowerUps: ActivePowerUp[];
  activeMissions: {
    def: MissionDef;
    current: number;
  }[];
  activeMission: {
    def: MissionDef;
    current: number;
  } | null;
  recentFeedback: MoralFeedbackEvent | null;
  nearMissPopups?: FloatingNearMissPopup[];
  streakCelebration: StreakCelebrationEvent | null;
  vehicleWarnings: VehicleWarning[];
  stumbleActive: boolean;
  chaserActive: boolean;
  chaserStage?: number; // 0 = hidden/intro, 1 = chasing close after stumble, 2 = overtaken
  chaserOutrunAlpha?: number; // 1 = full presence -> 0 = gradually outrun & faded away
  chaserPositivesRemaining: number;
  hoverboardReady: boolean;
  hoverboardActive: boolean;
  hoverboardCharges: number;
  headstartReady: boolean;
  headstartCharges: number;
  headstartTimeLeft: number;
  reviveTickets: number;
  // Revive system (1st = Values Quiz, 2nd = 25 Values Balance, plus Store Revive Tickets)
  revivesUsed: number;
  secondChanceTimeLeft: number;
  crashCause: CrashCauseKey | null;
  recentRunValues: MoralCategory[];
  // Interactive skippable tutorial
  tutorialActive: boolean;
  tutorialStep: TutorialStep;
  playerLane: LaneIndex;
  playerAction: PlayerActionState;
  hasShield: boolean;
  hasSecondChance: boolean;
  /** Increments on each coin pickup so the HUD counter can trigger a crisp micro-pulse. */
  coinPulseId?: number;
  /** Brief toast shown whenever the run multiplier steps up (e.g., "×2.0"). */
  multiplierToast?: {
    id: number;
    value: number;
    timestamp: number;
  } | null;
  /** Shown once on a player's first run to explain how the Values Multiplier grows. */
  showMultiplierIntroHint?: boolean;
  /** One-time short label («المطارد») shown on the dark chaser's first appearance. */
  showChaserLabel?: boolean;
  /** Subtle cosmetic style indicator shown briefly on acrobatic jump flips/spins. */
  styleFlipToast?: {
    id: number;
    isBackflip: boolean;
    labelAr?: string;
    bonusValues?: number;
    variant?: JumpVariant;
    timestamp: number;
  } | null;
  /** Optional debug QA telemetry (only rendered when user toggles hidden debug panel via 1.5s Pause long-press). */
  debugTelemetry?: DebugTelemetry;
}
