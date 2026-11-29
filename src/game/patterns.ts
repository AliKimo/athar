import type { LaneIndex, ObstacleKind } from './types';

export type PatternDifficulty = 'opening' | 'easy' | 'medium' | 'hard';

export interface PatternObstacle {
  lane: LaneIndex;
  kind: ObstacleKind;
  zOffset: number; // Negative = further down the track from pattern origin
}

export interface ObstaclePattern {
  id: string;
  difficulty: PatternDifficulty;
  length: number;
  obstacles: PatternObstacle[];
}

/**
 * 8 Gentle Opening Warmup Formations (used ONLY during the first 250m of a run):
 * - Welcoming, readable, low-pressure introduction to lane switching, jumping, sliding & bus ramps
 * - Max 1–2 lanes occupied per beat (ALWAYS at least 1 completely open lane!)
 * - ZERO oncoming moving vehicles during opening 0–250m
 * - Generous internal beat separation (>= 14m) with zero rapid jump->slide traps
 */
export const OPENING_OBSTACLE_PATTERNS: ObstaclePattern[] = [
  {
    id: 'open_single_car_weave',
    difficulty: 'opening',
    length: 23,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 1, kind: 'low_barrier', zOffset: -19 },
    ],
  },
  {
    id: 'open_center_jump_intro',
    difficulty: 'opening',
    length: 23,
    obstacles: [
      { lane: 0, kind: 'low_barrier', zOffset: -4 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -19 },
    ],
  },
  {
    id: 'open_overhead_slide_intro',
    difficulty: 'opening',
    length: 23,
    obstacles: [
      { lane: 0, kind: 'overhead_barrier', zOffset: -4 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -19 },
    ],
  },
  {
    id: 'open_two_lane_s_curve',
    difficulty: 'opening',
    length: 24,
    obstacles: [
      { lane: 1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -19 },
    ],
  },
  {
    id: 'open_crates_and_barrier',
    difficulty: 'opening',
    length: 23,
    obstacles: [
      { lane: -1, kind: 'wooden_crates', zOffset: -4 },
      { lane: 1, kind: 'construction_barrier', zOffset: -19 },
    ],
  },
  {
    id: 'open_gentle_bus_ramp',
    difficulty: 'opening',
    length: 26,
    obstacles: [
      { lane: 0, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -7 },
    ],
  },
  {
    id: 'open_tunnel_breeze',
    difficulty: 'opening',
    length: 24,
    obstacles: [
      { lane: 1, kind: 'low_tunnel', zOffset: -5 },
      { lane: -1, kind: 'parked_vehicle', zOffset: -19 },
    ],
  },
  {
    id: 'open_duo_with_clear_flank',
    difficulty: 'opening',
    length: 25,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 0, kind: 'low_barrier', zOffset: -4 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -20 },
    ],
  },
];

/**
 * 24 Handcrafted, Balanced & 100% Fair Main Obstacle Patterns (from 250m onward):
 * - Constant balanced Subway-Surfers density & variety across the entire run after 250m
 *   (difficulty escalation comes EXCLUSIVELY from progressive speed — NEVER from crueler patterns!)
 * - Every Z-beat guarantees >= 1 completely open lane OR clean non-conflicting jump/slide/ramp route
 * - Minimum >= 13m separation between internal beats (zero impossible rapid jump->slide traps)
 * - Every oncoming moving-vehicle formation strictly preserves >= 1 solid-blocker-free escape lane
 *   so fast oncoming traffic can NEVER converge into an unavoidable 3-lane wall!
 */
export const OBSTACLE_PATTERNS: ObstaclePattern[] = [
  // =========================================================================
  // EASY FLOW FORMATIONS (Crisp readable weaves, jumps, slides & bus ramps)
  // =========================================================================
  {
    id: 'ss_triple_cars_jump',
    difficulty: 'easy',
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
    length: 26,
    obstacles: [
      { lane: -1, kind: 'parked_vehicle', zOffset: -3 },
      { lane: 0, kind: 'wooden_crates', zOffset: -3 },
      { lane: 1, kind: 'parked_vehicle', zOffset: -18 },
      { lane: -1, kind: 'low_barrier', zOffset: -18 },
    ],
  },
  {
    id: 'ss_jump_slide_traffic',
    difficulty: 'easy',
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
  // MEDIUM FLOW FORMATIONS (Lively traffic + guaranteed moving-vehicle escape lanes)
  // =========================================================================
  {
    id: 'ss_oncoming_center_sprint',
    difficulty: 'medium',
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
    length: 26,
    obstacles: [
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
  // HIGH-ENERGY BALANCED FORMATIONS (Skillful choices, clear alternate paths, 100% fair)
  // =========================================================================
  {
    id: 'ss_city_highway_pack',
    difficulty: 'hard',
    length: 28,
    obstacles: [
      // Center ramp + lane -1 overhead gives clean rooftop OR left weave away from lane 1 moving car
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
    length: 28,
    obstacles: [
      // Center lane 0 stays 100% free of solid blockers between staggered side oncoming cars
      { lane: -1, kind: 'moving_vehicle', zOffset: -7 },
      { lane: 1, kind: 'moving_vehicle', zOffset: -18 },
      { lane: 0, kind: 'low_barrier', zOffset: -5 },
      { lane: 0, kind: 'overhead_barrier', zOffset: -20 },
    ],
  },
  {
    id: 'ss_skyline_bus_parkour',
    difficulty: 'hard',
    length: 30,
    obstacles: [
      // Center bus ramp chains cleanly onto second bus; lane 1 remains solid-blocker free!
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
    length: 28,
    obstacles: [
      // Lane 0 stays 100% free of solid blockers while express bus rolls down lane 1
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
    length: 28,
    obstacles: [
      // Twin bus ramps on flanks; center oncoming vehicle has both ramps cleanly climbable
      { lane: -1, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: 1, kind: 'bus_with_ramp', zOffset: -8 },
      { lane: 0, kind: 'moving_vehicle', zOffset: -11 },
      { lane: 0, kind: 'low_barrier', zOffset: -23 },
    ],
  },
  {
    id: 'ss_rush_hour_gauntlet',
    difficulty: 'hard',
    length: 28,
    obstacles: [
      // Lane 1 stays 100% free of solid blockers while moving truck approaches in lane -1
      { lane: -1, kind: 'parked_vehicle', zOffset: -4 },
      { lane: 0, kind: 'construction_barrier', zOffset: -4 },
      { lane: -1, kind: 'moving_truck', zOffset: -18 },
      { lane: 0, kind: 'parked_vehicle', zOffset: -19 },
      { lane: 1, kind: 'low_barrier', zOffset: -19 },
    ],
  },
];
