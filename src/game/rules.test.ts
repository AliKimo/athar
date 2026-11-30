import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceSynchronizedFlip,
  applyAirborneFastDrop,
  applyChaserPositiveRecovery,
  applyMoralChoice,
  areConsecutiveRowsFair,
  canSpawnPowerUpNow,
  canSpawnSuperpowerAtDistance,
  checkObstacleCollision,
  clampLane,
  classifyObstacleCollision,
  computeAnimeSpeedLinesIntensity,
  computeChaserCloseness,
  computeChaserSurface,
  computeCoinLineCount,
  computeDifficultyFactor,
  computeGhaflaOutrunState,
  computeGhaflaShadowIntensity,
  computeHoverboardFeetPositions,
  computeInterPatternGap,
  computeMaxCoinGapMeters,
  computeMinReactionDistance,
  computeNextPowerUpSpacing,
  computeOncomingVehicleSpeedMultiplier,
  computePatternTierWeights,
  computePermanentMultiplier,
  computeQuadPointValue,
  computeRemainingAirtime,
  computeRunningSpeed,
  computeSafeLandingZone,
  computeSpeedRatio,
  computeSupportFloorY,
  createInitialAnimWeights,
  decideJumpFlip,
  evaluateAchievements,
  evaluateEnvironmentUnlocks,
  evaluateHoverboardStance,
  evaluateHumanSprintGait,
  evaluateJumpPosePhases,
  evaluateLandingAbsorption,
  evaluateMissions,
  evaluateSideCollisionEscalation,
  evaluateSmoothFlipProgress,
  evaluateSmoothJumpGravity,
  evaluateStumble,
  generateMoralDecisionSet,
  generateProceduralRow,
  getActiveMissions,
  getPowerUpForMoralValue,
  getStageForDistance,
  getZoneForDistance,
  HOVERBOARD_DECK_TOP_Y,
  isDistanceInSafeLandingZone,
  isNearMissPass,
  isNonJumpableVehicle,
  isRowSolvable,
  isSlideOnlyObstacle,
  isWithinShieldClearRange,
  laneToX,
  OPENING_WARMUP_DISTANCE_M,
  overlapsSafeLandingZone,
  pickQuizQuestionForRun,
  pickSuggestedMoralValue,
  predictJumpAirtime,
  selectLaneSweepCoins,
  selectObstaclePattern,
  shiftLane,
  shortestAngleDelta,
  shouldMagnetAttract,
  shouldTriggerJumpFlip,
  shuffleQuizQuestion,
  stepAnimationWeights,
  stepVerticalJumpPhysics,
  trackBestMultiplier,
  tryConsumeJump,
  updateDailyChallenges,
  validatePatternFairness,
  wrapAngleNear,
} from './rules';
import {
  BASE_START_SPEED,
  CHARACTER_PRESETS,
  DAILY_CHALLENGES,
  GAME_TUNING,
  GHAFLA_OUTRUN_DURATION_S,
  getCharacterPreset,
  MAX_SPEED_MULTIPLIER,
  MORAL_QUIZ_QUESTIONS,
  NEGATIVE_MORAL_VALUES,
  OBSTACLE_SPECS,
  PLAYER_PHYSICS,
  POSITIVE_MORAL_VALUES,
  POST_FLIGHT_OBSTACLE_DELAY_S,
  POWERUP_DEFS,
  SECOND_CHANCE_DURATION_S,
  SHADOW_LOSS_SEQUENCE_DURATION_S,
  SHIELD_CLEAR_RANGE,
  SHOP_ITEMS,
  SPAWNABLE_POWERUPS,
} from './config';
import { createDefaultSave, SaveManager } from './SaveManager';
import {
  OBSTACLE_PATTERNS,
  OPENING_OBSTACLE_PATTERNS,
  type PatternPrimaryAction,
} from './patterns';
import type { PlayerStats } from './types';

test('lane system strictly clamps within three lanes (-1, 0, 1)', () => {
  assert.equal(clampLane(-5), -1);
  assert.equal(clampLane(5), 1);
  assert.equal(shiftLane(-1, -1), -1);
  assert.equal(shiftLane(1, 1), 1);
  assert.equal(shiftLane(0, -1), -1);
  assert.equal(shiftLane(0, 1), 1);
  assert.equal(laneToX(0), 0);
  assert.ok(laneToX(-1) < 0 && laneToX(1) > 0);
});

test('collision math allows jumping over low barriers and sliding under overhead barriers', () => {
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 0, z: 0, isSliding: false },
      { kind: 'low_barrier', x: 0, z: 0 }
    ),
    true
  );
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 1.25, z: 0, isSliding: false },
      { kind: 'low_barrier', x: 0, z: 0 }
    ),
    false
  );
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 0, z: 0, isSliding: false },
      { kind: 'overhead_barrier', x: 0, z: 0 }
    ),
    true
  );
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 0, z: 0, isSliding: true },
      { kind: 'overhead_barrier', x: 0, z: 0 }
    ),
    false
  );
  assert.equal(
    checkObstacleCollision(
      { x: laneToX(1), y: 0, z: 0, isSliding: false },
      { kind: 'parked_vehicle', x: laneToX(0), z: 0 }
    ),
    false
  );
});

test('unified Values Balance scoring rewards streaks & multipliers and negative moral values are completely removed', () => {
  assert.equal(NEGATIVE_MORAL_VALUES.length, 0);
  const honesty = POSITIVE_MORAL_VALUES.find((v) => v.id === 'honesty')!;

  let state = {
    valuesScore: 0,
    streak: 0,
    longestStreak: 0,
    bestMultiplier: 1.0,
    positiveCollected: 0,
    negativeCollected: 0,
    baseMultiplier: 1.0,
  };

  // Collect 3 consecutive positive choices -> triggers 3-streak bonus and 1.5x multiplier
  for (let i = 0; i < 3; i++) {
    const res = applyMoralChoice(state, honesty, false, 1.0);
    state = res.next;
    assert.ok(res.delta > 0);
    if (i === 2) {
      assert.equal(res.streakBonus, 10);
      assert.equal(res.effectiveMultiplier, 1.5);
    }
  }
  assert.equal(state.streak, 3);
  assert.equal(state.positiveCollected, 3);
  assert.ok(state.valuesScore > 0);
  const scoreBeforeReset = state.valuesScore;

  // Score multiplier power-up doubles effective multiplier cleanly
  const multRes = applyMoralChoice(state, honesty, true, 1.0);
  assert.equal(multRes.effectiveMultiplier, 3.0);
  assert.ok(multRes.next.valuesScore > scoreBeforeReset);
});

test('progressive moral collectibles spawn ONLY superpower-granting positive shapes (non-superpower values hidden, zero gates)', () => {
  let seed = 7;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (const dist of [60, 260, 600, 1100]) {
    for (let run = 0; run < 20; run++) {
      const items = generateMoralDecisionSet(dist, rng);
      assert.equal(items.length, 1);
      for (const item of items) {
        assert.equal(item.value.isPositive, true);
        assert.ok(Boolean(item.value.powerUp), `Expected superpower value, got ${item.value.id}`);
        assert.equal(item.style, 'orb');
      }
    }
  }
});

test('moral magnet strictly attracts positive choices and never negative choices', () => {
  assert.equal(shouldMagnetAttract(true, true), true);
  assert.equal(shouldMagnetAttract(false, true), false);
  assert.equal(shouldMagnetAttract(true, false), false);
});

test('procedural row generator and all 16 obstacle patterns are solvable without consecutive repeats', () => {
  assert.ok(
    OBSTACLE_PATTERNS.length >= 15,
    `Expected >= 15 obstacle patterns, got ${OBSTACLE_PATTERNS.length}`
  );
  for (const pattern of OBSTACLE_PATTERNS) {
    assert.equal(
      isRowSolvable(pattern.obstacles),
      true,
      `Pattern ${pattern.id} must be solvable`
    );
  }

  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  let lastId: string | null = null;
  for (const dist of [0, 200, 500, 1100, 2200]) {
    for (let i = 0; i < 40; i++) {
      const picked = selectObstaclePattern(dist, lastId, rng);
      assert.notEqual(
        picked.id,
        lastId,
        `Consecutive repeat of pattern ${picked.id}`
      );
      lastId = picked.id;
      const row = generateProceduralRow(dist, rng);
      assert.equal(
        isRowSolvable(row.obstacles),
        true,
        `Generated unsolvable row at dist ${dist}`
      );
    }
  }
});

test('progressive speed scales smoothly and respects slowTrainingSpeed accessibility option', () => {
  assert.equal(getStageForDistance(0).ar, 'بداية الطريق');
  assert.equal(getStageForDistance(400).ar, 'الاختبار');
  assert.equal(getStageForDistance(1000).ar, 'الثبات');
  assert.equal(getStageForDistance(1800).ar, 'العزيمة');

  const s0 = computeRunningSpeed(0, new Set());
  const s500 = computeRunningSpeed(500, new Set());
  const s1500 = computeRunningSpeed(1500, new Set());
  const sMax = computeRunningSpeed(6000, new Set());
  const sSlow = computeRunningSpeed(500, new Set(), false, true);
  const sFlight = computeRunningSpeed(500, new Set(['flight']));
  const sFocus = computeRunningSpeed(500, new Set(['focus_mode']));
  const sStumbled = computeRunningSpeed(500, new Set(), true);

  assert.ok(Math.abs(s0 - BASE_START_SPEED) < 1e-6);
  assert.ok(s500 > s0 && s1500 > s500 && sMax >= s1500);
  assert.ok(sMax <= BASE_START_SPEED * MAX_SPEED_MULTIPLIER + 1e-6);
  assert.ok(sSlow < s500);
  assert.equal(computeSpeedRatio(0), 0);
  assert.ok(computeSpeedRatio(6000) > 0.95 && computeSpeedRatio(6000) <= 1);
  assert.ok(sFlight > s500);
  assert.ok(sFocus < s500);
  assert.ok(sStumbled < s500);
});

test('bus ramp climbs smoothly to rooftop deck and supports single jump from rooftop', () => {
  const busObs = { kind: 'bus_with_ramp' as const, x: 0, z: -7.6 };

  const midRampY = computeSupportFloorY({ x: 0, y: 1.0, z: -2.6 }, [busObs]);
  assert.ok(
    midRampY > 1.1 && midRampY < 1.6,
    `Expected mid-ramp height ~1.34, got ${midRampY}`
  );
  assert.equal(
    checkObstacleCollision({ x: 0, y: midRampY, z: -2.6, isSliding: false }, busObs),
    false
  );

  const roofY = computeSupportFloorY({ x: 0, y: 2.66, z: -7.6 }, [busObs]);
  assert.ok(Math.abs(roofY - 2.66) < 0.01);
  assert.equal(
    checkObstacleCollision({ x: 0, y: 2.66, z: -7.6, isSliding: false }, busObs),
    false
  );

  const rooftopJump = tryConsumeJump({
    playerY: 2.66,
    floorY: 2.66,
    coyoteTimer: 0.1,
    jumpsUsed: 0,
  });
  assert.equal(rooftopJump.jumped, true);
  assert.equal(rooftopJump.jumpsUsed, 1);
});

test('stumble before loss allows 1st side graze and makes 2nd stumble within 5s fatal', () => {
  const first = evaluateStumble(0, 5.0);
  assert.equal(first.fatal, false);
  assert.equal(first.nextStumbleTimer, 5.0);

  const secondWithinWindow = evaluateStumble(3.2, 5.0);
  assert.equal(secondWithinWindow.fatal, true);

  const afterRecovery = evaluateStumble(0, 5.0);
  assert.equal(afterRecovery.fatal, false);
});

test('dynamic environment zones rotate every 500m across 5 respectful themes including school_campus', () => {
  assert.equal(getZoneForDistance(0, 'modern_urban').id, 'modern_urban');
  assert.equal(getZoneForDistance(520, 'modern_urban').id, 'traditional_souq');
  assert.equal(getZoneForDistance(1050, 'modern_urban').id, 'green_park');
  assert.equal(getZoneForDistance(1550, 'modern_urban').id, 'school_campus');
  assert.equal(getZoneForDistance(2050, 'modern_urban').id, 'night_city');
  assert.equal(getZoneForDistance(2550, 'modern_urban').id, 'modern_urban');
});

test('missions, daily challenges, quiz selection, achievements, and environments work deterministically', () => {
  assert.equal(getActiveMissions([]).length, 3);
  assert.equal(computePermanentMultiplier(0), 1.0);
  assert.equal(computePermanentMultiplier(3), 1.6);

  const m = evaluateMissions({}, [], {
    positiveCollected: 12,
    negativeAvoided: 6,
    distance: 1050,
    honestyCollected: 5,
    trustworthinessCollected: 5,
    charityCollected: 3,
    noCollisionDistance: 520,
    longestStreak: 6,
    valuesEarned: 320,
    quizzesCorrect: 2,
  });
  assert.equal(m.newlyCompleted.length, 8);
  assert.equal(m.permanentMultiplier, computePermanentMultiplier(8));
  assert.ok(m.bonusValues > 0);

  // Daily challenges accumulate & reset cleanly on new date
  const dc1 = updateDailyChallenges(
    { dateKey: '2026-11-27', progress: {}, claimedIds: [] },
    '2026-11-27',
    {
      positiveCollected: 8,
      negativeAvoided: 2,
      distance: 400,
      honestyCollected: 2,
      trustworthinessCollected: 3,
      charityCollected: 1,
      noCollisionDistance: 350,
      longestStreak: 4,
      valuesEarned: 110,
      quizzesCorrect: 1,
    }
  );
  assert.equal(dc1.progress[DAILY_CHALLENGES[0].id], 110);
  assert.equal(dc1.progress[DAILY_CHALLENGES[1].id], 3);

  // Quiz question matches value encountered in run
  const quiz = pickQuizQuestionForRun(['trustworthiness'], () => 0);
  assert.equal(quiz.relatedValueId, 'trustworthiness');
  assert.ok(quiz.explanationAr.length > 0 && quiz.explanationEn.length > 0);

  const stats: PlayerStats = {
    bestDistance: 1600,
    bestValuesRun: 400,
    bestMultiplier: 3.5,
    bestStreak: 11,
    totalRuns: 5,
    totalDistance: 2500,
    totalPositiveChoices: 110,
    totalNegativeChoices: 4,
    totalObstaclesAvoided: 80,
    totalHonesty: 22,
    totalTrustworthiness: 55,
    totalKindness: 35,
    totalCharity: 12,
    cleanSpeechRuns: 1,
    totalQuizzesCorrect: 3,
  };
  const ach = evaluateAchievements(stats, []);
  assert.equal(ach.newlyUnlocked.length, 7);

  const envs = evaluateEnvironmentUnlocks(2500, ['modern_urban']);
  assert.ok(envs.allUnlockedIds.includes('traditional_souq'));
  assert.ok(envs.allUnlockedIds.includes('green_park'));
  assert.ok(envs.allUnlockedIds.includes('school_campus'));
  assert.ok(envs.allUnlockedIds.includes('night_city'));

  const suggested = pickSuggestedMoralValue(new Set(), []);
  assert.equal(suggested.isPositive, true);
});

test('single crisp jump allows ground/coyote jump and strictly blocks mid-air double jump', () => {
  // 1st jump from ground succeeds
  const j1 = tryConsumeJump({ playerY: 0, coyoteTimer: 0.11, jumpsUsed: 0 });
  assert.equal(j1.jumped, true);
  assert.equal(j1.isDoubleJump, false);
  assert.equal(j1.jumpsUsed, 1);
  assert.ok(j1.vy > 13);

  // 2nd jump attempt in mid-air MUST be blocked (no mid-air double jump)
  const j2 = tryConsumeJump({ playerY: 1.6, coyoteTimer: 0, jumpsUsed: j1.jumpsUsed });
  assert.equal(j2.jumped, false);
  assert.equal(j2.isDoubleJump, false);
  assert.equal(j2.jumpsUsed, 1);

  // After landing (jumpsUsed reset to 0), jump works again cleanly
  const jAfterLand = tryConsumeJump({ playerY: 0, coyoteTimer: 0.11, jumpsUsed: 0 });
  assert.equal(jAfterLand.jumped, true);
  assert.equal(jAfterLand.isDoubleJump, false);
  assert.equal(jAfterLand.jumpsUsed, 1);
});

test('animation state blending transitions smoothly without single-frame snapping and stays normalized', () => {
  let w = createInitialAnimWeights('run');
  assert.equal(w.run, 1);
  assert.equal(w.slide, 0);

  w = stepAnimationWeights(w, 'slide', 1 / 60, 14);
  assert.ok(
    w.slide > 0.1 && w.slide < 0.4,
    `Expected gradual blend, got slide=${w.slide}`
  );
  assert.ok(
    w.run > 0.6 && w.run < 0.9,
    `Expected residual run weight, got run=${w.run}`
  );

  const sum1 = Object.values(w).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum1 - 1) < 1e-6);

  w = stepAnimationWeights(w, 'jump', 1 / 60, 14);
  assert.ok(w.jump > 0.1 && w.slide > 0.05 && w.run > 0.3);
  const sum2 = Object.values(w).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum2 - 1) < 1e-6);

  for (let i = 0; i < 24; i++) {
    w = stepAnimationWeights(w, 'flight', 1 / 60, 15);
  }
  assert.ok(w.flight > 0.95);
  const sum3 = Object.values(w).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum3 - 1) < 1e-6);
});

test('side collisions while changing lanes are classified as side grazes, not frontal crashes', () => {
  assert.equal(
    classifyObstacleCollision(
      { x: 0, y: 0, z: 0, isSliding: false, lateralVelocity: 0, targetX: 0 },
      { kind: 'parked_vehicle', x: 0, z: -1.6 }
    ),
    'frontal'
  );

  assert.equal(
    classifyObstacleCollision(
      { x: 1.05, y: 0, z: 0, isSliding: false, lateralVelocity: -8.5, targetX: 0 },
      { kind: 'parked_vehicle', x: 0, z: -0.2 }
    ),
    'side'
  );

  assert.equal(
    classifyObstacleCollision(
      { x: -0.95, y: 0, z: 0, isSliding: false, lateralVelocity: 2.0, targetX: 0 },
      { kind: 'low_barrier', x: 0, z: 0.1 }
    ),
    'side'
  );

  assert.equal(
    classifyObstacleCollision(
      { x: 0, y: 1.3, z: 0, isSliding: false, lateralVelocity: 0, targetX: 0 },
      { kind: 'low_barrier', x: 0, z: 0 }
    ),
    'none'
  );
});

test('three playable character presets match Mohammed, Omar, and Ali designs', () => {
  assert.equal(CHARACTER_PRESETS.length, 3);
  assert.deepEqual(
    CHARACTER_PRESETS.map((c) => c.ar),
    ['محمد', 'عمر', 'علي']
  );

  const mohammed = getCharacterPreset('mohammed');
  assert.equal(mohammed.customization.primaryColor, '#d92626');
  assert.equal(mohammed.customization.accessory, 'sunglasses');
  assert.equal(mohammed.customization.outfitStyle, 'short_sleeve_tee');

  const omar = getCharacterPreset('omar');
  assert.equal(omar.customization.primaryColor, '#f2d61b');
  assert.equal(omar.customization.accessory, 'headband');
  assert.equal(omar.customization.hairStyle, 'curly_short');

  const ali = getCharacterPreset('ali');
  assert.equal(ali.customization.primaryColor, '#2083d6');
  assert.equal(ali.customization.accessory, 'low_cap');
  assert.equal(ali.customization.pantsColor, '#c9b28a');
});

test('biomechanical human sprint gait produces spine counter-torsion, heel-kick recovery, and toe-off drive', () => {
  const swingKick = evaluateHumanSprintGait(0, 0.5);
  const peakDrive = evaluateHumanSprintGait(Math.PI / 2, 0.5);
  const toeOff = evaluateHumanSprintGait((3 * Math.PI) / 2, 0.5);
  const fastDrive = evaluateHumanSprintGait(Math.PI / 2, 1.0);

  // Forward sprint lean across pelvis, lumbar, and chest; head counter-pitches level straight ahead
  assert.ok(peakDrive.hipRotX < 0);
  assert.ok(peakDrive.lumbarRotX < 0);
  assert.ok(peakDrive.chestRotX < 0);
  assert.ok(peakDrive.headRotX > 0, 'Head should counter-pitch torso lean to stay level');

  // True spine counter-torsion: upper chest rotates opposite pelvis yaw
  assert.ok(peakDrive.hipRotY > 0.12);
  assert.ok(peakDrive.chestRotY < -0.15);

  // Opposite arm-leg diagonal sync: when left leg drives forward, right arm drives forward
  assert.ok(peakDrive.leftLeg.hipX > 0.9);
  assert.ok(peakDrive.rightArm.shX > 0.8);
  assert.ok(peakDrive.leftArm.shX < -0.8);

  // Elbows stay bent around ~90° (1.35..1.90 rad) for energetic athletic sprint drive
  assert.ok(peakDrive.rightArm.elbX > 1.4 && peakDrive.rightArm.elbX < 1.9);
  assert.ok(peakDrive.leftArm.elbX > 1.25 && peakDrive.leftArm.elbX < 1.85);

  // High heel-kick knee flexion during swing recovery & clean toe-off plantarflexion
  assert.ok(
    swingKick.leftLeg.kneeX < -1.35,
    `Expected deep heel-kick flexion, got ${swingKick.leftLeg.kneeX}`
  );
  assert.ok(
    toeOff.leftLeg.ankleX < -0.35,
    `Expected sharp toe-off plantarflexion, got ${toeOff.leftLeg.ankleX}`
  );
  assert.ok(Math.abs(toeOff.leftLeg.kneeX) < Math.abs(swingKick.leftLeg.kneeX));

  // Faster running deepens forward lean and arm drive
  assert.ok(fastDrive.chestRotX < peakDrive.chestRotX);
  assert.ok(fastDrive.rightArm.shX > peakDrive.rightArm.shX);

  // Forward-kinematics check (Three.js XYZ Euler order):
  // Prove arms stay close to torso without clipping the ribcage across full gait cycle
  const computeHandAndElbow = (
    arm: typeof peakDrive.rightArm,
    sideSign: -1 | 1
  ) => {
    const shX0 = sideSign * 0.222;
    const L1 = 0.272;
    const L2 = 0.285;
    const hEx = L2 * Math.sin(arm.elbZ);
    const hEy = -L2 * Math.cos(arm.elbZ) * Math.cos(arm.elbX);
    const hEz = -L2 * Math.cos(arm.elbZ) * Math.sin(arm.elbX);

    const rotXYZ = (vx: number, vy: number, vz: number) => {
      const cz = Math.cos(arm.shZ);
      const sz = Math.sin(arm.shZ);
      const x1 = vx * cz - vy * sz;
      const y1 = vx * sz + vy * cz;
      const z1 = vz;
      const cy = Math.cos(arm.shY);
      const sy = Math.sin(arm.shY);
      const x2 = x1 * cy + z1 * sy;
      const y2 = y1;
      const z2 = -x1 * sy + z1 * cy;
      const cx = Math.cos(arm.shX);
      const sx = Math.sin(arm.shX);
      return {
        x: shX0 + x2,
        y: arm.shPosY + y2 * cx - z2 * sx,
        z: arm.shPosZ + y2 * sx + z2 * cx,
      };
    };

    return {
      elbow: rotXYZ(0, -L1, 0),
      hand: rotXYZ(hEx, -L1 + hEy, hEz),
    };
  };

  const rightForward = computeHandAndElbow(peakDrive.rightArm, 1);
  const rightBackward = computeHandAndElbow(toeOff.rightArm, 1);
  const leftForward = computeHandAndElbow(toeOff.leftArm, -1);
  const leftBackward = computeHandAndElbow(peakDrive.leftArm, -1);

  assert.ok(
    rightForward.hand.x > 0.04 && rightForward.hand.x < 0.24,
    `Expected right hand close to chest midline on forward drive, got x=${rightForward.hand.x.toFixed(3)}`
  );
  assert.ok(
    rightBackward.hand.x > 0.24 && rightBackward.hand.x < 0.44,
    `Expected right hand sweeping cleanly beside hip on back drive, got x=${rightBackward.hand.x.toFixed(3)}`
  );
  assert.ok(
    rightForward.hand.z < -0.2,
    `Expected right hand cleanly in front of chest, got z=${rightForward.hand.z.toFixed(3)}`
  );
  assert.ok(
    leftForward.hand.x < -0.04 && leftForward.hand.x > -0.24,
    `Expected left hand close to chest midline on forward drive, got x=${leftForward.hand.x.toFixed(3)}`
  );
  assert.ok(
    leftBackward.hand.x < -0.24 && leftBackward.hand.x > -0.44,
    `Expected left hand sweeping cleanly beside hip on back drive, got x=${leftBackward.hand.x.toFixed(3)}`
  );

  // Elbows stay clear of ribcage across full gait cycle
  for (let i = 0; i < 16; i++) {
    const sample = evaluateHumanSprintGait((i / 16) * Math.PI * 2, 0.5);
    const r = computeHandAndElbow(sample.rightArm, 1);
    const l = computeHandAndElbow(sample.leftArm, -1);
    assert.ok(r.elbow.x > 0.19, `Right elbow clipped ribs at step ${i}: x=${r.elbow.x.toFixed(3)}`);
    assert.ok(l.elbow.x < -0.19, `Left elbow clipped ribs at step ${i}: x=${l.elbow.x.toFixed(3)}`);
  }
});

test('all 6 moral values map to their exact superpowers and standalone orbs are disabled', () => {
  assert.equal(SPAWNABLE_POWERUPS.length, 0);
  assert.equal(getPowerUpForMoralValue('humility'), 'high_jump');
  assert.equal(getPowerUpForMoralValue('sincerity'), 'flight');
  assert.equal(getPowerUpForMoralValue('tawakkul'), 'shield');
  assert.equal(getPowerUpForMoralValue('charity'), 'score_multiplier');
  assert.equal(getPowerUpForMoralValue('parents'), 'hoverboard');
  assert.equal(getPowerUpForMoralValue('good_companion'), 'magnet');
  assert.equal(getPowerUpForMoralValue('lying'), null);
});

test('4-sided quad collectible points award 1 balance normally and 2 balance under الصدقة multiplier', () => {
  assert.equal(computeQuadPointValue(false), 1);
  assert.equal(computeQuadPointValue(true), 2);
});

test('التواضع high jump and بر الوالدين hoverboard boost jump velocity cleanly', () => {
  const normal = tryConsumeJump({ playerY: 0, coyoteTimer: 0.1, jumpsUsed: 0 });
  const hover = tryConsumeJump({
    playerY: 0,
    coyoteTimer: 0.1,
    jumpsUsed: 0,
    hoverboardActive: true,
  });
  const high = tryConsumeJump({
    playerY: 0,
    coyoteTimer: 0.1,
    jumpsUsed: 0,
    highJumpActive: true,
  });

  assert.equal(normal.vy, PLAYER_PHYSICS.jumpVelocity);
  assert.equal(hover.vy, PLAYER_PHYSICS.hoverboardJumpVelocity);
  assert.equal(high.vy, PLAYER_PHYSICS.highJumpVelocity);
  assert.ok(hover.vy > normal.vy);
  assert.ok(high.vy > hover.vy);
});

test('players can buy and equip outfits using collected Values Balance from quad points', () => {
  const outfit = SHOP_ITEMS.find((i) => i.id === 'outfit_teal_runner')!;
  assert.ok(outfit, 'Expected affordable outfit_teal_runner in SHOP_ITEMS');
  const initial = {
    ...createDefaultSave(),
    valuesBalance: 60,
  };
  const res = SaveManager.purchaseShopItem(initial, outfit.id);
  assert.equal(res.success, true);
  assert.equal(res.next.valuesBalance, 60 - outfit.priceValues);
  assert.ok(res.next.ownedShopItems.includes(outfit.id));
  assert.equal(res.next.customization.primaryColor, outfit.patch.primaryColor);
  assert.equal(res.next.customization.characterId, initial.customization.characterId);
});

test('High Jump excludes slide-only obstacles from pattern selection and hoverboard_slide blends cleanly', () => {
  assert.equal(isSlideOnlyObstacle('overhead_barrier'), true);
  assert.equal(isSlideOnlyObstacle('low_tunnel'), true);
  assert.equal(isSlideOnlyObstacle('low_barrier'), false);

  let seed = 99;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  let lastId: string | null = null;
  for (const dist of [0, 350, 900, 1900]) {
    for (let i = 0; i < 30; i++) {
      const pattern = selectObstaclePattern(dist, lastId, rng, {
        excludeSlideOnly: true,
      });
      lastId = pattern.id;
      const hasSlideObs = pattern.obstacles.some((o) =>
        isSlideOnlyObstacle(o.kind)
      );
      assert.equal(
        hasSlideObs,
        false,
        `Pattern ${pattern.id} should not contain slide-only obstacles during High Jump`
      );
    }
  }

  // Hoverboard crouch-slide animation state blends smoothly and stays normalized
  let w = createInitialAnimWeights('hoverboard');
  for (let i = 0; i < 18; i++) {
    w = stepAnimationWeights(w, 'hoverboard_slide', 1 / 60, 16);
  }
  assert.ok(w.hoverboard_slide > 0.9);
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 1) < 1e-6);
});

test('Flight Safe Landing Zone enforces exact 0.75-second post-touchdown obstacle delay', () => {
  assert.equal(POST_FLIGHT_OBSTACLE_DELAY_S, 0.75);
  assert.equal(POWERUP_DEFS.flight.duration, GAME_TUNING.powerUps.durations.flight);
  assert.equal(POWERUP_DEFS.flight.duration, 5.0);
  assert.equal(PLAYER_PHYSICS.flightAltitude, 6.5);

  const flightSpeed = 22;
  const zone = computeSafeLandingZone({
    currentDistance: 300,
    flightRemaining: POWERUP_DEFS.flight.duration,
    flightSpeed,
  });
  const groundSpeed = Math.max(BASE_START_SPEED, flightSpeed / 1.26);
  const expectedPostBuffer = Math.round(groundSpeed * POST_FLIGHT_OBSTACLE_DELAY_S * 10) / 10;

  assert.ok(zone.startDistance < zone.touchdownDistance);
  assert.ok(
    Math.abs(zone.endDistance - zone.touchdownDistance - expectedPostBuffer) < 0.05,
    `Expected exact 0.75s post-touchdown buffer (${expectedPostBuffer}m), got ${zone.endDistance - zone.touchdownDistance}m`
  );
  assert.equal(isDistanceInSafeLandingZone(zone.touchdownDistance, zone), true);
  assert.equal(isDistanceInSafeLandingZone(zone.touchdownDistance + expectedPostBuffer * 0.5, zone), true);
  assert.equal(isDistanceInSafeLandingZone(350, zone), false);
  assert.equal(isDistanceInSafeLandingZone(zone.endDistance + 5, zone), false);

  assert.equal(
    overlapsSafeLandingZone(zone.startDistance - 10, zone.startDistance + 5, zone),
    true
  );
  assert.equal(
    overlapsSafeLandingZone(zone.endDistance + 10, zone.endDistance + 40, zone),
    false
  );
  assert.equal(overlapsSafeLandingZone(400, 440, null), false);
});

test('jump flip rules trigger always on super jumps and obstacle clears, ~28% randomly, never on hoverboard, and finish before landing', () => {
  // Never triggers on hoverboard
  const boardRes = decideJumpFlip({
    hasHoverboard: true,
    isHighJump: true,
    clearingObstacle: true,
    predictedAirtime: 1.1,
    previousWasFlip: false,
    rng: () => 0.01,
  });
  assert.equal(boardRes.shouldFlip, false);

  // Always triggers on Jump-Shoes super jump
  const superJumpRes = decideJumpFlip({
    hasHoverboard: false,
    isHighJump: true,
    clearingObstacle: false,
    predictedAirtime: 1.15,
    previousWasFlip: false,
    rng: () => 0.99,
  });
  assert.equal(superJumpRes.shouldFlip, true);
  assert.ok(superJumpRes.duration > 0 && superJumpRes.duration < 1.15, 'Flip must finish cleanly before landing');

  // Always triggers on obstacle-clearing jump with sufficient airtime
  const obstacleRes = decideJumpFlip({
    hasHoverboard: false,
    isHighJump: false,
    clearingObstacle: true,
    predictedAirtime: 0.7,
    previousWasFlip: false,
    rng: () => 0.95,
  });
  assert.equal(obstacleRes.shouldFlip, true);
  assert.equal(obstacleRes.direction, 1);

  // Random chance ~28% on regular jumps
  assert.equal(
    shouldTriggerJumpFlip({
      hasHoverboard: false,
      isHighJump: false,
      previousWasFlip: false,
      rng: () => 0.15,
    }),
    true
  );
  assert.equal(
    shouldTriggerJumpFlip({
      hasHoverboard: false,
      isHighJump: false,
      previousWasFlip: false,
      rng: () => 0.55,
    }),
    false
  );

  // Occasional ~10% backflip on high/obstacle flips
  let backflips = 0;
  for (let i = 0; i < 100; i++) {
    const res = decideJumpFlip({
      hasHoverboard: false,
      isHighJump: true,
      clearingObstacle: false,
      predictedAirtime: 1.1,
      previousWasFlip: false,
      rng: () => i / 100,
    });
    if (res.direction === -1) backflips++;
  }
  assert.ok(backflips >= 8 && backflips <= 12, `Expected ~10% backflips, got ${backflips}%`);
});

test('peripheral speed lines stay strictly zero at idle/normal/opening speed and only appear at high speed or flight', () => {
  assert.equal(
    computeAnimeSpeedLinesIntensity({
      isPlaying: false,
      speedRatio: 0.8,
      launchProgress: 1,
      isFlying: true,
      isHoverboard: false,
      laneCutPulse: 0.5,
      powerSurgeNorm: 1,
    }),
    0
  );

  const launch = computeAnimeSpeedLinesIntensity({
    isPlaying: true,
    speedRatio: 0,
    launchProgress: 1.0,
    isFlying: false,
    isHoverboard: false,
    laneCutPulse: 0,
    powerSurgeNorm: 0,
  });
  const cruiseStart = computeAnimeSpeedLinesIntensity({
    isPlaying: true,
    speedRatio: 0.25,
    launchProgress: 0,
    isFlying: false,
    isHoverboard: false,
    laneCutPulse: 0,
    powerSurgeNorm: 0,
  });
  const highSpeed = computeAnimeSpeedLinesIntensity({
    isPlaying: true,
    speedRatio: 0.9,
    launchProgress: 0,
    isFlying: false,
    isHoverboard: false,
    laneCutPulse: 0,
    powerSurgeNorm: 0,
  });
  const flight = computeAnimeSpeedLinesIntensity({
    isPlaying: true,
    speedRatio: 0.4,
    launchProgress: 0,
    isFlying: true,
    isHoverboard: false,
    laneCutPulse: 0,
    powerSurgeNorm: 0,
  });

  // Zero sky/opening clutter during launch or normal base running
  assert.equal(launch, 0);
  assert.equal(cruiseStart, 0);
  assert.ok(highSpeed > 0.35 && highSpeed <= 1);
  assert.ok(flight > 0.45 && flight <= 1);
});

test('shorter proportional character height (1.62) preserves accurate overhead and low barrier collisions', () => {
  assert.equal(PLAYER_PHYSICS.standingHeight, 1.62);
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 0, z: 0, isSliding: false },
      { kind: 'overhead_barrier', x: 0, z: 0 }
    ),
    true
  );
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 0, z: 0, isSliding: true },
      { kind: 'overhead_barrier', x: 0, z: 0 }
    ),
    false
  );
});

test('gentle 0-250m opening transitions to constant balanced density with speed-aware reaction gaps', () => {
  assert.equal(OPENING_WARMUP_DISTANCE_M, 250);

  const d0 = computeDifficultyFactor(0, 0);
  const d400 = computeDifficultyFactor(400, 120);
  const d1200 = computeDifficultyFactor(1200, 600);
  const d3000 = computeDifficultyFactor(3000, 5000);
  const d9000 = computeDifficultyFactor(9000, 50000);

  assert.equal(d0, 0);
  assert.ok(d0 < d400 && d400 < d1200 && d1200 < d3000);
  assert.equal(d3000, 1);
  assert.equal(d9000, 1, 'Difficulty factor must be strictly capped at 1');

  // Opening 0..250m has roomy reaction gap; after 250m, reaction-time gap stays constant for fixed speed
  // and scales proportionally with higher speeds so fast runs remain fair!
  const gapStart = computeInterPatternGap(0, BASE_START_SPEED);
  const gapMidWarmup = computeInterPatternGap(125, BASE_START_SPEED);
  const gapPost250SameSpeed = computeInterPatternGap(300, 20);
  const gapPost1500SameSpeed = computeInterPatternGap(1500, 20);
  const gapPost5000SameSpeed = computeInterPatternGap(5000, 20);
  const gapHighSpeed = computeInterPatternGap(2000, 28);

  assert.ok(gapStart > gapMidWarmup, 'Opening gap should gently tighten across 0..250m');
  assert.ok(gapStart >= 15.5, `Expected welcoming start gap >= 15.5m, got ${gapStart}`);
  assert.equal(gapPost250SameSpeed, gapPost1500SameSpeed);
  assert.equal(gapPost1500SameSpeed, gapPost5000SameSpeed);
  assert.ok(
    gapHighSpeed > gapPost250SameSpeed,
    'Higher speed must yield a larger meter gap to preserve a fair reaction window'
  );

  // Oncoming vehicle speed factor scales smoothly with speed from 0.88 up to 1.26
  const v0 = computeOncomingVehicleSpeedMultiplier(0);
  const v1000 = computeOncomingVehicleSpeedMultiplier(1000);
  const v5000 = computeOncomingVehicleSpeedMultiplier(5000);
  assert.equal(v0, 0.88);
  assert.ok(v1000 > v0 && v1000 < v5000);
  assert.equal(v5000, 1.26);

  // Pattern tier weights increase density gradually after 250m while staying fair
  const wEarly = computePatternTierWeights(250);
  const wMid = computePatternTierWeights(1000);
  const wLate = computePatternTierWeights(3500);
  assert.ok(wEarly.easy >= wMid.easy && wMid.easy >= wLate.easy);
  assert.ok(wLate.hard >= wMid.hard && wMid.hard >= wEarly.hard);
  assert.ok(Math.abs(wEarly.easy + wEarly.medium + wEarly.hard - 1) < 1e-6);
  assert.ok(Math.abs(wMid.easy + wMid.medium + wMid.hard - 1) < 1e-6);
  assert.ok(Math.abs(wLate.easy + wLate.medium + wLate.hard - 1) < 1e-6);

  // Opening 0..250m selects EXCLUSIVELY gentle opening patterns with zero moving vehicles
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  let lastId: string | null = null;
  for (const dist of [0, 50, 120, 240]) {
    for (let i = 0; i < 20; i++) {
      const picked = selectObstaclePattern(dist, lastId, rng);
      assert.equal(
        picked.difficulty,
        'opening',
        `Expected opening pattern at ${dist}m, got ${picked.id} (${picked.difficulty})`
      );
      lastId = picked.id;
    }
  }
  for (const dist of [250, 600, 1800]) {
    for (let i = 0; i < 20; i++) {
      const picked = selectObstaclePattern(dist, lastId, rng);
      assert.notEqual(
        picked.difficulty,
        'opening',
        `Expected main balanced pattern at ${dist}m, got opening pattern ${picked.id}`
      );
      lastId = picked.id;
    }
  }

  // Every single opening & main obstacle pattern passes strict fairness & anti-trap validation
  assert.ok(OPENING_OBSTACLE_PATTERNS.length >= 8);
  assert.ok(OBSTACLE_PATTERNS.length >= 24);
  for (const p of [...OPENING_OBSTACLE_PATTERNS, ...OBSTACLE_PATTERNS]) {
    const audit = validatePatternFairness(p);
    assert.equal(
      audit.fair,
      true,
      `Pattern ${p.id} failed fairness audit: ${audit.reason ?? 'unknown'}`
    );
    assert.ok(p.length <= 32, `Pattern ${p.id} length should remain cohesive, got ${p.length}m`);
  }
});

test('Near-Miss detection rewards crisp close lane dodges and ignores hits or distant passes', () => {
  // Close lateral pass while dodging into adjacent lane
  assert.equal(
    isNearMissPass({
      playerX: 1.55,
      playerY: 0,
      obstacleX: 0,
      obstacleZ: 0.4,
      obstacleLength: 4.5,
      lateralSpeed: 9.2,
      hit: false,
      sideGrazed: false,
    }),
    true
  );
  // Already hit obstacle never awards Near-Miss
  assert.equal(
    isNearMissPass({
      playerX: 1.55,
      playerY: 0,
      obstacleX: 0,
      obstacleZ: 0.4,
      obstacleLength: 4.5,
      lateralSpeed: 9.2,
      hit: true,
      sideGrazed: false,
    }),
    false
  );
  // Far lane pass without lateral dodge does not trigger Near-Miss
  assert.equal(
    isNearMissPass({
      playerX: 3.0,
      playerY: 0,
      obstacleX: 0,
      obstacleZ: 0.4,
      obstacleLength: 4.5,
      lateralSpeed: 0,
      hit: false,
      sideGrazed: false,
    }),
    false
  );
});

test('distance-based superpower spacing prevents back-to-back or clustered power-ups while keeping regular values flowing', () => {
  // Spacing strictly stays within balanced GAME_TUNING power-up distance window
  const sEarlyMin = computeNextPowerUpSpacing(0, () => 0);
  const sEarlyMax = computeNextPowerUpSpacing(0, () => 0.999);
  const sLateMin = computeNextPowerUpSpacing(3000, () => 0);
  const sLateMax = computeNextPowerUpSpacing(3000, () => 0.999);

  assert.equal(sEarlyMin, GAME_TUNING.powerUps.minSpacingM);
  assert.ok(sEarlyMax >= GAME_TUNING.powerUps.maxSpacingM - 1);
  assert.ok(sLateMin >= sEarlyMin);
  assert.ok(sLateMax >= sEarlyMax);

  assert.equal(canSpawnSuperpowerAtDistance(120, 195), false);
  assert.equal(canSpawnSuperpowerAtDistance(195, 195), true);
  assert.equal(canSpawnSuperpowerAtDistance(260, 195), true);

  let seed = 99;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // When allowSuperpower is false, ZERO non-superpower values spawn on the road (hidden completely)
  for (const dist of [80, 260, 620, 1200]) {
    for (let i = 0; i < 20; i++) {
      const set = generateMoralDecisionSet(dist, rng, { allowSuperpower: false });
      assert.equal(set.length, 0, `Expected 0 road values when superpower gated at dist=${dist}`);
    }
  }

  // When allowSuperpower is true, EXACTLY ONE superpower spawns per set and never repeats lastSuperpowerId
  for (const dist of [80, 260, 620, 1200]) {
    for (let i = 0; i < 20; i++) {
      const set = generateMoralDecisionSet(dist, rng, {
        allowSuperpower: true,
        lastSuperpowerId: 'sincerity',
      });
      assert.equal(set.length, 1);
      const supers = set.filter((m) => Boolean(m.value.powerUp));
      assert.equal(supers.length, 1, `Expected exactly 1 superpower per allowed set at dist=${dist}`);
      assert.notEqual(
        supers[0].value.id,
        'sincerity',
        'Superpower must not repeat immediately after the previous superpower'
      );
    }
  }
});

test('2-stumble side collision escalation brings «الغفلة» close on 1st hit, causes defeat on 2nd hit while close, and recovers via positive values', () => {
  const hit1 = evaluateSideCollisionEscalation(0);
  assert.equal(hit1.fatal, false);
  assert.equal(hit1.nextStage, 1);
  assert.ok(hit1.closeness >= 0.8);

  const hit2 = evaluateSideCollisionEscalation(hit1.nextStage);
  assert.equal(hit2.fatal, true);
  assert.equal(hit2.nextStage, 2);
  assert.ok(hit2.closeness > 1.0);

  // Closeness and visual shadow intensity strictly escalate from stage 0 -> 1 -> 2
  const c0 = computeChaserCloseness(0, 0);
  const c1 = computeChaserCloseness(1, 0);
  const c2 = computeChaserCloseness(2, 0);
  assert.equal(c0, 0);
  assert.ok(c1 > c0 && c2 > c1);

  const i0 = computeGhaflaShadowIntensity(0, 0);
  const i1 = computeGhaflaShadowIntensity(1, 0);
  const i2 = computeGhaflaShadowIntensity(2, 0);
  assert.equal(i0, 0);
  assert.ok(i1 >= 0.6 && i1 < 1.0);
  assert.equal(i2, 1.0);
  assert.ok(SHADOW_LOSS_SEQUENCE_DURATION_S >= 2.2);

  // Collecting 3 positive values clears stage 1 chaser cleanly
  const r1 = applyChaserPositiveRecovery(1, 0);
  assert.equal(r1.nextStage, 1);
  assert.equal(r1.nextCounter, 1);
  assert.equal(r1.chaserActive, true);

  const r2 = applyChaserPositiveRecovery(r1.nextStage, r1.nextCounter);
  assert.equal(r2.nextStage, 1);
  assert.equal(r2.nextCounter, 2);
  assert.equal(r2.chaserActive, true);

  const r3 = applyChaserPositiveRecovery(r2.nextStage, r2.nextCounter);
  assert.equal(r3.nextStage, 0);
  assert.equal(r3.nextCounter, 0);
  assert.equal(r3.chaserActive, false);
});

test('Ghafla stalking entity gradually falls behind and fades out over 8s of clean running', () => {
  assert.equal(GHAFLA_OUTRUN_DURATION_S, 8.0);

  const s0 = computeGhaflaOutrunState(0);
  const s3 = computeGhaflaOutrunState(3.0);
  const s6 = computeGhaflaOutrunState(6.0);
  const s8 = computeGhaflaOutrunState(8.0);

  assert.equal(s0.fadeFactor, 1);
  assert.equal(s0.extraLagZ, 0);
  assert.equal(s0.cleared, false);

  assert.ok(s3.extraLagZ > s0.extraLagZ);
  assert.ok(s6.extraLagZ > s3.extraLagZ && s6.fadeFactor < s3.fadeFactor);
  assert.equal(s8.fadeFactor, 0);
  assert.equal(s8.cleared, true);
});

test('Ghafla shadow climbs bus ramps with matching slope pitch and rides rooftops with the runner', () => {
  const busObs = { kind: 'bus_with_ramp' as const, x: 0, z: -5.0 };
  const rampFrontZ = busObs.z + 9.2; // 4.2
  const rampMidZ = busObs.z + 5.0; // 0.0 (mid-ramp)
  const roofZ = busObs.z; // -5.0 (bus rooftop)

  const onRamp = computeChaserSurface({ x: 0, z: rampMidZ }, 2.66, [busObs]);
  assert.ok(onRamp.y > 0.8 && onRamp.y < 2.2, `Expected mid-ramp elevation, got ${onRamp.y}`);
  assert.ok(onRamp.pitch > 0.25, `Expected positive ramp pitch, got ${onRamp.pitch}`);

  const onRoof = computeChaserSurface({ x: 0, z: roofZ }, 2.66, [busObs]);
  assert.ok(Math.abs(onRoof.y - 2.66) < 0.05);
  assert.equal(onRoof.pitch, 0);

  // When runner is on a car/bus roof and chaser is just behind, chaser rises onto roof level with the runner
  const behindRoof = computeChaserSurface({ x: 0, z: rampFrontZ + 1.0 }, 2.66, [busObs]);
  assert.ok(behindRoof.y >= 2.0, `Expected chaser to climb with elevated runner, got ${behindRoof.y}`);
});

test('hoverboard sideways Subway-Surfers stance locks both shoes flush on deck across cruising, carving, Ollie jumps, landing crouch & slide', () => {
  const cases = [
    {
      label: 'cruising',
      input: {
        elapsed: 1.2,
        lateralVelocity: 0,
        playerVy: 0,
        isAirborne: false,
        landingDip: 0,
        isCrouchSlide: false,
      },
    },
    {
      label: 'left_carve',
      input: {
        elapsed: 2.0,
        lateralVelocity: -10.5,
        playerVy: 0,
        isAirborne: false,
        landingDip: 0,
        isCrouchSlide: false,
      },
    },
    {
      label: 'ollie_ascent',
      input: {
        elapsed: 2.5,
        lateralVelocity: 0,
        playerVy: 14.5,
        isAirborne: true,
        landingDip: 0,
        isCrouchSlide: false,
      },
    },
    {
      label: 'ollie_descent',
      input: {
        elapsed: 2.9,
        lateralVelocity: 4.5,
        playerVy: -10.0,
        isAirborne: true,
        landingDip: 0,
        isCrouchSlide: false,
      },
    },
    {
      label: 'landing_shock_crouch',
      input: {
        elapsed: 3.1,
        lateralVelocity: 0,
        playerVy: 0,
        isAirborne: false,
        landingDip: 0.24,
        isCrouchSlide: false,
      },
    },
    {
      label: 'crouch_slide',
      input: {
        elapsed: 3.6,
        lateralVelocity: 0,
        playerVy: 0,
        isAirborne: false,
        landingDip: 0,
        isCrouchSlide: true,
      },
    },
  ];

  for (const c of cases) {
    const stance = evaluateHoverboardStance(c.input);
    const feet = computeHoverboardFeetPositions(stance);

    // True sideways skateboarding stance (~68°–72° pelvis yaw) with upper body facing forward
    assert.ok(
      Math.abs(stance.hipRotY) > 1.05,
      `${c.label}: expected true sideways skate pelvis yaw (>1.05 rad), got ${stance.hipRotY}`
    );
    const netHeadYaw =
      stance.hipRotY + stance.torsoRotY + stance.chestRotY + stance.headRotY;
    assert.ok(
      Math.abs(netHeadYaw) < 0.28,
      `${c.label}: head must face forward down the road, got netHeadYaw=${netHeadYaw.toFixed(3)}`
    );

    // Exact foot-to-deck alignment: BOTH soles flush on top of deck with zero clipping or floating!
    assert.ok(
      Math.abs(feet.left.y - HOVERBOARD_DECK_TOP_Y) < 0.015,
      `${c.label}: left sole drifted from deck (y=${feet.left.y.toFixed(4)} vs ${HOVERBOARD_DECK_TOP_Y})`
    );
    assert.ok(
      Math.abs(feet.right.y - HOVERBOARD_DECK_TOP_Y) < 0.015,
      `${c.label}: right sole drifted from deck (y=${feet.right.y.toFixed(4)} vs ${HOVERBOARD_DECK_TOP_Y})`
    );

    // Both feet stay cleanly centered within the sculpted deck width (±0.245m)
    assert.ok(
      Math.abs(feet.left.x) < 0.16 && Math.abs(feet.right.x) < 0.16,
      `${c.label}: feet drifted off deck width (leftX=${feet.left.x.toFixed(3)}, rightX=${feet.right.x.toFixed(3)})`
    );

    // Staggered skateboarding stance: front left foot toward nose (-Z), rear right foot toward tail (+Z)
    assert.ok(
      feet.left.z < -0.18 && feet.right.z > 0.18,
      `${c.label}: expected front/back skate foot spread (leftZ=${feet.left.z.toFixed(3)}, rightZ=${feet.right.z.toFixed(3)})`
    );

    // Flat sneaker soles planted solidly on grip deck
    assert.ok(
      feet.left.soleUpY > 0.95 && feet.right.soleUpY > 0.95,
      `${c.label}: expected flat sneaker soles on deck (L=${feet.left.soleUpY.toFixed(3)}, R=${feet.right.soleUpY.toFixed(3)})`
    );
  }

  // Ollie jump lifts nose strongly on ascent, prepares nose slightly down on descent,
  // and landing shock crouch compresses hips lower than cruising!
  const cruise = evaluateHoverboardStance(cases[0].input);
  const ollieUp = evaluateHoverboardStance(cases[2].input);
  const ollieDown = evaluateHoverboardStance(cases[3].input);
  const landing = evaluateHoverboardStance(cases[4].input);
  const carveLeft = evaluateHoverboardStance(cases[1].input);

  assert.ok(ollieUp.boardOlliePitch > 0.25, `Expected crisp Ollie nose-up pitch, got ${ollieUp.boardOlliePitch}`);
  assert.ok(ollieDown.boardOlliePitch < 0, `Expected descent landing prep pitch < 0, got ${ollieDown.boardOlliePitch}`);
  assert.ok(landing.hipY < cruise.hipY - 0.05, 'Landing shock absorption must compress hips lower than cruise');
  assert.ok(Math.abs(carveLeft.boardCarveRoll) > 0.2, 'Lane switch must trigger coordinated board + rider carve roll');
});

test('P1 coin cadence keeps every coin line at 5-8 coins and prevents gaps >= 3 seconds across a 70s run', () => {
  for (let i = 0; i <= 10; i++) {
    const count = computeCoinLineCount(() => i / 10);
    assert.ok(
      count >= 5 && count <= 8,
      `Coin line count must be 5..8, got ${count}`
    );
  }

  // Simulate a 70-second normal run checking max time between coin lines
  let distance = 0;
  let lastCoinDist = 0;
  let maxGapSeconds = 0;
  const dt = 0.25;
  for (let t = 0; t <= 70; t += dt) {
    const speed = computeRunningSpeed(distance, new Set());
    distance += speed * dt;
    const maxGapMeters = computeMaxCoinGapMeters(speed);
    // Engine spawns a bridge coin line at 0.72 * maxGapMeters if no pattern line landed yet
    if (distance - lastCoinDist >= maxGapMeters * 0.72) {
      const gapSeconds = (distance - lastCoinDist) / speed;
      maxGapSeconds = Math.max(maxGapSeconds, gapSeconds);
      lastCoinDist = distance;
    }
  }

  assert.ok(
    maxGapSeconds <= 3.0,
    `Expected <= 3.0s between coin rewards during normal running, got ${maxGapSeconds.toFixed(2)}s`
  );
});

test('P1 power-up pacing blocks spawns in first 15-20s, enforces >= 12s cooldown, and uses shorter balanced durations', () => {
  assert.ok(
    GAME_TUNING.powerUps.firstSpawnMinTimeS >= 15 &&
      GAME_TUNING.powerUps.firstSpawnMinTimeS <= 20
  );
  assert.ok(GAME_TUNING.powerUps.cooldownAfterExpiryS >= 12);
  assert.equal(POWERUP_DEFS.hoverboard.duration, 8.0);
  assert.equal(POWERUP_DEFS.flight.duration, 5.0);
  assert.equal(POWERUP_DEFS.high_jump.duration, 6.0);

  // Blocked throughout first 16.9 seconds regardless of distance
  assert.equal(
    canSpawnPowerUpNow({
      runElapsedS: 2.0,
      distAhead: 400,
      nextAllowedPowerUpDist: 100,
      lastPowerUpEndS: -999,
      hasActivePowerUp: false,
      hasPendingPowerUpOnTrack: false,
    }),
    false
  );
  assert.equal(
    canSpawnPowerUpNow({
      runElapsedS: 16.5,
      distAhead: 400,
      nextAllowedPowerUpDist: 100,
      lastPowerUpEndS: -999,
      hasActivePowerUp: false,
      hasPendingPowerUpOnTrack: false,
    }),
    false
  );

  // Allowed once >= 17s AND distance gate reached AND no active/pending power-up
  assert.equal(
    canSpawnPowerUpNow({
      runElapsedS: 17.5,
      distAhead: 320,
      nextAllowedPowerUpDist: 260,
      lastPowerUpEndS: -999,
      hasActivePowerUp: false,
      hasPendingPowerUpOnTrack: false,
    }),
    true
  );

  // Blocked while a power-up is active or during the 12s cooldown after expiry
  assert.equal(
    canSpawnPowerUpNow({
      runElapsedS: 30,
      distAhead: 600,
      nextAllowedPowerUpDist: 400,
      lastPowerUpEndS: -999,
      hasActivePowerUp: true,
      hasPendingPowerUpOnTrack: false,
    }),
    false
  );
  assert.equal(
    canSpawnPowerUpNow({
      runElapsedS: 34,
      distAhead: 700,
      nextAllowedPowerUpDist: 500,
      lastPowerUpEndS: 25,
      hasActivePowerUp: false,
      hasPendingPowerUpOnTrack: false,
    }),
    false
  );
  assert.equal(
    canSpawnPowerUpNow({
      runElapsedS: 38,
      distAhead: 800,
      nextAllowedPowerUpDist: 500,
      lastPowerUpEndS: 25,
      hasActivePowerUp: false,
      hasPendingPowerUpOnTrack: false,
    }),
    true
  );
});

test('P1 structured pattern generator never repeats the same primaryAction 3 times in a row across 200 chunks', () => {
  let seed = 2026;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  let lastId: string | null = null;
  const recentActions: PatternPrimaryAction[] = [];
  let distance = 0;

  for (let i = 0; i < 200; i++) {
    const picked = selectObstaclePattern(distance, lastId, rng, {
      recentActions,
    });
    assert.ok(picked.primaryAction, `Pattern ${picked.id} must define primaryAction`);
    const audit = validatePatternFairness(picked);
    assert.equal(
      audit.fair,
      true,
      `Chunk ${i} (${picked.id}) must pass fairness check: ${audit.reason ?? ''}`
    );

    if (recentActions.length >= 2) {
      const a1 = recentActions[recentActions.length - 1];
      const a2 = recentActions[recentActions.length - 2];
      assert.ok(
        !(a1 === a2 && a1 === picked.primaryAction),
        `3 consecutive chunks with primaryAction="${picked.primaryAction}" at chunk ${i} (dist=${distance}m)`
      );
    }

    lastId = picked.id;
    recentActions.push(picked.primaryAction);
    if (recentActions.length > 4) recentActions.shift();
    distance += picked.length + computeInterPatternGap(distance, computeRunningSpeed(distance, new Set()));
  }
});

test('P1/P2 tuning invariants: 16->30 m/s ramp over ~70s, asymmetric snappy jump gravity, and 9s revive modal timer', () => {
  assert.equal(BASE_START_SPEED, 16.0);
  assert.equal(GAME_TUNING.speed.maxSpeed, 30.0);
  assert.equal(SECOND_CHANCE_DURATION_S, 9.0);
  assert.ok(
    PLAYER_PHYSICS.gravityDown > PLAYER_PHYSICS.gravity,
    'Downward gravity must be stronger than upward gravity for crisp non-floaty landings'
  );

  // Simulate 70 seconds of running and confirm speed ramps smoothly from 16 to ~29-30 m/s
  let dist = 0;
  for (let s = 0; s < 70; s++) {
    const v = computeRunningSpeed(dist, new Set());
    dist += v;
  }
  const speedAt70s = computeRunningSpeed(dist, new Set());
  assert.ok(
    speedAt70s >= 28.5 && speedAt70s <= 30.01,
    `Expected speed near 30 m/s after ~70s (dist=${dist.toFixed(0)}m), got ${speedAt70s.toFixed(2)} m/s`
  );
});

test('Subway Surfers jump-cancel fast-drop (-48) queues slide on landing and crisp slide shrinks hitbox by 55%', () => {
  assert.equal(PLAYER_PHYSICS.fastDropForce, -48.0);
  assert.equal(PLAYER_PHYSICS.slideDuration, 0.62);
  // 55% height reduction: 1.62 * 0.45 = 0.729 -> 0.73
  assert.ok(
    Math.abs(PLAYER_PHYSICS.slidingHeight - PLAYER_PHYSICS.standingHeight * 0.45) < 0.01
  );

  // Airborne swipe-down immediately overrides upward velocity with -48 and sets queuedSlide = true
  const midJumpDrop = applyAirborneFastDrop({
    playerY: 1.8,
    floorY: 0,
    playerVy: 11.5,
  });
  assert.equal(midJumpDrop.fastDropped, true);
  assert.equal(midJumpDrop.vy, -48.0);
  assert.equal(midJumpDrop.queuedSlide, true);

  // Grounded swipe-down does not fast-drop (triggers immediate ground slide instead)
  const groundedDrop = applyAirborneFastDrop({
    playerY: 0,
    floorY: 0,
    playerVy: 0,
  });
  assert.equal(groundedDrop.fastDropped, false);
  assert.equal(groundedDrop.queuedSlide, false);
});

test('strict collision rules: sliding into low barriers collides, vehicle roofs never teleport below roofY - 0.25', () => {
  // Low barriers CANNOT be slid through — only jumped over
  for (const kind of ['low_barrier', 'wooden_crates', 'construction_barrier'] as const) {
    assert.equal(
      checkObstacleCollision({ x: 0, y: 0, z: 0, isSliding: true }, { kind, x: 0, z: 0 }),
      true,
      `Sliding into ${kind} must be a real collision`
    );
    assert.equal(
      checkObstacleCollision({ x: 0, y: 1.3, z: 0, isSliding: false }, { kind, x: 0, z: 0 }),
      false,
      `Jumping over ${kind} must clear cleanly`
    );
  }

  // Vehicles: zero teleport onto roof when player.y < roofY - 0.25
  const busRoof = OBSTACLE_SPECS.parked_bus.roofY!;
  const parkedBus = { kind: 'parked_bus' as const, x: 0, z: 0 };

  assert.equal(
    computeSupportFloorY({ x: 0, y: busRoof - 0.4, z: 0 }, [parkedBus]),
    0,
    'Must NOT snap/teleport onto bus roof below roofY - 0.25'
  );
  assert.equal(
    checkObstacleCollision({ x: 0, y: busRoof - 0.4, z: 0, isSliding: false }, parkedBus),
    true,
    'Running/jumping below roofY - 0.25 must collide with vehicle'
  );

  // Standing/landing cleanly at roofY - 0.25 or higher supports rooftop running safely
  assert.equal(
    computeSupportFloorY({ x: 0, y: busRoof - 0.2, z: 0 }, [parkedBus]),
    busRoof
  );
  assert.equal(
    checkObstacleCollision({ x: 0, y: busRoof - 0.2, z: 0, isSliding: false }, parkedBus),
    false
  );
});

test('حماية التوكل shield clears all obstacles within 25 units ahead, camera, 12-15° lean & 35% side-vehicle fade match spec', () => {
  assert.equal(SHIELD_CLEAR_RANGE, 25.0);
  assert.equal(isWithinShieldClearRange(0), true);
  assert.equal(isWithinShieldClearRange(-12), true);
  assert.equal(isWithinShieldClearRange(-25), true);
  assert.equal(isWithinShieldClearRange(-26.5), false);
  assert.equal(isWithinShieldClearRange(10), false);

  // Camera 40% lateral follow + 55% rooftop elevation follow + lowered park lookY
  assert.equal(GAME_TUNING.camera.laneSwayFactor, 0.4);
  assert.equal(GAME_TUNING.camera.roofFollowFactorY, 0.55);
  assert.ok(GAME_TUNING.camera.parkLookYOffset < 0);

  // Character lane-switch banking 12°-15° (0.21..0.26 rad)
  assert.ok(GAME_TUNING.animation.laneLeanMinRad >= 0.20 && GAME_TUNING.animation.laneLeanMinRad <= 0.22);
  assert.ok(GAME_TUNING.animation.laneLeanMaxRad >= 0.25 && GAME_TUNING.animation.laneLeanMaxRad <= 0.27);

  // Side-vehicle readability fade ~35% opacity
  assert.equal(GAME_TUNING.readability.vehicleFadeOpacity, 0.35);
});

test('P1 #1 obstacle fairness enforces 1.6s reaction distance and forbids all-3-lane non-jumpable vehicle walls', () => {
  assert.equal(computeMinReactionDistance(20), 32);
  assert.equal(computeMinReactionDistance(30), 48);

  assert.equal(isNonJumpableVehicle('parked_bus'), true);
  assert.equal(isNonJumpableVehicle('moving_truck'), true);
  assert.equal(isNonJumpableVehicle('bus_with_ramp'), false);
  assert.equal(isNonJumpableVehicle('low_barrier'), false);

  // Single row blocking all 3 lanes with non-jumpable vehicles is UNFAIR
  assert.equal(
    areConsecutiveRowsFair(
      [
        { lane: -1, kind: 'parked_bus' },
        { lane: 0, kind: 'moving_vehicle' },
        { lane: 1, kind: 'parked_truck' },
      ],
      [],
      50,
      20
    ),
    false
  );

  // Single row with a ramp in one lane is FAIR
  assert.equal(
    areConsecutiveRowsFair(
      [
        { lane: -1, kind: 'parked_bus' },
        { lane: 0, kind: 'bus_with_ramp' },
        { lane: 1, kind: 'parked_truck' },
      ],
      [],
      50,
      20
    ),
    true
  );

  // Two rows closer than speed * 1.6s whose union blocks all 3 lanes with non-jumpable vehicles is UNFAIR
  assert.equal(
    areConsecutiveRowsFair(
      [{ lane: 1, kind: 'parked_bus' }],
      [
        { lane: -1, kind: 'parked_truck' },
        { lane: 0, kind: 'moving_vehicle' },
      ],
      20, // < 20 * 1.6 = 32m
      20
    ),
    false
  );

  // Same two rows spaced >= reaction distance (32m+) is FAIR
  assert.equal(
    areConsecutiveRowsFair(
      [{ lane: 1, kind: 'parked_bus' }],
      [
        { lane: -1, kind: 'parked_truck' },
        { lane: 0, kind: 'moving_vehicle' },
      ],
      35,
      20
    ),
    true
  );
});

test('P1 #2 trackBestMultiplier always records the peak HUD multiplier including x2 score power-up', () => {
  let best = 1.0;
  best = trackBestMultiplier(best, 1.8);
  assert.equal(best, 1.8);
  best = trackBestMultiplier(best, 3.6);
  assert.equal(best, 3.6);
  // Multiplier dropping after power-up expires must NOT reduce bestMultiplier
  best = trackBestMultiplier(best, 1.8);
  assert.equal(best, 3.6);
});

test('P2 #4 revive quiz questions all have 3 plausible positive values and shuffleQuizQuestion preserves correctness', () => {
  assert.ok(MORAL_QUIZ_QUESTIONS.length >= 8);
  for (const q of MORAL_QUIZ_QUESTIONS) {
    assert.equal(q.optionsAr.length, 3, `Question ${q.id} must have 3 AR options`);
    assert.equal(q.optionsEn.length, 3, `Question ${q.id} must have 3 EN options`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 3);
    // Ensure all 3 options are distinct
    assert.equal(new Set(q.optionsAr).size, 3);
    assert.equal(new Set(q.optionsEn).size, 3);
  }

  const base = MORAL_QUIZ_QUESTIONS[0];
  const expectedCorrectAr = base.optionsAr[base.correctIndex];
  const expectedCorrectEn = base.optionsEn[base.correctIndex];

  const seenIndices = new Set<number>();
  for (let seed = 0; seed < 30; seed++) {
    let s = seed * 17 + 3;
    const rng = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    const shuffled = shuffleQuizQuestion(base, rng);
    assert.equal(shuffled.optionsAr[shuffled.correctIndex], expectedCorrectAr);
    assert.equal(shuffled.optionsEn[shuffled.correctIndex], expectedCorrectEn);
    seenIndices.add(shuffled.correctIndex);
  }
  assert.ok(seenIndices.size >= 2, 'Shuffling must vary the correct answer position');
});

test('P3 #9 selectLaneSweepCoins selects only player current lane, ahead within flight span, uncollected, sorted nearest-first', () => {
  const coins = [
    { id: 1, lane: 0 as const, z: -20, collected: false },
    { id: 2, lane: 0 as const, z: -8, collected: false },
    { id: 3, lane: 1 as const, z: -10, collected: false }, // wrong lane
    { id: 4, lane: -1 as const, z: -12, collected: false }, // wrong lane
    { id: 5, lane: 0 as const, z: -14, collected: true }, // already collected
    { id: 6, lane: 0 as const, z: 5, collected: false }, // behind player
    { id: 7, lane: 0 as const, z: -60, collected: false }, // beyond flight distance
  ];
  const picked = selectLaneSweepCoins(coins, 0, -30, 0);
  assert.deepEqual(
    picked.map((c) => c.id),
    [2, 1]
  );
});

test('P3 #10 real jump physics tuning (coyote 0.08s, buffer 0.12s, apex hang, longer Jump-Shoes airtime)', () => {
  assert.equal(PLAYER_PHYSICS.coyoteTime, 0.08);
  assert.equal(PLAYER_PHYSICS.inputBufferTime, 0.12);
  assert.ok(
    PLAYER_PHYSICS.apexHangTime >= 0.05 && PLAYER_PHYSICS.apexHangTime <= 0.1
  );

  const normalAir = predictJumpAirtime(
    PLAYER_PHYSICS.jumpVelocity,
    PLAYER_PHYSICS.gravity,
    PLAYER_PHYSICS.gravityDown,
    PLAYER_PHYSICS.apexHangTime
  );
  const superAir = predictJumpAirtime(
    PLAYER_PHYSICS.highJumpVelocity,
    PLAYER_PHYSICS.highJumpGravity,
    PLAYER_PHYSICS.highJumpGravityDown,
    PLAYER_PHYSICS.apexHangTime
  );
  assert.ok(normalAir > 0.55 && normalAir < 0.95);
  assert.ok(superAir > normalAir * 1.3, 'Jump-Shoes super jump must have noticeably longer airtime');
});

test('smooth jump gravity transitions continuously across apex with zero binary switch', () => {
  const gPos = evaluateSmoothJumpGravity({
    vy: 0.05,
    gravityUp: PLAYER_PHYSICS.gravity,
    gravityDown: PLAYER_PHYSICS.gravityDown,
  });
  const gZero = evaluateSmoothJumpGravity({
    vy: 0,
    gravityUp: PLAYER_PHYSICS.gravity,
    gravityDown: PLAYER_PHYSICS.gravityDown,
  });
  const gNeg = evaluateSmoothJumpGravity({
    vy: -0.05,
    gravityUp: PLAYER_PHYSICS.gravity,
    gravityDown: PLAYER_PHYSICS.gravityDown,
  });
  // Continuous across vy = 0 (no abrupt 42 -> 58 snap)
  assert.ok(Math.abs(gPos - gZero) < 0.5);
  assert.ok(Math.abs(gNeg - gZero) < 0.5);
  // Natural apex deceleration dip is lighter than full ascent & descent gravity
  assert.ok(gZero < PLAYER_PHYSICS.gravity);
  const gAscent = evaluateSmoothJumpGravity({
    vy: 12,
    gravityUp: PLAYER_PHYSICS.gravity,
    gravityDown: PLAYER_PHYSICS.gravityDown,
  });
  const gDescent = evaluateSmoothJumpGravity({
    vy: -12,
    gravityUp: PLAYER_PHYSICS.gravity,
    gravityDown: PLAYER_PHYSICS.gravityDown,
  });
  assert.equal(gAscent, PLAYER_PHYSICS.gravity);
  assert.equal(gDescent, PLAYER_PHYSICS.gravityDown);
});

test('fixed-substep vertical jump physics produces identical peak height and airtime across 20, 30, 60, and 120 FPS', () => {
  const simulateAtFps = (fps: number) => {
    const dt = 1 / fps;
    let y = 0;
    let vy: number = PLAYER_PHYSICS.jumpVelocity;
    let peakY = 0;
    let t = 0;
    while (t < 2.0) {
      const res = stepVerticalJumpPhysics({ y, vy }, dt, {
        floorY: 0,
        gravityUp: PLAYER_PHYSICS.gravity,
        gravityDown: PLAYER_PHYSICS.gravityDown,
      });
      y = res.y;
      vy = res.vy;
      peakY = Math.max(peakY, y);
      t += dt;
      if (res.landed) break;
    }
    return { peakY, airtime: t };
  };

  const r120 = simulateAtFps(120);
  const r60 = simulateAtFps(60);
  const r30 = simulateAtFps(30);
  const r20 = simulateAtFps(20);

  // Peak height virtually identical across all frame rates (< 0.015m spread)
  assert.ok(Math.abs(r120.peakY - r60.peakY) < 0.015);
  assert.ok(Math.abs(r120.peakY - r30.peakY) < 0.015);
  assert.ok(Math.abs(r120.peakY - r20.peakY) < 0.015);

  // Total airtime consistent within a single frame quantum
  assert.ok(Math.abs(r120.airtime - r60.airtime) < 0.02);
  assert.ok(Math.abs(r120.airtime - r30.airtime) < 0.035);
});

test('airtime-synchronized flip completes smoothly before touchdown and never unwinds 360° backwards', () => {
  const dt = 1 / 60;
  let y = 0;
  let vy: number = PLAYER_PHYSICS.jumpVelocity;
  let progress = 0;
  let completedBeforeLanding = false;
  let flipFinishedHeight = 0;

  const nominalAir = predictJumpAirtime(
    vy,
    PLAYER_PHYSICS.gravity,
    PLAYER_PHYSICS.gravityDown
  );
  const nominalDur = nominalAir * GAME_TUNING.flips.finishFraction;

  for (let i = 0; i < 120; i++) {
    const rem = computeRemainingAirtime(
      y,
      vy,
      PLAYER_PHYSICS.gravity,
      PLAYER_PHYSICS.gravityDown
    );
    const flip = advanceSynchronizedFlip({
      progress,
      dt,
      nominalDuration: nominalDur,
      remainingAirtime: rem,
    });
    progress = flip.progress;
    if (flip.completed && !completedBeforeLanding) {
      completedBeforeLanding = true;
      flipFinishedHeight = y;
    }

    const step = stepVerticalJumpPhysics({ y, vy }, dt, {
      floorY: 0,
      gravityUp: PLAYER_PHYSICS.gravity,
      gravityDown: PLAYER_PHYSICS.gravityDown,
    });
    y = step.y;
    vy = step.vy;
    if (step.landed) break;
  }

  assert.equal(completedBeforeLanding, true, 'Flip must complete before feet touch ground');
  assert.ok(flipFinishedHeight > 0.15, 'Flip must finish with visible upright prep height before landing');
  assert.equal(evaluateSmoothFlipProgress(0), 0);
  assert.equal(evaluateSmoothFlipProgress(1), 1);

  // Angle wrapping prevents 360° backward unwind when flip ends at -2*PI
  const wrapped = wrapAngleNear(-0.12 - Math.PI * 2, -0.12);
  assert.ok(Math.abs(shortestAngleDelta(wrapped, -0.12)) < 0.0001);
});

test('continuous jump pose phases sum to 1.0 without snaps and landing absorption compresses then rebounds smoothly', () => {
  let prevAscent = evaluateJumpPosePhases(12).ascent;
  for (let vy = 11.5; vy >= -12; vy -= 0.5) {
    const p = evaluateJumpPosePhases(vy);
    const sum = p.ascent + p.apex + p.descent;
    assert.ok(Math.abs(sum - 1) < 1e-6);
    assert.ok(Math.abs(p.ascent - prevAscent) < 0.15, 'No abrupt pose jumps across vy steps');
    prevAscent = p.ascent;
  }

  assert.equal(evaluateLandingAbsorption(0), 0);
  assert.ok(evaluateLandingAbsorption(0.3, 0.3) > 0.99);
  assert.ok(evaluateLandingAbsorption(0.65, 0.3) > 0.2 && evaluateLandingAbsorption(0.65, 0.3) < 0.8);
  assert.equal(evaluateLandingAbsorption(1), 0);
});





