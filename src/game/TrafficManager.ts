import { FAIRNESS_CONFIG, OBSTACLE_SPECS } from './config';
import type {
  FairnessCounters,
  LaneIndex,
  ObstacleKind,
  VehicleWarning,
} from './types';

export type MovingVehicleKind = 'moving_vehicle' | 'moving_bus' | 'moving_truck';

export interface StaticLaneSpan {
  lane: LaneIndex;
  /** Distance ahead of player (world -z). */
  s: number;
  length: number;
}

export interface ManagedVehicle<TVisual = unknown> {
  id: number;
  lane: LaneIndex;
  /** Longitudinal position ahead of the player (s = -worldZ). */
  s: number;
  length: number;
  width: number;
  /** Own forward speed along the road (m/s, positive = moving toward player when direction = +1). */
  speed: number;
  /** Desired cruising speed assigned at spawn (per-lane base speed ±10%). */
  desiredSpeed: number;
  /** Fixed travel direction per lane (+1 = oncoming toward player). */
  direction: 1 | -1;
  kind: MovingVehicleKind;
  /** True once vehicle was verified spawned outside camera far/fog distance. */
  spawnedOutsideFrustum: boolean;
  /** Optional reference to engine visual/pool object (kept opaque for headless testing). */
  visualRef?: TVisual;
}

export interface TrafficSpawnResult<TVisual = unknown> {
  spawned: boolean;
  vehicle: ManagedVehicle<TVisual> | null;
  reason?: 'cap' | 'cooldown' | 'frustum' | 'vehicle_clearance' | 'static_clearance';
}

export interface TrafficTickCallbacks<TVisual = unknown> {
  onDespawn?: (vehicle: ManagedVehicle<TVisual>) => void;
}

const LANES: readonly LaneIndex[] = [-1, 0, 1];

/**
 * Single authoritative owner of every moving vehicle in ATHAR.
 * Guarantees:
 * - A1: One manager owns spawn, motion, car-following, and despawn for all moving vehicles.
 * - A2: Fixed per-lane direction & speed band (±10% variation), zero lane changes or overtaking.
 * - A3: Car-following headway max(minGap, speed * 1.2s) with smooth deceleration & speed clamp.
 * - A4: Far-only invisible spawning beyond camera far/fog end + 20 units with clearance check.
 * - A5: Hard per-frame safety net resolving any accidental overlap and counting OVERLAP_RESOLVED.
 * - A7: Despawn only >= 30 units behind player (outside frustum).
 * - A8: Real-vehicle warnings strictly within 1.2–3.0 s predicted contact time.
 */
export class TrafficManager<TVisual = unknown> {
  private vehicles: ManagedVehicle<TVisual>[] = [];
  private nextVehicleId = 1;
  private laneCooldowns: Record<LaneIndex, number> = { [-1]: 0, [0]: 0, [1]: 0 };
  private counters: FairnessCounters;
  private rng: () => number;
  private minObservedGap: number = Number.POSITIVE_INFINITY;
  private frustumSpawnViolations = 0;

  constructor(counters: FairnessCounters, rng: () => number = Math.random) {
    this.counters = counters;
    this.rng = rng;
  }

  public setRng(rng: () => number): void {
    this.rng = rng;
  }

  public reset(onDespawn?: (vehicle: ManagedVehicle<TVisual>) => void): void {
    if (onDespawn) {
      for (const v of this.vehicles) {
        onDespawn(v);
      }
    }
    this.vehicles = [];
    this.nextVehicleId = 1;
    this.laneCooldowns = { [-1]: 0, [0]: 0, [1]: 0 };
    this.minObservedGap = Number.POSITIVE_INFINITY;
    this.frustumSpawnViolations = 0;
  }

  public getVehicles(): readonly ManagedVehicle<TVisual>[] {
    return this.vehicles;
  }

  public getActiveCount(): number {
    return this.vehicles.length;
  }

  public getFrustumSpawnViolations(): number {
    return this.frustumSpawnViolations;
  }

  public getMinObservedGap(): number | null {
    return Number.isFinite(this.minObservedGap) ? this.minObservedGap : null;
  }

  public getCurrentMinGap(): number | null {
    let minGap = Number.POSITIVE_INFINITY;
    for (const lane of LANES) {
      const laneList = this.vehicles
        .filter((v) => v.lane === lane)
        .sort((a, b) => a.s - b.s);
      for (let i = 0; i < laneList.length - 1; i++) {
        const leader = laneList[i];
        const follower = laneList[i + 1];
        const gap =
          follower.s - follower.length * 0.5 - (leader.s + leader.length * 0.5);
        if (gap < minGap) minGap = gap;
      }
    }
    return Number.isFinite(minGap) ? minGap : null;
  }

  /**
   * Computes the safe invisible spawn distance beyond camera far / fog end + 20 units (A4).
   */
  public getFarSpawnDistance(cameraFarOrFogEnd: number): number {
    return cameraFarOrFogEnd + FAIRNESS_CONFIG.traffic.spawnBeyondFarExtraM;
  }

  /**
   * Computes required bumper-to-bumper headway for a vehicle traveling at `speed` (A3).
   */
  public computeHeadway(speed: number): number {
    return Math.max(
      FAIRNESS_CONFIG.traffic.minGap,
      speed * FAIRNESS_CONFIG.traffic.headwayTimeS
    );
  }

  /**
   * Computes the fixed lane speed with ±10% variation (A2).
   */
  private sampleLaneSpeed(lane: LaneIndex, kind: MovingVehicleKind): number {
    const base = FAIRNESS_CONFIG.traffic.laneBaseSpeeds[lane];
    const variation = FAIRNESS_CONFIG.traffic.speedVariationFraction;
    // Slight kind bias kept strictly inside the ±10% per-lane speed band
    const kindBias = kind === 'moving_bus' || kind === 'moving_truck' ? -0.35 : 0.15;
    const jitter = (this.rng() * 2 - 1) * 0.65 + kindBias;
    const clampedFactor = Math.max(-1, Math.min(1, jitter));
    return base * (1 + clampedFactor * variation);
  }

  /**
   * Attempts to spawn a single moving vehicle strictly at the far spawn distance (A4).
   * Checks clearance against all moving vehicles in that lane AND static obstacles.
   */
  public trySpawnVehicle(params: {
    lane: LaneIndex;
    kind: MovingVehicleKind;
    cameraFarOrFogEnd: number;
    extraFarOffset?: number;
    staticSpansInLane?: readonly StaticLaneSpan[];
    visualRef?: TVisual;
  }): TrafficSpawnResult<TVisual> {
    const {
      lane,
      kind,
      cameraFarOrFogEnd,
      extraFarOffset = 0,
      staticSpansInLane = [],
      visualRef,
    } = params;
    const cfg = FAIRNESS_CONFIG.traffic;

    if (this.vehicles.length >= cfg.maxActiveVehicles) {
      this.counters.SPAWN_REJECTED += 1;
      return { spawned: false, vehicle: null, reason: 'cap' };
    }

    if (this.laneCooldowns[lane] > 0) {
      this.counters.SPAWN_REJECTED += 1;
      return { spawned: false, vehicle: null, reason: 'cooldown' };
    }

    const minSpawnS = this.getFarSpawnDistance(cameraFarOrFogEnd);
    const spawnS = minSpawnS + Math.max(0, extraFarOffset);
    if (spawnS < minSpawnS - 0.001) {
      this.frustumSpawnViolations += 1;
      this.counters.SPAWN_REJECTED += 1;
      return { spawned: false, vehicle: null, reason: 'frustum' };
    }

    const spec = OBSTACLE_SPECS[kind as ObstacleKind];
    const length = spec.length;
    const width = spec.width;
    const desiredSpeed = this.sampleLaneSpeed(lane, kind);
    const requiredHeadway = this.computeHeadway(desiredSpeed);
    const clearHalfWindow = length + cfg.minGap;

    // A4 check 1: verify clearance against every existing vehicle in this lane
    // Interval check [spawnS - (length + minGap), spawnS + (length + minGap)] plus headway
    for (const other of this.vehicles) {
      if (other.lane !== lane) continue;
      const centerDist = Math.abs(spawnS - other.s);
      const minCenterDist =
        (length + other.length) * 0.5 +
        Math.max(requiredHeadway, this.computeHeadway(other.speed));
      if (centerDist < minCenterDist || centerDist < clearHalfWindow) {
        this.counters.SPAWN_REJECTED += 1;
        return { spawned: false, vehicle: null, reason: 'vehicle_clearance' };
      }
    }

    // A4 check 2: verify clearance against static obstacles in this lane
    const spawnMin = spawnS - clearHalfWindow;
    const spawnMax = spawnS + clearHalfWindow;
    for (const span of staticSpansInLane) {
      if (span.lane !== lane) continue;
      const spanMin = span.s - span.length * 0.5;
      const spanMax = span.s + span.length * 0.5;
      if (spanMax >= spawnMin && spanMin <= spawnMax) {
        this.counters.SPAWN_REJECTED += 1;
        return { spawned: false, vehicle: null, reason: 'static_clearance' };
      }
    }

    const vehicle: ManagedVehicle<TVisual> = {
      id: this.nextVehicleId++,
      lane,
      s: spawnS,
      length,
      width,
      speed: desiredSpeed,
      desiredSpeed,
      direction: cfg.laneDirections[lane],
      kind,
      spawnedOutsideFrustum: true,
      visualRef,
    };

    this.vehicles.push(vehicle);
    this.laneCooldowns[lane] = cfg.perLaneSpawnCooldownS;
    return { spawned: true, vehicle };
  }

  /**
   * Advances all moving vehicles by dt with A3 car-following, A5 overlap safety net,
   * and A7 behind-player despawn.
   */
  public update(
    dt: number,
    playerSpeed: number,
    callbacks?: TrafficTickCallbacks<TVisual>
  ): void {
    const safeDt = Math.max(0, Math.min(dt, 0.1));
    const cfg = FAIRNESS_CONFIG.traffic;

    for (const lane of LANES) {
      if (this.laneCooldowns[lane] > 0) {
        this.laneCooldowns[lane] = Math.max(0, this.laneCooldowns[lane] - safeDt);
      }
    }

    if (this.vehicles.length === 0) return;

    // A3: Car-following per lane before integration (vehicles never overtake)
    for (const lane of LANES) {
      const laneVehicles = this.vehicles
        .filter((v) => v.lane === lane)
        .sort((a, b) => a.s - b.s); // Ascending s: leader is closest to player (smallest s)

      for (let i = 0; i < laneVehicles.length; i++) {
        const current = laneVehicles[i];
        if (i === 0) {
          // Unobstructed leader relaxes smoothly back toward its assigned desired speed
          const blend = 1 - Math.exp(-cfg.smoothBrakeRate * 0.5 * safeDt);
          current.speed += (current.desiredSpeed - current.speed) * blend;
          continue;
        }

        const leader = laneVehicles[i - 1];
        const gap =
          current.s - current.length * 0.5 - (leader.s + leader.length * 0.5);
        const headway = this.computeHeadway(current.speed);

        if (gap <= headway) {
          // Smoothly slow and clamp to leader's speed so we never overtake or close inside minGap
          const targetSpeed = Math.min(current.desiredSpeed, leader.speed);
          if (gap <= cfg.minGap + 2.0) {
            current.speed = Math.min(current.speed, leader.speed);
          } else {
            const blend = 1 - Math.exp(-cfg.smoothBrakeRate * safeDt);
            current.speed += (targetSpeed - current.speed) * blend;
            if (current.speed > leader.speed && gap <= cfg.minGap + 4.0) {
              current.speed = leader.speed;
            }
          }
        } else {
          // Comfortable headway: relax gently toward desired speed without exceeding headway next frame
          const blend = 1 - Math.exp(-cfg.smoothBrakeRate * 0.4 * safeDt);
          current.speed += (current.desiredSpeed - current.speed) * blend;
        }
      }
    }

    // Integrate positions along road (oncoming direction = +1 moves toward player => decreases s)
    for (const v of this.vehicles) {
      const relativeApproachSpeed = playerSpeed + v.direction * v.speed;
      v.s -= relativeApproachSpeed * safeDt;
    }

    // A5: Hard per-frame safety net — sort per lane, detect/resolve any overlap, track min gap
    for (const lane of LANES) {
      const laneVehicles = this.vehicles
        .filter((v) => v.lane === lane)
        .sort((a, b) => a.s - b.s);

      for (let i = 0; i < laneVehicles.length - 1; i++) {
        const leader = laneVehicles[i];
        const follower = laneVehicles[i + 1];
        const minCenterDist = (leader.length + follower.length) * 0.5 + cfg.minGap;
        const actualCenterDist = follower.s - leader.s;
        const gap = actualCenterDist - (leader.length + follower.length) * 0.5;

        if (actualCenterDist < minCenterDist - 0.001) {
          follower.s = leader.s + minCenterDist;
          follower.speed = Math.min(follower.speed, leader.speed);
          this.counters.OVERLAP_RESOLVED += 1;
          const resolvedGap = cfg.minGap;
          if (resolvedGap < this.minObservedGap) {
            this.minObservedGap = resolvedGap;
          }
        } else if (gap < this.minObservedGap) {
          this.minObservedGap = gap;
        }
      }
    }

    // A7: Despawn strictly behind the player (>= 30 world units behind, outside frustum)
    const despawnThresholdS = -cfg.despawnBehindPlayerM;
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.s + v.length * 0.5 < despawnThresholdS) {
        this.vehicles.splice(i, 1);
        callbacks?.onDespawn?.(v);
      }
    }
  }

  /**
   * B5: Clears all moving vehicles within `aheadRangeM` (default 40 units) on revive.
   */
  public clearAheadOnRevive(
    aheadRangeM: number = FAIRNESS_CONFIG.grace.reviveClearVehiclesAheadM,
    onDespawn?: (vehicle: ManagedVehicle<TVisual>) => void
  ): number {
    let cleared = 0;
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.s + v.length * 0.5 >= -10 && v.s - v.length * 0.5 <= aheadRangeM) {
        this.vehicles.splice(i, 1);
        onDespawn?.(v);
        cleared += 1;
      }
    }
    return cleared;
  }

  /**
   * Clears all moving vehicles inside `[minS, maxS]` (e.g., shield blast).
   */
  public clearRange(
    minS: number,
    maxS: number,
    onDespawn?: (vehicle: ManagedVehicle<TVisual>) => void
  ): number {
    let cleared = 0;
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.s + v.length * 0.5 >= minS && v.s - v.length * 0.5 <= maxS) {
        this.vehicles.splice(i, 1);
        onDespawn?.(v);
        cleared += 1;
      }
    }
    return cleared;
  }

  /**
   * A8: Returns real-vehicle warnings ONLY for vehicles currently owned by TrafficManager
   * whose predicted time-to-contact lies in [1.2 s, 3.0 s]. Zero ghost warnings.
   */
  public getRealVehicleWarnings(playerSpeed: number): VehicleWarning[] {
    const cfg = FAIRNESS_CONFIG.traffic;
    const warnings: VehicleWarning[] = [];

    for (const lane of LANES) {
      let bestDist = Number.POSITIVE_INFINITY;
      let hasWarning = false;

      for (const v of this.vehicles) {
        if (v.lane !== lane) continue;
        const frontDist = v.s - v.length * 0.5;
        if (frontDist <= 0.5) continue;
        const relSpeed = Math.max(1, playerSpeed + v.direction * v.speed);
        const ttc = frontDist / relSpeed;
        if (ttc >= cfg.warningMinTimeS && ttc <= cfg.warningMaxTimeS) {
          if (frontDist < bestDist) {
            bestDist = frontDist;
            hasWarning = true;
          }
        }
      }

      if (hasWarning) {
        warnings.push({ lane, distance: bestDist });
      }
    }

    return warnings;
  }

  /**
   * Checks whether any lane currently has an overlap (for self-test assertions).
   */
  public countActiveOverlaps(): number {
    let overlaps = 0;
    const minGap = FAIRNESS_CONFIG.traffic.minGap;
    for (const lane of LANES) {
      const laneVehicles = this.vehicles
        .filter((v) => v.lane === lane)
        .sort((a, b) => a.s - b.s);
      for (let i = 0; i < laneVehicles.length - 1; i++) {
        const leader = laneVehicles[i];
        const follower = laneVehicles[i + 1];
        const gap =
          follower.s - follower.length * 0.5 - (leader.s + leader.length * 0.5);
        if (gap < minGap - 0.01) {
          overlaps += 1;
        }
      }
    }
    return overlaps;
  }
}
