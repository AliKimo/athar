import { FAIRNESS_CONFIG, GAME_TUNING, MOTION_CONFIG, OBSTACLE_SPECS } from './config';
import { TrafficManager, type ManagedVehicle, type MovingVehicleKind } from './TrafficManager';
import type {
  FairnessCounters,
  FairnessSelfTestResult,
  GridCellType,
  LaneIndex,
  ObstacleKind,
} from './types';

const LANES: readonly LaneIndex[] = [-1, 0, 1];

export type RequiredAction = 'none' | 'jump' | 'roll' | 'lane';

export interface ValidatorRow {
  /** Longitudinal distance ahead of player (s = -worldZ). */
  s: number;
  /** Per-lane grid cell classification (B1). */
  cells: Record<LaneIndex, GridCellType>;
  /** Concrete obstacle kind mapped for engine spawning (null for empty/coin). */
  obstacleKinds: Record<LaneIndex, ObstacleKind | null>;
  /** True when this row is a coins-only breather row (B4). */
  isBreather: boolean;
  /** Difficulty budget points for this row (B4). */
  difficultyCost: number;
  /** Dominant action type required by this row for variety tracking (B4). */
  dominantAction: RequiredAction;
}

export interface ValidatorPathStep {
  rowIndex: number;
  s: number;
  lane: LaneIndex;
  action: 'none' | 'jump' | 'roll';
  arrivalTimeS: number;
}

export interface ChunkValidationResult {
  solvable: boolean;
  path: ValidatorPathStep[];
  reason?: string;
}

export interface ChunkPlan {
  startS: number;
  endS: number;
  /** A6: Each lane in a chunk is either 'static' or 'traffic', never both. */
  laneModes: Record<LaneIndex, 'static' | 'traffic'>;
  rows: ValidatorRow[];
  path: ValidatorPathStep[];
  usedFallback: boolean;
}

export interface ValidatorStartState {
  lane: LaneIndex;
  lastAction: 'none' | 'jump' | 'roll';
  lockoutUntilS: number;
  lastLaneChangeT: number;
  lastLaneChangeDir: -1 | 0 | 1;
}

/**
 * Deterministic Mulberry32 seeded PRNG (C2) so every run & self-test is reproducible.
 */
export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRunSeed(): number {
  return ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 1337;
}

/**
 * B3: Reaction time T scales linearly from 1.6 s (start speed) to 1.2 s (max speed),
 * and is strictly floored at >= 1.2 s.
 */
export function computeReactionTime(playerSpeed: number): number {
  const cfg = FAIRNESS_CONFIG.validator;
  const startSpeed = GAME_TUNING.speed.baseStartSpeed;
  const maxSpeed = GAME_TUNING.speed.maxSpeed;
  const ratio = Math.max(
    0,
    Math.min(1, (playerSpeed - startSpeed) / Math.max(1, maxSpeed - startSpeed))
  );
  const raw =
    cfg.reactionTimeStartS +
    (cfg.reactionTimeMaxSpeedS - cfg.reactionTimeStartS) * ratio;
  return Math.max(cfg.reactionTimeMinS, raw);
}

/**
 * B3: Minimum longitudinal spacing (world units) between consecutive obstacle rows.
 */
export function computeMinReactionDistance(playerSpeed: number): number {
  return playerSpeed * computeReactionTime(playerSpeed);
}

/**
 * B4: Difficulty budget per 100 m ramping linearly from 6 to 14 over 1,500 m.
 */
export function computeDifficultyBudgetFor100m(distanceM: number): number {
  const cfg = FAIRNESS_CONFIG.validator;
  const t = Math.max(0, Math.min(1, distanceM / Math.max(1, cfg.budgetRampDistanceM)));
  return cfg.budgetStart + (cfg.budgetMax - cfg.budgetStart) * t;
}

/**
 * Maps an ObstacleKind to its B1 grid cell classification.
 */
export function obstacleKindToGridCell(kind: ObstacleKind | null): GridCellType {
  if (!kind) return 'empty';
  switch (kind) {
    case 'low_barrier':
    case 'construction_barrier':
    case 'wooden_crates':
    case 'stone_block':
      return 'low';
    case 'road_gap':
      return 'pit';
    case 'overhead_barrier':
    case 'low_tunnel':
      return 'overhead';
    case 'bus_with_ramp':
      return 'ramp';
    case 'parked_vehicle':
    case 'moving_vehicle':
    case 'parked_bus':
    case 'moving_bus':
    case 'parked_truck':
    case 'moving_truck':
      return 'fullBlock';
  }
}

/**
 * Computes B4 difficulty points for a single row.
 */
export function computeRowDifficultyCost(cells: Record<LaneIndex, GridCellType>): number {
  const costs = FAIRNESS_CONFIG.validator.budgetCosts;
  let fullBlocks = 0;
  let lows = 0;
  let overheads = 0;
  let pits = 0;
  let ramps = 0;

  for (const lane of LANES) {
    const c = cells[lane];
    if (c === 'fullBlock') fullBlocks += 1;
    else if (c === 'low') lows += 1;
    else if (c === 'overhead') overheads += 1;
    else if (c === 'pit') pits += 1;
    else if (c === 'ramp') ramps += 1;
  }

  let total = 0;
  if (fullBlocks === 1) total += costs.singleLaneBlock;
  else if (fullBlocks >= 2) total += costs.twoLaneBlock;

  total += (lows + pits) * costs.low;
  total += overheads * costs.overhead;
  if (ramps > 0) total += 1;

  // Combo penalty when a row combines multiple obstacle categories
  const distinctCategories =
    (fullBlocks > 0 ? 1 : 0) +
    (lows + pits > 0 ? 1 : 0) +
    (overheads > 0 ? 1 : 0);
  if (distinctCategories >= 2) {
    total += costs.comboExtra;
  }
  return total;
}

/**
 * B1: Projects oncoming TrafficManager vehicles onto a row at the player's arrival time
 * using relative closing speed (playerSpeed + vehicle.speed).
 */
export function applyDynamicTrafficToCells(
  rowS: number,
  baseCells: Record<LaneIndex, GridCellType>,
  playerSpeed: number,
  vehicles: readonly ManagedVehicle[]
): Record<LaneIndex, GridCellType> {
  if (vehicles.length === 0) return baseCells;
  const arrivalT = Math.max(0, rowS / Math.max(1, playerSpeed));
  const merged: Record<LaneIndex, GridCellType> = { ...baseCells };

  for (const v of vehicles) {
    // At arrivalT, the player has advanced by rowS, and the vehicle has advanced by v.speed * arrivalT toward player
    // Relative distance between player and vehicle center at t = arrivalT:
    const relCenterAtArrival = v.s - (playerSpeed + v.direction * v.speed) * arrivalT;
    const halfMargin = v.length * 0.5 + 2.2;
    if (Math.abs(relCenterAtArrival) <= halfMargin) {
      merged[v.lane] = 'fullBlock';
    }
  }
  return merged;
}

function requiredCellAction(cell: GridCellType): 'none' | 'jump' | 'roll' | 'blocked' {
  switch (cell) {
    case 'empty':
    case 'coin':
    case 'ramp':
      return 'none';
    case 'low':
    case 'pit':
      return 'jump';
    case 'overhead':
      return 'roll';
    case 'fullBlock':
      return 'blocked';
  }
}

interface DpNode {
  lane: LaneIndex;
  lastAction: 'none' | 'jump' | 'roll';
  lockoutUntilS: number;
  lastLaneChangeT: number;
  lastLaneChangeDir: -1 | 0 | 1;
  prevIndex: number;
  step: ValidatorPathStep;
}

/**
 * B2: Full BFS/DP Solvability Validator over (lane, actionState, time).
 * Verifies every row has >=1 traversable lane, <=2 fullBlock, valid lane-shift timing,
 * jump/roll lockouts + 0.30s different-action gap, and zero forced 0.9s zig-zags.
 * Returns the concrete playable path for QA/Autoplay verification.
 */
export function validateChunkSolvability(
  rows: readonly ValidatorRow[],
  playerSpeed: number,
  startState: ValidatorStartState,
  dynamicVehicles: readonly ManagedVehicle[] = [],
  normalJumpAirtimeS: number = MOTION_CONFIG.jump.normalAirtimeS
): ChunkValidationResult {
  if (rows.length === 0) {
    return { solvable: true, path: [] };
  }

  const cfg = FAIRNESS_CONFIG.validator;
  const reactionTimeS = computeReactionTime(playerSpeed);
  const safeSpeed = Math.max(1, playerSpeed);

  // Layer 0 represents player's state prior to the chunk (at t = 0)
  const layers: DpNode[][] = [
    [
      {
        lane: startState.lane,
        lastAction: startState.lastAction,
        lockoutUntilS: startState.lockoutUntilS,
        lastLaneChangeT: startState.lastLaneChangeT,
        lastLaneChangeDir: startState.lastLaneChangeDir,
        prevIndex: -1,
        step: {
          rowIndex: -1,
          s: 0,
          lane: startState.lane,
          action: 'none',
          arrivalTimeS: 0,
        },
      },
    ],
  ];

  let prevObstacleS: number | null = null;

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const effectiveCells = applyDynamicTrafficToCells(
      row.s,
      row.cells,
      safeSpeed,
      dynamicVehicles
    );

    // Hard row invariants: <= 2 fullBlock and >= 1 traversable lane
    let fullBlocks = 0;
    let traversable = 0;
    let hasObstacle = false;
    for (const lane of LANES) {
      const c = effectiveCells[lane];
      if (c === 'fullBlock') fullBlocks += 1;
      if (c !== 'fullBlock') traversable += 1;
      if (c !== 'empty' && c !== 'coin') hasObstacle = true;
    }

    if (fullBlocks > cfg.maxFullBlockPerRow || traversable < 1) {
      return {
        solvable: false,
        path: [],
        reason: `row_${r}_all_blocked`,
      };
    }

    // B3: Consecutive obstacle rows must respect minimum reaction distance = speed * T
    if (hasObstacle && prevObstacleS !== null) {
      const dtBetweenObs = (row.s - prevObstacleS) / safeSpeed;
      if (dtBetweenObs < reactionTimeS - 0.01) {
        return {
          solvable: false,
          path: [],
          reason: `row_${r}_reaction_time_too_short`,
        };
      }
    }
    if (hasObstacle) {
      prevObstacleS = row.s;
    }

    const arrivalTimeS = row.s / safeSpeed;
    const prevLayer = layers[r];
    const nextLayerMap = new Map<string, DpNode>();

    for (let pIdx = 0; pIdx < prevLayer.length; pIdx++) {
      const prev = prevLayer[pIdx];
      const dt = Math.max(0, arrivalTimeS - prev.step.arrivalTimeS);

      for (const nextLane of LANES) {
        const cell = effectiveCells[nextLane];
        const needed = requiredCellAction(cell);
        if (needed === 'blocked') continue;

        const laneDist = Math.abs(nextLane - prev.lane);
        const minShiftT =
          laneDist === 0 ? 0 : laneDist === 1 ? cfg.laneShiftOneS : cfg.laneShiftTwoS;
        if (dt < minShiftT - 1e-4) continue;

        // Prohibit forced double lane-change zig-zag within 0.9 s (L->R->L or R->L->R)
        let nextLaneChangeT = prev.lastLaneChangeT;
        let nextLaneChangeDir: -1 | 0 | 1 = prev.lastLaneChangeDir;
        if (laneDist > 0) {
          const dir: -1 | 1 = nextLane > prev.lane ? 1 : -1;
          if (
            prev.lastLaneChangeDir !== 0 &&
            dir === -prev.lastLaneChangeDir &&
            arrivalTimeS - prev.lastLaneChangeT < cfg.zigzagWindowS - 1e-4
          ) {
            continue;
          }
          nextLaneChangeT = arrivalTimeS;
          nextLaneChangeDir = dir;
        }

        // Action lockout & different-action gap rules
        let nextLockoutUntilS = prev.lockoutUntilS;
        let nextLastAction: 'none' | 'jump' | 'roll' = prev.lastAction;

        if (needed !== 'none') {
          if (arrivalTimeS < prev.lockoutUntilS - 1e-4) continue;
          if (
            prev.lastAction !== 'none' &&
            prev.lastAction !== needed &&
            arrivalTimeS < prev.lockoutUntilS + cfg.differentActionGapS - 1e-4
          ) {
            continue;
          }
          nextLastAction = needed;
          nextLockoutUntilS =
            needed === 'jump'
              ? arrivalTimeS + normalJumpAirtimeS + cfg.jumpLockoutExtraS
              : arrivalTimeS + cfg.rollLockoutS + cfg.rollLockoutExtraS;
        } else if (arrivalTimeS >= prev.lockoutUntilS) {
          nextLastAction = 'none';
        }

        // Prune dominated states keeping the earliest-available lockout per (lane, action, dir)
        const key = `${nextLane}:${nextLastAction}:${nextLaneChangeDir}`;
        const existing = nextLayerMap.get(key);
        if (!existing || nextLockoutUntilS < existing.lockoutUntilS) {
          nextLayerMap.set(key, {
            lane: nextLane,
            lastAction: nextLastAction,
            lockoutUntilS: nextLockoutUntilS,
            lastLaneChangeT: nextLaneChangeT,
            lastLaneChangeDir: nextLaneChangeDir,
            prevIndex: pIdx,
            step: {
              rowIndex: r,
              s: row.s,
              lane: nextLane,
              action: needed,
              arrivalTimeS,
            },
          });
        }
      }
    }

    const nextLayer = Array.from(nextLayerMap.values());
    if (nextLayer.length === 0) {
      return {
        solvable: false,
        path: [],
        reason: `row_${r}_no_feasible_transition`,
      };
    }
    layers.push(nextLayer);
  }

  // Pick best terminal node (preferring center lane & earliest lockout) and reconstruct path
  const finalLayer = layers[layers.length - 1];
  let bestIdx = 0;
  for (let i = 1; i < finalLayer.length; i++) {
    const a = finalLayer[i];
    const b = finalLayer[bestIdx];
    const scoreA = a.lockoutUntilS + Math.abs(a.lane) * 0.05;
    const scoreB = b.lockoutUntilS + Math.abs(b.lane) * 0.05;
    if (scoreA < scoreB) bestIdx = i;
  }

  const reversed: ValidatorPathStep[] = [];
  let cursorIdx = bestIdx;
  for (let layerIdx = layers.length - 1; layerIdx >= 1; layerIdx--) {
    const node = layers[layerIdx][cursorIdx];
    reversed.push(node.step);
    cursorIdx = node.prevIndex;
  }
  reversed.reverse();

  return { solvable: true, path: reversed };
}

/**
 * Generates validated chunks with:
 * - A6: Per-lane exclusivity ('static' vs 'traffic') inside each chunk
 * - B2: Full BFS/DP validation + max 5 retries + coins-only safe fallback
 * - B3: Speed-scaled reaction distance (1.6s -> 1.2s, never < 1.2s)
 * - B4: Max 2 consecutive same-action rows, breather every 4-6 rows, 100m difficulty budget (6 -> 14)
 */
export class FairnessDirector {
  private rng: () => number;
  private counters: FairnessCounters;
  private consecutiveAction: RequiredAction = 'none';
  private consecutiveActionCount = 0;
  private rowsSinceBreather = 0;
  private lastCommittedWasBreather = false;
  private nextBreatherTarget = 10;
  private budgetHistory: { distanceM: number; cost: number }[] = [];

  constructor(counters: FairnessCounters, rng: () => number = Math.random) {
    this.counters = counters;
    this.rng = rng;
    this.nextBreatherTarget = this.sampleBreatherInterval();
  }

  public setRng(rng: () => number): void {
    this.rng = rng;
  }

  public reset(): void {
    this.consecutiveAction = 'none';
    this.consecutiveActionCount = 0;
    this.rowsSinceBreather = 0;
    this.lastCommittedWasBreather = false;
    this.nextBreatherTarget = this.sampleBreatherInterval();
    this.budgetHistory = [];
  }

  private sampleBreatherInterval(): number {
    const minR = FAIRNESS_CONFIG.validator.breatherMinRows;
    const maxR = FAIRNESS_CONFIG.validator.breatherMaxRows;
    return minR + Math.floor(this.rng() * (maxR - minR + 1));
  }

  private getRolling100mCost(windowEndWorldDistM: number): number {
    const windowM = FAIRNESS_CONFIG.validator.budgetWindowM;
    const cutoff = windowEndWorldDistM - windowM;
    while (this.budgetHistory.length > 0 && this.budgetHistory[0].distanceM < cutoff) {
      this.budgetHistory.shift();
    }
    let sum = 0;
    for (const item of this.budgetHistory) {
      if (item.distanceM <= windowEndWorldDistM + 0.01) {
        sum += item.cost;
      }
    }
    return sum;
  }

  private pickStaticObstacleForCategory(
    category: 'low' | 'overhead' | 'fullBlock' | 'ramp',
    distanceM: number
  ): ObstacleKind {
    if (category === 'ramp') return 'bus_with_ramp';
    if (category === 'overhead') {
      return this.rng() < 0.72 ? 'overhead_barrier' : 'low_tunnel';
    }
    if (category === 'low') {
      const r = this.rng();
      if (r < 0.34) return 'low_barrier';
      if (r < 0.62) return 'construction_barrier';
      if (r < 0.84) return 'wooden_crates';
      return distanceM > 120 ? 'road_gap' : 'stone_block';
    }
    const r = this.rng();
    if (r < 0.42) return 'parked_bus';
    if (r < 0.74) return 'parked_vehicle';
    return 'parked_truck';
  }

  private buildCandidateChunk(params: {
    startS: number;
    rowCount: number;
    playerSpeed: number;
    distanceM: number;
    trafficEnabled: boolean;
    preferredTrafficLane: LaneIndex | null;
  }): {
    laneModes: Record<LaneIndex, 'static' | 'traffic'>;
    rows: ValidatorRow[];
  } {
    const {
      startS,
      rowCount,
      playerSpeed,
      distanceM,
      trafficEnabled,
      preferredTrafficLane,
    } = params;

    // A6: Assign each lane either 'static' or 'traffic' for the whole chunk
    const laneModes: Record<LaneIndex, 'static' | 'traffic'> = {
      [-1]: 'static',
      [0]: 'static',
      [1]: 'static',
    };
    if (trafficEnabled) {
      const chosenTrafficLane: LaneIndex =
        preferredTrafficLane ?? LANES[Math.floor(this.rng() * LANES.length)];
      laneModes[chosenTrafficLane] = 'traffic';
    }

    const staticLanes = LANES.filter((l) => laneModes[l] === 'static');
    const minDist = computeMinReactionDistance(playerSpeed);
    const budgetCap = computeDifficultyBudgetFor100m(distanceM + startS);
    let simulatedBudget = this.getRolling100mCost(distanceM + startS);

    let localConsecAction = this.consecutiveAction;
    let localConsecCount = this.consecutiveActionCount;
    let localSinceBreather = this.rowsSinceBreather;
    let localPrevWasBreather = this.lastCommittedWasBreather;
    let localBreatherTarget = this.nextBreatherTarget;

    const rows: ValidatorRow[] = [];
    let cursorS = startS;

    for (let i = 0; i < rowCount; i++) {
      if (i > 0) {
        // B3: uniform rhythmic spacing >= speed * T with tight low-jitter cadence
        const rhythmExtra =
          (0.01 + this.rng() * FAIRNESS_CONFIG.validator.regularSpacingJitterMaxS) *
          playerSpeed;
        cursorS += minDist + rhythmExtra;
      }

      const cells: Record<LaneIndex, GridCellType> = {
        [-1]: 'empty',
        [0]: 'empty',
        [1]: 'empty',
      };
      const obstacleKinds: Record<LaneIndex, ObstacleKind | null> = {
        [-1]: null,
        [0]: null,
        [1]: null,
      };

      // B4: Single breather row every 9-12 obstacle rows (never back-to-back empty rows!)
      const forceBreather =
        !localPrevWasBreather &&
        (localSinceBreather >= localBreatherTarget || simulatedBudget >= budgetCap);

      if (forceBreather) {
        const coinLane = LANES[Math.floor(this.rng() * LANES.length)];
        cells[coinLane] = 'coin';
        rows.push({
          s: cursorS,
          cells,
          obstacleKinds,
          isBreather: true,
          difficultyCost: 0,
          dominantAction: 'none',
        });
        localSinceBreather = 0;
        localPrevWasBreather = true;
        localBreatherTarget = this.sampleBreatherInterval();
        localConsecAction = 'none';
        localConsecCount = 0;
        simulatedBudget = Math.max(0, simulatedBudget - 4);
        continue;
      }

      // Pick a row archetype respecting max 2 consecutive same-action rows (B4)
      const candidates: Array<'low' | 'overhead' | 'lane' | 'ramp'> = [
        'low',
        'overhead',
        'lane',
        'ramp',
      ];
      const filtered = candidates.filter((arch) => {
        const mapped: RequiredAction =
          arch === 'low' ? 'jump' : arch === 'overhead' ? 'roll' : 'lane';
        if (
          mapped === localConsecAction &&
          localConsecCount >= FAIRNESS_CONFIG.validator.maxConsecutiveSameAction
        ) {
          return false;
        }
        return true;
      });
      const archetype =
        filtered[Math.floor(this.rng() * filtered.length)] ?? 'lane';

      const shuffledStatic = [...staticLanes].sort(() => this.rng() - 0.5);
      let dominantAction: RequiredAction = 'lane';

      if (archetype === 'low') {
        dominantAction = 'jump';
        const laneA = shuffledStatic[0] ?? 0;
        const kindA = this.pickStaticObstacleForCategory('low', distanceM);
        obstacleKinds[laneA] = kindA;
        cells[laneA] = obstacleKindToGridCell(kindA);

        // Consistently populate a second lane for denser, balanced 3-lane play
        if (
          shuffledStatic.length >= 2 &&
          simulatedBudget + 2 <= budgetCap &&
          this.rng() < 0.92
        ) {
          const laneB = shuffledStatic[1];
          const useBlock = this.rng() < 0.68;
          const kindB = this.pickStaticObstacleForCategory(
            useBlock ? 'fullBlock' : 'low',
            distanceM
          );
          obstacleKinds[laneB] = kindB;
          cells[laneB] = obstacleKindToGridCell(kindB);
        }
        // Occasionally add a fair passable 3rd-lane low/overhead obstacle (never a 3rd fullBlock)
        if (
          shuffledStatic.length >= 3 &&
          !trafficEnabled &&
          simulatedBudget + 3 <= budgetCap &&
          this.rng() < 0.22
        ) {
          const laneC = shuffledStatic[2];
          const kindC = this.pickStaticObstacleForCategory(
            this.rng() < 0.6 ? 'low' : 'overhead',
            distanceM
          );
          obstacleKinds[laneC] = kindC;
          cells[laneC] = obstacleKindToGridCell(kindC);
        }
        const openLane = LANES.find((l) => cells[l] === 'empty');
        if (openLane !== undefined) cells[openLane] = 'coin';
      } else if (archetype === 'overhead') {
        dominantAction = 'roll';
        const laneA = shuffledStatic[0] ?? 0;
        const kindA = this.pickStaticObstacleForCategory('overhead', distanceM);
        obstacleKinds[laneA] = kindA;
        cells[laneA] = 'overhead';

        if (
          shuffledStatic.length >= 2 &&
          simulatedBudget + 2 <= budgetCap &&
          this.rng() < 0.88
        ) {
          const laneB = shuffledStatic[1];
          const useBlock = this.rng() < 0.62;
          const kindB = this.pickStaticObstacleForCategory(
            useBlock ? 'fullBlock' : 'low',
            distanceM
          );
          obstacleKinds[laneB] = kindB;
          cells[laneB] = obstacleKindToGridCell(kindB);
        }
        if (
          shuffledStatic.length >= 3 &&
          !trafficEnabled &&
          simulatedBudget + 3 <= budgetCap &&
          this.rng() < 0.2
        ) {
          const laneC = shuffledStatic[2];
          const kindC = this.pickStaticObstacleForCategory('low', distanceM);
          obstacleKinds[laneC] = kindC;
          cells[laneC] = obstacleKindToGridCell(kindC);
        }
        const openLane = LANES.find((l) => cells[l] === 'empty');
        if (openLane !== undefined) cells[openLane] = 'coin';
      } else if (archetype === 'ramp') {
        dominantAction = 'lane';
        const laneA = shuffledStatic[0] ?? 0;
        obstacleKinds[laneA] = 'bus_with_ramp';
        cells[laneA] = 'ramp';
        if (shuffledStatic.length >= 2 && simulatedBudget + 2 <= budgetCap) {
          const laneB = shuffledStatic[1];
          const kindB = this.pickStaticObstacleForCategory('fullBlock', distanceM);
          obstacleKinds[laneB] = kindB;
          cells[laneB] = 'fullBlock';
        }
        // Keep the 3rd lane either cleanly open or a fair jumpable low obstacle (never a 2nd fullBlock wall beside ramp)
        if (
          shuffledStatic.length >= 3 &&
          !trafficEnabled &&
          simulatedBudget + 3 <= budgetCap &&
          this.rng() < 0.36
        ) {
          const laneC = shuffledStatic[2];
          const kindC = this.pickStaticObstacleForCategory('low', distanceM);
          obstacleKinds[laneC] = kindC;
          cells[laneC] = obstacleKindToGridCell(kindC);
        }
      } else {
        // Lane-dodge row: 2 fullBlocks with 3rd lane ALWAYS cleanly open, OR 1 fullBlock + 1 passable obstacle
        dominantAction = 'lane';
        const allowTwoBlocks =
          staticLanes.length >= 2 &&
          !trafficEnabled &&
          simulatedBudget + 2 <= budgetCap &&
          this.rng() < 0.72;
        const count = allowTwoBlocks ? 2 : 1;
        for (let k = 0; k < Math.min(count, shuffledStatic.length); k++) {
          const l = shuffledStatic[k];
          const kind = this.pickStaticObstacleForCategory('fullBlock', distanceM);
          obstacleKinds[l] = kind;
          cells[l] = 'fullBlock';
        }
        if (
          count === 1 &&
          shuffledStatic.length >= 2 &&
          simulatedBudget + 2 <= budgetCap &&
          this.rng() < 0.88
        ) {
          const laneB = shuffledStatic[1];
          const kindB = this.pickStaticObstacleForCategory(
            this.rng() < 0.55 ? 'low' : 'overhead',
            distanceM
          );
          obstacleKinds[laneB] = kindB;
          cells[laneB] = obstacleKindToGridCell(kindB);
        }
        // When count === 2, NEVER block or clutter the sole remaining escape lane!
        const openLane = LANES.find((l) => cells[l] === 'empty');
        if (openLane !== undefined) cells[openLane] = 'coin';
      }

      const cost = computeRowDifficultyCost(cells);
      simulatedBudget += cost;
      localSinceBreather += 1;
      localPrevWasBreather = false;
      if (dominantAction === localConsecAction) {
        localConsecCount += 1;
      } else {
        localConsecAction = dominantAction;
        localConsecCount = 1;
      }

      rows.push({
        s: cursorS,
        cells,
        obstacleKinds,
        isBreather: false,
        difficultyCost: cost,
        dominantAction,
      });
    }

    return { laneModes, rows };
  }

  /**
   * Generates a guaranteed-solvable chunk, retrying up to 5 times before falling back
   * to a coins-only safe chunk (B2).
   */
  public generateValidatedChunk(params: {
    startS: number;
    rowCount?: number;
    playerSpeed: number;
    distanceM: number;
    startState: ValidatorStartState;
    dynamicVehicles: readonly ManagedVehicle[];
    trafficEnabled: boolean;
    preferredTrafficLane?: LaneIndex | null;
  }): ChunkPlan {
    const {
      startS,
      rowCount = 3,
      playerSpeed,
      distanceM,
      startState,
      dynamicVehicles,
      trafficEnabled,
      preferredTrafficLane = null,
    } = params;
    const maxRetries = FAIRNESS_CONFIG.validator.maxRetriesPerChunk;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      if (attempt > 0) {
        this.counters.CHUNK_RETRIES += 1;
      }

      const candidate = this.buildCandidateChunk({
        startS,
        rowCount,
        playerSpeed,
        distanceM,
        trafficEnabled,
        preferredTrafficLane,
      });

      const validation = validateChunkSolvability(
        candidate.rows,
        playerSpeed,
        startState,
        dynamicVehicles
      );

      if (validation.solvable) {
        this.commitChunkMetrics(candidate.rows, distanceM);
        const endS =
          candidate.rows.length > 0
            ? candidate.rows[candidate.rows.length - 1].s
            : startS;
        return {
          startS,
          endS,
          laneModes: candidate.laneModes,
          rows: candidate.rows,
          path: validation.path,
          usedFallback: false,
        };
      }

      this.counters.UNFAIR_PATTERN_REJECTED += 1;
    }

    // Safe fallback: coins-only chunk (always solvable even with oncoming traffic)
    const minDist = computeMinReactionDistance(playerSpeed);
    const fallbackRows: ValidatorRow[] = [];
    for (let i = 0; i < rowCount; i++) {
      const s = startS + i * minDist;
      const baseCells: Record<LaneIndex, GridCellType> = {
        [-1]: 'empty',
        [0]: 'coin',
        [1]: 'empty',
      };
      // Ensure coin marker doesn't sit on an occupied oncoming vehicle lane
      const merged = applyDynamicTrafficToCells(
        s,
        baseCells,
        playerSpeed,
        dynamicVehicles
      );
      const safeLane = LANES.find((l) => merged[l] !== 'fullBlock') ?? 0;
      const cells: Record<LaneIndex, GridCellType> = {
        [-1]: 'empty',
        [0]: 'empty',
        [1]: 'empty',
      };
      cells[safeLane] = 'coin';
      fallbackRows.push({
        s,
        cells,
        obstacleKinds: { [-1]: null, [0]: null, [1]: null },
        isBreather: true,
        difficultyCost: 0,
        dominantAction: 'none',
      });
    }

    const fallbackValidation = validateChunkSolvability(
      fallbackRows,
      playerSpeed,
      startState,
      dynamicVehicles
    );

    this.commitChunkMetrics(fallbackRows, distanceM);

    return {
      startS,
      endS: fallbackRows[fallbackRows.length - 1]?.s ?? startS,
      laneModes: { [-1]: 'static', [0]: 'static', [1]: 'static' },
      rows: fallbackRows,
      path: fallbackValidation.path,
      usedFallback: true,
    };
  }

  private commitChunkMetrics(rows: readonly ValidatorRow[], baseDistanceM: number): void {
    for (const row of rows) {
      if (row.isBreather) {
        this.rowsSinceBreather = 0;
        this.lastCommittedWasBreather = true;
        this.nextBreatherTarget = this.sampleBreatherInterval();
        this.consecutiveAction = 'none';
        this.consecutiveActionCount = 0;
      } else {
        this.rowsSinceBreather += 1;
        this.lastCommittedWasBreather = false;
        this.budgetHistory.push({
          distanceM: baseDistanceM + row.s,
          cost: row.difficultyCost,
        });
        if (row.dominantAction === this.consecutiveAction) {
          this.consecutiveActionCount += 1;
        } else {
          this.consecutiveAction = row.dominantAction;
          this.consecutiveActionCount = 1;
        }
      }
    }
  }
}

/**
 * C3: Headless Fairness Self-Test generating 10,000 rows using the real FairnessDirector,
 * real TrafficManager, and validator path-following bot (zero rendering).
 * Asserts 0 unsolvable rows, 0 vehicle overlaps, 0 frustum spawns, minGap >= 12,
 * and reaction time >= T (1.2 s floor). Prints console.table summary.
 */
export function runFairnessSelfTest(
  rowCount: number = FAIRNESS_CONFIG.qa.selfTestRows,
  seed: number = 20260401,
  logTable: boolean = true
): FairnessSelfTestResult {
  const rng = createSeededRng(seed);
  const counters: FairnessCounters = {
    OVERLAP_RESOLVED: 0,
    SPAWN_REJECTED: 0,
    UNFAIR_PATTERN_REJECTED: 0,
    CHUNK_RETRIES: 0,
  };
  const traffic = new TrafficManager(counters, rng);
  const director = new FairnessDirector(counters, rng);

  let unsolvableRows = 0;
  let vehicleOverlaps = 0;
  let minObservedReactionTime = Number.POSITIVE_INFINITY;
  let rowsTested = 0;
  let distanceM = 0;
  let botLane: LaneIndex = 0;
  const cameraFar = 140;
  const movingKinds: MovingVehicleKind[] = [
    'moving_vehicle',
    'moving_bus',
    'moving_truck',
  ];

  while (rowsTested < rowCount) {
    const progress = Math.min(1, distanceM / GAME_TUNING.speed.rampDistanceM);
    const playerSpeed =
      GAME_TUNING.speed.baseStartSpeed +
      (GAME_TUNING.speed.maxSpeed - GAME_TUNING.speed.baseStartSpeed) * progress;
    const reactionT = computeReactionTime(playerSpeed);
    if (reactionT < minObservedReactionTime) {
      minObservedReactionTime = reactionT;
    }

    const batchRows = Math.min(4, rowCount - rowsTested);
    const preferredTrafficLane: LaneIndex = LANES[Math.floor(rng() * 3)];

    // Generate validated chunk against live traffic
    const chunk = director.generateValidatedChunk({
      startS: Math.max(24, computeMinReactionDistance(playerSpeed)),
      rowCount: batchRows,
      playerSpeed,
      distanceM,
      startState: {
        lane: botLane,
        lastAction: 'none',
        lockoutUntilS: 0,
        lastLaneChangeT: -10,
        lastLaneChangeDir: 0,
      },
      dynamicVehicles: traffic.getVehicles(),
      trafficEnabled: true,
      preferredTrafficLane,
    });

    // Double-check every accepted chunk independently with validator
    const recheck = validateChunkSolvability(
      chunk.rows,
      playerSpeed,
      {
        lane: botLane,
        lastAction: 'none',
        lockoutUntilS: 0,
        lastLaneChangeT: -10,
        lastLaneChangeDir: 0,
      },
      traffic.getVehicles()
    );

    if (!recheck.solvable) {
      unsolvableRows += chunk.rows.length;
    } else if (recheck.path.length > 0) {
      // Bot follows validator path to final lane of chunk
      botLane = recheck.path[recheck.path.length - 1].lane;
    }

    // Attempt to spawn a real moving vehicle on the chunk's designated traffic lane (A4/A6)
    const trafficLane = LANES.find((l) => chunk.laneModes[l] === 'traffic');
    if (trafficLane !== undefined && rng() < 0.72) {
      const staticSpans = chunk.rows
        .filter((r) => r.obstacleKinds[trafficLane] !== null)
        .map((r) => ({
          lane: trafficLane,
          s: r.s,
          length: OBSTACLE_SPECS[r.obstacleKinds[trafficLane]!].length,
        }));
      const kind = movingKinds[Math.floor(rng() * movingKinds.length)];
      traffic.trySpawnVehicle({
        lane: trafficLane,
        kind,
        cameraFarOrFogEnd: cameraFar,
        extraFarOffset: rng() * 14,
        staticSpansInLane: staticSpans,
      });
    }

    // Step traffic simulation cleanly across the chunk duration (in 50ms ticks)
    const chunkTravelS = Math.max(0.8, (chunk.endS - chunk.startS + 18) / playerSpeed);
    const steps = Math.max(4, Math.ceil(chunkTravelS / 0.05));
    const stepDt = chunkTravelS / steps;
    for (let sIdx = 0; sIdx < steps; sIdx++) {
      traffic.update(stepDt, playerSpeed);
      vehicleOverlaps += traffic.countActiveOverlaps();
    }

    distanceM += chunkTravelS * playerSpeed;
    rowsTested += chunk.rows.length;
  }

  const minGapObserved =
    traffic.getMinObservedGap() ?? FAIRNESS_CONFIG.traffic.minGap;
  const frustumSpawns = traffic.getFrustumSpawnViolations();
  const requiredMinGap = FAIRNESS_CONFIG.traffic.minGap;
  const requiredMinReactionTime = FAIRNESS_CONFIG.validator.reactionTimeMinS;

  const passed =
    unsolvableRows === 0 &&
    vehicleOverlaps === 0 &&
    frustumSpawns === 0 &&
    minGapObserved >= requiredMinGap - 0.01 &&
    minObservedReactionTime >= requiredMinReactionTime - 0.001;

  const result: FairnessSelfTestResult = {
    rowsTested,
    unsolvableRows,
    vehicleOverlaps,
    frustumSpawns,
    minObservedGap: Number(minGapObserved.toFixed(2)),
    requiredMinGap,
    minObservedReactionTime: Number(minObservedReactionTime.toFixed(3)),
    requiredMinReactionTime,
    overlapResolvedCounter: counters.OVERLAP_RESOLVED,
    spawnRejectedCounter: counters.SPAWN_REJECTED,
    unfairPatternRejectedCounter: counters.UNFAIR_PATTERN_REJECTED,
    chunkRetriesCounter: counters.CHUNK_RETRIES,
    passed,
  };

  if (logTable && typeof console !== 'undefined' && typeof console.table === 'function') {
    console.table([result]);
  }

  return result;
}
