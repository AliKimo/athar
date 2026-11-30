import type { LaneIndex, ObstacleKind } from './types';

export type PatternDifficulty = 'opening' | 'easy' | 'medium' | 'hard';

/**
 * Primary action required to cleanly solve a chunk.
 * Used by the pattern selector to guarantee NEVER >2 consecutive chunks
 * solved by the same primary action (alternating jump, dodge/lane-change, slide, ramp, breather).
 */
export type PatternPrimaryAction = 'jump' | 'dodge' | 'slide' | 'ramp' | 'breather';

export interface PatternObstacle {
  lane: LaneIndex;
  kind: ObstacleKind;
  zOffset: number; // Negative = further down the track from pattern origin
}

export interface ObstaclePattern {
  id: string;
  difficulty: PatternDifficulty;
  primaryAction: PatternPrimaryAction;
  length: number;
  obstacles: PatternObstacle[];
}

/**
 * 10 Gentle Opening Warmup Chunks (used ONLY during the first 250m of a run):
 * - Covers single low barrier (jump), full-lane vehicle (dodge), overhead slide (slide),
 *   bus ramp + coin arc (ramp), 2-blocked + 1-open (dodge), and rhythmic breathers (breather).
 * - Max 1–2 lanes occupied per beat (ALWAYS >= 1 completely open lane).
 * - ZERO oncoming moving vehicles during opening 0–250m.
 */
export const OPENING_OBSTACLE_PATTERNS: ObstaclePattern[] = [
  {
    id: 'open_single_low_barrier',
    difficulty: 'opening',
    primaryAction: 'jump',
    length: 20,
    obstacles: [
      { lane: 0, kind: 'low_barrier', zOffset: -5 },
    ],
  },
  {
    id: 'open_single_car_weave',
    difficulty: 'opening',
    primaryAction: 'dodge',
    length: 23,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -19 },
    ],
  },
  {
    id: 'open_overhead_slide_intro',
    difficulty: 'opening',
    primaryAction: 'slide',
    length: 22,
    obstacles: [
      { lane: 0, kind: 'overhead_barrier', zOffset: -5 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -18 },
    ],
  },
  {
    id: 'open_breather_coin_run',
    difficulty: 'opening',
    primaryAction: 'breather',
    length: 19,
    obstacles: [
      { lane: -1, kind: 'wooden_crates', zOffset: -6 },
    ],
  },
  {
    id: 'open_two_blocked_one_open',
    difficulty: 'opening',
    primaryAction: 'dodge',
    length: 23,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -5 },
      { lane: 0, kind: 'parked_vehicle', zOffset: -5 },
    ],
  },
  {
    id: 'open_center_jump_intro',
    difficulty: 'opening',
    primaryAction: 'jump',
    length: 22,
    obstacles: [
      { lane: 0, kind: 'wooden_crates', zOffset: -4 },
      { lane: 1, kind: 'low_barrier', zOffset: -18 },
    ],
  },
  {
    id: 'open_gentle_bus_ramp',
    difficulty: 'opening',
    primaryAction: 'ramp',
    length: 26,
    obstacles: [
      { lane: 0, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -7 },
    ],
  },
  {
    id: 'open_tunnel_breeze',
    difficulty: 'opening',
    primaryAction: 'slide',
    length: 23,
    obstacles: [
      { lane: 1, kind: 'low_tunnel', zOffset: -5 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -19 },
    ],
  },
  {
    id: 'open_duo_with_clear_flank',
    difficulty: 'opening',
    primaryAction: 'dodge',
    length: 24,
    obstacles: [
      { lane: 0, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 1, kind: 'low_barrier', zOffset: -4 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -19 },
    ],
  },
  {
    id: 'open_crates_and_barrier',
    difficulty: 'opening',
    primaryAction: 'jump',
    length: 23,
    obstacles: [
      { lane: -1, kind: 'wooden_crates', zOffset: -4 },
      { lane: 1, kind: 'construction_barrier', zOffset: -19 },
    ],
  },
];

/**
 * 26 Structured, Balanced & 100% Fair Main Pattern Chunks (from 250m onward):
 * - Explicitly covers: single low barrier, 2 blocked + 1 open, ramp + coin arc,
 *   pit between vehicles, full-lane vehicle forcing lane change, overhead slide, and breather chunks.
 * - Tagged with `primaryAction` so the generator NEVER emits >2 consecutive chunks
 *   solved by the same action.
 * - Every Z-beat guarantees >= 1 passable path; internal beat separation >= 12m;
 *   every moving-vehicle chunk preserves >= 1 solid-blocker-free escape lane.
 */
export const OBSTACLE_PATTERNS: ObstaclePattern[] = [
  // =========================================================================
  // EASY FLOW & BREATHER CHUNKS
  // =========================================================================
  {
    id: 'ss_breather_boulevard',
    difficulty: 'easy',
    primaryAction: 'breather',
    length: 20,
    obstacles: [
      { lane: 1, kind: 'parked_vehicle', zOffset: -6 },
    ],
  },
  {
    id: 'ss_single_hurdle_arcade',
    difficulty: 'easy',
    primaryAction: 'jump',
    length: 22,
    obstacles: [
      { lane: 0, kind: 'low_barrier', zOffset: -5 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -18 },
    ],
  },
  {
    id: 'ss_two_blocked_right_open',
    difficulty: 'easy',
    primaryAction: 'dodge',
    length: 24,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -5 },
      { lane: 0, kind: 'parked_bus', zOffset: -6 },
      { lane: 1, kind: 'low_barrier', zOffset: -20 },
    ],
  },
  {
    id: 'ss_triple_cars_jump',
    difficulty: 'easy',
    primaryAction: 'jump',
    length: 25,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 0, kind: 'low_barrier', zOffset: -4 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -19 },
      { lane: 1, kind: 'construction_barrier', zOffset: -19 },
    ],
  },
  {
    id: 'ss_bus_ramp_flank',
    difficulty: 'easy',
    primaryAction: 'ramp',
    length: 27,
    obstacles: [
      { lane: 0, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -6 },
      { lane: 1, kind: 'low_barrier', zOffset: -5 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -21 },
    ],
  },
  {
    id: 'ss_staggered_sedans',
    difficulty: 'easy',
    primaryAction: 'dodge',
    length: 26,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -3 },
      { lane: 0, kind: 'wooden_crates', zOffset: -3 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -18 },
      { lane: -1, kind: 'low_barrier', zOffset: -18 },
    ],
  },
  {
    id: 'ss_overhead_gate_slide',
    difficulty: 'easy',
    primaryAction: 'slide',
    length: 24,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -5 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -5 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -5 },
    ],
  },
  {
    id: 'ss_jump_slide_traffic',
    difficulty: 'easy',
    primaryAction: 'slide',
    length: 25,
    obstacles: [
      { lane: -1, kind: 'low_barrier', zOffset: -4 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: -1, kind: 'parked_truck', zOffset: -19 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -19 },
    ],
  },
  {
    id: 'ss_twin_trucks_center_weave',
    difficulty: 'easy',
    primaryAction: 'jump',
    length: 26,
    obstacles: [
      { lane: -1, kind: 'parked_truck', zOffset: -5 },
      { lane: 1, kind: 'parked_truck', zOffset: -5 },
      { lane: 0, kind: 'low_barrier', zOffset: -5 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -20 },
    ],
  },
  {
    id: 'ss_crate_slalom_cars',
    difficulty: 'easy',
    primaryAction: 'dodge',
    length: 26,
    obstacles: [
      { lane: 1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: -1, kind: 'wooden_crates', zOffset: -4 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -19 },
      { lane: 0, kind: 'construction_barrier', zOffset: -19 },
    ],
  },
  {
    id: 'ss_left_ramp_convoy',
    difficulty: 'easy',
    primaryAction: 'ramp',
    length: 27,
    obstacles: [
      { lane: -1, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: 0, kind: 'parked_bus', zOffset: -8 },
      { lane: 1, kind: 'low_barrier', zOffset: -5 },
      { lane: 1, kind: 'overhead_barrier', zOffset: -21 },
    ],
  },
  {
    id: 'ss_tunnel_and_cars',
    difficulty: 'easy',
    primaryAction: 'slide',
    length: 26,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 0, kind: 'low_tunnel', zOffset: -5 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 0, kind: 'parked_vehicle', zOffset: -20 },
      { lane: -1, kind: 'construction_barrier', zOffset: -20 },
    ],
  },

  // =========================================================================
  // MEDIUM FLOW CHUNKS (Lively traffic + pit between vehicles + guaranteed escape)
  // =========================================================================
  {
    id: 'ss_oncoming_center_sprint',
    difficulty: 'medium',
    primaryAction: 'dodge',
    length: 27,
    obstacles: [
      // Lane -1 stays 100% free of solid blockers for guaranteed escape from center oncoming car
      { lane: 0, kind: 'moving_vehicle', zOffset: -9 },
      { lane: -1, kind: 'low_barrier', zOffset: -4 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -5 },
      { lane: 1, kind: 'overhead_barrier', zOffset: -20 },
    ],
  },
  {
    id: 'ss_double_bus_corridor',
    difficulty: 'medium',
    primaryAction: 'slide',
    length: 27,
    obstacles: [
      { lane: -1, kind: 'parked_bus', zOffset: -7 },
      { lane: 1, kind: 'parked_bus', zOffset: -7 },
      { lane: 0, kind: 'construction_barrier', zOffset: -5 },
      { lane: 0, kind: 'low_tunnel', zOffset: -20 },
    ],
  },
  {
    id: 'ss_ramp_to_rooftop_chain',
    difficulty: 'medium',
    primaryAction: 'ramp',
    length: 29,
    obstacles: [
      { lane: 1, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: 0, kind: 'parked_truck', zOffset: -7 },
      { lane: -1, kind: 'overhead_barrier', zOffset: -5 },
      { lane: 1, kind: 'parked_bus', zOffset: -22 },
      { lane: 0, kind: 'low_barrier', zOffset: -21 },
    ],
  },
  {
    id: 'ss_express_bus_side_jump',
    difficulty: 'medium',
    primaryAction: 'dodge',
    length: 27,
    obstacles: [
      // Lane 0 stays 100% free of solid blockers while express bus rolls down lane -1
      { lane: -1, kind: 'moving_bus', zOffset: -10 },
      { lane: 0, kind: 'low_barrier', zOffset: -5 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -6 },
      { lane: 1, kind: 'low_barrier', zOffset: -20 },
    ],
  },
  {
    id: 'ss_zigzag_heavy_traffic',
    difficulty: 'medium',
    primaryAction: 'dodge',
    length: 26,
    obstacles: [
      { lane: -1, kind: 'parked_truck', zOffset: -5 },
      { lane: 0, kind: 'parked_vehicle', zOffset: -5 },
      { lane: 1, kind: 'wooden_crates', zOffset: -4 },
      { lane: 1, kind: 'parked_truck', zOffset: -19 },
      { lane: -1, kind: 'overhead_barrier', zOffset: -19 },
    ],
  },
  {
    id: 'ss_gap_and_convoy',
    difficulty: 'medium',
    primaryAction: 'jump',
    length: 26,
    obstacles: [
      // Pit between two flanking vehicles — clean jump over center gap
      { lane: -1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 0, kind: 'road_gap', zOffset: -5 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: -1, kind: 'low_barrier', zOffset: -19 },
      { lane: 0, kind: 'parked_bus', zOffset: -20 },
    ],
  },
  {
    id: 'ss_moving_truck_flank',
    difficulty: 'medium',
    primaryAction: 'slide',
    length: 27,
    obstacles: [
      // Lane 0 stays 100% free of solid blockers while moving truck approaches in lane 1
      { lane: 1, kind: 'moving_truck', zOffset: -10 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -5 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -5 },
      { lane: -1, kind: 'construction_barrier', zOffset: -20 },
    ],
  },
  {
    id: 'ss_triple_hurdle_rush',
    difficulty: 'medium',
    primaryAction: 'jump',
    length: 26,
    obstacles: [
      { lane: -1, kind: 'construction_barrier', zOffset: -4 },
      { lane: 0, kind: 'low_barrier', zOffset: -4 },
      { lane: 1, kind: 'wooden_crates', zOffset: -4 },
      { lane: -1, kind: 'parked_bus', zOffset: -19 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -19 },
    ],
  },

  // =========================================================================
  // HIGH-ENERGY BALANCED CHUNKS (Skillful choices, alternate paths, 100% fair)
  // =========================================================================
  {
    id: 'ss_city_highway_pack',
    difficulty: 'hard',
    primaryAction: 'ramp',
    length: 28,
    obstacles: [
      { lane: 0, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: 1, kind: 'moving_vehicle', zOffset: -10 },
      { lane: -1, kind: 'overhead_barrier', zOffset: -5 },
      { lane: -1, kind: 'low_barrier', zOffset: -21 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -22 },
    ],
  },
  {
    id: 'ss_twin_oncoming_weave',
    difficulty: 'hard',
    primaryAction: 'dodge',
    length: 28,
    obstacles: [
      { lane: -1, kind: 'moving_vehicle', zOffset: -7 },
      { lane: 1, kind: 'moving_vehicle', zOffset: -18 },
      { lane: 0, kind: 'low_barrier', zOffset: -5 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -20 },
    ],
  },
  {
    id: 'ss_skyline_bus_parkour',
    difficulty: 'hard',
    primaryAction: 'ramp',
    length: 30,
    obstacles: [
      { lane: 0, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: -1, kind: 'parked_bus', zOffset: -8 },
      { lane: 1, kind: 'low_barrier', zOffset: -5 },
      { lane: 0, kind: 'parked_bus', zOffset: -22 },
      { lane: 1, kind: 'overhead_barrier', zOffset: -22 },
    ],
  },
  {
    id: 'ss_rapid_lane_split',
    difficulty: 'hard',
    primaryAction: 'jump',
    length: 26,
    obstacles: [
      { lane: -1, kind: 'parked_truck', zOffset: -5 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -5 },
      { lane: 0, kind: 'wooden_crates', zOffset: -4 },
      { lane: 0, kind: 'parked_truck', zOffset: -19 },
      { lane: -1, kind: 'overhead_barrier', zOffset: -19 },
      { lane: 1, kind: 'construction_barrier', zOffset: -19 },
    ],
  },
  {
    id: 'ss_express_convoy_jump',
    difficulty: 'hard',
    primaryAction: 'jump',
    length: 28,
    obstacles: [
      { lane: 1, kind: 'moving_bus', zOffset: -10 },
      { lane: -1, kind: 'parked_bus', zOffset: -7 },
      { lane: 0, kind: 'low_barrier', zOffset: -5 },
      { lane: 0, kind: 'road_gap', zOffset: -20 },
      { lane: -1, kind: 'low_barrier', zOffset: -21 },
    ],
  },
  {
    id: 'ss_underpass_car_wall',
    difficulty: 'hard',
    primaryAction: 'slide',
    length: 27,
    obstacles: [
      { lane: -1, kind: 'low_tunnel', zOffset: -5 },
      { lane: 0, kind: 'parked_bus', zOffset: -6 },
      { lane: 1, kind: 'low_barrier', zOffset: -4 },
      { lane: 1, kind: 'parked_truck', zOffset: -19 },
      { lane: -1, kind: 'construction_barrier', zOffset: -20 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -20 },
    ],
  },
  {
    id: 'ss_double_ramp_arena',
    difficulty: 'hard',
    primaryAction: 'ramp',
    length: 28,
    obstacles: [
      { lane: -1, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: 1, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: 0, kind: 'moving_vehicle', zOffset: -11 },
      { lane: 0, kind: 'low_barrier', zOffset: -23 },
    ],
  },
  {
    id: 'ss_rush_hour_gauntlet',
    difficulty: 'hard',
    primaryAction: 'dodge',
    length: 28,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 0, kind: 'construction_barrier', zOffset: -4 },
      { lane: -1, kind: 'moving_truck', zOffset: -18 },
      { lane: 0, kind: 'parked_vehicle', zOffset: -19 },
      { lane: 1, kind: 'low_barrier', zOffset: -19 },
    ],
  },
];
