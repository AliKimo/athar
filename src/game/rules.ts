import {
  ACHIEVEMENTS,
  BASE_START_SPEED,
  DAILY_CHALLENGES,
  ENVIRONMENTS,
  GHAFLA_OUTRUN_DURATION_S,
  LANE_POSITIONS,
  MAX_SPEED_MULTIPLIER,
  MISSIONS,
  MORAL_QUIZ_QUESTIONS,
  OBSTACLE_SPECS,
  PLAYER_PHYSICS,
  POSITIVE_MORAL_VALUES,
  RUN_ZONE_SEQUENCE,
  SPEED_GROWTH_PER_100M,
  STAGES,
  SUPERPOWER_MORAL_VALUES,
  TRAINING_SPEED_FACTOR,
  VALUE_TO_POWERUP,
  ZONE_TRANSITION_INTERVAL_M,
} from './config';
import { OBSTACLE_PATTERNS, type ObstaclePattern } from './patterns';
import type {
  AchievementDef,
  DailyChallengeState,
  EnvironmentDef,
  EnvironmentId,
  LaneIndex,
  MissionDef,
  MoralCategory,
  MoralQuizQuestion,
  MoralValueDef,
  ObstacleKind,
  PlayerStats,
  PowerUpType,
  StageDef,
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
  return hasScoreMultiplier ? 2 : 1;
}

export interface SafeLandingZone {
  startDistance: number;
  endDistance: number;
}

/**
 * Proactively computes a mathematically safe, obstacle-free and coin-free
 * landing corridor starting just before Jetpack flight finishes and extending
 * well past touchdown so the runner transitions cleanly back into normal running.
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
    descentTimeS = 0.82,
    recoveryRunwayM,
  } = params;
  // Ground speed resumes ~22% slower than flight boost; reserve a crisp ~1.5s reaction buffer after touchdown
  // so cars and obstacles reappear promptly while leaving a fair dodging window!
  const groundSpeed = Math.max(12, flightSpeed / 1.28);
  const fairBufferM = recoveryRunwayM ?? Math.round(groundSpeed * 1.55);
  const landingStart = currentDistance + Math.max(0, flightRemaining) * flightSpeed;
  const startDistance = Math.max(currentDistance, landingStart - 10);
  const descentDist = descentTimeS * groundSpeed;
  const endDistance = landingStart + descentDist + fairBufferM;
  return { startDistance, endDistance };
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
 * Decides whether a jump executes an occasional stylish front-tuck flip.
 * - Never triggers while riding the hoverboard (keeps board alignment clean).
 * - Never triggers twice in a row so jumps stay varied and natural.
 * - Purely visual; never alters trajectory, timing, or collision boxes.
 */
export function shouldTriggerJumpFlip(params: {
  hasHoverboard: boolean;
  isHighJump: boolean;
  previousWasFlip: boolean;
  rng?: () => number;
}): boolean {
  if (params.hasHoverboard || params.previousWasFlip) return false;
  const roll = (params.rng ?? Math.random)();
  const chance = params.isHighJump ? 0.48 : 0.32;
  return roll < chance;
}

/**
 * Computes normalized (0..1) intensity for peripheral anime speed lines
 * based on launch dash, flight, hoverboard carving, high running speed, and lane cuts.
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
  const speedPart = Math.max(0, (params.speedRatio - 0.25) / 0.75) * 0.48;
  const launchPart = params.launchProgress * 0.78;
  const flightPart = params.isFlying ? 0.56 : 0;
  const hoverPart = params.isHoverboard ? 0.24 : 0;
  const cutPart = params.laneCutPulse * 0.3;
  const surgePart = params.powerSurgeNorm * 0.42;
  return Math.max(
    0,
    Math.min(1, speedPart + launchPart + flightPart + hoverPart + cutPart + surgePart)
  );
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
    if (Math.abs(player.x - obs.x) > oHalfW + PLAYER_PHYSICS.playerHalfWidth * 0.65) {
      continue;
    }

    const relZ = player.z - obs.z;
    if (relZ < -oHalfD - 0.35 || relZ > oHalfD + 0.35) {
      continue;
    }

    if (obs.kind === 'bus_with_ramp' && spec.rampLength) {
      const rampStartZ = oHalfD;
      const rampEndZ = oHalfD - spec.rampLength;
      if (relZ >= rampEndZ && relZ <= rampStartZ + 0.35) {
        const t = Math.max(0, Math.min(1, (rampStartZ - relZ) / spec.rampLength));
        const rampY = t * spec.roofY;
        if (player.y >= rampY - 0.85) {
          maxFloor = Math.max(maxFloor, rampY);
        }
      } else if (relZ < rampEndZ && relZ >= -oHalfD - 0.35) {
        if (player.y >= spec.roofY - 0.72) {
          maxFloor = Math.max(maxFloor, spec.roofY);
        }
      }
    } else {
      if (player.y >= spec.roofY - 0.68) {
        maxFloor = Math.max(maxFloor, spec.roofY);
      }
    }
  }

  return maxFloor;
}

/**
 * Computes surface elevation Y and ramp pitch angle for the «الغفلة» ground shadow so it climbs
 * smoothly up vehicle ramps and glides across bus/car rooftops right behind the runner.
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

  // If runner is already elevated on a car/bus rooftop and shadow is trailing off the rear edge
  // (not actively climbing a ramp slope), carry the shadow smoothly up with the runner so it never gets stuck below.
  if (bestPitch === 0 && playerFloorY > 0.25 && bestY < playerFloorY * 0.72) {
    bestY = playerFloorY;
    bestPitch = 0;
  }

  return { y: bestY, pitch: bestPitch };
}

/**
 * Fair, real-geometry collision detection:
 * - Only collides when the player's actual collider touches the real hazardous body of the obstacle.
 * - Clean jump clearance and clean slide clearance NEVER trigger phantom hits.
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

  // Tight bounds matching the solid hazardous obstacle geometry (excludes non-hazardous trim)
  const oHalfW = spec.width * 0.43;
  const oHalfD = spec.length * 0.45;

  if (Math.abs(player.x - obstacle.x) > pHalfW + oHalfW) {
    return false;
  }

  if (Math.abs(player.z - obstacle.z) > pHalfD + oHalfD) {
    return false;
  }

  // Bus ramp entry is always safe to ascend
  if (obstacle.kind === 'bus_with_ramp' && spec.rampLength) {
    const relZ = player.z - obstacle.z;
    const rampEndZ = spec.length * 0.5 - spec.rampLength;
    if (relZ >= rampEndZ - 0.35) {
      return false;
    }
  }

  // Running cleanly on a bus/truck rooftop never collides
  if (spec.roofY && pBottom >= spec.roofY - 0.52) {
    return false;
  }

  if (obstacle.kind === 'road_gap') {
    return pBottom < 0.25;
  }

  const oBottom = spec.minY;
  const oTop = spec.height;
  const margin = 0.08;

  if (pBottom >= oTop - margin) {
    return false; // Jumped cleanly over
  }
  if (pTop <= oBottom + margin) {
    return false; // Slid cleanly underneath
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
  const oHalfW = spec.width * 0.43;
  const oHalfD = spec.length * 0.45;
  const dx = Math.abs(player.x - obstacle.x);
  const lateralSpeed = Math.abs(player.lateralVelocity ?? 0);
  const isChangingLanes =
    lateralSpeed > 1.1 ||
    (player.targetX !== undefined && Math.abs(player.x - player.targetX) > 0.14);

  const hittingOuterFlank = dx > oHalfW * 0.38;
  const alreadyAlongside = obstacle.z > -(oHalfD * 0.72);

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
  nextStage: 1 | 2 | 3;
  closeness: number;
}

/**
 * 3-stage Side-Collision «الغفلة» Escalation:
 * - 1st side hit (0 -> 1): «الغفلة» appears and approaches behind the runner (non-fatal)
 * - 2nd side hit (1 -> 2): «الغفلة» surges much closer to the runner's heels (non-fatal, urgent!)
 * - 3rd side hit (2 -> 3): «الغفلة» overtakes and engulfs the runner (fatal blackout fall!)
 */
export function evaluateSideCollisionEscalation(
  currentStage: number
): SideCollisionEscalationResult {
  const clamped = Math.max(0, Math.min(2, Math.floor(currentStage)));
  if (clamped === 0) {
    return { fatal: false, nextStage: 1, closeness: 0.42 };
  }
  if (clamped === 1) {
    return { fatal: false, nextStage: 2, closeness: 0.94 };
  }
  return { fatal: true, nextStage: 3, closeness: 1.35 };
}

/**
 * Computes «الغفلة» ground shadow closeness (0..1.35) from current escalation stage
 * and positive moral values collected toward pushing it back.
 */
export function computeChaserCloseness(
  sideHitStage: number,
  positivesTowardRecovery = 0
): number {
  if (sideHitStage <= 0) return 0;
  if (sideHitStage >= 3) return 1.35;
  const recoveryPull = Math.max(0, Math.min(2, positivesTowardRecovery)) * 0.08;
  if (sideHitStage === 1) {
    return Math.max(0.24, Math.round((0.44 - recoveryPull) * 100) / 100);
  }
  return Math.max(0.76, Math.round((0.94 - recoveryPull) * 100) / 100);
}

/**
 * Computes progressive visual intensity (0..1) of the «الغفلة» shadow across the 3 side-collision stages:
 * - Stage 0: 0 (hidden)
 * - Stage 1 (1st side hit): ~0.48 (creeping dark presence)
 * - Stage 2 (2nd side hit): ~0.88 (intense looming shadow right at heels)
 * - Stage 3 (3rd side hit): 1.0 (full engulfing shadow consumption)
 */
export function computeGhaflaShadowIntensity(
  sideHitStage: number,
  positivesTowardRecovery = 0
): number {
  if (sideHitStage <= 0) return 0;
  if (sideHitStage >= 3) return 1.0;
  const recoverySoften = Math.max(0, Math.min(2, positivesTowardRecovery)) * 0.06;
  if (sideHitStage === 1) {
    return Math.max(0.32, Math.round((0.5 - recoverySoften) * 100) / 100);
  }
  return Math.max(0.74, Math.round((0.88 - recoverySoften) * 100) / 100);
}

/**
 * Collecting 3 consecutive positive moral values pushes «الغفلة» back by one stage
 * (Stage 2 -> Stage 1, Stage 1 -> Stage 0 clear).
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
  const factor = Math.min(
    MAX_SPEED_MULTIPLIER,
    1 + (Math.max(0, distanceMeters) / 100) * SPEED_GROWTH_PER_100M
  );
  return Math.max(0, Math.min(1, (factor - 1) / (MAX_SPEED_MULTIPLIER - 1)));
}

export function computeRunningSpeed(
  distanceMeters: number,
  activePowerUps: Set<PowerUpType>,
  isStumbleSlowed = false,
  slowTrainingSpeed = false
): number {
  const speedMultiplier = Math.min(
    MAX_SPEED_MULTIPLIER,
    1 + (Math.max(0, distanceMeters) / 100) * SPEED_GROWTH_PER_100M
  );
  let speed = BASE_START_SPEED * speedMultiplier;

  if (slowTrainingSpeed) {
    speed *= TRAINING_SPEED_FACTOR;
  }

  if (activePowerUps.has('flight')) {
    speed *= 1.28;
  } else if (activePowerUps.has('speed_boost')) {
    speed *= 1.3;
  } else if (activePowerUps.has('focus_mode')) {
    speed *= 0.84;
  }

  if (isStumbleSlowed) {
    speed *= 0.72;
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
 * Inter-pattern clear runway gap in meters:
 * Generous (16.5m) at the beginning, gradually tightening to a fair minimum floor (9.5m)
 * so reaction time stays crisp and readable even at top speed.
 */
export function computeInterPatternGap(distanceMeters: number): number {
  const diff = computeDifficultyFactor(distanceMeters);
  const gap = 16.5 - diff * 7.0;
  return Math.round(Math.max(9.5, Math.min(16.5, gap)) * 10) / 10;
}

/**
 * Capped multiplier for oncoming vehicle extra speed (1.0 early -> max 1.25 late-game)
 * so moving traffic feels livelier later on while preserving early warning readability.
 */
export function computeOncomingVehicleSpeedMultiplier(distanceMeters: number): number {
  const d = Math.max(0, distanceMeters);
  if (d <= 260) return 1.0;
  const t = Math.min(1, (d - 260) / 1940);
  return Math.round((1.0 + t * 0.25) * 1000) / 1000;
}

/**
 * Smoothly blended obstacle tier probabilities (no jarring difficulty cliffs).
 * Keeps 0..160m strictly Easy, blends Medium steadily from 160m+, introduces Hard
 * gently from 480m+, and caps Hard at 52% at high distances to preserve pacing rhythm.
 */
export function computePatternTierWeights(distanceMeters: number): {
  easy: number;
  medium: number;
  hard: number;
} {
  const d = Math.max(0, distanceMeters);
  if (d < 160) {
    return { easy: 1, medium: 0, hard: 0 };
  }
  if (d < 600) {
    const t = (d - 160) / 440; // 0..1
    const hard = d < 460 ? 0 : ((d - 460) / 140) * 0.1;
    const medium = t * 0.62;
    const easy = Math.max(0, 1 - medium - hard);
    return { easy, medium, hard };
  }
  const tLate = Math.min(1, (d - 600) / 1400); // 0..1 over 600..2000m
  const easy = 0.28 * (1 - tLate) + 0.06 * tLate;
  const hard = 0.1 + tLate * 0.42; // smoothly up to 0.52 cap
  const medium = Math.max(0, 1 - easy - hard);
  return { easy, medium, hard };
}

/**
 * Selects a fair obstacle pattern suited to the smooth progressive difficulty curve
 * without repeating the immediately preceding pattern.
 * When `excludeSlideOnly` is true (e.g. during «التواضع» High Jump),
 * strictly excludes patterns containing slide-only barriers so soaring jumps stay fluid!
 */
export function selectObstaclePattern(
  distanceMeters: number,
  lastPatternId: string | null,
  rng: () => number = Math.random,
  options?: { excludeSlideOnly?: boolean }
): ObstaclePattern {
  const weights = computePatternTierWeights(distanceMeters);
  const tierRoll = rng();
  const desiredTier: 'easy' | 'medium' | 'hard' =
    tierRoll < weights.easy
      ? 'easy'
      : tierRoll < weights.easy + weights.medium
      ? 'medium'
      : 'hard';

  let pool = OBSTACLE_PATTERNS.filter((p) => p.difficulty === desiredTier);
  if (pool.length === 0) {
    pool = OBSTACLE_PATTERNS;
  }

  if (options?.excludeSlideOnly) {
    const noSlideInTier = pool.filter(
      (p) => !p.obstacles.some((o) => isSlideOnlyObstacle(o.kind))
    );
    pool =
      noSlideInTier.length > 0
        ? noSlideInTier
        : OBSTACLE_PATTERNS.filter(
            (p) => !p.obstacles.some((o) => isSlideOnlyObstacle(o.kind))
          );
  }

  const filtered = pool.filter((p) => p.id !== lastPatternId);
  const candidates = filtered.length > 0 ? filtered : pool;
  const idx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  return candidates[idx];
}

/**
 * Balanced actual path-distance spacing (in meters) between superpower value spawns.
 * Prevents back-to-back or clustered superpowers while keeping them rewarding and regular.
 * Early game: 170m–220m; mid/late game: smoothly stretches up to 205m–255m.
 */
export function computeNextPowerUpSpacing(
  distanceMeters: number,
  rng: () => number = Math.random
): number {
  const diff = computeDifficultyFactor(distanceMeters);
  const minGap = 170 + diff * 35; // 170m -> 205m
  const maxGap = 220 + diff * 35; // 220m -> 255m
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
    powerUpLane: pattern.powerUpCandidate ? pattern.powerUpCandidate.lane : null,
    powerUpZOffset: pattern.powerUpCandidate ? pattern.powerUpCandidate.zOffset : -8,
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
  // Asymmetric human hip flexion/extension:
  // p = 0: mid-swing recovery; p = pi/2: peak forward knee drive; p = pi: mid-stance; p = 3pi/2: toe-off
  const hipX =
    Math.sin(p) * (0.78 + sf * 0.16) +
    Math.sin(2 * p - 0.5) * 0.08 +
    0.12;

  // Narrow athletic foot placement: slight inward adduction during stance (p ~= pi)
  // and subtle outward clearance during high-knee swing recovery (p ~= 0)
  const hipZ = sideSign * (0.012 + Math.cos(p) * 0.036);

  // 4-phase anatomical backward knee flexion (negative X folds shin behind thigh):
  // - Deep heel-kick recovery sweeping from just after toe-off into early knee drive (p ~= 0.32)
  // - Soft landing & mid-stance shock absorption cushion (p ~= pi)
  // - Crisp triple-extension push-off at toe-off (p ~= 3pi/2)
  const heelKick =
    Math.pow(0.5 + 0.5 * Math.cos(p - 0.32), 2.8) * (1.62 + sf * 0.22);
  const stanceYield =
    Math.pow(0.5 + 0.5 * Math.cos(p - Math.PI), 3.6) * 0.44;
  const kneeX = -(0.1 + heelKick + stanceYield);

  // Ankle plantarflexes sharply at toe-off (p ~= 3pi/2 -> negative X pushes toes down)
  // and dorsiflexes cleanly through midfoot strike, stance loading, and swing clearance
  const toeOffPush =
    Math.pow(0.5 - 0.5 * Math.sin(p - 0.12), 2.5) * (0.54 + sf * 0.12);
  const swingDorsi = Math.pow(0.5 + 0.5 * Math.sin(p + 0.35), 1.6) * 0.24;
  const ankleX = swingDorsi - toeOffPush;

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
  const swing =
    s * (0.88 + sf * 0.18) +
    Math.sin(2 * armPhase + 0.28) * 0.06;
  const fwd = Math.max(0, s);
  const back = Math.max(0, -s);

  // Dynamic scapula/clavicle elevation & protraction synced to arm drive
  const shPosY = 0.232 + fwd * 0.042 - back * 0.024;
  const shPosZ = -s * (0.052 + sf * 0.014);

  // Fore-aft arm drive (slightly deeper elbow extension behind torso than in front)
  const shX = swing - 0.08;

  // Authentic human inward/outward arm arc (Three.js right-handed axes, runner facing -Z):
  // - Forward drive (s > 0): positive sideSign*shY internally rotates humerus & negative sideSign*elbZ
  //   angles forearm INWARD toward chest midline while elbow tucks close to ribs (small shZ).
  // - Backward drive (s < 0): external rotation (opposite shY), shoulder abduction (larger shZ),
  //   and positive sideSign*elbZ sweep elbow & hand clearly OUTWARD past the hip.
  // - Quadrature cos(armPhase) creates an organic curved elliptical return path.
  const shY = sideSign * (0.12 + s * (0.34 + sf * 0.05) + c * 0.05);
  const shZ = sideSign * (0.1 - fwd * 0.05 + back * (0.11 + sf * 0.03));
  const elbX = 1.34 + fwd * (0.34 + sf * 0.1) - back * (0.26 - sf * 0.04);
  const elbZ =
    sideSign * (-fwd * (0.18 + sf * 0.04) + back * (0.12 + sf * 0.03) - c * 0.04);

  return { shPosY, shPosZ, shX, shY, shZ, elbX, elbZ };
}

/**
 * Pure biomechanical human sprinting gait model (Three.js right-handed axes, runner facing -Z).
 * Features 2-segment lumbar/thoracic spine counter-torsion, Trendelenburg pelvic list,
 * parabolic aerial flight-phase bounce, 4-phase asymmetric leg kinematics, and authentic
 * inward-outward (medial-lateral) cross-body arm drive.
 */
export function evaluateHumanSprintGait(
  phase: number,
  speedFactor: number
): HumanSprintGaitSample {
  const sf = Math.max(0, Math.min(1, speedFactor));
  const pL = phase;
  const pR = phase + Math.PI;
  const s = Math.sin(pL);

  // Aerial flight peaks right after toe-off (p ~= 0.55pi, 1.55pi), dips at mid-stance (p ~= 0.05pi, 1.05pi)
  const flightWave = -Math.cos(pL * 2 - 0.32);
  const hipY = 0.935 + flightWave * (0.056 + sf * 0.015);
  // Subtle lateral weight shift over the grounded stance foot (left at pL=pi -> -X, right at pL=0 -> +X)
  const hipX = Math.cos(pL - 0.12) * 0.04;

  // Pelvis tilts forward, rotates with leading thigh, and drops slightly on unsupported swing side
  const hipRotX = -(0.1 + sf * 0.045);
  const hipRotY = s * (0.17 + sf * 0.045);
  const hipRotZ = Math.cos(pL) * (0.072 + sf * 0.015);

  // Lower lumbar spine absorbs twist smoothly while leaning forward
  const lumbarRotX = -(0.12 + sf * 0.055);
  const lumbarRotY = -s * (0.08 + sf * 0.02);
  const lumbarRotZ = -Math.cos(pL - 0.1) * 0.038;

  // Upper thoracic chest & shoulders strongly counter-rotate with athletic phase lag
  const chestPhase = Math.sin(pL - 0.12);
  const chestRotX = -(0.18 + sf * 0.085);
  const chestRotY = -chestPhase * (0.26 + sf * 0.065);
  const chestRotZ = -Math.cos(pL - 0.16) * (0.082 + sf * 0.024);

  // Head leans forward into the sprint while stabilizing gaze against upper-body counter-twist
  const headRotX = -(0.16 + sf * 0.06) + Math.cos(pL * 2 - 0.5) * 0.03;
  const headRotY = -(lumbarRotY + chestRotY) * 0.72;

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
    // Opposite arm drives forward with opposite leg (natural human diagonal gait)
    leftArm: evaluateSprintArm(pR, -1, sf),
    rightArm: evaluateSprintArm(pL, 1, sf),
  };
}

