import type {
  AchievementDef,
  CharacterCustomization,
  CharacterId,
  CharacterPresetDef,
  DailyChallengeDef,
  EnvironmentDef,
  EnvironmentId,
  GameSettings,
  MissionDef,
  MoralQuizQuestion,
  MoralValueDef,
  ObstacleKind,
  ObstacleSpec,
  PowerUpDef,
  PowerUpType,
  ShopItemDef,
  StageDef,
} from './types';

/**
 * Consolidated Gameplay & Feel Tuning Constants for ATHAR (أثر).
 * All speeds, durations, cooldowns, spawn cadences, FOV, lean angles,
 * camera offsets, readability fades, and VFX budgets live here.
 */
export const GAME_TUNING = {
  speed: {
    /** Opening running speed in m/s (~16 m/s). */
    baseStartSpeed: 16.0,
    /** Top controllable running speed in m/s (~30 m/s). */
    maxSpeed: 30.0,
    /** Distance (m) over which speed ramps smoothly from 16 -> 30 m/s (~70s run). */
    rampDistanceM: 1580,
    /** Target ramp duration reference in seconds. */
    rampTargetSeconds: 70,
    /** Accessibility slower training pace multiplier. */
    trainingFactor: 0.78,
    /** Forward speed boost during «طيران الإخلاص» flight. */
    flightMultiplier: 1.24,
    /** Forward speed boost during speed_boost surge. */
    boostMultiplier: 1.25,
    /** Calmer pace multiplier during focus_mode. */
    focusMultiplier: 0.84,
    /** Temporary slowdown factor after a side graze stumble. */
    stumbleFactor: 0.72,
  },
  coins: {
    /** Minimum coins in a rhythmic lane line or jump arc. */
    minLineCount: 5,
    /** Maximum coins in a rhythmic lane line or jump arc. */
    maxLineCount: 8,
    /** Longitudinal spacing (m) between consecutive coins in a line. */
    spacingM: 2.5,
    /** Maximum target time gap (seconds) between coin lines during normal running. */
    maxGapSeconds: 2.6,
    /** Fixed value per coin without 2x power-up. */
    baseValue: 1,
    /** Fixed value per coin with «مضاعفة الصدقة ×2» active. */
    multiplierValue: 2,
  },
  powerUps: {
    /** Minimum elapsed run time (s) before the first power-up can spawn (15-20s window). */
    firstSpawnMinTimeS: 17.0,
    /** Minimum cooldown (s) after a power-up ends before spawning another (~25-30% uptime). */
    cooldownAfterExpiryS: 12.0,
    /** Minimum track spacing (m) between superpower pickups. */
    minSpacingM: 215,
    /** Maximum track spacing (m) between superpower pickups. */
    maxSpacingM: 280,
    /** Rebalanced shorter durations (seconds) keeping base running as the core experience. */
    durations: {
      hoverboard: 8.0,
      flight: 5.0,
      high_jump: 6.0,
      shield: 8.0,
      magnet: 7.0,
      score_multiplier: 8.0,
      focus_mode: 7.0,
      speed_boost: 5.0,
      second_chance: 18.0,
    },
  },
  obstacles: {
    /** Minimum reaction window (seconds) so two rows within speed * 1.6s never block all 3 lanes with non-jumpable vehicles. */
    minReactionTimeS: 1.6,
  },
  physics: {
    jumpVelocity: 14.4,
    /** Super-jump upward velocity while «قفزات التواضع» (high_jump) is active — noticeably higher & longer. */
    highJumpVelocity: 21.6,
    hoverboardJumpVelocity: 15.6,
    doubleJumpVelocity: 13.0,
    maxJumps: 1,
    /** Upward gravity during jump ascent (m/s^2). */
    gravityUp: 42.0,
    /** Stronger downward gravity on descent so jumps feel crisp and snappy, never floaty. */
    gravityDown: 58.0,
    /** Brief apex hang window (seconds) of reduced gravity near peak of jump. */
    apexHangTimeS: 0.065,
    /** Vertical velocity band (|vy| m/s) where smooth ascent-to-descent gravity transition & apex hang apply. */
    apexVyThreshold: 2.8,
    /** Smooth transition half-band (m/s) across vy = 0 blending ascent gravity into descent gravity without snaps. */
    apexTransitionBandVy: 3.8,
    /** Gravity multiplier applied smoothly at the exact apex (vy = 0) for natural hang feel (0..1). */
    apexGravityFactor: 0.42,
    /** Fixed physics sub-step (s) ensuring identical jump arcs & timing across 20/30/60/120 FPS. */
    fixedSubstepDt: 1 / 120,
    /** Cap on physics sub-steps per rendered frame to prevent spiral-of-death during tab stalls. */
    maxSubstepsPerFrame: 8,
    /** Super-jump upward gravity (m/s^2) for longer, loftier Jump-Shoes arc. */
    highJumpGravityUp: 31.0,
    /** Super-jump downward gravity (m/s^2) — snappy descent after high arc. */
    highJumpGravityDown: 45.0,
    /** Fast-fall gravity when swiping down mid-air. */
    fastFallGravity: 108.0,
    /** Immediate downward velocity applied on airborne Jump-Cancel / Fast-Drop. */
    fastDropForce: -48.0,
    /** Crisp forward roll / low-hitbox duration (seconds, 0.6-0.7s). */
    slideDuration: 0.62,
    /** Smooth exponential Lerp rate for rapid ground & mid-air lane switching. */
    laneSwitchLerpRate: 17.5,
    /** Slightly snappier exponential Lerp rate while riding «زلاجة بر الوالدين». */
    hoverboardLerpRate: 21.5,
    /** Smooth critically-damped spring constants for eased lane changes (~0.14s). */
    laneSwitchStiffness: 380,
    laneSwitchDamping: 39,
    hoverboardStiffness: 460,
    hoverboardDamping: 43,
    /** Coyote time grace window after leaving a ledge/roof (seconds). */
    coyoteTime: 0.08,
    /** Jump input buffer window before landing so early swipes trigger cleanly on touchdown (seconds). */
    inputBufferTime: 0.12,
    /** Brief visible protection window after reviving (seconds). */
    recoveryInvulnDuration: 2.0,
    /** Revive modal countdown timer (seconds). */
    secondChanceDurationS: 9.0,
    hitstopDuration: 0.075,
    /** Safe sky altitude during «طيران الإخلاص» flight. */
    flightAltitude: 6.5,
    /** Distance ahead (units) cleared of all obstacles when «حماية التوكل» shield absorbs a hit. */
    shieldClearRange: 25.0,
  },
  jumpShoes: {
    /** Extra longitudinal ahead margin (m) beyond predicted landing Z swept during a super jump. */
    sweepAheadMarginM: 4.5,
    /** Maximum sweep reach ahead (m) on a single super jump. */
    sweepMaxRangeM: 92.0,
    /** Sequential pop delay (s) between consecutive coins during lane sweep so they cascade cleanly. */
    sweepStaggerDelayS: 0.036,
    /** Curved arc flight duration (s) for each swept coin flying toward the player. */
    sweepFlyDurationS: 0.24,
    /** Peak arc elevation (m) for elevated coin arcs spawned while «قفزات التواضع» is active. */
    elevatedCoinArcHeight: 3.15,
    /** Longitudinal spacing (m) between elevated coin arcs spawned while «قفزات التواضع» is active. */
    elevatedCoinLineSpacingM: 18.0,
  },
  flips: {
    /** Zero random flips on open road — jumps stay realistic & normal unless clearing an obstacle. */
    randomChance: 0,
    /** Occasional chance (~10%) for a stylish backflip when clearing an obstacle. */
    backflipChance: 0.1,
    /** Minimum predicted airtime (s) required to perform a clean flip before landing. */
    minAirtimeS: 0.52,
    /** Fraction of predicted airtime over which the 360° rotation completes (guarantees upright landing). */
    finishFraction: 0.85,
    /** Center-of-mass pivot height (m) for body rotation so feet/head never clip ground. */
    centerOfMassY: 0.88,
    /** Upright landing preparation lead window (s) so 360° flips finish smoothly before touchdown. */
    landingPrepMarginS: 0.11,
    /** Max smooth rate multiplier if landing occurs earlier than predicted (e.g., bus roof or fast-drop). */
    maxCatchupSpeedScale: 2.35,
    /** Distance ahead (m) checked in player's lane to detect an obstacle-clearing jump. */
    obstacleClearLookaheadM: 11.5,
  },
  roll: {
    /** Ground-hugging center-of-mass pivot height (m) during realistic parkour diagonal shoulder roll. */
    comHeightY: 0.46,
    /** Zero cartoon bounce hop on roll exit — runner drives smoothly forward into sprint stride. */
    exitHopHeight: 0,
    /** Natural diagonal shoulder-roll tilt (radians) protecting the head during forward parkour roll. */
    diagonalShoulderTiltRad: 0.28,
    /** Subtle torso yaw angle (radians) leading with the rolling shoulder into ground contact. */
    diagonalShoulderYawRad: -0.22,
    /** Subtle camera roll tilt (radians) following the forward shoulder roll. */
    cameraTiltRad: 0.042,
    /** Stronger camera landing dip (m) when executing an airborne fast-fall dive roll. */
    diveRollLandDip: 0.26,
  },
  chaser: {
    /** Duration (s) for the one-time «المطارد» label on first appearance. */
    firstAppearanceLabelS: 2.6,
    /** Ground shadow pool base radius (m) gliding along the asphalt/rooftop surface. */
    groundPoolRadius: 1.24,
    /** Legacy scale cap kept for tuning compatibility. */
    maxScale: 0.64,
    /** Zero side-lane offset — the ground shadow follows directly behind the player in their lane. */
    sideLaneOffsetX: 0,
    /** Longitudinal pursuit offset behind the player's heels on the ground (m). */
    chaseZBehind: 2.15,
  },
  camera: {
    /** Camera height tuned with downward lookY so sky stays <= 30% of screen height (including park zone). */
    baseHeight: 4.55,
    flightHeight: 4.95,
    baseDistanceDesktop: 6.35,
    baseDistancePortrait: 7.55,
    /** Lowered look target pitching camera slightly down so horizon sits high and sky <= 30%. */
    lookY: 0.08,
    /** Additional gentle downward look offset in green_park so open park horizon keeps sky <= 30%. */
    parkLookYOffset: -0.58,
    lookZ: -14.0,
    fovDesktop: 57,
    fovPortrait: 67,
    /** Speed-scaled FOV increase (+3 to +6 degrees from start to top speed). */
    speedFovBoostMax: 5.5,
    /** Temporary FOV kick on power-up activation. */
    powerUpFovKick: 4.5,
    /** Lateral camera sway tracking player X at 40% via smooth Lerp. */
    laneSwayFactor: 0.4,
    /** Smooth vertical elevation factor when climbing ramps or running on vehicle rooftops. */
    roofFollowFactorY: 0.55,
    /** Subtle banking roll during lane changes (radians). */
    laneRollMaxRad: 0.045,
    /** Maximum camera dip on landing (meters). */
    landingDipMax: 0.24,
    /** Gentle, limited-intensity crash zoom framing. */
    crashZoomHeight: 2.65,
    crashZoomDistanceDesktop: 4.65,
    crashZoomDistancePortrait: 5.35,
  },
  animation: {
    /** Lane-change body roll lean range (~12-15 degrees in radians: 0.21..0.26 rad). */
    laneLeanMinRad: 0.21,
    laneLeanMaxRad: 0.26,
    /** Subtle yaw into lane-change direction (radians). */
    laneYawMaxRad: 0.18,
    /** Realistic subtle takeoff/landing scale factors (real weight comes from joint flexion, not rubber distortion). */
    jumpAnticipationS: 0.075,
    jumpAnticipationSquashX: 1.04,
    jumpAnticipationSquashY: 0.96,
    jumpStretchX: 0.96,
    jumpStretchY: 1.05,
    landSquashX: 1.06,
    landSquashY: 0.94,
    slideSquashX: 1.04,
    slideSquashY: 0.96,
    /** Total duration (s) of smooth cushioned landing absorption & spring-back into running stride. */
    landingAbsorbDurationS: 0.24,
    /** Normalized fraction of landing absorption spent compressing downward before smoothly rebounding. */
    landingAbsorbPeakFrac: 0.3,
    /** Peak pelvis dip (m) during cushioned landing absorption (scaled softly by landing velocity). */
    landingAbsorbDipM: 0.2,
    /** Exponential state blend rate entering jump from run (smooth, responsive takeoff). */
    jumpBlendInRate: 13.5,
    /** Exponential state blend rate returning from jump/landing into run stride (fluid transition). */
    landingBlendOutRate: 10.5,
    /** Minimum forward speed (m/s) above which subtle motion trails appear behind the runner. */
    motionTrailMinSpeed: 25.0,
    /** Speed ratio fallback threshold for high-speed motion trails. */
    highSpeedTrailMinRatio: 0.62,
  },
  readability: {
    /** Semi-transparent (~35% opacity) fade for large side vehicles overlapping center screen / player lane. */
    vehicleFadeOpacity: 0.35,
    /** Longitudinal window (Z in world space) where side vehicles fade for player/lane readability. */
    vehicleFadeStartZ: -20.0,
    vehicleFadeEndZ: 4.8,
    /** Lateral overlap half-width (m) around the center / player's lane triggering side-vehicle transparency. */
    vehicleFadeOverlapWidth: 3.55,
    /** Opacity for overhead bridges/arches as they pass near the camera. */
    bridgeFadeOpacity: 0.26,
    bridgeFadeStartZ: -16.0,
    bridgeFadeEndZ: 7.0,
    /** Throttle cooldown (s) so «مركبة قادمة!» appears at most once every 4 seconds. */
    vehicleWarningCooldownS: 4.0,
    /** On-screen display duration (s) for each triggered «مركبة قادمة!» banner. */
    vehicleWarningDurationS: 1.65,
    /** Maximum simultaneous floating «×2» tokens allowed near the player. */
    maxSimultaneousX2Tokens: 1,
    /** Smooth zone sky/fog/lighting blend duration (3-5 seconds). */
    zoneTransitionDurationS: 4.0,
  },
  vfx: {
    desktopParticleCap: 150,
    mobileParticleCap: 72,
    /** Minimum speedRatio before peripheral edge speed lines fade in (zero sky lines at normal speed). */
    speedLinesMinSpeedRatio: 0.55,
  },
} as const;

export const LANE_WIDTH = 3.0;
export const LANE_POSITIONS: Record<-1 | 0 | 1, number> = {
  [-1]: -LANE_WIDTH,
  [0]: 0,
  [1]: LANE_WIDTH,
};

export const BASE_START_SPEED = GAME_TUNING.speed.baseStartSpeed;
export const MAX_SPEED_MULTIPLIER =
  GAME_TUNING.speed.maxSpeed / GAME_TUNING.speed.baseStartSpeed;
export const SPEED_GROWTH_PER_100M = 0.055;
export const POST_FLIGHT_OBSTACLE_DELAY_S = 0.75; // Exact 0.75s obstacle delay after actual flight touchdown
export const NEAR_MISS_BONUS_VALUES = 3; // Reward for skilled close dodge
export const TRAINING_SPEED_FACTOR = GAME_TUNING.speed.trainingFactor;
export const ZONE_TRANSITION_INTERVAL_M = 500;
export const SECOND_CHANCE_VALUES_COST = 25; // Unified «رصيد القيم» cost for 2nd revive
export const SECOND_CHANCE_DURATION_S = GAME_TUNING.physics.secondChanceDurationS;
export const MAX_REVIVES_PER_RUN = 2; // 1st = Values Question, 2nd = 25 Values Balance
export const STUMBLE_WINDOW_S = 5.0;
export const CRASH_SEQUENCE_DURATION_S = 1.15;
export const SHADOW_LOSS_SEQUENCE_DURATION_S = 2.75;
export const GHAFLA_OUTRUN_DURATION_S = 8.0;
export const SHIELD_CLEAR_RANGE = GAME_TUNING.physics.shieldClearRange;

export const PLAYER_PHYSICS = {
  jumpVelocity: GAME_TUNING.physics.jumpVelocity,
  highJumpVelocity: GAME_TUNING.physics.highJumpVelocity,
  hoverboardJumpVelocity: GAME_TUNING.physics.hoverboardJumpVelocity,
  doubleJumpVelocity: GAME_TUNING.physics.doubleJumpVelocity,
  maxJumps: GAME_TUNING.physics.maxJumps,
  gravity: GAME_TUNING.physics.gravityUp,
  gravityDown: GAME_TUNING.physics.gravityDown,
  apexHangTime: GAME_TUNING.physics.apexHangTimeS,
  apexVyThreshold: GAME_TUNING.physics.apexVyThreshold,
  apexGravityFactor: GAME_TUNING.physics.apexGravityFactor,
  highJumpGravity: GAME_TUNING.physics.highJumpGravityUp,
  highJumpGravityDown: GAME_TUNING.physics.highJumpGravityDown,
  fastFallGravity: GAME_TUNING.physics.fastFallGravity,
  fastDropForce: GAME_TUNING.physics.fastDropForce,
  slideDuration: GAME_TUNING.physics.slideDuration,
  laneSwitchSpeed: 20.0,
  laneSwitchLerpRate: GAME_TUNING.physics.laneSwitchLerpRate,
  hoverboardLerpRate: GAME_TUNING.physics.hoverboardLerpRate,
  standingHeight: 1.62,
  /** Shrunk by 55% during roll/slide (1.62 * 0.45 = 0.729 -> 0.73). */
  slidingHeight: 0.73,
  playerHalfWidth: 0.34,
  playerHalfDepth: 0.32,
  coyoteTime: GAME_TUNING.physics.coyoteTime,
  inputBufferTime: GAME_TUNING.physics.inputBufferTime,
  recoveryInvulnDuration: GAME_TUNING.physics.recoveryInvulnDuration,
  hitstopDuration: GAME_TUNING.physics.hitstopDuration,
  flightAltitude: GAME_TUNING.physics.flightAltitude,
};

export const POSITIVE_MORAL_VALUES: MoralValueDef[] = [
  {
    id: 'humility',
    ar: 'التواضع',
    en: 'Humility',
    score: 12,
    isPositive: true,
    powerUp: 'high_jump',
    powerLabelAr: 'قفزات عالية',
    powerLabelEn: 'High Jump',
  },
  {
    id: 'sincerity',
    ar: 'الإخلاص',
    en: 'Sincerity',
    score: 15,
    isPositive: true,
    powerUp: 'flight',
    powerLabelAr: 'طيران',
    powerLabelEn: 'Sky Flight',
  },
  {
    id: 'tawakkul',
    ar: 'التوكل',
    en: 'Trust in God',
    score: 15,
    isPositive: true,
    powerUp: 'shield',
    powerLabelAr: 'حماية',
    powerLabelEn: 'Shield',
  },
  {
    id: 'charity',
    ar: 'الصدقة',
    en: 'Charity',
    score: 15,
    isPositive: true,
    isKindnessRelated: true,
    powerUp: 'score_multiplier',
    powerLabelAr: 'مضاعفة ×2',
    powerLabelEn: '2× Points',
  },
  {
    id: 'parents',
    ar: 'بر الوالدين',
    en: 'Honoring Parents',
    score: 20,
    isPositive: true,
    isKindnessRelated: true,
    powerUp: 'hoverboard',
    powerLabelAr: 'زلاجة متطورة',
    powerLabelEn: 'Agile Board',
  },
  {
    id: 'good_companion',
    ar: 'الصاحب الصالح',
    en: 'Good Companion',
    score: 15,
    isPositive: true,
    isKindnessRelated: true,
    powerUp: 'magnet',
    powerLabelAr: 'مغناطيس النقاط',
    powerLabelEn: 'Point Magnet',
  },
  { id: 'trustworthiness', ar: 'الأمانة', en: 'Trustworthiness', score: 15, isPositive: true },
  { id: 'patience', ar: 'الصبر', en: 'Patience', score: 15, isPositive: true },
  { id: 'kindness', ar: 'الإحسان', en: 'Kindness', score: 15, isPositive: true, isKindnessRelated: true },
  { id: 'speech', ar: 'حفظ اللسان', en: 'Guarding Speech', score: 15, isPositive: true, isSpeechRelated: true },
  { id: 'helping', ar: 'مساعدة المحتاج', en: 'Helping Others', score: 20, isPositive: true, isKindnessRelated: true, isRare: true },
  { id: 'respect', ar: 'احترام الآخرين', en: 'Respect', score: 15, isPositive: true },
  { id: 'honesty', ar: 'الصدق', en: 'Honesty', score: 10, isPositive: true, isSpeechRelated: true },
  { id: 'cooperation', ar: 'التعاون', en: 'Cooperation', score: 15, isPositive: true },
  { id: 'compassion', ar: 'الرحمة', en: 'Compassion', score: 10, isPositive: true, isKindnessRelated: true },
  { id: 'forgiveness', ar: 'العفو', en: 'Forgiveness', score: 10, isPositive: true },
  { id: 'loyalty', ar: 'الوفاء', en: 'Loyalty', score: 15, isPositive: true },
];

export const SUPERPOWER_MORAL_VALUES: MoralValueDef[] =
  POSITIVE_MORAL_VALUES.filter((v) => Boolean(v.powerUp));

export const VALUE_TO_POWERUP: Partial<Record<string, PowerUpType>> = {
  humility: 'high_jump',
  sincerity: 'flight',
  tawakkul: 'shield',
  charity: 'score_multiplier',
  parents: 'hoverboard',
  good_companion: 'magnet',
};

export const NEGATIVE_MORAL_VALUES: MoralValueDef[] = [];

export const ALL_MORAL_VALUES: MoralValueDef[] = [...POSITIVE_MORAL_VALUES];

// Tight, fair physical collision bounds matching the true hazardous geometry
export const OBSTACLE_SPECS: Record<ObstacleKind, ObstacleSpec> = {
  low_barrier: {
    kind: 'low_barrier',
    avoidance: 'jump',
    width: 2.18,
    height: 1.0,
    length: 0.72,
    minY: 0,
    crashCause: 'barrier',
  },
  construction_barrier: {
    kind: 'construction_barrier',
    avoidance: 'jump',
    width: 2.24,
    height: 1.05,
    length: 0.68,
    minY: 0,
    crashCause: 'barrier',
  },
  wooden_crates: {
    kind: 'wooden_crates',
    avoidance: 'jump',
    width: 1.85,
    height: 1.02,
    length: 1.28,
    minY: 0,
    crashCause: 'crate',
  },
  stone_block: {
    kind: 'stone_block',
    avoidance: 'jump',
    width: 2.0,
    height: 0.98,
    length: 1.15,
    minY: 0,
    crashCause: 'crate',
  },
  parked_vehicle: {
    kind: 'parked_vehicle',
    avoidance: 'dodge',
    width: 2.04,
    height: 1.8,
    length: 4.35,
    minY: 0,
    roofY: 1.72,
    crashCause: 'vehicle',
  },
  overhead_barrier: {
    kind: 'overhead_barrier',
    avoidance: 'slide',
    width: 2.52,
    height: 3.1,
    length: 0.78,
    minY: 1.08, // Standing (1.78m) hits; Sliding (0.70m) passes clearly underneath!
    crashCause: 'overhead',
  },
  low_tunnel: {
    kind: 'low_tunnel',
    avoidance: 'slide',
    width: 2.54,
    height: 3.25,
    length: 3.8,
    minY: 1.1,
    crashCause: 'overhead',
  },
  road_gap: {
    kind: 'road_gap',
    avoidance: 'jump_or_dodge',
    width: 2.35,
    height: 0.3,
    length: 2.4,
    minY: -0.5,
    crashCause: 'gap',
  },
  moving_vehicle: {
    kind: 'moving_vehicle',
    avoidance: 'dodge',
    width: 2.04,
    height: 2.0,
    length: 4.6,
    minY: 0,
    speed: 8.5,
    crashCause: 'vehicle',
  },
  parked_bus: {
    kind: 'parked_bus',
    avoidance: 'dodge',
    width: 2.34,
    height: 2.68,
    length: 10.2,
    minY: 0,
    roofY: 2.66,
    crashCause: 'vehicle',
  },
  moving_bus: {
    kind: 'moving_bus',
    avoidance: 'dodge',
    width: 2.34,
    height: 2.72,
    length: 10.2,
    minY: 0,
    speed: 9.8,
    roofY: 2.7,
    crashCause: 'vehicle',
  },
  parked_truck: {
    kind: 'parked_truck',
    avoidance: 'dodge',
    width: 2.3,
    height: 2.62,
    length: 9.1,
    minY: 0,
    roofY: 2.6,
    crashCause: 'vehicle',
  },
  moving_truck: {
    kind: 'moving_truck',
    avoidance: 'dodge',
    width: 2.3,
    height: 2.65,
    length: 9.1,
    minY: 0,
    speed: 9.2,
    roofY: 2.63,
    crashCause: 'vehicle',
  },
  bus_with_ramp: {
    kind: 'bus_with_ramp',
    avoidance: 'ramp',
    width: 2.38,
    height: 2.66,
    length: 15.2,
    minY: 0,
    roofY: 2.66,
    rampLength: 5.2,
    crashCause: 'vehicle',
  },
};

export const POWERUP_DEFS: Record<PowerUpType, PowerUpDef> = {
  high_jump: {
    type: 'high_jump',
    ar: 'قفزات التواضع',
    en: 'Humility High Jump',
    descAr: 'التواضع يرفعك بقفزات عالية لتجاوز الحافلات والعقبات',
    descEn: 'Humility unlocks super-high jumps over buses and barriers',
    duration: GAME_TUNING.powerUps.durations.high_jump,
    color: '#a855f7',
    hex: 0xa855f7,
  },
  shield: {
    type: 'shield',
    ar: 'حماية التوكل',
    en: 'Tawakkul Shield',
    descAr: 'التوكل يفعّل درع الحماية لامتصاص اصطدام واحد',
    descEn: 'Trust in God activates a protective shield against one crash',
    duration: GAME_TUNING.powerUps.durations.shield,
    color: '#38bdf8',
    hex: 0x38bdf8,
  },
  magnet: {
    type: 'magnet',
    ar: 'مغناطيس الصاحب الصالح',
    en: 'Good Companion Magnet',
    descAr: 'الصاحب الصالح يجذب كل النقاط الرباعية وبوابات الخير إليك',
    descEn: 'Good Companion pulls all quad points & positive gates to you',
    duration: GAME_TUNING.powerUps.durations.magnet,
    color: '#10b981',
    hex: 0x10b981,
  },
  flight: {
    type: 'flight',
    ar: 'طيران الإخلاص',
    en: 'Sincerity Flight',
    descAr: 'الإخلاص يجعلك تطير عالياً فوق العقبات وتجمع النقاط السماوية',
    descEn: 'Sincerity lifts you into safe sky flight with bonus quad trails',
    duration: GAME_TUNING.powerUps.durations.flight,
    color: '#fbbf24',
    hex: 0xfbbf24,
  },
  hoverboard: {
    type: 'hoverboard',
    ar: 'زلاجة بر الوالدين',
    en: 'Parents Agile Board',
    descAr: 'بر الوالدين يمنحك زلاجة بتحكم أسرع وحماية تصادم فورية',
    descEn: 'Honoring Parents mounts an agile hoverboard with crash guard',
    duration: GAME_TUNING.powerUps.durations.hoverboard,
    color: '#2dd4bf',
    hex: 0x2dd4bf,
  },
  speed_boost: {
    type: 'speed_boost',
    ar: 'انطلاقة العزيمة',
    en: 'Momentum Surge',
    descAr: 'انطلاقة متزنة مع حماية مؤقتة',
    descEn: 'Steady surge with temporary guard',
    duration: GAME_TUNING.powerUps.durations.speed_boost,
    color: '#f59e0b',
    hex: 0xf59e0b,
  },
  score_multiplier: {
    type: 'score_multiplier',
    ar: 'مضاعفة الصدقة ×2',
    en: 'Charity 2× Points',
    descAr: 'الصدقة تضاعف كل النقاط الرباعية وبوابات القيم مرتين',
    descEn: 'Charity doubles every quad point and value gate earned',
    duration: GAME_TUNING.powerUps.durations.score_multiplier,
    color: '#d4af37',
    hex: 0xd4af37,
  },
  second_chance: {
    type: 'second_chance',
    ar: 'فرصة ثانية',
    en: 'Second Chance',
    descAr: 'حماية تلقائية من تعثر واحد',
    descEn: 'Automatic recovery from one stumble',
    duration: GAME_TUNING.powerUps.durations.second_chance,
    color: '#ec4899',
    hex: 0xec4899,
  },
  focus_mode: {
    type: 'focus_mode',
    ar: 'التركيز والسكينة',
    en: 'Calm Focus',
    descAr: 'سرعة هادئة ونطاق التقاط أوسع لبوابات القيم',
    descEn: 'Calmer pace and wider positive gate capture',
    duration: GAME_TUNING.powerUps.durations.focus_mode,
    color: '#818cf8',
    hex: 0x818cf8,
  },
};

export const SPAWNABLE_POWERUPS: PowerUpDef[] = [];

export const POWERUP_LIST: PowerUpDef[] = Object.values(POWERUP_DEFS);

export const STAGES: StageDef[] = [
  {
    index: 0,
    ar: 'بداية الطريق',
    en: 'Beginning of the Path',
    minDistance: 0,
    baseSpeed: BASE_START_SPEED,
    maxSpeed: BASE_START_SPEED * 1.15,
    obstacleInterval: 24,
    moralChance: 0.8,
    multiObstacleChance: 0.25,
    movingObstacleChance: 0.0, // Easy start: zero oncoming traffic before 300m
  },
  {
    index: 1,
    ar: 'الاختبار',
    en: 'The Test',
    minDistance: 300,
    baseSpeed: BASE_START_SPEED * 1.15,
    maxSpeed: BASE_START_SPEED * 1.4,
    obstacleInterval: 21,
    moralChance: 0.84,
    multiObstacleChance: 0.48,
    movingObstacleChance: 0.16,
  },
  {
    index: 2,
    ar: 'الثبات',
    en: 'Steadfastness',
    minDistance: 850,
    baseSpeed: BASE_START_SPEED * 1.4,
    maxSpeed: BASE_START_SPEED * 1.65,
    obstacleInterval: 19,
    moralChance: 0.88,
    multiObstacleChance: 0.65,
    movingObstacleChance: 0.26,
  },
  {
    index: 3,
    ar: 'العزيمة',
    en: 'Determination',
    minDistance: 1500,
    baseSpeed: BASE_START_SPEED * 1.65,
    maxSpeed: BASE_START_SPEED * MAX_SPEED_MULTIPLIER,
    obstacleInterval: 17.5,
    moralChance: 0.9,
    multiObstacleChance: 0.78,
    movingObstacleChance: 0.34,
  },
];

// 5 distinct respectful environments rotating every 500m:
// City Street -> Clean Colorful Souq -> Public Park -> School Courtyard -> Quiet Night Road
export const RUN_ZONE_SEQUENCE: EnvironmentId[] = [
  'modern_urban',
  'traditional_souq',
  'green_park',
  'school_campus',
  'night_city',
];

export const ENVIRONMENTS: EnvironmentDef[] = [
  {
    id: 'modern_urban',
    ar: 'شارع المدينة',
    en: 'City Avenue',
    descAr: 'شارع حضري مشرق ومرتّب بزخارف هندسية معاصرة',
    descEn: 'Bright modern avenue with subtle contemporary geometric accents',
    unlockDistance: 0,
    unlockLabelAr: 'متاح من البداية',
    unlockLabelEn: 'Unlocked by default',
    skyColor: 0x45b8f5,
    fogColor: 0x8ad6fa,
    fogNear: 56,
    fogFar: 192,
    sunColor: 0xfff5d6,
    sunIntensity: 2.65,
    hemiSky: 0x5cc5ff,
    hemiGround: 0x615548,
    hemiIntensity: 1.15,
    accentHex: '#10b981',
  },
  {
    id: 'traditional_souq',
    ar: 'السوق الملوّن',
    en: 'Colorful Souq',
    descAr: 'سوق نظيف ومشرق بمظلات قماشية ملونة وأقواس هندسية دافئة',
    descEn: 'Clean colorful market with woven awnings and warm geometric arches',
    unlockDistance: 0,
    unlockLabelAr: 'متاح من البداية',
    unlockLabelEn: 'Unlocked by default',
    skyColor: 0xffb35c,
    fogColor: 0xffc680,
    fogNear: 52,
    fogFar: 184,
    sunColor: 0xffd584,
    sunIntensity: 2.7,
    hemiSky: 0xffd296,
    hemiGround: 0x94522a,
    hemiIntensity: 1.1,
    accentHex: '#f97316',
  },
  {
    id: 'green_park',
    ar: 'الحديقة العامة',
    en: 'Public Park',
    descAr: 'ممشى أخضر هادئ تحيط به الأشجار المورقة وأحواض الزهور',
    descEn: 'Lush public park lined with leafy trees and geometric planters',
    unlockDistance: 500,
    unlockLabelAr: 'يفتح عند قطع 500 متر إجمالاً',
    unlockLabelEn: 'Unlocks at 500m total distance',
    skyColor: 0x38d0e8,
    fogColor: 0x8ce8e0,
    fogNear: 54,
    fogFar: 186,
    sunColor: 0xfff8d4,
    sunIntensity: 2.6,
    hemiSky: 0x62dcff,
    hemiGround: 0x267a34,
    hemiIntensity: 1.18,
    accentHex: '#10b981',
  },
  {
    id: 'school_campus',
    ar: 'ساحة المدرسة',
    en: 'School Courtyard',
    descAr: 'منطقة تعليمية مشرقة بمبانٍ حجرية دافئة وأروقة معرفية ومنصات تظليل',
    descEn: 'Bright educational campus with sandstone halls, geometric lattices, and shaded walkways',
    unlockDistance: 1000,
    unlockLabelAr: 'يفتح عند قطع 1,000 متر إجمالاً',
    unlockLabelEn: 'Unlocks at 1,000m total distance',
    skyColor: 0x52c2ff,
    fogColor: 0x9adbfa,
    fogNear: 54,
    fogFar: 188,
    sunColor: 0xfff4d0,
    sunIntensity: 2.65,
    hemiSky: 0x70cfff,
    hemiGround: 0x7d684f,
    hemiIntensity: 1.14,
    accentHex: '#0ea5e9',
  },
  {
    id: 'night_city',
    ar: 'الطريق الليلي الهادئ',
    en: 'Quiet Night Road',
    descAr: 'طريق ليلي هادئ بإضاءة دافئة وفوانيس هندسية مضاءة',
    descEn: 'Tranquil evening road illuminated by warm geometric street lanterns',
    unlockDistance: 1500,
    unlockLabelAr: 'يفتح عند قطع 1,500 متر إجمالاً',
    unlockLabelEn: 'Unlocks at 1,500m total distance',
    skyColor: 0x102347,
    fogColor: 0x183463,
    fogNear: 46,
    fogFar: 174,
    sunColor: 0xcbe2ff,
    sunIntensity: 1.85,
    hemiSky: 0x457bc4,
    hemiGround: 0x1a2845,
    hemiIntensity: 1.02,
    accentHex: '#38bdf8',
  },
  {
    id: 'desert_road',
    ar: 'الطريق الصحراوي',
    en: 'Desert Horizon Road',
    descAr: 'طريق مفتوح تحيط به الكثبان الذهبية الهادئة',
    descEn: 'Open desert highway framed by warm golden dunes',
    unlockDistance: 2200,
    unlockLabelAr: 'يفتح عند قطع 2,200 متر إجمالاً',
    unlockLabelEn: 'Unlocks at 2,200m total distance',
    skyColor: 0xf5be78,
    fogColor: 0xf2c68a,
    fogNear: 50,
    fogFar: 178,
    sunColor: 0xffe4ad,
    sunIntensity: 2.6,
    hemiSky: 0xffe0b2,
    hemiGround: 0x8f6234,
    hemiIntensity: 1.05,
    accentHex: '#f59e0b',
  },
  {
    id: 'old_city',
    ar: 'المدينة التاريخية',
    en: 'Historic Quarter',
    descAr: 'طراز معماري حجري أصيل بأقواس ومشربيات خشبية',
    descEn: 'Authentic sandstone quarter with classic wooden mashrabiya',
    unlockDistance: 2800,
    unlockLabelAr: 'يفتح عند قطع 2,800 متر إجمالاً',
    unlockLabelEn: 'Unlocks at 2,800m total distance',
    skyColor: 0xf0c98d,
    fogColor: 0xebd09e,
    fogNear: 50,
    fogFar: 178,
    sunColor: 0xffe4b0,
    sunIntensity: 2.6,
    hemiSky: 0xfae1b8,
    hemiGround: 0x855e3b,
    hemiIntensity: 1.06,
    accentHex: '#d97706',
  },
  {
    id: 'future_city',
    ar: 'مدينة المستقبل',
    en: 'Future City',
    descAr: 'عمارة مستقبلية متوازنة بزخارف هندسية مضيئة',
    descEn: 'Balanced modern skyline with geometric illuminated trim',
    unlockDistance: 3500,
    unlockLabelAr: 'يفتح عند قطع 3,500 متر إجمالاً',
    unlockLabelEn: 'Unlocks at 3,500m total distance',
    skyColor: 0x102e4f,
    fogColor: 0x173e69,
    fogNear: 50,
    fogFar: 180,
    sunColor: 0xd6eeff,
    sunIntensity: 2.0,
    hemiSky: 0x529be0,
    hemiGround: 0x1d334a,
    hemiIntensity: 1.05,
    accentHex: '#0ea5e9',
  },
];

// Optional Daily Challenges — reward unified «رصيد القيم» directly!
export const DAILY_CHALLENGES: DailyChallengeDef[] = [
  {
    id: 'daily_values_150',
    ar: 'اجمع 150 من رصيد القيم اليوم',
    en: 'Earn 150 Values Balance today',
    metric: 'values_earned',
    target: 150,
    rewardValues: 40,
  },
  {
    id: 'daily_trust_3',
    ar: 'مرّ عبر 3 بوابات «الأمانة»',
    en: 'Pass through 3 Trustworthiness gates',
    metric: 'trustworthiness_collected',
    target: 3,
    rewardValues: 35,
  },
  {
    id: 'daily_nocollide_350',
    ar: 'اقطع 350 متراً دون اصطدام',
    en: 'Run 350m without colliding',
    metric: 'no_collision_distance',
    target: 350,
    rewardValues: 45,
  },
  {
    id: 'daily_quiz_1',
    ar: 'أجب عن سؤال قيمة إجابة صحيحة',
    en: 'Answer 1 Values Question correctly',
    metric: 'quiz_correct',
    target: 1,
    rewardValues: 30,
  },
];

// Core progressive missions — reward unified «رصيد القيم» & +0.2x permanent multiplier
export const MISSIONS: MissionDef[] = [
  {
    id: 'm_trust_5',
    ar: 'مرّ عبر بوابة الأمانة 5 مرات',
    en: 'Pass through Trustworthiness 5 times',
    metric: 'trustworthiness_collected',
    target: 5,
    rewardValues: 45,
  },
  {
    id: 'm_positive_10',
    ar: 'اعبر 10 بوابات قيم إيجابية',
    en: 'Pass through 10 positive value gates',
    metric: 'positive_collected',
    target: 10,
    rewardValues: 40,
  },
  {
    id: 'm_distance_800',
    ar: 'اجرِ 800 متر إجمالاً',
    en: 'Run 800 meters total',
    metric: 'distance',
    target: 800,
    rewardValues: 50,
  },
  {
    id: 'm_honesty_5',
    ar: 'اختر الصدق 5 مرات',
    en: 'Choose Honesty 5 times',
    metric: 'honesty_collected',
    target: 5,
    rewardValues: 40,
  },
  {
    id: 'm_no_collision_500',
    ar: 'اقطع 500 متر دون اصطدام',
    en: 'Run 500m without collision',
    metric: 'no_collision_distance',
    target: 500,
    rewardValues: 60,
  },
  {
    id: 'm_streak_5',
    ar: 'حقق سلسلة 5 بوابات قيم متتالية',
    en: 'Reach a streak of 5 value gates',
    metric: 'streak_reached',
    target: 5,
    rewardValues: 55,
  },
  {
    id: 'm_values_300',
    ar: 'اجمع 300 من رصيد القيم إجمالاً',
    en: 'Collect 300 Values Balance total',
    metric: 'values_earned',
    target: 300,
    rewardValues: 50,
  },
  {
    id: 'm_quiz_2',
    ar: 'أجب عن سؤالي قيم إجابة صحيحة',
    en: 'Answer 2 Values Questions correctly',
    metric: 'quiz_correct',
    target: 2,
    rewardValues: 50,
  },
];

// Strictly cosmetic unlocks paid with unified «رصيد القيم» (zero gameplay advantage!)
export const SHOP_ITEMS: ShopItemDef[] = [
  {
    id: 'outfit_teal_runner',
    category: 'outfit',
    ar: 'طقم النسمة الفيروزية',
    en: 'Teal Breeze Sport Tee',
    descAr: 'فنيلة رياضية فيروزية بخط أبيض أنيق وبنطال كحلي (تجميلي فقط)',
    descEn: 'Crisp teal athletic tee with white chest stripe (cosmetic only)',
    priceValues: 45,
    previewHex: '#0d9488',
    patch: {
      outfitStyle: 'short_sleeve_tee',
      primaryColor: '#0d9488',
      shirtStripeColor: '#f8fafc',
      cuffColor: '#f8fafc',
      accentColor: '#2dd4bf',
      pantsColor: '#1e293b',
    },
  },
  {
    id: 'outfit_hoodie_emerald',
    category: 'outfit',
    ar: 'العداء الزمردي',
    en: 'Emerald Runner Hoodie',
    descAr: 'كنزة رياضية زمردية أنيقة بتفاصيل هندسية (تجميلي فقط)',
    descEn: 'Emerald modest athletic hoodie (cosmetic only)',
    priceValues: 80,
    previewHex: '#145346',
    patch: { outfitStyle: 'modest_hoodie', primaryColor: '#145346', accentColor: '#34d399', accessory: 'hood_up' },
  },
  {
    id: 'outfit_royal_gold',
    category: 'outfit',
    ar: 'زي النخبة الكحلي الذهبي',
    en: 'Royal Navy & Gold Kit',
    descAr: 'طقم كحلي فاخر بتفاصيل ذهبية وحذاء رياضي أبيض (تجميلي فقط)',
    descEn: 'Deep royal navy athletic kit with gold trim (cosmetic only)',
    priceValues: 95,
    previewHex: '#1e3a5f',
    patch: {
      outfitStyle: 'athletic_jacket',
      primaryColor: '#1e3a5f',
      accentColor: '#d4af37',
      pantsColor: '#182230',
      shoeColor: '#f8fafc',
    },
  },
  {
    id: 'outfit_sand_explorer',
    category: 'outfit',
    ar: 'زي الرمال الدافئة',
    en: 'Warm Sand Vest',
    descAr: 'سترة جري خفيفة بلون رملي وتفاصيل ذهبية (تجميلي فقط)',
    descEn: 'Warm sand runner vest with gold trim (cosmetic only)',
    priceValues: 110,
    previewHex: '#8b7355',
    patch: { outfitStyle: 'runner_vest', primaryColor: '#8b7355', accentColor: '#d4af37', pantsColor: '#5e5343' },
  },
  {
    id: 'outfit_midnight_pro',
    category: 'outfit',
    ar: 'زي الليل الهادئ',
    en: 'Quiet Night Jacket',
    descAr: 'سترة فحمية هادئة بلمسات سماوية عاكسة (تجميلي فقط)',
    descEn: 'Charcoal athletic jacket with sky-blue trim (cosmetic only)',
    priceValues: 140,
    previewHex: '#2b3036',
    patch: { outfitStyle: 'athletic_jacket', primaryColor: '#2b3036', accentColor: '#38bdf8', shoeColor: '#262b30' },
  },
  {
    id: 'outfit_burgundy_noble',
    category: 'outfit',
    ar: 'زي العزيمة العنابي',
    en: 'Noble Burgundy Kit',
    descAr: 'طقم رياضي عنابي داكن بلمسات ذهبية (تجميلي فقط)',
    descEn: 'Deep burgundy athletic kit with gold trim (cosmetic only)',
    priceValues: 170,
    previewHex: '#5c2831',
    patch: { outfitStyle: 'athletic_jacket', primaryColor: '#5c2831', accentColor: '#d4af37', accessory: 'sport_cap' },
  },
  {
    id: 'board_golden_sand',
    category: 'hoverboard',
    ar: 'لوح الرمال الذهبية',
    en: 'Golden Sand Board',
    descAr: 'تصميم ذهبي أنيق للوح التزلج (تجميلي فقط)',
    descEn: 'Golden geometric hoverboard skin (cosmetic only)',
    priceValues: 120,
    previewHex: '#d4af37',
    patch: { hoverboardStyle: 'golden_sand' },
  },
  {
    id: 'board_sapphire_aero',
    category: 'hoverboard',
    ar: 'لوح الياقوت السماوي',
    en: 'Sapphire Sky Board',
    descAr: 'تصميم أزرق سماوي متوازن للوح التزلج (تجميلي فقط)',
    descEn: 'Sapphire-blue hoverboard skin (cosmetic only)',
    priceValues: 150,
    previewHex: '#38bdf8',
    patch: { hoverboardStyle: 'sapphire_aero' },
  },
  {
    id: 'board_crimson_spark',
    category: 'hoverboard',
    ar: 'لوح النحاس الدافئ',
    en: 'Warm Copper Board',
    descAr: 'تصميم عنابي ونحاسي للوح التزلج (تجميلي فقط)',
    descEn: 'Warm copper & crimson hoverboard skin (cosmetic only)',
    priceValues: 180,
    previewHex: '#f97316',
    patch: { hoverboardStyle: 'crimson_spark' },
  },
];

// Daily Login Reward paid directly into unified «رصيد القيم»
export const DAILY_REWARD_SCHEDULE = [
  { day: 1, values: 30 },
  { day: 2, values: 45 },
  { day: 3, values: 60 },
  { day: 4, values: 75 },
  { day: 5, values: 95 },
  { day: 6, values: 120 },
  { day: 7, values: 160 },
];

// Short, family-friendly 3-choice Values Questions linked to in-run moral values.
// Every question presents 3 plausible positive Islamic values with exactly one matching answer;
// option order is shuffled on display via shuffleQuizQuestion().
export const MORAL_QUIZ_QUESTIONS: MoralQuizQuestion[] = [
  {
    id: 'q_speech',
    relatedValueId: 'speech',
    questionAr: 'تجنب ذكر أخيك بما يكره في غيابه يدل على:',
    questionEn: 'Avoiding speaking ill of someone in their absence shows:',
    optionsAr: ['حفظ اللسان', 'الصبر', 'التعاون'],
    optionsEn: ['Guarding Speech', 'Patience', 'Cooperation'],
    correctIndex: 0,
    explanationAr: 'حفظ اللسان يصون القلوب ويحفظ المودة والاحترام بين الناس.',
    explanationEn: 'Guarding one’s speech protects hearts and preserves mutual respect.',
  },
  {
    id: 'q_trust',
    relatedValueId: 'trustworthiness',
    questionAr: 'إعادة الشيء الذي اؤتمنت عليه إلى صاحبه كاملاً تدل على:',
    questionEn: 'Returning something entrusted to you intact to its owner shows:',
    optionsAr: ['الأمانة', 'التواضع', 'الصبر'],
    optionsEn: ['Trustworthiness', 'Humility', 'Patience'],
    correctIndex: 0,
    explanationAr: 'الأمانة تبني الثقة وتُشعر الجميع بالطمأنينة في المجتمع.',
    explanationEn: 'Trustworthiness builds confidence and peace within a community.',
  },
  {
    id: 'q_kindness',
    relatedValueId: 'kindness',
    questionAr: 'إتقان العمل ومساعدة الآخرين بلطف دون انتظار مقابل يدل على:',
    questionEn: 'Doing good with excellence and helping gently without expecting return shows:',
    optionsAr: ['الإحسان', 'الشكر', 'الأمانة'],
    optionsEn: ['Kindness (Ihsan)', 'Gratitude', 'Trustworthiness'],
    correctIndex: 0,
    explanationAr: 'الإحسان يترك أثراً طيباً يدوم في نفوس الآخرين.',
    explanationEn: 'Genuine kindness leaves a lasting positive impact on others.',
  },
  {
    id: 'q_patience',
    relatedValueId: 'patience',
    questionAr: 'الثبات وهدوء النفس عند مواجهة الصعوبات والاختبارات يدل على:',
    questionEn: 'Staying calm and steady when facing hardship and tests shows:',
    optionsAr: ['الصبر', 'الصدق', 'التعاون'],
    optionsEn: ['Patience', 'Honesty', 'Cooperation'],
    correctIndex: 0,
    explanationAr: 'الصبر يمنح الإنسان هدوءاً وثباتاً لتجاوز العقبات بحكمة.',
    explanationEn: 'Patience brings calm and strength to overcome challenges wisely.',
  },
  {
    id: 'q_parents',
    relatedValueId: 'parents',
    questionAr: 'الاستماع للوالدين وخفض الصوت لهما والاهتمام بهما يُعدّ من:',
    questionEn: 'Listening gently and caring warmly for one’s parents reflects:',
    optionsAr: ['بر الوالدين', 'الأمانة', 'التواضع'],
    optionsEn: ['Honoring Parents', 'Trustworthiness', 'Humility'],
    correctIndex: 0,
    explanationAr: 'بر الوالدين من أعظم القيم وأجمل صور الوفاء والرحمة.',
    explanationEn: 'Honoring parents is among the highest expressions of gratitude and care.',
  },
  {
    id: 'q_respect',
    relatedValueId: 'respect',
    questionAr: 'الإنصات للآخرين وتقديرهم ومعاملتهم بأدب مهما اختلفت آراؤهم يدل على:',
    questionEn: 'Listening politely and treating others with dignity despite differing views shows:',
    optionsAr: ['الصبر', 'احترام الآخرين', 'الصدقة'],
    optionsEn: ['Patience', 'Respect', 'Charity'],
    correctIndex: 1,
    explanationAr: 'احترام الآخرين ينشر الألفة ويجعل التعامل اليومي أكثر رقياً.',
    explanationEn: 'Respect nurtures harmony and dignity in everyday life.',
  },
  {
    id: 'q_honesty',
    relatedValueId: 'honesty',
    questionAr: 'قول الحقيقة بوضوح حتى عندما يكون الأمر صعباً يُعبّر عن:',
    questionEn: 'Speaking the truth clearly even when it is difficult embodies:',
    optionsAr: ['الصدق', 'الأمانة', 'الصبر'],
    optionsEn: ['Honesty', 'Trustworthiness', 'Patience'],
    correctIndex: 0,
    explanationAr: 'الصدق يهدي إلى الطمأنينة ويكسب صاحبه محبة الناس وثقتهم.',
    explanationEn: 'Honesty brings peace of mind and earns lasting trust.',
  },
  {
    id: 'q_helping',
    relatedValueId: 'helping',
    questionAr: 'مبادرة الإنسان إلى عون جاره أو زميله عند الحاجة تُجسّد:',
    questionEn: 'Stepping forward to help a neighbor or classmate in need shows:',
    optionsAr: ['الصدق', 'مساعدة المحتاج', 'التواضع'],
    optionsEn: ['Honesty', 'Helping Others', 'Humility'],
    correctIndex: 1,
    explanationAr: 'مساعدة المحتاج تُدخل السرور على القلوب وتقوّي الترابط بين الناس.',
    explanationEn: 'Helping others brings comfort to hearts and strengthens community bonds.',
  },
  {
    id: 'q_forgiveness',
    relatedValueId: 'forgiveness',
    questionAr: 'التسامح والصفح عن خطأ صديق اعتذر بصدق يدل على:',
    questionEn: 'Forgiving a friend who sincerely apologizes reflects:',
    optionsAr: ['الأمانة', 'الصدق', 'العفو'],
    optionsEn: ['Trustworthiness', 'Honesty', 'Forgiveness'],
    correctIndex: 2,
    explanationAr: 'العفو يصفّي النفوس ويحوّل الخلاف إلى مودة وسلام.',
    explanationEn: 'Forgiveness clears the heart and turns tension into peace.',
  },
  {
    id: 'q_cooperation',
    relatedValueId: 'cooperation',
    questionAr: 'العمل مع الزملاء بروح الفريق لإنجاز عمل نافع يدل على:',
    questionEn: 'Working together with teammates to complete a helpful task shows:',
    optionsAr: ['التعاون', 'التواضع', 'حفظ اللسان'],
    optionsEn: ['Cooperation', 'Humility', 'Guarding Speech'],
    correctIndex: 0,
    explanationAr: 'التعاون يجمع الجهود ويجعل تحقيق الخير أسهل وأجمل.',
    explanationEn: 'Cooperation unites effort and makes achieving good easier together.',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_sadiq',
    ar: 'صادق',
    en: 'Truthful',
    descAr: 'اعبر بوابة الصدق 20 مرة',
    descEn: 'Pass 20 Honesty gates',
    metric: 'total_honesty',
    target: 20,
    rewardAr: 'لقب صادق',
    rewardEn: 'Title: Truthful',
    unlockTitleAr: 'صادق',
    unlockTitleEn: 'Truthful',
  },
  {
    id: 'ach_amanah',
    ar: 'صاحب الأمانة',
    en: 'Keeper of Trust',
    descAr: 'اعبر بوابة الأمانة 30 مرة',
    descEn: 'Pass 30 Trustworthiness gates',
    metric: 'total_trustworthiness',
    target: 30,
    rewardAr: 'لقب صاحب الأمانة',
    rewardEn: 'Title: Keeper of Trust',
    unlockTitleAr: 'صاحب الأمانة',
    unlockTitleEn: 'Keeper of Trust',
  },
  {
    id: 'ach_azimah',
    ar: 'صاحب العزيمة',
    en: 'Steadfast Resolve',
    descAr: 'اقطع 1,500 متر في جولة واحدة',
    descEn: 'Reach 1,500m in a single run',
    metric: 'best_distance',
    target: 1500,
    rewardAr: 'لقب صاحب العزيمة',
    rewardEn: 'Title: Steadfast Resolve',
    unlockTitleAr: 'صاحب العزيمة',
    unlockTitleEn: 'Steadfast Resolve',
  },
  {
    id: 'ach_khayr',
    ar: 'طريق الخير',
    en: 'Path of Goodness',
    descAr: 'اعبر 100 بوابة قيمة إيجابية إجمالاً',
    descEn: 'Pass 100 positive value gates total',
    metric: 'total_positive',
    target: 100,
    rewardAr: 'لقب طريق الخير',
    rewardEn: 'Title: Path of Goodness',
    unlockTitleAr: 'طريق الخير',
    unlockTitleEn: 'Path of Goodness',
  },
  {
    id: 'ach_lisan',
    ar: 'حافظ اللسان',
    en: 'Guardian of Speech',
    descAr: 'أكمل جولة لمسافة 300م بأداء متزن وقيم نبيلة',
    descEn: 'Finish a 300m+ run collecting noble values cleanly',
    metric: 'clean_speech_run',
    target: 1,
    rewardAr: 'لقب حافظ اللسان',
    rewardEn: 'Title: Guardian of Speech',
    unlockTitleAr: 'حافظ اللسان',
    unlockTitleEn: 'Guardian of Speech',
  },
  {
    id: 'ach_muhsin',
    ar: 'المحسن',
    en: 'The Benefactor',
    descAr: 'اعبر 30 بوابة للإحسان والصدقة والرحمة',
    descEn: 'Pass 30 kindness, charity, or compassion gates',
    metric: 'total_kindness',
    target: 30,
    rewardAr: 'لقب المحسن',
    rewardEn: 'Title: The Benefactor',
    unlockTitleAr: 'المحسن',
    unlockTitleEn: 'The Benefactor',
  },
  {
    id: 'ach_thabat',
    ar: 'الثبات',
    en: 'Unwavering',
    descAr: 'حقق سلسلة 10 بوابات قيم إيجابية متتالية',
    descEn: 'Reach a 10-gate positive value streak',
    metric: 'best_streak',
    target: 10,
    rewardAr: 'لقب الثبات',
    rewardEn: 'Title: Unwavering',
    unlockTitleAr: 'الثبات',
    unlockTitleEn: 'Unwavering',
  },
];

export const CHARACTER_PORTRAIT_SHEET =
  '/assets/aistudio/players_teens_24f06064.jpg';

export const CHARACTER_PRESETS: CharacterPresetDef[] = [
  {
    id: 'mohammed',
    ar: 'محمد',
    en: 'Mohammed',
    descAr: 'فنيلة حمراء وجينز · نظارة شمسية',
    descEn: 'Red tee & blue jeans · Sunglasses',
    portraitPosition: '94% 14%',
    badgeHex: '#d92626',
    customization: {
      characterId: 'mohammed',
      skinColor: '#cfa07a',
      hairColor: '#2c1e16',
      hairStyle: 'short_combed',
      shirtStripeColor: '#f5f5f5',
      cuffColor: '#f5f5f5',
      outfitStyle: 'short_sleeve_tee',
      primaryColor: '#d92626',
      accentColor: '#d92626',
      pantsColor: '#244c8c',
      shoeColor: '#f2f2f2',
      backpack: 'none',
      accessory: 'sunglasses',
      hoverboardStyle: 'emerald_glide',
    },
  },
  {
    id: 'omar',
    ar: 'عمر',
    en: 'Omar',
    descAr: 'فنيلة صفراء وبنطال أسود · لفافة سوداء',
    descEn: 'Yellow tee & black pants · Black headband',
    portraitPosition: '94% 52%',
    badgeHex: '#eab308',
    customization: {
      characterId: 'omar',
      skinColor: '#7a4c32',
      hairColor: '#141212',
      hairStyle: 'curly_short',
      shirtStripeColor: null,
      cuffColor: '#181a1f',
      outfitStyle: 'short_sleeve_tee',
      primaryColor: '#f2d61b',
      accentColor: '#181a1f',
      pantsColor: '#1f2329',
      shoeColor: '#f2f2f2',
      backpack: 'none',
      accessory: 'headband',
      hoverboardStyle: 'golden_sand',
    },
  },
  {
    id: 'ali',
    ar: 'علي',
    en: 'Ali',
    descAr: 'فنيلة زرقاء وبنطال بيج · قبعة منخفضة',
    descEn: 'Blue tee & beige pants · Low cap',
    portraitPosition: '94% 90%',
    badgeHex: '#2083d6',
    customization: {
      characterId: 'ali',
      skinColor: '#ebd0be',
      hairColor: '#4a3525',
      hairStyle: 'cap_tucked',
      shirtStripeColor: '#f5f5f5',
      cuffColor: '#f5f5f5',
      outfitStyle: 'short_sleeve_tee',
      primaryColor: '#2083d6',
      accentColor: '#2083d6',
      pantsColor: '#c9b28a',
      shoeColor: '#f2f2f2',
      backpack: 'none',
      accessory: 'low_cap',
      hoverboardStyle: 'sapphire_aero',
    },
  },
];

export function getCharacterPreset(id?: CharacterId | string): CharacterPresetDef {
  return (
    CHARACTER_PRESETS.find((c) => c.id === id) ?? CHARACTER_PRESETS[0]
  );
}

export const COSMETIC_COLORS = {
  primary: [
    { id: 'crimson', hex: '#d92626', ar: 'أحمر رياضي', en: 'Athletic Red' },
    { id: 'sun_yellow', hex: '#f2d61b', ar: 'أصفر مشرق', en: 'Bright Yellow' },
    { id: 'royal_blue', hex: '#2083d6', ar: 'أزرق ملكي', en: 'Royal Blue' },
    { id: 'slate', hex: '#1e3a4c', ar: 'كحلي داكن', en: 'Deep Navy' },
    { id: 'emerald', hex: '#145346', ar: 'زمردي هادئ', en: 'Deep Emerald' },
    { id: 'charcoal', hex: '#2b3036', ar: 'رمادي فحمي', en: 'Charcoal' },
  ],
  accent: [
    { id: 'red_trim', hex: '#d92626', ar: 'أحمر', en: 'Red' },
    { id: 'black_trim', hex: '#181a1f', ar: 'أسود', en: 'Black' },
    { id: 'blue_trim', hex: '#2083d6', ar: 'أزرق', en: 'Blue' },
    { id: 'gold', hex: '#d4af37', ar: 'ذهبي', en: 'Gold' },
    { id: 'mint', hex: '#34d399', ar: 'أخضر نعناعي', en: 'Emerald Mint' },
  ],
  pants: [
    { id: 'denim', hex: '#244c8c', ar: 'جينز أزرق', en: 'Blue Jeans' },
    { id: 'dark_slate', hex: '#1f2329', ar: 'أسود رياضي', en: 'Athletic Black' },
    { id: 'beige', hex: '#c9b28a', ar: 'بيج', en: 'Beige' },
    { id: 'stone', hex: '#474b4f', ar: 'رمادي صخري', en: 'Stone Gray' },
  ],
  shoes: [
    { id: 'white_clean', hex: '#f2f2f2', ar: 'أبيض رياضي', en: 'Crisp White' },
    { id: 'graphite', hex: '#262b30', ar: 'غرافيت', en: 'Graphite' },
    { id: 'emerald_run', hex: '#0f766e', ar: 'زمردي', en: 'Teal Runner' },
    { id: 'ochre', hex: '#b45309', ar: 'عنبري', en: 'Ochre' },
  ],
};

export const DEFAULT_CUSTOMIZATION: CharacterCustomization = {
  ...CHARACTER_PRESETS[0].customization,
};

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.78,
  sfxVolume: 0.85,
  musicVolume: 0.42,
  muted: false,
  language: 'ar',
  showTouchControls: false,
  graphicsQuality: 'auto',
  largeText: false,
  highContrast: false,
  reduceCameraShake: false,
  slowTrainingSpeed: false,
};
