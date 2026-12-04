import {
  ACHIEVEMENTS,
  BASE_START_SPEED,
  DAILY_CHALLENGES,
  ENVIRONMENTS,
  GAME_TUNING,
  GHAFLA_OUTRUN_DURATION_S,
  LANE_POSITIONS,
  MAX_SPEED_MULTIPLIER,
  MISSIONS,
  MORAL_QUIZ_QUESTIONS,
  MOTION_CONFIG,
  OBSTACLE_SPECS,
  PLAYER_PHYSICS,
  POSITIVE_MORAL_VALUES,
  POST_FLIGHT_OBSTACLE_DELAY_S,
  POWERUP_DEFS,
  RUN_ZONE_SEQUENCE,
  SKILL_UPGRADE_BONUS_PER_LEVEL_S,
  SKILL_UPGRADE_COSTS,
  SKILL_UPGRADE_MAX_LEVEL,
  STAGES,
  STORE_CONSUMABLES,
  SUPERPOWER_MORAL_VALUES,
  TRAINING_SPEED_FACTOR,
  UPGRADEABLE_SKILLS,
  VALUE_TO_POWERUP,
  ZONE_TRANSITION_INTERVAL_M,
} from './config';
import {
  OBSTACLE_PATTERNS,
  OPENING_OBSTACLE_PATTERNS,
  type ObstaclePattern,
  type PatternPrimaryAction,
} from './patterns';
import type {
  AchievementDef,
  CharacterCustomization,
  CustomizePreviewAngle,
  DailyChallengeState,
  EnvironmentDef,
  EnvironmentId,
  JumpVariant,
  LaneIndex,
  MissionDef,
  MoralCategory,
  MoralQuizQuestion,
  MoralValueDef,
  ObstacleKind,
  PlayerStats,
  PowerUpType,
  RollVariant,
  SaveData,
  SkillUpgradeLevels,
  StageDef,
  UpgradeableSkillId,
} from './types';

export function clampLane(lane: number): LaneIndex {
  if (lane <= -1) return -1;
  if (lane >= 1) return 1;
  return 0;
}

export function shiftLane(current: LaneIndex, delta: -1 | 1): LaneIndex {
  return clampLane(current + delta);
}

export function laneToX(lane: LaneIndex): number {
  return LANE_POSITIONS[lane];
}

export type AnimBlendState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'double_jump'
  | 'slide'
  | 'flight'
  | 'hoverboard'
  | 'hoverboard_slide'
  | 'gameover';

export type AnimWeights = Record<AnimBlendState, number>;

const ALL_ANIM_STATES: AnimBlendState[] = [
  'idle',
  'run',
  'jump',
  'double_jump',
  'slide',
  'flight',
  'hoverboard',
  'hoverboard_slide',
  'gameover',
];

export function createInitialAnimWeights(
  initial: AnimBlendState = 'idle'
): AnimWeights {
  return {
    idle: initial === 'idle' ? 1 : 0,
    run: initial === 'run' ? 1 : 0,
    jump: initial === 'jump' ? 1 : 0,
    double_jump: initial === 'double_jump' ? 1 : 0,
    slide: initial === 'slide' ? 1 : 0,
    flight: initial === 'flight' ? 1 : 0,
    hoverboard: initial === 'hoverboard' ? 1 : 0,
    hoverboard_slide: initial === 'hoverboard_slide' ? 1 : 0,
    gameover: initial === 'gameover' ? 1 : 0,
  };
}

export function stepAnimationWeights(
  current: AnimWeights,
  target: AnimBlendState,
  dt: number,
  blendSpeed = 12.5
): AnimWeights {
  const alpha = 1 - Math.exp(-Math.max(0.1, blendSpeed) * Math.max(0, dt));
  const next: AnimWeights = {
    idle: 0,
    run: 0,
    jump: 0,
    double_jump: 0,
    slide: 0,
    flight: 0,
    hoverboard: 0,
    hoverboard_slide: 0,
    gameover: 0,
  };

  let sum = 0;
  for (const k of ALL_ANIM_STATES) {
    const goal = k === target ? 1 : 0;
    const val = current[k] + (goal - current[k]) * alpha;
    const clamped = val < 0.0005 ? 0 : val;
    next[k] = clamped;
    sum += clamped;
  }

  if (sum <= 0) {
    next[target] = 1;
    return next;
  }

  for (const k of ALL_ANIM_STATES) {
    next[k] /= sum;
  }
  return next;
}

export interface JumpActionInput {
  playerY: number;
  floorY?: number;
  coyoteTimer: number;
  jumpsUsed: number;
  maxJumps?: number;
  highJumpActive?: boolean;
  hoverboardActive?: boolean;
}

export interface JumpActionResult {
  jumped: boolean;
  isDoubleJump: boolean;
  vy: number;
  jumpsUsed: number;
}

/**
 * Crisp single-jump evaluation:
 * - Allows immediate takeoff from ground or bus rooftop (with short coyote forgiveness).
 * - Uses boosted vertical velocity when «التواضع» high jump or «بر الوالدين» hoverboard is active.
 * - Strictly blocks repeated mid-air jumping (maxJumps defaults to 1).
 */
export function tryConsumeJump(input: JumpActionInput): JumpActionResult {
  const maxJumps = input.maxJumps ?? PLAYER_PHYSICS.maxJumps;
  const floorY = input.floorY ?? 0;
  const heightAboveFloor = input.playerY - floorY;
  const canGroundJump =
    (heightAboveFloor <= 0.06 || input.coyoteTimer > 0) && input.jumpsUsed === 0;

  if (canGroundJump) {
    const vy = input.highJumpActive
      ? PLAYER_PHYSICS.highJumpVelocity
      : input.hoverboardActive
      ? PLAYER_PHYSICS.hoverboardJumpVelocity
      : PLAYER_PHYSICS.jumpVelocity;
    return {
      jumped: true,
      isDoubleJump: false,
      vy,
      jumpsUsed: 1,
    };
  }

  if (maxJumps > 1 && input.jumpsUsed < maxJumps) {
    return {
      jumped: true,
      isDoubleJump: true,
      vy: PLAYER_PHYSICS.doubleJumpVelocity,
      jumpsUsed: Math.max(2, input.jumpsUsed + 1),
    };
  }

  return {
    jumped: false,
    isDoubleJump: false,
    vy: 0,
    jumpsUsed: input.jumpsUsed,
  };
}

/**
 * Maps each core superpower moral value to its triggered superpower ability:
 * - التواضع (humility) -> قفزات عالية (high_jump)
 * - الإخلاص (sincerity) -> طيران (flight)
 * - التوكل (tawakkul) -> حماية (shield)
 * - الصدقة (charity) -> مضاعفة النقاط (score_multiplier)
 * - بر الوالدين (parents) -> زلاجة متطورة (hoverboard)
 * - الصاحب الصالح (good_companion) -> مغناطيس النقاط (magnet)
 */
export function getPowerUpForMoralValue(
  valueId: MoralCategory
): PowerUpType | null {
  return VALUE_TO_POWERUP[valueId] ?? null;
}

/**
 * Each collected 4-sided quad point represents 1 unit of unified «رصيد القيم»
 * (or 2 units when «الصدقة» score multiplier is active).
 */
export function computeQuadPointValue(hasScoreMultiplier: boolean): number {
  return hasScoreMultiplier
    ? GAME_TUNING.coins.multiplierValue
    : GAME_TUNING.coins.baseValue;
}

/**
 * Returns lateral X offsets (relative to lane center) for spawning golden «رصيد القيم» coins:
 * - Normal running: single centered column `[0]`
 * - «دبل الصدقة» active: parallel left & right columns `[-offset, +offset]` inside the same lane
 */
export function getDoubleCharityCoinOffsets(
  hasDoubleCharity: boolean
): readonly number[] {
  if (!hasDoubleCharity) return [0];
  const dx = GAME_TUNING.coins.doubleCharityOffsetX;
  return [-dx, dx];
}

/**
 * Computes the «رصيد القيم» awarded per collected coin:
 * - Paired «دبل الصدقة» coins award baseValue (1) each so collecting both side-by-side
 *   coins in the lane naturally doubles total earnings (1 + 1 = 2×) without over-scaling to 4×.
 * - Unpaired coins fall back to computeQuadPointValue(hasScoreMultiplier).
 */
export function computeCoinPickupValue(
  hasScoreMultiplier: boolean,
  isDoubledPair: boolean
): number {
  if (isDoubledPair) {
    return GAME_TUNING.coins.baseValue;
  }
  return computeQuadPointValue(hasScoreMultiplier);
}

export interface SafeLandingZone {
  startDistance: number;
  touchdownDistance: number;
  endDistance: number;
}

/**
 * Proactively computes a mathematically safe landing corridor so that after
 * «طيران الإخلاص» completes its descent and the runner's feet actually touch down,
 * obstacles resume cleanly after EXACTLY 0.75 seconds (`POST_FLIGHT_OBSTACLE_DELAY_S`).
 */
export function computeSafeLandingZone(params: {
  currentDistance: number;
  flightRemaining: number;
  flightSpeed: number;
  descentTimeS?: number;
  recoveryRunwayM?: number;
}): SafeLandingZone {
  const {
    currentDistance,
    flightRemaining,
    flightSpeed,
    descentTimeS = 0.78,
    recoveryRunwayM,
  } = params;
  const groundSpeed = Math.max(BASE_START_SPEED, flightSpeed / 1.26);
  const fairBufferM =
    recoveryRunwayM ??
    Math.round(groundSpeed * POST_FLIGHT_OBSTACLE_DELAY_S * 10) / 10;
  const landingStart = currentDistance + Math.max(0, flightRemaining) * flightSpeed;
  const startDistance = Math.max(currentDistance, landingStart - 6);
  const descentDist = descentTimeS * groundSpeed;
  const touchdownDistance = landingStart + descentDist;
  const endDistance = touchdownDistance + fairBufferM;
  return { startDistance, touchdownDistance, endDistance };
}

export function isDistanceInSafeLandingZone(
  distance: number,
  zone: SafeLandingZone | null
): boolean {
  if (!zone) return false;
  return distance >= zone.startDistance && distance <= zone.endDistance;
}

export function overlapsSafeLandingZone(
  segmentStart: number,
  segmentEnd: number,
  zone: SafeLandingZone | null
): boolean {
  if (!zone) return false;
  return segmentEnd >= zone.startDistance && segmentStart <= zone.endDistance;
}

/**
 * Predicts total airtime (seconds) for a jump with asymmetric upward/downward gravity
 * and brief apex hang time of reduced gravity near peak.
 */
export function predictJumpAirtime(
  vy: number,
  gravityUp: number = PLAYER_PHYSICS.gravity,
  gravityDown: number = PLAYER_PHYSICS.gravityDown,
  apexHangTime: number = PLAYER_PHYSICS.apexHangTime
): number {
  if (vy <= 0 || gravityUp <= 0 || gravityDown <= 0) return 0;
  const tUp = vy / gravityUp;
  const peakHeight = (vy * vy) / (2 * gravityUp);
  const tDown = Math.sqrt((2 * peakHeight) / gravityDown);
  const effectiveHang = apexHangTime * (1 - PLAYER_PHYSICS.apexGravityFactor);
  return Math.round((tUp + tDown + effectiveHang) * 1000) / 1000;
}

/** Smooth C1 Hermite interpolation clamped to [0, 1]. */
export function smoothstep01(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Shortest signed angular difference from `fromRad` to `toRad` in [-PI, PI]. */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  const twoPi = Math.PI * 2;
  let diff = (toRad - fromRad) % twoPi;
  if (diff > Math.PI) diff -= twoPi;
  if (diff < -Math.PI) diff += twoPi;
  return diff;
}

/** Wraps `angleRad` by integer multiples of 2*PI to sit closest to `referenceRad` (zero 360° unwind snaps). */
export function wrapAngleNear(angleRad: number, referenceRad: number): number {
  return referenceRad - shortestAngleDelta(angleRad, referenceRad);
}

/**
 * Evaluates a continuous, natural gravity curve across the entire jump arc:
 * - Smoothly decelerates into the apex (vy -> 0) with a soft cosine hang bell
 * - Smoothly blends ascent gravity into stronger descent gravity across [-apexBand, +apexBand]
 *   so there is NEVER a sharp binary switch at vy = 0.
 */
export function evaluateSmoothJumpGravity(params: {
  vy: number;
  gravityUp: number;
  gravityDown: number;
  apexTransitionBandVy?: number;
  apexGravityFactor?: number;
  isFastDrop?: boolean;
  fastFallGravity?: number;
}): number {
  if (params.isFastDrop) {
    return params.fastFallGravity ?? PLAYER_PHYSICS.fastFallGravity;
  }
  const band = Math.max(
    0.5,
    params.apexTransitionBandVy ?? GAME_TUNING.physics.apexTransitionBandVy
  );
  const apexFactor = Math.max(
    0.15,
    Math.min(1, params.apexGravityFactor ?? PLAYER_PHYSICS.apexGravityFactor)
  );
  // Smooth 0 -> 1 transition from ascent (vy = +band) through apex (0) to descent (vy = -band)
  const descentBlend = smoothstep01(band, -band, params.vy);
  const baseGrav =
    params.gravityUp + (params.gravityDown - params.gravityUp) * descentBlend;

  // Smooth bell-shaped apex hang reduction peaking softly at vy = 0
  const absVy = Math.abs(params.vy);
  const apexBell =
    absVy < band ? Math.pow(Math.cos((absVy / band) * (Math.PI * 0.5)), 2) : 0;
  return baseGrav * (1 - (1 - apexFactor) * apexBell);
}

export interface VerticalJumpState {
  y: number;
  vy: number;
}

export interface VerticalJumpStepResult {
  y: number;
  vy: number;
  landed: boolean;
  impactSpeed: number;
}

/**
 * Frame-rate-independent fixed-substep midpoint (Velocity-Verlet) integrator for vertical jump physics.
 * Guarantees virtually identical jump peak height, arc smoothness, and touchdown timing at 20, 30, 60, and 120 FPS.
 */
export function stepVerticalJumpPhysics(
  state: VerticalJumpState,
  dt: number,
  params: {
    floorY: number;
    gravityUp: number;
    gravityDown: number;
    isFastDrop?: boolean;
    fastFallGravity?: number;
    apexTransitionBandVy?: number;
    apexGravityFactor?: number;
    fixedSubstepDt?: number;
    maxSubsteps?: number;
  }
): VerticalJumpStepResult {
  let y = state.y;
  let vy = state.vy;
  const safeDt = Math.max(0, dt);
  if (safeDt <= 0) {
    return { y, vy, landed: false, impactSpeed: 0 };
  }

  const fixedStep = Math.max(
    1 / 240,
    params.fixedSubstepDt ?? GAME_TUNING.physics.fixedSubstepDt
  );
  const maxSubsteps = Math.max(
    1,
    params.maxSubsteps ?? GAME_TUNING.physics.maxSubstepsPerFrame
  );
  const substeps = Math.min(maxSubsteps, Math.max(1, Math.ceil(safeDt / fixedStep)));
  const subDt = safeDt / substeps;

  let landed = false;
  let impactSpeed = 0;

  for (let i = 0; i < substeps; i++) {
    const g0 = evaluateSmoothJumpGravity({
      vy,
      gravityUp: params.gravityUp,
      gravityDown: params.gravityDown,
      apexTransitionBandVy: params.apexTransitionBandVy,
      apexGravityFactor: params.apexGravityFactor,
      isFastDrop: params.isFastDrop,
      fastFallGravity: params.fastFallGravity,
    });
    const midVy = vy - g0 * (subDt * 0.5);
    const gMid = evaluateSmoothJumpGravity({
      vy: midVy,
      gravityUp: params.gravityUp,
      gravityDown: params.gravityDown,
      apexTransitionBandVy: params.apexTransitionBandVy,
      apexGravityFactor: params.apexGravityFactor,
      isFastDrop: params.isFastDrop,
      fastFallGravity: params.fastFallGravity,
    });
    const nextVy = vy - gMid * subDt;
    const nextY = y + 0.5 * (vy + nextVy) * subDt;

    if (nextY <= params.floorY && nextVy <= 0) {
      impactSpeed = Math.abs(vy);
      y = params.floorY;
      vy = 0;
      landed = true;
      break;
    }

    y = nextY;
    vy = nextVy;
  }

  return { y, vy, landed, impactSpeed };
}

/**
 * Estimates exact remaining airborne time (seconds) until touching `floorY` from current height & vertical velocity.
 * Adapts automatically when landing on elevated surfaces (bus roofs / ramps) or falling off ledges.
 */
export function computeRemainingAirtime(
  heightAboveFloor: number,
  vy: number,
  gravityUp: number = PLAYER_PHYSICS.gravity,
  gravityDown: number = PLAYER_PHYSICS.gravityDown
): number {
  const h = Math.max(0, heightAboveFloor);
  const gUp = Math.max(1, gravityUp);
  const gDown = Math.max(1, gravityDown);

  if (vy > 0) {
    const tUp = vy / gUp;
    const peakH = h + (vy * vy) / (2 * gUp);
    const tDown = Math.sqrt((2 * Math.max(0, peakH)) / gDown);
    const hangBonus =
      GAME_TUNING.physics.apexHangTimeS * (1 - PLAYER_PHYSICS.apexGravityFactor) * 0.7;
    return Math.max(0, tUp + tDown + hangBonus);
  }

  if (h <= 0.001) return 0;
  const vDown = -vy;
  const disc = vDown * vDown + 2 * gDown * h;
  return Math.max(0, (-vDown + Math.sqrt(disc)) / gDown);
}

/**
 * Advances flip progress [0..1] synchronized dynamically with remaining airtime so the 360° rotation
 * always completes smoothly BEFORE touching down (with a clean upright landing-prep margin) and is never cut off.
 */
export function advanceSynchronizedFlip(params: {
  progress: number;
  dt: number;
  nominalDuration: number;
  remainingAirtime: number;
  landingPrepMarginS?: number;
  maxCatchupSpeedScale?: number;
}): { progress: number; completed: boolean } {
  if (params.progress >= 1) {
    return { progress: 1, completed: true };
  }
  const safeDur = Math.max(0.28, params.nominalDuration);
  const baseRate = 1 / safeDur;
  const lead = params.landingPrepMarginS ?? GAME_TUNING.flips.landingPrepMarginS;
  const maxScale =
    params.maxCatchupSpeedScale ?? GAME_TUNING.flips.maxCatchupSpeedScale;

  let effectiveRate = baseRate;
  if (params.remainingAirtime > 0) {
    const targetWindow = Math.max(0.035, params.remainingAirtime - lead);
    const neededRate = (1 - params.progress) / targetWindow;
    if (neededRate > baseRate) {
      effectiveRate = Math.min(baseRate * maxScale, neededRate);
    }
  } else {
    // Already at ground margin: finish smoothly at max catch-up rate
    effectiveRate = baseRate * maxScale;
  }

  const next = Math.min(1, params.progress + Math.max(0, params.dt) * effectiveRate);
  return { progress: next, completed: next >= 1 };
}

/**
 * Smooth C2 ease-in-out curve for 360° flip angular progression:
 * gentle spin-in from takeoff, brisk athletic mid-air tuck rotation, smooth deceleration into upright landing.
 */
export function evaluateSmoothFlipProgress(rawProgress: number): number {
  const t = Math.max(0, Math.min(1, rawProgress));
  // Blend of cubic and quintic smootherstep for silky entry/exit angular velocity
  const smoother = t * t * t * (t * (t * 6 - 15) + 10);
  const smooth = t * t * (3 - 2 * t);
  return smooth * 0.35 + smoother * 0.65;
}

/**
 * Continuous normalized jump pose weights across Takeoff Ascent, Apex Tuck, and Landing Prep Descent.
 * Eliminates all abrupt boolean switches in jump limb poses (weights always sum to 1.0).
 */
export function evaluateJumpPosePhases(
  playerVy: number,
  refVy = 11.5
): { ascent: number; apex: number; descent: number } {
  const vNorm = Math.max(-1, Math.min(1, playerVy / Math.max(1, refVy)));
  const ascent = smoothstep01(0.08, 0.82, vNorm);
  const descent = smoothstep01(0.08, 0.82, -vNorm);
  const apex = Math.max(0, 1 - ascent - descent);
  const total = ascent + apex + descent;
  if (total <= 0) return { ascent: 0, apex: 1, descent: 0 };
  return {
    ascent: ascent / total,
    apex: apex / total,
    descent: descent / total,
  };
}

/**
 * Smooth cushioned landing absorption envelope [0..1]:
 * - Compresses smoothly down into knees over [0, peakFrac] (soft ease-out)
 * - Springs smoothly back up into full running stride over [peakFrac, 1] (C1 ease-in-out)
 */
export function evaluateLandingAbsorption(
  progress: number,
  peakFrac: number = GAME_TUNING.animation.landingAbsorbPeakFrac
): number {
  const p = Math.max(0, Math.min(1, progress));
  const peak = Math.max(0.1, Math.min(0.6, peakFrac));
  if (p <= 0 || p >= 1) return 0;
  if (p < peak) {
    return Math.sin((p / peak) * (Math.PI * 0.5));
  }
  const u = (p - peak) / (1 - peak);
  return 1 - u * u * (3 - 2 * u);
}

export interface JumpFlipDecision {
  shouldFlip: boolean;
  /** 1 = forward front flip (360°), -1 = occasional backflip (-360°). */
  direction: 1 | -1;
  /** Duration (s) scaled to predicted airtime so rotation finishes before touchdown. */
  duration: number;
}

/**
 * Decides whether a jump triggers a cosmetic 360° flip around body center of mass:
 * - Never triggers on hoverboard (keeps sideways Ollie board stance intact).
 * - Always triggers on super jumps («قفزات التواضع») or obstacle-clearing jumps with long airtime.
 * - Otherwise triggers with configurable GAME_TUNING.flips.randomChance (~28%) when airtime suffices.
 * - Occasional ~10% chance of a backflip; duration is scaled to finish cleanly before landing.
 */
export function decideJumpFlip(params: {
  hasHoverboard: boolean;
  isHighJump: boolean;
  clearingObstacle?: boolean;
  predictedAirtime: number;
  previousWasFlip: boolean;
  rng?: () => number;
}): JumpFlipDecision {
  if (params.hasHoverboard) {
    return { shouldFlip: false, direction: 1, duration: 0 };
  }
  const minAir = GAME_TUNING.flips.minAirtimeS;
  if (params.predictedAirtime < minAir) {
    return { shouldFlip: false, direction: 1, duration: 0 };
  }

  const rand = params.rng ?? Math.random;
  let shouldFlip = false;
  if (params.isHighJump) {
    shouldFlip = true;
  } else if (params.clearingObstacle) {
    shouldFlip = true;
  } else if (!params.previousWasFlip) {
    shouldFlip = rand() < GAME_TUNING.flips.randomChance;
  }

  if (!shouldFlip) {
    return { shouldFlip: false, direction: 1, duration: 0 };
  }

  const isBackflip = rand() < GAME_TUNING.flips.backflipChance;
  const duration = Math.max(
    0.34,
    Math.round(params.predictedAirtime * GAME_TUNING.flips.finishFraction * 1000) /
      1000
  );
  return {
    shouldFlip: true,
    direction: isBackflip ? -1 : 1,
    duration,
  };
}

/**
 * Convenience boolean wrapper around decideJumpFlip().
 */
export function shouldTriggerJumpFlip(params: {
  hasHoverboard: boolean;
  isHighJump: boolean;
  clearingObstacle?: boolean;
  predictedAirtime?: number;
  previousWasFlip: boolean;
  rng?: () => number;
}): boolean {
  const defaultAir = params.isHighJump
    ? predictJumpAirtime(
        PLAYER_PHYSICS.highJumpVelocity,
        PLAYER_PHYSICS.highJumpGravity,
        PLAYER_PHYSICS.highJumpGravityDown
      )
    : predictJumpAirtime(
        PLAYER_PHYSICS.jumpVelocity,
        PLAYER_PHYSICS.gravity,
        PLAYER_PHYSICS.gravityDown
      );
  return decideJumpFlip({
    ...params,
    predictedAirtime: params.predictedAirtime ?? defaultAir,
  }).shouldFlip;
}

/**
 * Computes normalized (0..1) intensity for subtle outer-edge peripheral speed lines.
 * Strictly stays at 0 during normal opening/mid-low running so no diagonal white lines
 * ever clutter the sky; only activates at genuinely high speed or during flight/surge.
 */
export function computeAnimeSpeedLinesIntensity(params: {
  isPlaying: boolean;
  speedRatio: number;
  launchProgress: number; // 1 at start -> 0 when finished
  isFlying: boolean;
  isHoverboard: boolean;
  laneCutPulse: number;
  powerSurgeNorm: number;
}): number {
  if (!params.isPlaying) return 0;
  const minRatio = GAME_TUNING.vfx.speedLinesMinSpeedRatio;
  const highSpeedPart =
    params.speedRatio >= minRatio
      ? ((params.speedRatio - minRatio) / Math.max(0.01, 1 - minRatio)) * 0.55
      : 0;
  const flightPart = params.isFlying ? 0.52 : 0;
  const surgePart = params.powerSurgeNorm > 0.25 ? params.powerSurgeNorm * 0.34 : 0;
  return Math.max(0, Math.min(1, highSpeedPart + flightPart + surgePart));
}

export interface PlayerCollider {
  x: number;
  y: number; // feet height
  z: number;
  isSliding: boolean;
}

export interface ObstacleBox {
  kind: ObstacleKind;
  x: number;
  z: number; // center Z
}

/**
 * Computes exact walkable floor height Y beneath the player,
 * supporting inclined bus ramps and solid bus/truck rooftops without falling through geometry.
 */
export function computeSupportFloorY(
  player: { x: number; y: number; z: number },
  obstacles: ObstacleBox[]
): number {
  let maxFloor = 0;

  for (const obs of obstacles) {
    const spec = OBSTACLE_SPECS[obs.kind];
    if (!spec.roofY) continue;

    const oHalfW = spec.width * 0.48;
    const oHalfD = spec.length * 0.5;
    if (Math.abs(player.x - obs.x) > oHalfW + PLAYER_PHYSICS.playerHalfWidth * 0.9) {
      continue;
    }

    const relZ = player.z - obs.z;
    if (relZ < -oHalfD - 0.35 || relZ > oHalfD + 0.65) {
      continue;
    }

    if (obs.kind === 'bus_with_ramp' && spec.rampLength) {
      const rampStartZ = oHalfD;
      const rampEndZ = oHalfD - spec.rampLength;
      if (relZ >= rampEndZ - 0.55 && relZ <= rampStartZ + 0.65) {
        const t = Math.max(0, Math.min(1, (rampStartZ - relZ) / spec.rampLength));
        const rampY = t * spec.roofY;
        // Forgiving ramp ascent: carries the runner smoothly up the inclined ramp even at high speed or mid-ramp entry
        if (player.y >= rampY - 1.35) {
          maxFloor = Math.max(maxFloor, rampY);
        }
      } else if (relZ >= rampEndZ - 1.65 && relZ < rampEndZ - 0.55) {
        // Seamless ramp-top-to-roof transition lip (prevents clipping bus forehead after climbing ramp)
        if (player.y >= spec.roofY - 0.85) {
          maxFloor = Math.max(maxFloor, spec.roofY);
        }
      } else if (relZ < rampEndZ - 1.65 && relZ >= -oHalfD - 0.35) {
        // Rooftop running surface
        if (player.y >= spec.roofY - 0.25) {
          maxFloor = Math.max(maxFloor, spec.roofY);
        }
      }
    } else if (obs.kind === 'parked_vehicle') {
      // Low sedan hood/roof: jumping onto a sedan (roofY 1.72m) smoothly mounts the roof from hood height (>= 1.20m)
      if (player.y >= spec.roofY - 0.52) {
        maxFloor = Math.max(maxFloor, spec.roofY);
      }
    } else {
      // Strict tall bus/truck rooftop support: ONLY stand on vehicle roof when player.y >= roofY - 0.25 (zero teleport!)
      if (player.y >= spec.roofY - 0.25) {
        maxFloor = Math.max(maxFloor, spec.roofY);
      }
    }
  }

  return maxFloor;
}

/**
 * Pure Jump-Cancel / Fast-Drop helper:
 * Swiping down while airborne immediately cancels upward jump velocity, applies rapid downward
 * pull (fastDropForce = -48), and sets queuedSlide = true so sliding starts on touchdown.
 */
export function applyAirborneFastDrop(params: {
  playerY: number;
  floorY: number;
  playerVy: number;
  fastDropForce?: number;
}): { vy: number; fastDropped: boolean; queuedSlide: boolean } {
  const dropForce = params.fastDropForce ?? PLAYER_PHYSICS.fastDropForce;
  const isAirborne = params.playerY > params.floorY + 0.08;
  if (!isAirborne) {
    return {
      vy: params.playerVy,
      fastDropped: false,
      queuedSlide: false,
    };
  }
  return {
    vy: Math.min(params.playerVy, dropForce),
    fastDropped: true,
    queuedSlide: true,
  };
}

/**
 * Pure Shield clearing range check:
 * On shield collision («حماية التوكل»), destroys all obstacles within `range` (25) units ahead.
 */
export function isWithinShieldClearRange(
  obstacleZ: number,
  range = 25
): boolean {
  return obstacleZ <= 2.5 && obstacleZ >= -Math.abs(range);
}

/**
 * Computes surface elevation Y and ramp pitch angle for the «الغفلة» chaser so it climbs
 * smoothly up vehicle ramps and tracks bus/car rooftops behind the runner.
 */
export function computeChaserSurface(
  chaser: { x: number; z: number },
  playerFloorY: number,
  obstacles: ObstacleBox[]
): { y: number; pitch: number } {
  let bestY = 0;
  let bestPitch = 0;

  for (const obs of obstacles) {
    const spec = OBSTACLE_SPECS[obs.kind];
    if (!spec.roofY) continue;

    const oHalfW = spec.width * 0.56;
    const oHalfD = spec.length * 0.5;
    if (Math.abs(chaser.x - obs.x) > oHalfW + 0.45) continue;

    const relZ = chaser.z - obs.z;
    if (relZ < -oHalfD - 0.5 || relZ > oHalfD + 0.55) continue;

    if (obs.kind === 'bus_with_ramp' && spec.rampLength) {
      const rampStartZ = oHalfD;
      const rampEndZ = oHalfD - spec.rampLength;
      if (relZ >= rampEndZ && relZ <= rampStartZ + 0.5) {
        const t = Math.max(0, Math.min(1, (rampStartZ - relZ) / spec.rampLength));
        const rampY = t * spec.roofY;
        if (rampY >= bestY) {
          bestY = rampY;
          bestPitch = Math.atan2(spec.roofY, spec.rampLength);
        }
      } else if (relZ < rampEndZ && relZ >= -oHalfD - 0.5) {
        if (spec.roofY >= bestY) {
          bestY = spec.roofY;
          bestPitch = 0;
        }
      }
    } else if (playerFloorY > 0.35 || spec.roofY <= 2.9) {
      if (spec.roofY >= bestY) {
        bestY = spec.roofY;
        bestPitch = 0;
      }
    }
  }

  if (bestPitch === 0 && playerFloorY > 0.25 && bestY < playerFloorY * 0.72) {
    bestY = playerFloorY;
    bestPitch = 0;
  }

  return { y: bestY, pitch: bestPitch };
}

/**
 * Strict, real-geometry collision detection:
 * - Low barriers: ONLY passable by jumping over; sliding into them is a real collision.
 * - High barriers: ONLY passable by sliding underneath.
 * - Vehicles: Frontal/side collision whenever player.y < vehicle.roofY - 0.25;
 *   rooftop running ONLY when player.y >= vehicle.roofY - 0.25 (zero roof teleport).
 */
export function checkObstacleCollision(
  player: PlayerCollider,
  obstacle: ObstacleBox
): boolean {
  const spec = OBSTACLE_SPECS[obstacle.kind];

  const pHalfW = PLAYER_PHYSICS.playerHalfWidth;
  const pHalfD = PLAYER_PHYSICS.playerHalfDepth;
  const pBottom = player.y;
  const pTop =
    player.y +
    (player.isSliding
      ? PLAYER_PHYSICS.slidingHeight
      : PLAYER_PHYSICS.standingHeight);

  const oHalfW = spec.width * 0.4;
  const oHalfD = spec.length * 0.42;

  if (Math.abs(player.x - obstacle.x) > pHalfW + oHalfW) {
    return false;
  }

  if (Math.abs(player.z - obstacle.z) > pHalfD + oHalfD) {
    return false;
  }

  // Bus ramp inclined front entry + top lip transition smoothly elevates player to roof without crashing
  if (obstacle.kind === 'bus_with_ramp' && spec.rampLength) {
    const relZ = player.z - obstacle.z;
    const rampStartZ = spec.length * 0.5;
    const rampEndZ = rampStartZ - spec.rampLength;
    const roofH = spec.roofY ?? spec.height;
    if (relZ >= rampEndZ - 0.65 && relZ <= rampStartZ + 0.65) {
      const t = Math.max(0, Math.min(1, (rampStartZ - relZ) / spec.rampLength));
      const rampY = t * roofH;
      if (pBottom >= rampY - 1.35) {
        return false;
      }
    } else if (relZ >= rampEndZ - 1.65 && relZ < rampEndZ - 0.65) {
      if (pBottom >= roofH - 0.85) {
        return false;
      }
    }
  }

  // Low parked sedan car allows clean roof mounting from hood height (>= roofY - 0.52)
  if (obstacle.kind === 'parked_vehicle' && spec.roofY && pBottom >= spec.roofY - 0.52) {
    return false;
  }

  // Strict tall vehicle rooftop split: ONLY safe above roofY - 0.25; below that is a real collision!
  if (spec.roofY && pBottom >= spec.roofY - 0.25) {
    return false;
  }

  if (obstacle.kind === 'road_gap') {
    return pBottom < 0.22;
  }

  const oBottom = spec.minY;
  const oTop = spec.height;
  const margin = 0.14;

  if (pBottom >= oTop - margin) {
    return false; // Jumped cleanly over
  }
  if (pTop <= oBottom + margin) {
    return false; // Slid cleanly underneath high barrier (fails for low barriers where oBottom === 0)
  }

  return true;
}

export type CollisionKind = 'none' | 'frontal' | 'side';

export function classifyObstacleCollision(
  player: PlayerCollider & { lateralVelocity?: number; targetX?: number },
  obstacle: ObstacleBox
): CollisionKind {
  if (!checkObstacleCollision(player, obstacle)) {
    return 'none';
  }

  if (obstacle.kind === 'road_gap') {
    return 'frontal';
  }

  const spec = OBSTACLE_SPECS[obstacle.kind];
  const oHalfW = spec.width * 0.4;
  const oHalfD = spec.length * 0.42;
  const dx = Math.abs(player.x - obstacle.x);
  const lateralSpeed = Math.abs(player.lateralVelocity ?? 0);
  const isChangingLanes =
    lateralSpeed > 0.9 ||
    (player.targetX !== undefined && Math.abs(player.x - player.targetX) > 0.12);

  const hittingOuterFlank = dx > oHalfW * 0.3;
  const alreadyAlongside = obstacle.z > -(oHalfD * 0.85);

  if (hittingOuterFlank && (isChangingLanes || alreadyAlongside)) {
    return 'side';
  }

  return 'frontal';
}

export interface StumbleEvalResult {
  fatal: boolean;
  nextStumbleTimer: number;
}

export function evaluateStumble(
  currentStumbleTimer: number,
  windowSeconds = 5.0
): StumbleEvalResult {
  if (currentStumbleTimer > 0) {
    return { fatal: true, nextStumbleTimer: 0 };
  }
  return { fatal: false, nextStumbleTimer: windowSeconds };
}

export interface SideCollisionEscalationResult {
  fatal: boolean;
  nextStage: 1 | 2;
  closeness: number;
}

/**
 * Subway-Surfers 2-Stumble Side-Swipe «الغفلة» Escalation:
 * - 1st side-swipe stumble (stage 0 -> 1): Non-fatal! Bounces player back to prevLane with light shake
 *   and pulls «الغفلة» close behind the runner for several seconds.
 * - 2nd stumble while «الغفلة» is close (stage >= 1 -> 2): Fatal defeat!
 */
export function evaluateSideCollisionEscalation(
  currentStage: number
): SideCollisionEscalationResult {
  const clamped = Math.max(0, Math.floor(currentStage));
  if (clamped === 0) {
    return { fatal: false, nextStage: 1, closeness: 0.85 };
  }
  return { fatal: true, nextStage: 2, closeness: 1.35 };
}

/**
 * Computes «الغفلة» chaser closeness (0..1.35) from current escalation stage
 * and positive moral values collected toward pushing it back.
 */
export function computeChaserCloseness(
  sideHitStage: number,
  positivesTowardRecovery = 0
): number {
  if (sideHitStage <= 0) return 0;
  if (sideHitStage >= 2) return 1.35;
  const recoveryPull = Math.max(0, Math.min(2, positivesTowardRecovery)) * 0.08;
  return Math.max(0.55, Math.round((0.85 - recoveryPull) * 100) / 100);
}

/**
 * Computes visual intensity (0..1) of the «الغفلة» pursuit:
 * - Stage 0: 0 (hidden or receding intro)
 * - Stage 1 (1st side stumble): ~0.82 (close pursuit behind runner)
 * - Stage 2 (2nd stumble while close): 1.0 (overtaking defeat)
 */
export function computeGhaflaShadowIntensity(
  sideHitStage: number,
  positivesTowardRecovery = 0
): number {
  if (sideHitStage <= 0) return 0;
  if (sideHitStage >= 2) return 1.0;
  const recoverySoften = Math.max(0, Math.min(2, positivesTowardRecovery)) * 0.08;
  return Math.max(0.52, Math.round((0.82 - recoverySoften) * 100) / 100);
}

/**
 * Collecting 3 consecutive positive moral values pushes «الغفلة» back and clears stage 1 -> 0.
 */
export function applyChaserPositiveRecovery(
  sideHitStage: number,
  currentPositiveCounter: number
): { nextStage: number; nextCounter: number; chaserActive: boolean } {
  if (sideHitStage <= 0) {
    return { nextStage: 0, nextCounter: 0, chaserActive: false };
  }
  const nextCount = currentPositiveCounter + 1;
  if (nextCount >= 3) {
    const reducedStage = Math.max(0, sideHitStage - 1);
    return {
      nextStage: reducedStage,
      nextCounter: 0,
      chaserActive: reducedStage > 0,
    };
  }
  return {
    nextStage: sideHitStage,
    nextCounter: nextCount,
    chaserActive: true,
  };
}

/**
 * Computes gradual outrun fade-out of «الغفلة» over clean running time (default 10s).
 * As clean running progresses, the shadow steadily falls farther behind (+Z lag) and fades away
 * as though the runner has outrun it completely.
 */
export function computeGhaflaOutrunState(
  cleanRunElapsedS: number,
  durationS = GHAFLA_OUTRUN_DURATION_S
): {
  progress: number;
  fadeFactor: number;
  extraLagZ: number;
  cleared: boolean;
} {
  const safeDur = Math.max(0.5, durationS);
  const progress = Math.max(0, Math.min(1, cleanRunElapsedS / safeDur));
  // Gentle hold during the first ~18%, then steadily falls farther behind & fades smoothly to 0
  const driftT = Math.max(0, (progress - 0.12) / 0.88);
  const easedDrift = driftT * driftT * (1.6 - 0.6 * driftT);
  const extraLagZ = Math.round(easedDrift * 4.6 * 100) / 100;
  const fadeFactor =
    progress >= 1
      ? 0
      : Math.max(0, Math.min(1, Math.round((1 - Math.pow(driftT, 1.45)) * 1000) / 1000));
  return {
    progress,
    fadeFactor,
    extraLagZ,
    cleared: progress >= 1,
  };
}

export interface MoralScoreState {
  valuesScore: number; // Unified single run score: «رصيد القيم»
  streak: number;
  longestStreak: number;
  bestMultiplier: number;
  positiveCollected: number;
  negativeCollected: number;
  baseMultiplier: number;
}

export interface MoralApplyResult {
  next: MoralScoreState;
  delta: number;
  streakBonus: number;
  effectiveMultiplier: number;
}

export function computeStreakBonus(streak: number): number {
  if (streak === 3) return 10;
  if (streak === 5) return 25;
  if (streak === 10) return 60;
  if (streak === 20) return 120;
  if (streak > 20 && streak % 10 === 0) return 80;
  return 0;
}

export function computeEffectiveMultiplier(
  streak: number,
  hasScoreMultiplierPowerUp: boolean,
  permanentMultiplier = 1.0
): number {
  let mult = 1.0;
  if (streak >= 10) mult = 2.5;
  else if (streak >= 5) mult = 2.0;
  else if (streak >= 3) mult = 1.5;

  if (hasScoreMultiplierPowerUp) {
    mult = Math.min(4.0, mult * 2);
  }
  const combined = mult * Math.max(1.0, permanentMultiplier);
  return Math.round(combined * 10) / 10;
}

/**
 * Monotonically tracks the true highest multiplier reached at any point during a run
 * (including temporary 2× power-up boosts) so the round summary always matches HUD peaks.
 */
export function trackBestMultiplier(
  currentBest: number,
  activeMultiplier: number
): number {
  const rounded = Math.round(Math.max(1.0, activeMultiplier) * 10) / 10;
  return Math.max(Math.round(Math.max(1.0, currentBest) * 10) / 10, rounded);
}

/**
 * Unified «رصيد القيم» scoring:
 * - Positive gate: adds `Math.round(gate.score * effectiveMultiplier) + streakBonus` to «رصيد القيم» and advances streak!
 * - Non-preferred gate: gently breaks streak & resets multiplier WITHOUT harsh deduction from earned «رصيد القيم».
 */
export function applyMoralChoice(
  state: MoralScoreState,
  value: MoralValueDef,
  hasScoreMultiplierPowerUp: boolean,
  permanentMultiplier = 1.0
): MoralApplyResult {
  if (value.isPositive) {
    const newStreak = state.streak + 1;
    const effectiveMultiplier = computeEffectiveMultiplier(
      newStreak,
      hasScoreMultiplierPowerUp,
      permanentMultiplier
    );
    const streakBonus = computeStreakBonus(newStreak);
    const points = Math.round(value.score * effectiveMultiplier) + streakBonus;

    return {
      next: {
        valuesScore: state.valuesScore + points,
        streak: newStreak,
        longestStreak: Math.max(state.longestStreak, newStreak),
        bestMultiplier: Math.max(state.bestMultiplier, effectiveMultiplier),
        positiveCollected: state.positiveCollected + 1,
        negativeCollected: state.negativeCollected,
        baseMultiplier: computeEffectiveMultiplier(newStreak, false, 1.0),
      },
      delta: points,
      streakBonus,
      effectiveMultiplier,
    };
  } else {
    // Non-preferred choice breaks «سلسلة القيم» without a harsh sudden penalty
    return {
      next: {
        valuesScore: state.valuesScore,
        streak: 0,
        longestStreak: state.longestStreak,
        bestMultiplier: state.bestMultiplier,
        positiveCollected: state.positiveCollected,
        negativeCollected: state.negativeCollected + 1,
        baseMultiplier: 1.0,
      },
      delta: 0,
      streakBonus: 0,
      effectiveMultiplier: Math.round(Math.max(1.0, permanentMultiplier) * 10) / 10,
    };
  }
}

export function getStageForDistance(distanceMeters: number): StageDef {
  let active = STAGES[0];
  for (let i = 0; i < STAGES.length; i++) {
    if (distanceMeters >= STAGES[i].minDistance) {
      active = STAGES[i];
    }
  }
  return active;
}

export function computeSpeedRatio(distanceMeters: number): number {
  const dist = Math.max(0, distanceMeters);
  // Continuous gradual speed ramp from 16 m/s up to 36 m/s across 3200 m
  const linearT = Math.min(1, dist / GAME_TUNING.speed.rampDistanceM);
  const smoothRatio = 1 - Math.pow(1 - linearT, 1.35);
  return Math.max(0, Math.min(1, smoothRatio));
}

export function computeRunningSpeed(
  distanceMeters: number,
  activePowerUps: Set<PowerUpType>,
  isStumbleSlowed = false,
  slowTrainingSpeed = false
): number {
  const ratio = computeSpeedRatio(distanceMeters);
  const speedMultiplier = 1 + ratio * (MAX_SPEED_MULTIPLIER - 1);
  let speed = BASE_START_SPEED * speedMultiplier;

  if (slowTrainingSpeed) {
    speed *= TRAINING_SPEED_FACTOR;
  }

  if (activePowerUps.has('flight')) {
    speed *= GAME_TUNING.speed.flightMultiplier;
  } else if (activePowerUps.has('speed_boost')) {
    speed *= GAME_TUNING.speed.boostMultiplier;
  } else if (activePowerUps.has('focus_mode')) {
    speed *= GAME_TUNING.speed.focusMultiplier;
  }

  if (isStumbleSlowed) {
    speed *= GAME_TUNING.speed.stumbleFactor;
  }

  return speed;
}

/**
 * 5 distinct respectful zones rotating every 500m:
 * City Street -> Colorful Souq -> Public Park -> School Courtyard -> Quiet Night Road.
 */
export function getZoneForDistance(
  distanceMeters: number,
  startingEnv: EnvironmentId = 'modern_urban'
): EnvironmentDef {
  const zoneSteps = Math.floor(Math.max(0, distanceMeters) / ZONE_TRANSITION_INTERVAL_M);
  const startIdx = RUN_ZONE_SEQUENCE.indexOf(startingEnv);
  if (zoneSteps === 0) {
    return ENVIRONMENTS.find((e) => e.id === startingEnv) ?? ENVIRONMENTS[0];
  }
  const baseIdx = startIdx >= 0 ? startIdx : 0;
  const targetId = RUN_ZONE_SEQUENCE[(baseIdx + zoneSteps) % RUN_ZONE_SEQUENCE.length];
  return ENVIRONMENTS.find((e) => e.id === targetId) ?? ENVIRONMENTS[0];
}

export function shouldMagnetAttract(
  isPositiveMoral: boolean,
  hasMagnet: boolean
): boolean {
  return hasMagnet && isPositiveMoral;
}

export function isSlideOnlyObstacle(kind: ObstacleKind): boolean {
  return kind === 'overhead_barrier' || kind === 'low_tunnel';
}

/**
 * Smooth progressive difficulty factor in [0, 1] driven primarily by distance
 * (plus a gentle score contribution), with a clear upper cap so runs never turn unfair.
 */
export function computeDifficultyFactor(
  distanceMeters: number,
  valuesScore = 0
): number {
  const distNorm = Math.min(1, Math.max(0, distanceMeters) / 2400);
  // Smooth ease-out-in S-curve so early game feels welcoming and mid-to-late ramps steadily
  const smoothDist = distNorm * distNorm * (3 - 2 * distNorm) * 0.45 + distNorm * 0.55;
  const scoreBoost = Math.min(0.08, (Math.max(0, valuesScore) / 3500) * 0.08);
  return Math.max(0, Math.min(1, smoothDist + scoreBoost));
}

/**
 * Distance (in meters) during which the run uses gentle, welcoming opening formations
 * before transitioning cleanly to the constant balanced main formation pool.
 */
export const OPENING_WARMUP_DISTANCE_M = 250;

/**
 * Speed-aware inter-pattern reaction gap:
 * - First 250m (opening warmup): roomy reaction window (~1.08s easing to ~0.78s) so new runs
 *   feel welcoming, readable, and never ambush the player.
 * - From 250m onward: CONSTANT reaction-time window (0.68s) scaled by current running speed!
 *   That guarantees fair reaction space even at high speeds while keeping difficulty escalation
 *   driven EXCLUSIVELY by progressive speed rather than cramped unfair formations.
 */
export function computeInterPatternGap(
  distanceMeters: number,
  currentSpeed?: number
): number {
  const dist = Math.max(0, distanceMeters);
  const speed =
    currentSpeed !== undefined && currentSpeed > 0
      ? currentSpeed
      : computeRunningSpeed(dist, new Set());

  if (dist < OPENING_WARMUP_DISTANCE_M) {
    const t = dist / OPENING_WARMUP_DISTANCE_M;
    const reactionWindowS = 1.08 - t * 0.3; // 1.08s -> 0.78s across 0..250m
    return Math.round(Math.max(13.0, Math.min(22.5, speed * reactionWindowS)) * 100) / 100;
  }

  // Constant fair 0.68s reaction-time window from 250m onward (scales strictly with speed)
  const constantReactionS = 0.68;
  return Math.round(Math.max(10.5, Math.min(22.0, speed * constantReactionS)) * 100) / 100;
}

/**
 * Oncoming vehicle speed scales smoothly with progressive game speed so traffic always
 * stays lively, fair, and readable from start to top speed.
 */
export function computeOncomingVehicleSpeedMultiplier(distanceMeters: number): number {
  const ratio = computeSpeedRatio(distanceMeters);
  return Math.round((0.88 + ratio * 0.38) * 1000) / 1000;
}

/**
 * Slowly increasing pattern density with distance after the 250m opening warmup,
 * while always preserving approachable easy/breather beats so runs keep a strong rhythm.
 */
export function computePatternTierWeights(distanceMeters: number): {
  easy: number;
  medium: number;
  hard: number;
} {
  const afterWarmup = Math.max(0, distanceMeters - OPENING_WARMUP_DISTANCE_M);
  const prog = Math.min(1, afterWarmup / 1400);
  const easy = Math.round((0.52 - prog * 0.22) * 100) / 100; // 0.52 -> 0.30
  const medium = Math.round((0.34 + prog * 0.06) * 100) / 100; // 0.34 -> 0.40
  const hard = Math.round((1 - easy - medium) * 100) / 100; // 0.14 -> 0.30
  return { easy, medium, hard };
}

/**
 * Pure Near-Miss helper: awards a crisp skill bonus when dodging close past a vehicle
 * or barrier during an active lane cut without colliding or grazing.
 */
export function isNearMissPass(params: {
  playerX: number;
  playerY: number;
  obstacleX: number;
  obstacleZ: number;
  obstacleLength: number;
  lateralSpeed: number;
  hit: boolean;
  sideGrazed: boolean;
}): boolean {
  if (params.hit || params.sideGrazed) return false;
  const dx = Math.abs(params.playerX - params.obstacleX);
  const halfLen = params.obstacleLength * 0.5;
  const passingWindow =
    params.obstacleZ > -halfLen * 0.35 && params.obstacleZ < halfLen + 1.8;
  return (
    passingWindow &&
    dx >= 1.15 &&
    dx <= 3.15 &&
    params.playerY < 2.2 &&
    Math.abs(params.lateralSpeed) >= 2.8
  );
}

/**
 * Selects a fair obstacle pattern chunk without repeating the immediately preceding pattern
 * AND strictly forbidding >2 consecutive chunks solved by the same primaryAction
 * (alternating jump, lane-change/dodge, slide, ramp, and breather chunks).
 */
export function selectObstaclePattern(
  distanceMeters: number,
  lastPatternId: string | null,
  rng: () => number = Math.random,
  options?: {
    excludeSlideOnly?: boolean;
    recentActions?: PatternPrimaryAction[];
  }
): ObstaclePattern {
  const isOpening = Math.max(0, distanceMeters) < OPENING_WARMUP_DISTANCE_M;
  const basePool = isOpening ? OPENING_OBSTACLE_PATTERNS : OBSTACLE_PATTERNS;

  let pool: ObstaclePattern[];
  if (isOpening) {
    pool = OPENING_OBSTACLE_PATTERNS;
  } else {
    const weights = computePatternTierWeights(distanceMeters);
    const tierRoll = rng();
    const desiredTier: 'easy' | 'medium' | 'hard' =
      tierRoll < weights.easy
        ? 'easy'
        : tierRoll < weights.easy + weights.medium
        ? 'medium'
        : 'hard';

    pool = OBSTACLE_PATTERNS.filter((p) => p.difficulty === desiredTier);
    if (pool.length === 0) {
      pool = OBSTACLE_PATTERNS;
    }
  }

  if (options?.excludeSlideOnly) {
    const noSlideInPool = pool.filter(
      (p) => !p.obstacles.some((o) => isSlideOnlyObstacle(o.kind))
    );
    pool =
      noSlideInPool.length > 0
        ? noSlideInPool
        : basePool.filter(
            (p) => !p.obstacles.some((o) => isSlideOnlyObstacle(o.kind))
          );
  }

  // Enforce anti-repeat rule: never allow 3 consecutive chunks with the same primaryAction
  const recent = options?.recentActions;
  const forbiddenAction: PatternPrimaryAction | null =
    recent &&
    recent.length >= 2 &&
    recent[recent.length - 1] === recent[recent.length - 2]
      ? recent[recent.length - 1]
      : null;

  if (forbiddenAction) {
    const variedInTier = pool.filter((p) => p.primaryAction !== forbiddenAction);
    if (variedInTier.length > 0) {
      pool = variedInTier;
    } else {
      const variedGlobal = basePool.filter(
        (p) =>
          p.primaryAction !== forbiddenAction &&
          (!options?.excludeSlideOnly ||
            !p.obstacles.some((o) => isSlideOnlyObstacle(o.kind)))
      );
      if (variedGlobal.length > 0) {
        pool = variedGlobal;
      }
    }
  }

  const filtered = pool.filter((p) => p.id !== lastPatternId);
  const candidates = filtered.length > 0 ? filtered : pool;
  const idx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  return candidates[idx];
}

/**
 * Balanced actual path-distance spacing (in meters) between superpower value spawns.
 * Paired with the time-based cooldown so total power-up uptime stays around ~25-30%.
 */
export function computeNextPowerUpSpacing(
  distanceMeters: number,
  rng: () => number = Math.random
): number {
  const diff = computeDifficultyFactor(distanceMeters);
  const minGap = GAME_TUNING.powerUps.minSpacingM + diff * 30;
  const maxGap = GAME_TUNING.powerUps.maxSpacingM + diff * 35;
  return Math.round(minGap + Math.max(0, Math.min(0.9999, rng())) * (maxGap - minGap));
}

/**
 * Returns true only when the spawn cursor has reached or passed the next allowed
 * path distance for a superpower moral value.
 */
export function canSpawnSuperpowerAtDistance(
  distAhead: number,
  nextAllowedPowerUpDist: number
): boolean {
  return distAhead >= nextAllowedPowerUpDist;
}

/**
 * Combined time + cooldown + distance gate for superpower spawns:
 * - Strictly prevents any power-up during the first 15-20s of a run (firstSpawnMinTimeS = 17s).
 * - Prevents overlapping spawns while a power-up is already active.
 * - Enforces >= 12s cooldown after the previous power-up finishes so base running stays primary.
 */
export function canSpawnPowerUpNow(params: {
  runElapsedS: number;
  lastPowerUpEndS: number;
  hasActivePowerUp: boolean;
  hasPendingPowerUpOnTrack: boolean;
  distAhead: number;
  nextAllowedPowerUpDist: number;
}): boolean {
  if (params.runElapsedS < GAME_TUNING.powerUps.firstSpawnMinTimeS) {
    return false;
  }
  if (params.hasActivePowerUp || params.hasPendingPowerUpOnTrack) {
    return false;
  }
  if (
    params.lastPowerUpEndS >= 0 &&
    params.runElapsedS - params.lastPowerUpEndS <
      GAME_TUNING.powerUps.cooldownAfterExpiryS
  ) {
    return false;
  }
  return canSpawnSuperpowerAtDistance(
    params.distAhead,
    params.nextAllowedPowerUpDist
  );
}

/**
 * Returns a rhythmic coin line length between 5 and 8 coins.
 */
export function computeCoinLineCount(rng: () => number = Math.random): number {
  const min = GAME_TUNING.coins.minLineCount;
  const max = GAME_TUNING.coins.maxLineCount;
  return min + Math.floor(Math.max(0, Math.min(0.9999, rng())) * (max - min + 1));
}

/**
 * Computes maximum allowable distance between consecutive coin streams
 * so no stretch longer than ~3 seconds passes without coins during normal running.
 */
export function computeMaxCoinGapMeters(currentSpeed: number): number {
  const safeSpeed = Math.max(BASE_START_SPEED, currentSpeed);
  return Math.round(safeSpeed * GAME_TUNING.coins.maxGapSeconds * 10) / 10;
}

export interface SpawnedObstacleSpec {
  lane: LaneIndex;
  kind: ObstacleKind;
  zOffset: number;
}

export interface SpawnedMoralSpec {
  lane: LaneIndex;
  value: MoralValueDef;
  zOffset: number;
  style: 'orb' | 'gate';
}

export interface SpawnedRowPattern {
  obstacles: SpawnedObstacleSpec[];
  morals: SpawnedMoralSpec[];
  powerUpLane: LaneIndex | null;
  powerUpZOffset: number;
}

const ALL_LANES: LaneIndex[] = [-1, 0, 1];
const JUMP_OBSTACLES: ObstacleKind[] = [
  'low_barrier',
  'construction_barrier',
  'wooden_crates',
  'stone_block',
];
const SLIDE_OBSTACLES: ObstacleKind[] = ['overhead_barrier', 'low_tunnel'];
const SOLID_BLOCKERS: ObstacleKind[] = [
  'parked_vehicle',
  'moving_vehicle',
  'parked_bus',
  'moving_bus',
  'parked_truck',
  'moving_truck',
];

const MOVING_OBSTACLES: ObstacleKind[] = [
  'moving_vehicle',
  'moving_bus',
  'moving_truck',
];

/**
 * Computes minimum safe longitudinal reaction distance (meters) at current speed:
 * speed * GAME_TUNING.obstacles.minReactionTimeS (default speed * 1.6s).
 */
export function computeMinReactionDistance(currentSpeed: number): number {
  const safeSpeed = Math.max(BASE_START_SPEED, currentSpeed);
  return Math.round(safeSpeed * GAME_TUNING.obstacles.minReactionTimeS * 100) / 100;
}

/** Returns true for tall/non-jumpable vehicles that cannot be cleared by a normal ground jump or ramp. */
export function isNonJumpableVehicle(kind: ObstacleKind): boolean {
  return SOLID_BLOCKERS.includes(kind);
}

/**
 * Checks whether two obstacle rows (e.g., trailing row of previous pattern + leading row of next pattern)
 * remain fair when separated by `zSeparation` meters at `currentSpeed`:
 * - If `zSeparation >= computeMinReactionDistance(currentSpeed)` (speed * 1.6s), always fair.
 * - If closer than reaction distance, the combined non-jumpable vehicles across both rows must NOT
 *   block all 3 lanes (at least one lane must remain open, have a bus_with_ramp, or a jumpable/slideable obstacle).
 */
export function areConsecutiveRowsFair(
  rowA: Pick<SpawnedObstacleSpec, 'lane' | 'kind'>[],
  rowB: Pick<SpawnedObstacleSpec, 'lane' | 'kind'>[],
  zSeparation: number,
  currentSpeed: number
): boolean {
  const isSingleRowFair = (row: Pick<SpawnedObstacleSpec, 'lane' | 'kind'>[]) => {
    if (row.length === 0) return true;
    const blocked = new Set<LaneIndex>();
    const ramps = new Set<LaneIndex>();
    for (const obs of row) {
      if (obs.kind === 'bus_with_ramp') {
        ramps.add(obs.lane);
      } else if (isNonJumpableVehicle(obs.kind)) {
        blocked.add(obs.lane);
      }
    }
    return ALL_LANES.some((lane) => !blocked.has(lane) || ramps.has(lane));
  };

  if (!isSingleRowFair(rowA) || !isSingleRowFair(rowB)) return false;

  const minDist = computeMinReactionDistance(currentSpeed);
  if (zSeparation >= minDist) return true;

  return isSingleRowFair([...rowA, ...rowB]);
}

/**
 * Jump-Shoes («قفزات التواضع») Lane Coin Sweep selector:
 * Picks ONLY uncollected coins in the player's current lane along the flight corridor [minZ, maxZ],
 * ordered nearest-to-farthest (descending Z, since player runs toward -Z) so coins pop sequentially.
 */
export function selectLaneSweepCoins<
  T extends { lane: LaneIndex; z: number; collected: boolean }
>(coins: T[], playerLane: LaneIndex, minZ: number, maxZ: number): T[] {
  return coins
    .filter(
      (c) =>
        !c.collected &&
        c.lane === playerLane &&
        c.z <= maxZ &&
        c.z >= minZ
    )
    .sort((a, b) => b.z - a.z);
}

export function isRowSolvable(obstacles: SpawnedObstacleSpec[]): boolean {
  if (obstacles.length === 0) return true;
  for (const lane of ALL_LANES) {
    const inLane = obstacles.filter((o) => o.lane === lane);
    if (inLane.length === 0) return true;
    const hasSolidBlocker = inLane.some((o) => SOLID_BLOCKERS.includes(o.kind));
    if (!hasSolidBlocker) {
      const sameZConflict = inLane.some((a, i) =>
        inLane.some(
          (b, j) =>
            i !== j &&
            Math.abs(a.zOffset - b.zOffset) < 4 &&
            ((JUMP_OBSTACLES.includes(a.kind) && SLIDE_OBSTACLES.includes(b.kind)) ||
              (SLIDE_OBSTACLES.includes(a.kind) && JUMP_OBSTACLES.includes(b.kind)))
        )
      );
      if (!sameZConflict) return true;
    }
  }

  const zPoints = Array.from(new Set(obstacles.map((o) => Math.round(o.zOffset / 5) * 5)));
  for (const zp of zPoints) {
    const slice = obstacles.filter((o) => Math.abs(o.zOffset - zp) <= 4.5);
    const hasOpenOrPassableLane = ALL_LANES.some((lane) => {
      const inL = slice.filter((o) => o.lane === lane);
      return inL.length === 0 || !inL.some((o) => SOLID_BLOCKERS.includes(o.kind));
    });
    if (!hasOpenOrPassableLane) return false;
  }
  return true;
}

/**
 * Strict pattern fairness audit enforcing:
 * 1. Solvability at every Z-slice (no 3-lane solid walls).
 * 2. Generous internal separation between conflicting jump/slide actions (>= 12m in same lane).
 * 3. Oncoming moving-vehicle isolation: >= 1 lane remains completely free of solid blockers
 *    across the entire pattern so fast oncoming traffic can never converge into an unavoidable wall.
 * 4. Opening warmup patterns contain zero oncoming moving vehicles and keep >= 1 empty lane per beat.
 */
export function validatePatternFairness(pattern: ObstaclePattern): {
  fair: boolean;
  reason?: string;
} {
  if (!isRowSolvable(pattern.obstacles)) {
    return { fair: false, reason: 'Pattern failed basic row solvability' };
  }

  for (const lane of ALL_LANES) {
    const inLane = pattern.obstacles
      .filter((o) => o.lane === lane)
      .sort((a, b) => b.zOffset - a.zOffset);
    for (let i = 0; i < inLane.length - 1; i++) {
      const first = inLane[i];
      const second = inLane[i + 1];
      const sep = Math.abs(first.zOffset - second.zOffset);
      const isJumpSlidePair =
        (JUMP_OBSTACLES.includes(first.kind) && SLIDE_OBSTACLES.includes(second.kind)) ||
        (SLIDE_OBSTACLES.includes(first.kind) && JUMP_OBSTACLES.includes(second.kind));
      if (isJumpSlidePair && sep < 12) {
        return {
          fair: false,
          reason: `Rapid jump/slide conflict in lane ${lane} (${sep}m < 12m)`,
        };
      }
      if (sep < 10) {
        return {
          fair: false,
          reason: `Cramped consecutive obstacles in lane ${lane} (${sep}m < 10m)`,
        };
      }
    }
  }

  const hasMoving = pattern.obstacles.some((o) => MOVING_OBSTACLES.includes(o.kind));
  if (hasMoving) {
    if (pattern.difficulty === 'opening') {
      return { fair: false, reason: 'Opening patterns must not contain oncoming moving vehicles' };
    }
    const hasSolidFreeEscapeLane = ALL_LANES.some(
      (lane) =>
        !pattern.obstacles.some(
          (o) => o.lane === lane && SOLID_BLOCKERS.includes(o.kind)
        )
    );
    if (!hasSolidFreeEscapeLane) {
      return {
        fair: false,
        reason: 'Moving-vehicle pattern must preserve >= 1 lane free of solid blockers',
      };
    }
  }

  if (pattern.difficulty === 'opening') {
    const zPoints = Array.from(
      new Set(pattern.obstacles.map((o) => Math.round(o.zOffset / 5) * 5))
    );
    for (const zp of zPoints) {
      const slice = pattern.obstacles.filter((o) => Math.abs(o.zOffset - zp) <= 5.0);
      const occupiedLanes = new Set(slice.map((o) => o.lane));
      if (occupiedLanes.size >= 3) {
        return {
          fair: false,
          reason: `Opening pattern occupies all 3 lanes around z=${zp}`,
        };
      }
    }
  }

  return { fair: true };
}

export interface MoralDecisionSetOptions {
  /** When false, returns [] so non-superpower values stay completely hidden from the track. */
  allowSuperpower?: boolean;
  /** Prevents the exact same superpower moral value from repeating consecutively. */
  lastSuperpowerId?: MoralCategory | null;
}

/**
 * Superpower-Only Moral Collectible Generator:
 * - Hides all non-superpower values from the track so EVERY moral emblem on the road grants a real superpower!
 * - Enforces balanced distance spacing: when `allowSuperpower` is false, returns [] (no non-power filler values).
 * - When `allowSuperpower` is true, spawns 1 clear superpower moral collectible (never repeating `lastSuperpowerId`).
 */
export function generateMoralDecisionSet(
  _distanceMeters: number,
  rng: () => number = Math.random,
  options?: MoralDecisionSetOptions
): SpawnedMoralSpec[] {
  const allowSuperpower = options?.allowSuperpower ?? true;
  if (!allowSuperpower) {
    return [];
  }
  const lastSuperpowerId = options?.lastSuperpowerId ?? null;

  const pick = <T,>(arr: T[]): T =>
    arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];

  const shuffled = [...ALL_LANES].sort(() => rng() - 0.5);
  const avail = SUPERPOWER_MORAL_VALUES.filter((v) => v.id !== lastSuperpowerId);
  const picked = avail.length > 0 ? pick(avail) : pick(SUPERPOWER_MORAL_VALUES);

  return [
    {
      lane: shuffled[0],
      value: picked,
      zOffset: 0,
      style: 'orb',
    },
  ];
}

export function generateProceduralRow(
  distanceMeters: number,
  rng: () => number = Math.random
): SpawnedRowPattern {
  const pattern = selectObstaclePattern(distanceMeters, null, rng);
  const morals = generateMoralDecisionSet(distanceMeters, rng).map((m) => ({
    ...m,
    zOffset: -pattern.length - 14 + m.zOffset,
  }));
  return {
    obstacles: pattern.obstacles.map((o) => ({ ...o })),
    morals,
    powerUpLane: null,
    powerUpZOffset: -8,
  };
}

/**
 * Picks a short Values Quiz question linked to a moral value that appeared in this run
 * whenever possible, falling back to a family-friendly question from the pool.
 */
export function pickQuizQuestionForRun(
  recentRunValues: MoralCategory[],
  rng: () => number = Math.random
): MoralQuizQuestion {
  const recentSet = new Set(recentRunValues);
  const matched = MORAL_QUIZ_QUESTIONS.filter((q) =>
    recentSet.has(q.relatedValueId)
  );
  const pool = matched.length > 0 ? matched : MORAL_QUIZ_QUESTIONS;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

/**
 * Returns a copy of a Values Quiz question with its 3 plausible options randomly shuffled
 * and `correctIndex` remapped cleanly to the shuffled position of the true answer.
 */
export function shuffleQuizQuestion(
  question: MoralQuizQuestion,
  rng: () => number = Math.random
): MoralQuizQuestion {
  const indices: [number, number, number] = [0, 1, 2];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.max(0, Math.min(0.9999, rng())) * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  const optionsAr: [string, string, string] = [
    question.optionsAr[indices[0]],
    question.optionsAr[indices[1]],
    question.optionsAr[indices[2]],
  ];
  const optionsEn: [string, string, string] = [
    question.optionsEn[indices[0]],
    question.optionsEn[indices[1]],
    question.optionsEn[indices[2]],
  ];
  const newCorrect = indices.indexOf(question.correctIndex) as 0 | 1 | 2;
  return {
    ...question,
    optionsAr,
    optionsEn,
    correctIndex: newCorrect,
  };
}

export interface RunMissionMetrics {
  positiveCollected: number;
  negativeAvoided: number;
  distance: number;
  honestyCollected: number;
  trustworthinessCollected: number;
  charityCollected: number;
  noCollisionDistance: number;
  longestStreak: number;
  valuesEarned: number;
  quizzesCorrect: number;
}

export function getActiveMissions(
  completedIds: string[],
  maxActive = 3
): MissionDef[] {
  const completedSet = new Set(completedIds);
  return MISSIONS.filter((m) => !completedSet.has(m.id)).slice(0, maxActive);
}

export function computePermanentMultiplier(completedMissionCount: number): number {
  return Math.round((1.0 + Math.max(0, completedMissionCount) * 0.2) * 10) / 10;
}

export function evaluateMissions(
  existingProgress: Record<string, number>,
  completedIds: string[],
  run: RunMissionMetrics
): {
  updatedProgress: Record<string, number>;
  newlyCompleted: MissionDef[];
  allCompletedIds: string[];
  permanentMultiplier: number;
  bonusValues: number;
} {
  const completedSet = new Set(completedIds);
  const updatedProgress = { ...existingProgress };
  const newlyCompleted: MissionDef[] = [];
  let bonusValues = 0;

  for (const mission of MISSIONS) {
    const prev = updatedProgress[mission.id] ?? 0;
    let nextVal = prev;

    switch (mission.metric) {
      case 'positive_collected':
        nextVal = prev + run.positiveCollected;
        break;
      case 'negative_avoided':
        nextVal = prev + run.negativeAvoided;
        break;
      case 'distance':
        nextVal = prev + Math.floor(run.distance);
        break;
      case 'honesty_collected':
        nextVal = prev + run.honestyCollected;
        break;
      case 'trustworthiness_collected':
        nextVal = prev + run.trustworthinessCollected;
        break;
      case 'charity_collected':
        nextVal = prev + run.charityCollected;
        break;
      case 'no_collision_distance':
        nextVal = Math.max(prev, Math.floor(run.noCollisionDistance));
        break;
      case 'streak_reached':
        nextVal = Math.max(prev, run.longestStreak);
        break;
      case 'values_earned':
        nextVal = prev + run.valuesEarned;
        break;
      case 'quiz_correct':
        nextVal = prev + run.quizzesCorrect;
        break;
    }

    updatedProgress[mission.id] = Math.min(mission.target, nextVal);
    if (!completedSet.has(mission.id) && nextVal >= mission.target) {
      completedSet.add(mission.id);
      newlyCompleted.push(mission);
      bonusValues += mission.rewardValues;
    }
  }

  const allCompletedIds = Array.from(completedSet);
  return {
    updatedProgress,
    newlyCompleted,
    allCompletedIds,
    permanentMultiplier: computePermanentMultiplier(allCompletedIds.length),
    bonusValues,
  };
}

export function updateDailyChallenges(
  current: DailyChallengeState,
  todayKey: string,
  run: RunMissionMetrics
): DailyChallengeState {
  const base: DailyChallengeState =
    current.dateKey === todayKey
      ? {
          dateKey: todayKey,
          progress: { ...current.progress },
          claimedIds: [...current.claimedIds],
        }
      : { dateKey: todayKey, progress: {}, claimedIds: [] };

  for (const ch of DAILY_CHALLENGES) {
    const prev = base.progress[ch.id] ?? 0;
    let nextVal = prev;
    switch (ch.metric) {
      case 'values_earned':
        nextVal = prev + run.valuesEarned;
        break;
      case 'trustworthiness_collected':
        nextVal = prev + run.trustworthinessCollected;
        break;
      case 'no_collision_distance':
        nextVal = Math.max(prev, Math.floor(run.noCollisionDistance));
        break;
      case 'quiz_correct':
        nextVal = prev + run.quizzesCorrect;
        break;
      case 'positive_collected':
        nextVal = prev + run.positiveCollected;
        break;
    }
    base.progress[ch.id] = Math.min(ch.target, nextVal);
  }

  return base;
}

export function pickSuggestedMoralValue(
  collectedPositiveIds: Set<MoralCategory>,
  hitNegativeValues: MoralValueDef[]
): MoralValueDef {
  for (const neg of hitNegativeValues) {
    if (neg.counterPositiveId) {
      const counter = POSITIVE_MORAL_VALUES.find(
        (v) => v.id === neg.counterPositiveId
      );
      if (counter) return counter;
    }
  }
  const uncollected = POSITIVE_MORAL_VALUES.find(
    (v) => !collectedPositiveIds.has(v.id)
  );
  return uncollected ?? POSITIVE_MORAL_VALUES[0];
}

export function evaluateAchievements(
  stats: PlayerStats,
  alreadyUnlocked: string[]
): {
  newlyUnlocked: AchievementDef[];
  allUnlockedIds: string[];
} {
  const unlockedSet = new Set(alreadyUnlocked);
  const newlyUnlocked: AchievementDef[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (unlockedSet.has(ach.id)) continue;
    let current = 0;
    switch (ach.metric) {
      case 'total_honesty':
        current = stats.totalHonesty;
        break;
      case 'total_trustworthiness':
        current = stats.totalTrustworthiness;
        break;
      case 'best_distance':
        current = stats.bestDistance;
        break;
      case 'total_positive':
        current = stats.totalPositiveChoices;
        break;
      case 'clean_speech_run':
        current = stats.cleanSpeechRuns;
        break;
      case 'total_kindness':
        current = stats.totalKindness;
        break;
      case 'best_streak':
        current = stats.bestStreak;
        break;
    }
    if (current >= ach.target) {
      unlockedSet.add(ach.id);
      newlyUnlocked.push(ach);
    }
  }

  return {
    newlyUnlocked,
    allUnlockedIds: Array.from(unlockedSet),
  };
}

export function evaluateEnvironmentUnlocks(
  totalDistance: number,
  alreadyUnlocked: EnvironmentId[]
): {
  newlyUnlocked: EnvironmentDef[];
  allUnlockedIds: EnvironmentId[];
} {
  const unlockedSet = new Set<EnvironmentId>(alreadyUnlocked);
  unlockedSet.add('modern_urban');
  unlockedSet.add('traditional_souq');
  const newlyUnlocked: EnvironmentDef[] = [];

  for (const env of ENVIRONMENTS) {
    if (!unlockedSet.has(env.id) && totalDistance >= env.unlockDistance) {
      unlockedSet.add(env.id);
      newlyUnlocked.push(env);
    }
  }

  return {
    newlyUnlocked,
    allUnlockedIds: Array.from(unlockedSet),
  };
}

export interface SprintLegAngles {
  hipX: number;
  hipZ: number;
  kneeX: number;
  ankleX: number;
}

export interface SprintArmAngles {
  shPosY: number;
  shPosZ: number;
  shX: number;
  shY: number;
  shZ: number;
  elbX: number;
  elbZ: number;
}

export interface HumanSprintGaitSample {
  hipX: number;
  hipY: number;
  hipRotX: number;
  hipRotY: number;
  hipRotZ: number;
  lumbarRotX: number;
  lumbarRotY: number;
  lumbarRotZ: number;
  chestRotX: number;
  chestRotY: number;
  chestRotZ: number;
  headRotX: number;
  headRotY: number;
  leftLeg: SprintLegAngles;
  rightLeg: SprintLegAngles;
  leftArm: SprintArmAngles;
  rightArm: SprintArmAngles;
}

function evaluateSprintLeg(
  p: number,
  sideSign: -1 | 1,
  speedFactor: number
): SprintLegAngles {
  const sf = Math.max(0, Math.min(1, speedFactor));
  // Energetic real athletic sprint (NOT jog!):
  // High front knee drive (+1.05..+1.22), sharp forward shin extension, forefoot strike, forceful rear push-off
  const sp = Math.sin(p);
  const cp = Math.cos(p);
  const hipX =
    sp >= 0
      ? Math.pow(sp, 0.84) * (0.98 + sf * 0.18) + 0.1
      : -Math.pow(-sp, 0.9) * (0.74 + sf * 0.14) + 0.06;

  // Tight, athletic sprint foot track with subtle clearance during high-knee lift
  const hipZ = sideSign * (0.012 + cp * 0.026);

  // Fast heel-kick recovery -> crisp forward shin extension before forefoot strike -> brief shock knee flexion
  const heelKick =
    Math.pow(0.5 + 0.5 * Math.cos(p - 0.3), 2.5) * (1.72 + sf * 0.24);
  const frontReachExtend = Math.max(0, sp) * Math.max(0, cp) * 0.34;
  const stanceYield =
    Math.pow(0.5 + 0.5 * Math.cos(p - Math.PI), 3.4) * 0.38;
  const kneeX = -Math.max(0.14, 0.12 + heelKick + stanceYield - frontReachExtend);

  // Forefoot strike readiness & explosive rear toe push-off
  const toeOffPush =
    Math.pow(0.5 - 0.5 * Math.sin(p - 0.1), 2.3) * (0.58 + sf * 0.14);
  const forefootDorsi = Math.pow(0.5 + 0.5 * Math.sin(p + 0.38), 1.5) * 0.24;
  const ankleX = forefootDorsi - toeOffPush;

  return { hipX, hipZ, kneeX, ankleX };
}

function evaluateSprintArm(
  armPhase: number,
  sideSign: -1 | 1,
  speedFactor: number
): SprintArmAngles {
  const sf = Math.max(0, Math.min(1, speedFactor));
  const s = Math.sin(armPhase);
  const c = Math.cos(armPhase);
  // Crisp, fast alternating sprint arm swing driving close to body
  const swing =
    s * (0.98 + sf * 0.2) +
    Math.sin(2 * armPhase + 0.24) * 0.05;
  const fwd = Math.max(0, s);
  const back = Math.max(0, -s);

  const shPosY = 0.232 + fwd * 0.036 - back * 0.02;
  const shPosZ = -s * (0.055 + sf * 0.015);
  const shX = swing - 0.06;

  // Arms stay tight & close to the ribs; elbows bent ~90° (~1.52–1.72 rad) for athletic drive
  const shY = sideSign * (0.1 + s * (0.28 + sf * 0.04) + c * 0.04);
  const shZ = sideSign * (0.072 - fwd * 0.032 + back * (0.068 + sf * 0.02));
  const elbX = 1.52 + fwd * (0.22 + sf * 0.06) - back * (0.14 - sf * 0.02);
  const elbZ =
    sideSign * (-fwd * (0.14 + sf * 0.03) + back * (0.08 + sf * 0.02) - c * 0.03);

  return { shPosY, shPosZ, shX, shY, shZ, elbX, elbZ };
}

/**
 * Pure biomechanical human sprinting gait model (True Sprint — NOT Jog!):
 * - Torso leaned slightly forward into the run; head steady & level looking straight ahead.
 * - Fast continuous stride rhythm with high knee drive, forward leg reach, forefoot strike,
 *   rapid weight transfer, and forceful rear push-off with zero pause.
 * - Opposite arms & legs pump briskly with elbows bent ~90° close to the torso.
 */
export function evaluateHumanSprintGait(
  phase: number,
  speedFactor: number
): HumanSprintGaitSample {
  const sf = Math.max(0, Math.min(1, speedFactor));
  const pL = phase;
  const pR = phase + Math.PI;
  const s = Math.sin(pL);

  // Springy double-frequency stride rhythm
  const flightWave = -Math.cos(pL * 2 - 0.34);
  const hipY = 0.938 + flightWave * (0.052 + sf * 0.016);
  const hipX = Math.cos(pL - 0.12) * 0.03;

  // Athletic forward torso lean split across pelvis, lumbar, and chest
  const hipRotX = -(0.14 + sf * 0.055);
  const hipRotY = s * (0.17 + sf * 0.045);
  const hipRotZ = Math.cos(pL) * (0.064 + sf * 0.015);

  const lumbarRotX = -(0.13 + sf * 0.05);
  const lumbarRotY = -s * (0.08 + sf * 0.02);
  const lumbarRotZ = -Math.cos(pL - 0.1) * 0.034;

  const chestPhase = Math.sin(pL - 0.12);
  const chestRotX = -(0.17 + sf * 0.075);
  const chestRotY = -chestPhase * (0.25 + sf * 0.06);
  const chestRotZ = -Math.cos(pL - 0.16) * (0.072 + sf * 0.02);

  // Head remains steady & level pointing straight ahead in the direction of motion
  const totalForwardLean = hipRotX + lumbarRotX + chestRotX;
  const headRotX = -totalForwardLean * 0.9 + Math.cos(pL * 2 - 0.5) * 0.012;
  const headRotY = -(hipRotY + lumbarRotY + chestRotY) * 0.88;

  return {
    hipX,
    hipY,
    hipRotX,
    hipRotY,
    hipRotZ,
    lumbarRotX,
    lumbarRotY,
    lumbarRotZ,
    chestRotX,
    chestRotY,
    chestRotZ,
    headRotX,
    headRotY,
    leftLeg: evaluateSprintLeg(pL, -1, sf),
    rightLeg: evaluateSprintLeg(pR, 1, sf),
    leftArm: evaluateSprintArm(pR, -1, sf),
    rightArm: evaluateSprintArm(pL, 1, sf),
  };
}

/**
 * Exact top surface Y of the sculpted «زلاجة بر الوالدين» hoverboard deck in bodyPivot space.
 */
export const HOVERBOARD_DECK_TOP_Y = 0.175;

// Exact leg rig constants mirrored from PlayerCharacter.ts for 0.000m foot-to-deck alignment
const HB_HIP_OFFSET_X = 0.098;
const HB_HIP_OFFSET_Y = -0.025;
const HB_THIGH_LEN = 0.425;
const HB_SHIN_LEN = 0.44;
const HB_ANKLE_TO_SOLE_Y = -0.056;
const HB_SHOE_MID_Z = -0.052;

export interface HoverboardLegAngles {
  hipX: number;
  hipY: number;
  hipZ: number;
  kneeX: number;
  ankleX: number;
  ankleZ: number;
}

export interface HoverboardStanceInput {
  elapsed: number;
  lateralVelocity: number;
  playerVy: number;
  isAirborne: boolean;
  landingDip: number;
  isCrouchSlide: boolean;
}

export interface HoverboardStanceSample {
  hipX: number;
  hipY: number;
  hipRotX: number;
  hipRotY: number;
  hipRotZ: number;
  torsoRotX: number;
  torsoRotY: number;
  torsoRotZ: number;
  chestRotX: number;
  chestRotY: number;
  chestRotZ: number;
  headRotX: number;
  headRotY: number;
  leftLeg: HoverboardLegAngles;
  rightLeg: HoverboardLegAngles;
  leftArm: SprintArmAngles;
  rightArm: SprintArmAngles;
  // Unified board + rider transforms applied together on bodyPivot so both move as ONE unit
  boardOlliePitch: number;
  boardCarveRoll: number;
  boardCarveYaw: number;
  boardHoverBobY: number;
  boardPivotX: number;
}

export interface HoverboardFootContact {
  x: number;
  y: number;
  z: number;
  soleUpY: number;
}

function rotX3(v: [number, number, number], a: number): [number, number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}

function rotY3(v: [number, number, number], a: number): [number, number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}

function rotZ3(v: [number, number, number], a: number): [number, number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
}

/** Three.js default Euler XYZ order: Rx(x) * Ry(y) * Rz(z) * v */
function rotXYZ3(
  v: [number, number, number],
  ex: number,
  ey: number,
  ez: number
): [number, number, number] {
  return rotX3(rotY3(rotZ3(v, ez), ey), ex);
}

function evalSingleHoverFoot(
  hipPos: [number, number, number],
  hipRot: [number, number, number],
  sideSign: -1 | 1,
  leg: HoverboardLegAngles
): HoverboardFootContact {
  // Sole center & sole up-normal in ankle local space
  const soleInAnkle: [number, number, number] = [0, HB_ANKLE_TO_SOLE_Y, HB_SHOE_MID_Z];
  const upInAnkle: [number, number, number] = [0, 1, 0];

  // Ankle -> Knee
  const pKnee = rotXYZ3(soleInAnkle, leg.ankleX, 0, leg.ankleZ);
  pKnee[1] -= HB_SHIN_LEN;
  const uKnee = rotXYZ3(upInAnkle, leg.ankleX, 0, leg.ankleZ);

  // Knee -> Hip socket
  const pHipLocal = rotX3(pKnee, leg.kneeX);
  pHipLocal[1] -= HB_THIGH_LEN;
  const uHipLocal = rotX3(uKnee, leg.kneeX);

  // Hip socket -> Pelvis (hips)
  const pPelvis = rotXYZ3(pHipLocal, leg.hipX, leg.hipY, leg.hipZ);
  pPelvis[0] += sideSign * HB_HIP_OFFSET_X;
  pPelvis[1] += HB_HIP_OFFSET_Y;
  const uPelvis = rotXYZ3(uHipLocal, leg.hipX, leg.hipY, leg.hipZ);

  // Pelvis -> bodyPivot (where hoverboard deck rests at y = HOVERBOARD_DECK_TOP_Y)
  const pBody = rotXYZ3(pPelvis, hipRot[0], hipRot[1], hipRot[2]);
  pBody[0] += hipPos[0];
  pBody[1] += hipPos[1];
  pBody[2] += hipPos[2];
  const uBody = rotXYZ3(uPelvis, hipRot[0], hipRot[1], hipRot[2]);

  return {
    x: pBody[0],
    y: pBody[1],
    z: pBody[2],
    soleUpY: uBody[1],
  };
}

/**
 * Exact Forward Kinematics evaluator for both sneakers in bodyPivot local space.
 * Used both internally to lock soles onto the deck AND in automated tests!
 */
export function computeHoverboardFeetPositions(stance: HoverboardStanceSample): {
  left: HoverboardFootContact;
  right: HoverboardFootContact;
} {
  const hipPos: [number, number, number] = [stance.hipX, stance.hipY, 0];
  const hipRot: [number, number, number] = [
    stance.hipRotX,
    stance.hipRotY,
    stance.hipRotZ,
  ];
  return {
    left: evalSingleHoverFoot(hipPos, hipRot, -1, stance.leftLeg),
    right: evalSingleHoverFoot(hipPos, hipRot, 1, stance.rightLeg),
  };
}

/**
 * Dynamic Sideways Subway-Surfers Hoverboard Stance + Unified Ollie Jump & Landing Solver:
 * - True sideways skate stance (~72° pelvis yaw: left foot forward near nose, right foot planted near tail)
 * - Upper lumbar, chest & head counter-rotate smoothly toward -Z so the rider looks straight ahead
 * - Analytical foot-to-deck solver locks BOTH sneaker soles flush onto y = HOVERBOARD_DECK_TOP_Y
 *   with zero floating, zero clipping, and zero lateral drift across cruising, lane carves,
 *   Ollie jumps, deep shock-absorbing landing crouches, and hoverboard crouch-slides!
 */
export function evaluateHoverboardStance(
  input: HoverboardStanceInput
): HoverboardStanceSample {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const { elapsed, lateralVelocity, playerVy, isAirborne, isCrouchSlide } = input;
  const landingDip = clamp(input.landingDip, 0, 0.35);

  // Subtle organic carving & knee-pumping rhythm while gliding
  const pumpWave = Math.sin(elapsed * 4.6);
  const surfSway = isCrouchSlide ? pumpWave * 0.045 : pumpWave * 0.085;
  const carveNorm = clamp(-lateralVelocity / 11.5, -1, 1);

  // Unified board + rider Ollie pitch on bodyPivot.rotation.x:
  // Positive rotation.x lifts the -Z nose UPWARD cleanly (classic skateboarding Ollie!),
  // levels near apex, dips slightly before touchdown, and rebounds on landing shock absorption!
  let boardOlliePitch = 0;
  if (isAirborne) {
    if (playerVy >= 0) {
      // Crisp Ollie nose-up pop peaking at +0.34 rad on ascent
      const riseNorm = clamp(playerVy / 15.5, 0, 1);
      boardOlliePitch = 0.06 + Math.pow(riseNorm, 0.72) * 0.28;
    } else {
      // Smooth apex leveling into subtle nose-down landing preparation
      const fallNorm = clamp(-playerVy / 18.0, 0, 1);
      boardOlliePitch = 0.05 - fallNorm * 0.16;
    }
  } else if (landingDip > 0.005) {
    // Brief tactile nose dip on touchdown rebound
    boardOlliePitch = -landingDip * 0.32;
  } else {
    // Subtle aerodynamic nose float when cruising; low nose tuck when sliding/ducking on hoverboard
    boardOlliePitch = isCrouchSlide ? -0.055 : 0.03 + Math.sin(elapsed * 3.2) * 0.014;
  }

  // Unified lane-switch carve roll & yaw on bodyPivot (board + rider carve together as ONE unit)
  const boardCarveRoll = clamp(
    -surfSway * 0.88 + carveNorm * 0.32,
    -0.38,
    0.38
  );
  const boardCarveYaw = clamp(
    surfSway * 0.34 + carveNorm * 0.19,
    -0.25,
    0.25
  );
  const boardHoverBobY = isAirborne
    ? 0
    : isCrouchSlide
    ? 0.004 + Math.sin(elapsed * 8.4) * 0.006
    : 0.022 + Math.sin(elapsed * 8.4) * 0.016;
  const boardPivotX = surfSway * 0.52;

  // Athletic knee flexion & wide skateboarding stance splay
  const airTuck = isAirborne
    ? clamp(0.18 + Math.max(0, playerVy / 22) * 0.24, 0.12, 0.42)
    : 0;
  const landFlex = landingDip * 1.65;

  const hipRotY = isCrouchSlide ? -1.16 : -1.26; // ~-72° regular stance (left foot forward, right foot rear)
  const hipRotX = 0;
  const hipRotZ = 0;

  // Compute exact symmetric athletic knee bend & sideways stance splay along board length
  const kneeBend = isCrouchSlide
    ? -2.02
    : -clamp(0.76 + Math.sin(elapsed * 4.6) * 0.055 + airTuck * 1.15 + landFlex, 0.68, 1.56);
  const hipFlex = isCrouchSlide ? -kneeBend * 0.54 : -kneeBend * 0.51;
  const legSplay = isCrouchSlide
    ? 0.62
    : clamp(0.34 + airTuck * 0.1 + landingDip * 0.26, 0.3, 0.52);

  // Analytical ankle pitch & roll leveling so BOTH shoe outsoles sit flat on the grip deck
  const anklePitchComp = -(hipFlex * Math.cos(legSplay) + kneeBend);
  const ankleRollComp = legSplay * Math.cos(hipFlex);

  // Left leg = lead/front foot toward nose (-Z), slightly toed forward for authentic skate style
  const leftLeg: HoverboardLegAngles = {
    hipX: hipFlex,
    hipY: 0.18,
    hipZ: -legSplay,
    kneeX: kneeBend,
    ankleX: anklePitchComp,
    ankleZ: ankleRollComp,
  };
  // Right leg = rear/tail foot toward tail (+Z), planted firmly across the tail deck
  const rightLeg: HoverboardLegAngles = {
    hipX: hipFlex,
    hipY: -0.06,
    hipZ: legSplay,
    kneeX: kneeBend,
    ankleX: anklePitchComp,
    ankleZ: -ankleRollComp,
  };

  // Solve EXACT hipX & hipY via closed-form forward kinematics so BOTH soles rest flush on deck!
  const probeL = evalSingleHoverFoot([0, 0, 0], [hipRotX, hipRotY, hipRotZ], -1, leftLeg);
  const probeR = evalSingleHoverFoot([0, 0, 0], [hipRotX, hipRotY, hipRotZ], 1, rightLeg);
  const minSoleRelY = Math.min(probeL.y, probeR.y);
  const hipY = HOVERBOARD_DECK_TOP_Y - minSoleRelY;
  const hipX = -((probeL.x + probeR.x) * 0.5);

  // Upper body counter-rotation: pelvis stays sideways (-1.26 rad), while lumbar + chest + head
  // smoothly counter-rotate so the rider faces straight down the road (-Z) with an athletic skate profile!
  const totalCounterYaw = -hipRotY;
  const torsoRotY = totalCounterYaw * 0.36 - surfSway * 0.14;
  const chestRotY = totalCounterYaw * 0.36 - surfSway * 0.12;
  const headRotY = totalCounterYaw * 0.28 + carveNorm * 0.18;

  // Deep aerodynamic hoverboard duck/crouch bend (~82° combined forward torso+chest fold)
  const torsoRotX = isCrouchSlide
    ? -0.74
    : -0.14 - landingDip * 0.52 - airTuck * 0.16;
  const chestRotX = isCrouchSlide
    ? -0.7
    : -0.13 - landingDip * 0.42 - airTuck * 0.12;
  const headRotX = isCrouchSlide
    ? 0.94
    : 0.22 + landingDip * 0.36 + airTuck * 0.12;

  const torsoRotZ = surfSway * 0.16 + carveNorm * 0.14;
  const chestRotZ = surfSway * 0.18 + carveNorm * 0.16;

  // Dynamic surfing / skateboarding counterbalance arms:
  // Lead left arm tucked forward-low near nose during crouch; trailing right arm swept back aerodynamically!
  const airArmLift = isAirborne ? 0.36 : 0;
  const leftArm: SprintArmAngles = isCrouchSlide
    ? {
        shPosY: 0.226,
        shPosZ: -0.025,
        shX: 0.64,
        shY: -0.16,
        shZ: -0.46,
        elbX: 1.38,
        elbZ: 0.2,
      }
    : {
        shPosY: 0.232,
        shPosZ: -0.02,
        shX: 0.54 + airArmLift * 0.65 - landingDip * 0.45,
        shY: -0.26,
        shZ: -0.72 - surfSway * 0.34 - carveNorm * 0.3 - airArmLift * 0.45,
        elbX: 0.88 + landingDip * 0.52,
        elbZ: 0.18,
      };

  const rightArm: SprintArmAngles = isCrouchSlide
    ? {
        shPosY: 0.226,
        shPosZ: 0.025,
        shX: -0.72,
        shY: 0.2,
        shZ: 0.54,
        elbX: 1.24,
        elbZ: -0.2,
      }
    : {
        shPosY: 0.232,
        shPosZ: 0.02,
        shX: -0.28 + airArmLift * 0.55 - landingDip * 0.32,
        shY: 0.28,
        shZ: 0.82 - surfSway * 0.34 - carveNorm * 0.3 + airArmLift * 0.48,
        elbX: 0.92 + landingDip * 0.45,
        elbZ: -0.18,
      };

  return {
    hipX,
    hipY,
    hipRotX,
    hipRotY,
    hipRotZ,
    torsoRotX,
    torsoRotY,
    torsoRotZ,
    chestRotX,
    chestRotY,
    chestRotZ,
    headRotX,
    headRotY,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    boardOlliePitch,
    boardCarveRoll,
    boardCarveYaw,
    boardHoverBobY,
    boardPivotX,
  };
}

// ============================================================================
// STUNT JUMP & ROLL MOTION HELPERS (MOTION_CONFIG — A1..A5, B1..B4)
// ============================================================================

export interface JumpKinematicsResult {
  v0: number;
  gravityUp: number;
  gravityDown: number;
  ascentS: number;
  descentS: number;
}

/**
 * A1: Computes asymmetric jump kinematics (v0, g_up, g_down) from desired peak height H
 * and total airtime T with g_down = descentRatio * g_up and apex hang duration.
 */
export function computeJumpKinematicsFromHeightAndTime(
  heightM: number,
  totalAirtimeS: number,
  descentRatio: number = MOTION_CONFIG.jump.descentGravityRatio,
  apexHangS: number = MOTION_CONFIG.jump.apexHangS
): JumpKinematicsResult {
  const safeH = Math.max(0.2, heightM);
  const ballisticT = Math.max(0.2, totalAirtimeS - Math.max(0, apexHangS));
  const ratio = Math.max(1.0, descentRatio);
  // t_up / t_down = sqrt(g_down / g_up) = sqrt(ratio)
  const sqrtR = Math.sqrt(ratio);
  const descentS = ballisticT / (1 + sqrtR);
  const ascentS = ballisticT - descentS;
  const gravityUp = (2 * safeH) / (ascentS * ascentS);
  const gravityDown = gravityUp * ratio;
  const v0 = gravityUp * ascentS;
  return { v0, gravityUp, gravityDown, ascentS, descentS };
}

export type JumpVariantContext = 'normal' | 'low_obstacle' | 'super' | 'spring';

export function isJumpVariantAllowedForAirtime(
  variant: JumpVariant,
  predictedAirtimeS: number,
  isSuperJump: boolean
): boolean {
  const cfg = MOTION_CONFIG.jump;
  switch (variant) {
    case 'J4':
      return predictedAirtimeS >= cfg.airtimeMinJ4;
    case 'J5':
      return predictedAirtimeS >= cfg.airtimeMinJ5;
    case 'J6':
      return predictedAirtimeS >= cfg.airtimeMinJ6;
    case 'J7':
      return predictedAirtimeS >= cfg.airtimeMinJ7;
    case 'J9':
      return isSuperJump && predictedAirtimeS >= cfg.airtimeMinJ9;
    default:
      return true;
  }
}

/**
 * A3–A4: Weighted stunt jump variant selector enforcing airtime gates, super-only J9,
 * Spring Jump (J1/J3), and max 2 consecutive repeats.
 */
export function selectJumpVariant(params: {
  context: JumpVariantContext;
  predictedAirtimeS: number;
  lastVariant: JumpVariant | null;
  consecutiveCount: number;
  rng?: () => number;
}): { variant: JumpVariant; nextConsecutiveCount: number } {
  const rand = params.rng ?? Math.random;
  const cfg = MOTION_CONFIG.jump;
  const isSuper = params.context === 'super';

  if (params.context === 'spring') {
    let chosen: JumpVariant = rand() < 0.5 ? 'J1' : 'J3';
    if (
      params.lastVariant === chosen &&
      params.consecutiveCount >= cfg.maxConsecutiveRepeats
    ) {
      chosen = chosen === 'J1' ? 'J3' : 'J1';
    }
    return {
      variant: chosen,
      nextConsecutiveCount:
        params.lastVariant === chosen ? params.consecutiveCount + 1 : 1,
    };
  }

  const table: Partial<Record<JumpVariant, number>> =
    params.context === 'super'
      ? cfg.weightsSuper
      : params.context === 'low_obstacle'
      ? cfg.weightsLowObstacle
      : cfg.weightsNormal;

  const entries = (Object.entries(table) as [JumpVariant, number][]).filter(
    ([variant, weight]) =>
      weight > 0 &&
      isJumpVariantAllowedForAirtime(variant, params.predictedAirtimeS, isSuper)
  );

  // Filter out lastVariant if it already hit maxConsecutiveRepeats (2)
  let pool = entries;
  if (
    params.lastVariant &&
    params.consecutiveCount >= cfg.maxConsecutiveRepeats
  ) {
    const withoutRepeat = entries.filter(([v]) => v !== params.lastVariant);
    if (withoutRepeat.length > 0) {
      pool = withoutRepeat;
    }
  }

  if (pool.length === 0) {
    const fallback: JumpVariant =
      params.lastVariant === 'J1' &&
      params.consecutiveCount >= cfg.maxConsecutiveRepeats
        ? 'J2'
        : 'J1';
    return {
      variant: fallback,
      nextConsecutiveCount:
        params.lastVariant === fallback ? params.consecutiveCount + 1 : 1,
    };
  }

  let totalWeight = 0;
  for (const [, w] of pool) totalWeight += w;
  let roll = rand() * totalWeight;
  let chosen: JumpVariant = pool[pool.length - 1][0];
  for (const [variant, w] of pool) {
    roll -= w;
    if (roll <= 0) {
      chosen = variant;
      break;
    }
  }

  return {
    variant: chosen,
    nextConsecutiveCount:
      params.lastVariant === chosen ? params.consecutiveCount + 1 : 1,
  };
}

/**
 * A4: True for acrobatic flip/spin jump variants that grant «أداء مميز» +5 Values on completion.
 */
export function isStyleBonusJumpVariant(variant: JumpVariant | null): boolean {
  return (
    variant === 'J4' ||
    variant === 'J5' ||
    variant === 'J6' ||
    variant === 'J9'
  );
}

/**
 * Smooth monotonic 360° horizontal spin curve (0 -> 1) for J4 Spin & Salute:
 * - Zero start/end angular velocity for silky launch & landing alignment.
 * - Gracefully lingers around 0.5 (180°, facing the camera) so the mid-air salute is clearly visible.
 */
export function evaluateSaluteSpinProgress(
  rawProgress: number,
  lingerStrength: number = MOTION_CONFIG.jump.saluteSpinLingerStrength
): number {
  const t = Math.max(0, Math.min(1, rawProgress));
  const s = t * t * (3 - 2 * t);
  const k = Math.max(0, Math.min(0.85, lingerStrength));
  return Math.max(0, Math.min(1, s + (k / (2 * Math.PI)) * Math.sin(2 * Math.PI * s)));
}

/**
 * Smooth arm-raise envelope (0 -> 1 -> 0) peaking cleanly while facing the camera (~180°)
 * during J4 360° Spin & Salute so the hand rises briskly to salute and returns before touchdown.
 */
export function evaluateSaluteArmEnvelope(rawProgress: number): number {
  const t = Math.max(0, Math.min(1, rawProgress));
  if (t <= 0.1 || t >= 0.92) return 0;
  if (t < 0.34) {
    const u = (t - 0.1) / 0.24;
    return u * u * (3 - 2 * u);
  }
  if (t <= 0.68) {
    return 1;
  }
  const u = (0.92 - t) / 0.24;
  return u * u * (3 - 2 * u);
}

/**
 * B2–B3: Contextual roll variant selector enforcing R1..R5 rules & max 2 consecutive repeats.
 */
export function selectRollVariant(params: {
  isAirborne: boolean;
  fromSupermanDive?: boolean;
  timeSinceLaneChangeS: number;
  overheadBarrierTravelS: number;
  bufferedAtLanding: boolean;
  lastVariant: RollVariant | null;
  consecutiveCount: number;
  rng?: () => number;
}): { variant: RollVariant; durationS: number; nextConsecutiveCount: number } {
  const cfg = MOTION_CONFIG.roll;
  const rand = params.rng ?? Math.random;

  const isClassicStyle = (v: RollVariant | null): boolean => v === 'R4';
  const lastWasClassic = isClassicStyle(params.lastVariant);

  let chosen: RollVariant;
  if (params.isAirborne || params.fromSupermanDive) {
    chosen = 'R3';
  } else if (params.overheadBarrierTravelS >= cfg.r4OverheadBarrierMinTravelS) {
    chosen = 'R4';
  } else if (params.timeSinceLaneChangeS <= cfg.r2LaneChangeWindowS) {
    chosen = 'R2';
  } else if (params.bufferedAtLanding) {
    chosen = 'R5';
  } else {
    // Balanced 50/50 random switching between classic low slide (R4) and current acrobatic roll (R1/R5)
    let pickClassic = rand() < cfg.classicSlideChance;
    if (
      params.lastVariant !== null &&
      params.consecutiveCount >= cfg.maxConsecutiveRepeats &&
      pickClassic === lastWasClassic
    ) {
      pickClassic = !lastWasClassic;
    }

    if (pickClassic) {
      chosen = 'R4';
    } else {
      chosen = rand() < cfg.r5DefaultChance ? 'R5' : 'R1';
      if (
        params.lastVariant === chosen &&
        params.consecutiveCount >= cfg.maxConsecutiveRepeats
      ) {
        chosen = chosen === 'R1' ? 'R5' : 'R1';
      }
    }
  }

  const durationS =
    chosen === 'R4'
      ? cfg.r4DurationS
      : chosen === 'R5'
      ? cfg.r5DurationS
      : chosen === 'R3'
      ? cfg.r3ContinueRollS
      : cfg.totalDurationS;

  const sameStyleAsLast =
    params.lastVariant !== null &&
    (chosen === params.lastVariant ||
      (!isClassicStyle(chosen) &&
        !isClassicStyle(params.lastVariant) &&
        (chosen === 'R1' || chosen === 'R5') &&
        (params.lastVariant === 'R1' || params.lastVariant === 'R5')));

  return {
    variant: chosen,
    durationS,
    nextConsecutiveCount: sameStyleAsLast ? params.consecutiveCount + 1 : 1,
  };
}

/**
 * B4: True when a Roll -> Jump swipe happens in the last 30% of the roll,
 * cancelling into a +10% Spring Jump (J1 or J3).
 */
export function isSpringJumpCancelWindow(
  rollElapsedS: number,
  rollDurationS: number
): boolean {
  if (rollDurationS <= 0) return false;
  const progress = rollElapsedS / rollDurationS;
  return progress >= 1 - MOTION_CONFIG.chaining.rollToJumpLastFraction && progress <= 1.05;
}

/**
 * B4: True when a Jump -> Roll swipe occurs during the last 0.15 s of descent,
 * triggering an instant R3 Dive Roll with zero landing squash.
 */
export function isJumpToRollWindow(
  playerVy: number,
  heightAboveFloor: number,
  gravityDown: number = PLAYER_PHYSICS.gravityDown
): boolean {
  if (playerVy >= 0 || heightAboveFloor <= 0.01) return false;
  // Solve 0.5*g*t^2 + |vy|*t - h = 0 for remaining descent time t
  const vDown = Math.abs(playerVy);
  const disc = vDown * vDown + 2 * Math.max(1, gravityDown) * heightAboveFloor;
  const timeToLand = (-vDown + Math.sqrt(disc)) / Math.max(1, gravityDown);
  return timeToLand <= MOTION_CONFIG.chaining.jumpToRollLastDescentS;
}

/**
 * Computes exact ground-anchored local Y, scale, and opacity for the player's contact shadow.
 * Keeps the shadow strictly locked on floorY + 0.025 regardless of jump height!
 */
export function computeGroundShadowTransform(
  heightAboveFloor: number,
  rootScale: number = 1.02
): { localY: number; scale: number; opacity: number } {
  const h = Math.max(0, heightAboveFloor);
  const safeScale = Math.max(0.1, rootScale);
  const localY = (-h + 0.025) / safeScale;
  const shrink = Math.max(0.42, 1 - h * 0.16);
  const opacity = Math.max(0.16, 0.78 - h * 0.15);
  return { localY, scale: shrink, opacity };
}

/**
 * Computes subtle vertical COM pivot lift during pitch/roll rotations so head & feet
 * never clip beneath the floor plane during flips or rolls.
 */
export function computeRotationPivotLift(
  pitchRad: number,
  rollRad: number,
  maxLiftM: number = 0.24
): number {
  const sinP = Math.abs(Math.sin(pitchRad));
  const sinR = Math.abs(Math.sin(rollRad));
  const combined = Math.min(1, Math.max(sinP, sinR * 0.85));
  return combined * maxLiftM;
}

/**
 * Computes full-body 3D customization camera framing so the entire character
 * (from shoes at y=0 to head/cap at y~1.72) stands completely visible above
 * the bottom customization sheet on both portrait mobile and desktop viewports.
 */
export function getCustomizeCameraFraming(isPortrait: boolean): {
  posY: number;
  posZ: number;
  lookY: number;
} {
  return isPortrait
    ? { posY: 1.06, posZ: 3.92, lookY: -0.18 }
    : { posY: 1.04, posZ: 4.5, lookY: -0.16 };
}

/**
 * Automatically selects rear vs front preview angle during customization:
 * - Edits visible only from the rear (e.g., rear pack/hood-back) show the rear view.
 * - Face accessories or switching character return cleanly to the front view.
 * - Full-body color or standard outfit changes keep the user's current angle (or default front).
 */
export function resolveCustomizePreviewAngle(
  patch: Partial<CharacterCustomization>,
  currentAngle: CustomizePreviewAngle
): CustomizePreviewAngle {
  if (
    (patch.backpack !== undefined && patch.backpack !== 'none') ||
    patch.accessory === 'hood_up'
  ) {
    return 'rear';
  }
  if (patch.characterId !== undefined || patch.accessory !== undefined) {
    return 'front';
  }
  if (patch.outfitStyle !== undefined) {
    // Open-face hoodie, sport tee, jacket, and racing vest are all clearest from front first
    return 'front';
  }
  return currentAngle;
}

/**
 * Returns the Values Balance cost to upgrade a skill from `currentLevel` to `currentLevel + 1`,
 * or `null` when the skill has reached the maximum level (Lv. 5).
 */
export function getSkillUpgradeCost(currentLevel: number): number | null {
  const clamped = Math.max(0, Math.floor(currentLevel));
  if (clamped >= SKILL_UPGRADE_MAX_LEVEL) return null;
  return SKILL_UPGRADE_COSTS[clamped] ?? null;
}

/**
 * Computes the effective gameplay duration (seconds) of any power-up,
 * adding +1.5s per upgrade level (up to +7.5s at Lv. 5) for upgradeable skills.
 */
export function getUpgradedPowerUpDuration(
  type: PowerUpType,
  skillUpgrades?: Partial<SkillUpgradeLevels>
): number {
  const base = POWERUP_DEFS[type]?.duration ?? 7.5;
  if (!skillUpgrades) return base;
  const rawLevel = (skillUpgrades as Partial<Record<PowerUpType, number>>)[type] ?? 0;
  const level = Math.max(0, Math.min(SKILL_UPGRADE_MAX_LEVEL, Math.floor(rawLevel)));
  return Math.round((base + level * SKILL_UPGRADE_BONUS_PER_LEVEL_S) * 10) / 10;
}

/**
 * Returns true if the player has enough Values Balance to purchase at least one
 * skill upgrade or consumable in the Store (used for subtle menu affordance).
 */
export function canAffordAnyStorePurchase(save: SaveData): boolean {
  const balance = save.valuesBalance;
  for (const skill of UPGRADEABLE_SKILLS as readonly UpgradeableSkillId[]) {
    const cost = getSkillUpgradeCost(save.skillUpgrades?.[skill] ?? 0);
    if (cost !== null && balance >= cost) return true;
  }
  return STORE_CONSUMABLES.some((c) => balance >= c.priceValues);
}

/**
 * Continuous smoothstep blend factor (0..1) for flight camera framing based on
 * actual runner altitude rather than a hard boolean toggle, preventing 1-frame
 * takeoff and touchdown camera snaps.
 */
export function computeFlightCameraBlend(
  isFlyingOrDescending: boolean,
  playerY: number,
  flightAltitude: number
): number {
  if (!isFlyingOrDescending) return 0;
  const alt = Math.max(0.5, flightAltitude);
  const raw = Math.max(0, Math.min(1, playerY / alt));
  return raw * raw * (3 - 2 * raw);
}

/**
 * Prevents the chase camera from clipping inside overhead_barrier or low_tunnel
 * beams WITHOUT ever plunging an elevated camera (normal chase 4.55m or flight 9.6m)
 * down into the road or solid crossbar.
 */
export function resolveOverheadCameraClearance(params: {
  targetY: number;
  targetX: number;
  camZ: number;
  flightBlend: number;
  margin: number;
  obstacles: readonly { kind: ObstacleKind; x: number; z: number }[];
}): number {
  const { targetX, camZ, flightBlend, margin, obstacles } = params;
  let adjustedY = params.targetY;
  // Flying or descending high above ground obstacles must never be clamped by road barriers
  if (flightBlend > 0.05) return adjustedY;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.kind !== 'overhead_barrier' && obs.kind !== 'low_tunnel') continue;
    const spec = OBSTACLE_SPECS[obs.kind];
    const halfLen = spec.length * 0.5 + 1.2;
    const halfWidth = spec.width * 0.55;
    if (
      Math.abs(obs.z - camZ) <= halfLen &&
      Math.abs(obs.x - targetX) <= halfWidth
    ) {
      const beamBottomY = spec.minY ?? 1.08;
      const beamTopY = spec.height;
      // Only intervene if the camera is actually inside the solid beam band;
      // if already cleanly above the roof (e.g. normal 4.55m chase cam > 3.25m), leave untouched!
      if (adjustedY >= beamBottomY - 0.1 && adjustedY < beamTopY + margin) {
        adjustedY = beamTopY + margin;
      }
    }
  }
  return adjustedY;
}

/**
 * Computes a clean, strictly non-negative FOV surge pulse for power-up activation,
 * clamping normalized progress to [0, 1] so timers > 0.65s never produce negative sine dips.
 */
export function computePowerSurgeFov(
  powerSurgeTimer: number,
  maxKickDeg: number,
  durationS = 0.65
): number {
  if (powerSurgeTimer <= 0 || durationS <= 0) return 0;
  const t = Math.max(0, Math.min(1, powerSurgeTimer / durationS));
  return Math.sin(t * Math.PI) * maxKickDeg;
}

/**
 * Determines whether a validated ground track row spawns a «رصيد القيم» coin stream
 * using the configured sparse spawn rate (10%).
 */
export function shouldSpawnRowCoins(
  rngValue: number,
  spawnRate: number = GAME_TUNING.coins.groundRowSpawnRate
): boolean {
  return rngValue >= 0 && rngValue < spawnRate;
}


