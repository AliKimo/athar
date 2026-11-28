import type { LaneIndex, ObstacleKind } from './types';

export type PatternDifficulty = 'easy' | 'medium' | 'hard';

export interface PatternObstacle {
  lane: LaneIndex;
  kind: ObstacleKind;
  zOffset: number; // Negative = further down the road
}

export interface ObstaclePattern {
  id: string;
  difficulty: PatternDifficulty;
  length: number; // Total longitudinal Z span occupied by this pattern
  obstacles: PatternObstacle[];
  powerUpCandidate?: { lane: LaneIndex; y: number; zOffset: number };
}

/**
 * 16 handcrafted, 100% fair and solvable composite obstacle patterns
 * spanning Easy (5), Medium (6), and Hard (5).
 * Every formation leaves at least one safe navigable lane (dodge, jump, slide, or ramp)
 * and never blocks all three lanes with fatal barriers.
 * Zero Gems — moral value gates are the sole core reward!
 */
export const OBSTACLE_PATTERNS: ObstaclePattern[] = [
  // ================= EASY (5) — Gentle introductions, generous spacing =================
  {
    id: 'easy_jump_center',
    difficulty: 'easy',
    length: 26,
    obstacles: [{ lane: 0, kind: 'low_barrier', zOffset: -9 }],
    powerUpCandidate: { lane: 1, y: 0, zOffset: -18 },
  },
  {
    id: 'easy_slide_side',
    difficulty: 'easy',
    length: 28,
    obstacles: [
      { lane: 0, kind: 'overhead_barrier', zOffset: -10 },
      { lane: -1, kind: 'wooden_crates', zOffset: -18 },
    ],
    powerUpCandidate: { lane: 1, y: 0, zOffset: -15 },
  },
  {
    id: 'easy_parked_car_right',
    difficulty: 'easy',
    length: 28,
    obstacles: [
      { lane: 1, kind: 'parked_vehicle', zOffset: -11 },
      { lane: -1, kind: 'low_barrier', zOffset: -20 },
    ],
  },
  {
    id: 'easy_bus_ramp_intro',
    difficulty: 'easy',
    length: 34,
    obstacles: [
      { lane: 0, kind: 'bus_with_ramp', zOffset: -14 },
      { lane: -1, kind: 'stone_block', zOffset: -15 },
    ],
    powerUpCandidate: { lane: 0, y: 2.75, zOffset: -20 },
  },
  {
    id: 'easy_crates_weave',
    difficulty: 'easy',
    length: 30,
    obstacles: [
      { lane: -1, kind: 'wooden_crates', zOffset: -9 },
      { lane: 1, kind: 'construction_barrier', zOffset: -20 },
    ],
    powerUpCandidate: { lane: 0, y: 0, zOffset: -15 },
  },

  // ================= MEDIUM (6) — Clear jump/slide/weave combinations =================
  {
    id: 'med_jump_then_slide',
    difficulty: 'medium',
    length: 36,
    obstacles: [
      { lane: 0, kind: 'low_barrier', zOffset: -9 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -22 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -16 },
    ],
    powerUpCandidate: { lane: 1, y: 0, zOffset: -25 },
  },
  {
    id: 'med_parked_bus_flank',
    difficulty: 'medium',
    length: 36,
    obstacles: [
      { lane: -1, kind: 'parked_bus', zOffset: -13 },
      { lane: 1, kind: 'overhead_barrier', zOffset: -14 },
      { lane: 0, kind: 'low_barrier', zOffset: -26 },
    ],
  },
  {
    id: 'med_oncoming_bus_left',
    difficulty: 'medium',
    length: 38,
    obstacles: [
      { lane: -1, kind: 'moving_bus', zOffset: -28 },
      { lane: 1, kind: 'wooden_crates', zOffset: -14 },
    ],
    powerUpCandidate: { lane: 0, y: 0, zOffset: -16 },
  },
  {
    id: 'med_rooftop_chain',
    difficulty: 'medium',
    length: 44,
    obstacles: [
      { lane: 1, kind: 'bus_with_ramp', zOffset: -13 },
      { lane: 1, kind: 'parked_bus', zOffset: -30 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -22 },
    ],
    powerUpCandidate: { lane: 1, y: 2.75, zOffset: -31 },
  },
  {
    id: 'med_tunnel_and_crates',
    difficulty: 'medium',
    length: 36,
    obstacles: [
      { lane: 0, kind: 'low_tunnel', zOffset: -13 },
      { lane: -1, kind: 'parked_truck', zOffset: -16 },
      { lane: 1, kind: 'low_barrier', zOffset: -24 },
    ],
  },
  {
    id: 'med_oncoming_truck_center',
    difficulty: 'medium',
    length: 38,
    obstacles: [
      { lane: 0, kind: 'moving_truck', zOffset: -30 },
      { lane: -1, kind: 'low_barrier', zOffset: -12 },
      { lane: 1, kind: 'overhead_barrier', zOffset: -22 },
    ],
    powerUpCandidate: { lane: -1, y: 0, zOffset: -24 },
  },
  {
    id: 'med_weave_ramp_exit',
    difficulty: 'medium',
    length: 40,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -11 },
      { lane: 1, kind: 'bus_with_ramp', zOffset: -15 },
      { lane: 0, kind: 'low_barrier', zOffset: -27 },
    ],
    powerUpCandidate: { lane: 1, y: 2.75, zOffset: -21 },
  },

  // ================= HARD (7) — High-tempo rhythmic fair challenges =================
  {
    id: 'hard_jump_slide_cut',
    difficulty: 'hard',
    length: 42,
    obstacles: [
      { lane: 0, kind: 'construction_barrier', zOffset: -9 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -21 },
      { lane: 0, kind: 'parked_bus', zOffset: -33 },
      { lane: -1, kind: 'parked_truck', zOffset: -16 },
      { lane: 1, kind: 'low_barrier', zOffset: -27 },
    ],
    powerUpCandidate: { lane: 1, y: 0, zOffset: -34 },
  },
  {
    id: 'hard_twin_rooftop_leap',
    difficulty: 'hard',
    length: 48,
    obstacles: [
      { lane: -1, kind: 'bus_with_ramp', zOffset: -13 },
      { lane: 0, kind: 'parked_bus', zOffset: -31 },
      { lane: 1, kind: 'moving_vehicle', zOffset: -28 },
    ],
    powerUpCandidate: { lane: 0, y: 2.75, zOffset: -31 },
  },
  {
    id: 'hard_convoy_slalom',
    difficulty: 'hard',
    length: 44,
    obstacles: [
      { lane: -1, kind: 'parked_bus', zOffset: -13 },
      { lane: 1, kind: 'moving_bus', zOffset: -34 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -22 },
      { lane: -1, kind: 'low_barrier', zOffset: -32 },
    ],
  },
  {
    id: 'hard_double_oncoming_gap',
    difficulty: 'hard',
    length: 44,
    obstacles: [
      { lane: -1, kind: 'moving_truck', zOffset: -32 },
      { lane: 0, kind: 'road_gap', zOffset: -15 },
      { lane: 1, kind: 'overhead_barrier', zOffset: -26 },
    ],
    powerUpCandidate: { lane: 0, y: 1.8, zOffset: -15 },
  },
  {
    id: 'hard_ramp_over_blockade',
    difficulty: 'hard',
    length: 46,
    obstacles: [
      { lane: 0, kind: 'bus_with_ramp', zOffset: -13 },
      { lane: -1, kind: 'parked_truck', zOffset: -24 },
      { lane: 1, kind: 'parked_truck', zOffset: -24 },
      { lane: 0, kind: 'parked_bus', zOffset: -31 },
    ],
    powerUpCandidate: { lane: 0, y: 2.75, zOffset: -32 },
  },
  {
    id: 'hard_staggered_barriers',
    difficulty: 'hard',
    length: 44,
    obstacles: [
      { lane: -1, kind: 'low_barrier', zOffset: -10 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -12 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -21 },
      { lane: -1, kind: 'parked_bus', zOffset: -32 },
      { lane: 1, kind: 'construction_barrier', zOffset: -32 },
    ],
  },
  {
    id: 'hard_high_speed_slalom',
    difficulty: 'hard',
    length: 46,
    obstacles: [
      { lane: -1, kind: 'parked_bus', zOffset: -14 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -22 },
      { lane: 1, kind: 'moving_vehicle', zOffset: -34 },
      { lane: -1, kind: 'wooden_crates', zOffset: -35 },
    ],
  },
];
