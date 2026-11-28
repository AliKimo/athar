import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChaserPositiveRecovery,
  applyMoralChoice,
  canSpawnSuperpowerAtDistance,
  checkObstacleCollision,
  clampLane,
  classifyObstacleCollision,
  computeAnimeSpeedLinesIntensity,
  computeChaserCloseness,
  computeChaserSurface,
  computeDifficultyFactor,
  computeGhaflaOutrunState,
  computeGhaflaShadowIntensity,
  computeInterPatternGap,
  computeNextPowerUpSpacing,
  computeOncomingVehicleSpeedMultiplier,
  computePatternTierWeights,
  computePermanentMultiplier,
  computeQuadPointValue,
  computeRunningSpeed,
  computeSafeLandingZone,
  computeSpeedRatio,
  computeSupportFloorY,
  createInitialAnimWeights,
  evaluateAchievements,
  evaluateEnvironmentUnlocks,
  evaluateHumanSprintGait,
  evaluateMissions,
  evaluateSideCollisionEscalation,
  evaluateStumble,
  generateMoralDecisionSet,
  generateProceduralRow,
  getActiveMissions,
  getPowerUpForMoralValue,
  getStageForDistance,
  getZoneForDistance,
  isDistanceInSafeLandingZone,
  isRowSolvable,
  isSlideOnlyObstacle,
  laneToX,
  overlapsSafeLandingZone,
  pickQuizQuestionForRun,
  pickSuggestedMoralValue,
  selectObstaclePattern,
  shiftLane,
  shouldMagnetAttract,
  shouldTriggerJumpFlip,
  stepAnimationWeights,
  tryConsumeJump,
  updateDailyChallenges,
} from './rules';
import {
  BASE_START_SPEED,
  CHARACTER_PRESETS,
  DAILY_CHALLENGES,
  GHAFLA_OUTRUN_DURATION_S,
  getCharacterPreset,
  MAX_SPEED_MULTIPLIER,
  NEGATIVE_MORAL_VALUES,
  PLAYER_PHYSICS,
  POSITIVE_MORAL_VALUES,
  POWERUP_DEFS,
  SHADOW_LOSS_SEQUENCE_DURATION_S,
  SHOP_ITEMS,
  SPAWNABLE_POWERUPS,
} from './config';
import { createDefaultSave, SaveManager } from './SaveManager';
import { OBSTACLE_PATTERNS } from './patterns';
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
  const sMax = computeRunningSpeed(4000, new Set());
  const sSlow = computeRunningSpeed(500, new Set(), false, true);
  const sFlight = computeRunningSpeed(500, new Set(['flight']));
  const sFocus = computeRunningSpeed(500, new Set(['focus_mode']));
  const sStumbled = computeRunningSpeed(500, new Set(), true);

  assert.ok(Math.abs(s0 - BASE_START_SPEED) < 1e-6);
  assert.ok(Math.abs(s500 - BASE_START_SPEED * 1.25) < 1e-6);
  assert.ok(Math.abs(sMax - BASE_START_SPEED * MAX_SPEED_MULTIPLIER) < 1e-6);
  assert.ok(sSlow < s500);
  assert.equal(computeSpeedRatio(0), 0);
  assert.equal(computeSpeedRatio(4000), 1);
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

  // Forward sprint lean across pelvis, lumbar, chest, and head
  assert.ok(peakDrive.hipRotX < 0);
  assert.ok(peakDrive.lumbarRotX < 0);
  assert.ok(peakDrive.chestRotX < 0);
  assert.ok(peakDrive.headRotX < 0);

  // True spine counter-torsion: upper chest rotates opposite pelvis yaw
  assert.ok(peakDrive.hipRotY > 0.12);
  assert.ok(peakDrive.chestRotY < -0.15);

  // Opposite arm-leg diagonal sync: when left leg drives forward, right arm drives forward
  assert.ok(peakDrive.leftLeg.hipX > 0.8);
  assert.ok(peakDrive.rightArm.shX > 0.7);
  assert.ok(peakDrive.leftArm.shX < -0.7);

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
  // Prove right & left hands sweep INWARD toward chest midline on forward drive
  // and OUTWARD past the hip on backward drive, with zero torso/elbow clipping!
  const computeHandAndElbow = (
    arm: typeof peakDrive.rightArm,
    sideSign: -1 | 1
  ) => {
    const shX0 = sideSign * 0.222;
    const L1 = 0.272;
    const L2 = 0.285;
    // Hand in elbow-local space: Rx(elbX) * Rz(elbZ) * (0, -L2, 0)
    const hEx = L2 * Math.sin(arm.elbZ);
    const hEy = -L2 * Math.cos(arm.elbZ) * Math.cos(arm.elbX);
    const hEz = -L2 * Math.cos(arm.elbZ) * Math.sin(arm.elbX);

    const rotXYZ = (vx: number, vy: number, vz: number) => {
      // Rz(shZ)
      const cz = Math.cos(arm.shZ);
      const sz = Math.sin(arm.shZ);
      const x1 = vx * cz - vy * sz;
      const y1 = vx * sz + vy * cz;
      const z1 = vz;
      // Ry(shY)
      const cy = Math.cos(arm.shY);
      const sy = Math.sin(arm.shY);
      const x2 = x1 * cy + z1 * sy;
      const y2 = y1;
      const z2 = -x1 * sy + z1 * cy;
      // Rx(shX)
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

  // Right hand: inward toward chest centerline on forward drive, outward past hip on back drive
  assert.ok(
    rightForward.hand.x > 0.01 && rightForward.hand.x < 0.13,
    `Expected right hand inward near chest (0.01..0.13), got x=${rightForward.hand.x.toFixed(3)}`
  );
  assert.ok(
    rightBackward.hand.x > 0.31 && rightBackward.hand.x < 0.46,
    `Expected right hand outward past hip (0.31..0.46), got x=${rightBackward.hand.x.toFixed(3)}`
  );
  assert.ok(
    rightForward.hand.z < -0.22,
    `Expected right hand cleanly in front of chest, got z=${rightForward.hand.z.toFixed(3)}`
  );

  // Left hand mirrors symmetrically: inward on forward drive, outward on back drive
  assert.ok(
    leftForward.hand.x < -0.01 && leftForward.hand.x > -0.13,
    `Expected left hand inward near chest (-0.13..-0.01), got x=${leftForward.hand.x.toFixed(3)}`
  );
  assert.ok(
    leftBackward.hand.x < -0.31 && leftBackward.hand.x > -0.46,
    `Expected left hand outward past hip (-0.46..-0.31), got x=${leftBackward.hand.x.toFixed(3)}`
  );

  // Elbows stay clear of ribcage across full gait cycle
  for (let i = 0; i < 16; i++) {
    const sample = evaluateHumanSprintGait((i / 16) * Math.PI * 2, 0.5);
    const r = computeHandAndElbow(sample.rightArm, 1);
    const l = computeHandAndElbow(sample.leftArm, -1);
    assert.ok(r.elbow.x > 0.2, `Right elbow clipped ribs at step ${i}: x=${r.elbow.x.toFixed(3)}`);
    assert.ok(l.elbow.x < -0.2, `Left elbow clipped ribs at step ${i}: x=${l.elbow.x.toFixed(3)}`);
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

test('Flight Safe Landing Zone uses higher flight altitude and balanced ~1.5s post-touchdown dodge buffer', () => {
  assert.equal(POWERUP_DEFS.flight.duration, 7.5);
  assert.ok(PLAYER_PHYSICS.flightAltitude >= 7.5);

  const zone = computeSafeLandingZone({
    currentDistance: 300,
    flightRemaining: POWERUP_DEFS.flight.duration,
    flightSpeed: 22,
  });
  const expectedFlightEnd = 300 + POWERUP_DEFS.flight.duration * 22; // 465m

  assert.ok(zone.startDistance < expectedFlightEnd);
  assert.ok(
    zone.endDistance >= expectedFlightEnd + 22 && zone.endDistance <= expectedFlightEnd + 55,
    `Expected balanced ~1.5s post-touchdown runway, got ${zone.endDistance - expectedFlightEnd}m`
  );
  assert.equal(isDistanceInSafeLandingZone(expectedFlightEnd, zone), true);
  assert.equal(isDistanceInSafeLandingZone(expectedFlightEnd + 18, zone), true);
  assert.equal(isDistanceInSafeLandingZone(350, zone), false);
  assert.equal(isDistanceInSafeLandingZone(zone.endDistance + 15, zone), false);

  // Span overlap catches obstacles/coins touching either edge of the safe zone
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

test('occasional jump flip stays varied, never repeats consecutively, and never triggers on hoverboard', () => {
  assert.equal(
    shouldTriggerJumpFlip({
      hasHoverboard: true,
      isHighJump: false,
      previousWasFlip: false,
      rng: () => 0.01,
    }),
    false
  );
  assert.equal(
    shouldTriggerJumpFlip({
      hasHoverboard: false,
      isHighJump: true,
      previousWasFlip: true,
      rng: () => 0.01,
    }),
    false
  );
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
      rng: () => 0.7,
    }),
    false
  );
  assert.equal(
    shouldTriggerJumpFlip({
      hasHoverboard: false,
      isHighJump: true,
      previousWasFlip: false,
      rng: () => 0.42,
    }),
    true
  );
});

test('anime speed lines intensity stays zero when idle/paused and scales dynamically on launch, flight, and high speed', () => {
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
    speedRatio: 0,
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

  assert.ok(launch >= 0.7 && launch <= 1);
  assert.equal(cruiseStart, 0);
  assert.ok(highSpeed > 0.4 && highSpeed <= 1);
  assert.ok(flight > 0.5 && flight <= 1);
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

test('progressive difficulty curve scales smoothly with clear fair caps across distance and score', () => {
  const d0 = computeDifficultyFactor(0, 0);
  const d400 = computeDifficultyFactor(400, 120);
  const d1200 = computeDifficultyFactor(1200, 600);
  const d3000 = computeDifficultyFactor(3000, 5000);
  const d9000 = computeDifficultyFactor(9000, 50000);

  assert.equal(d0, 0);
  assert.ok(d0 < d400 && d400 < d1200 && d1200 < d3000);
  assert.equal(d3000, 1);
  assert.equal(d9000, 1, 'Difficulty factor must be strictly capped at 1');

  // Inter-pattern gap tightens gradually from 16.5m to a fair 9.5m minimum floor
  const gap0 = computeInterPatternGap(0);
  const gap800 = computeInterPatternGap(800);
  const gap5000 = computeInterPatternGap(5000);
  assert.equal(gap0, 16.5);
  assert.ok(gap800 < gap0 && gap800 > gap5000);
  assert.equal(gap5000, 9.5, 'Inter-pattern gap must never shrink below fair 9.5m floor');

  // Oncoming vehicle extra speed stays 1.0 early and caps cleanly at 1.25 late-game
  assert.equal(computeOncomingVehicleSpeedMultiplier(100), 1.0);
  assert.ok(computeOncomingVehicleSpeedMultiplier(1000) > 1.05);
  assert.equal(computeOncomingVehicleSpeedMultiplier(5000), 1.25);

  // Smooth tier weights: 100% easy early, smoothly blends medium & hard, caps hard at 52%
  const wEarly = computePatternTierWeights(100);
  assert.equal(wEarly.easy, 1);
  assert.equal(wEarly.medium, 0);
  assert.equal(wEarly.hard, 0);

  const wMid = computePatternTierWeights(450);
  assert.ok(wMid.easy > 0 && wMid.medium > 0.3 && wMid.hard === 0);

  const wLate = computePatternTierWeights(3000);
  assert.ok(Math.abs(wLate.hard - 0.52) < 1e-6);
  assert.ok(wLate.medium > 0.35 && wLate.easy > 0.04);
  assert.ok(Math.abs(wLate.easy + wLate.medium + wLate.hard - 1) < 1e-6);

  // Expanded pattern catalog (19 patterns) are all 100% solvable
  assert.ok(OBSTACLE_PATTERNS.length >= 19);
  for (const p of OBSTACLE_PATTERNS) {
    assert.equal(isRowSolvable(p.obstacles), true, `Pattern ${p.id} must be solvable`);
  }
});

test('distance-based superpower spacing prevents back-to-back or clustered power-ups while keeping regular values flowing', () => {
  // Spacing strictly stays within balanced 170m..255m window
  const sEarlyMin = computeNextPowerUpSpacing(0, () => 0);
  const sEarlyMax = computeNextPowerUpSpacing(0, () => 0.999);
  const sLateMin = computeNextPowerUpSpacing(3000, () => 0);
  const sLateMax = computeNextPowerUpSpacing(3000, () => 0.999);

  assert.equal(sEarlyMin, 170);
  assert.equal(sEarlyMax, 220);
  assert.equal(sLateMin, 205);
  assert.equal(sLateMax, 255);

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

test('3-stage side collision escalation brings «الغفلة» closer on 1st and 2nd hits, causes shadow-consumed loss on 3rd, and recovers via positive values', () => {
  const hit1 = evaluateSideCollisionEscalation(0);
  assert.equal(hit1.fatal, false);
  assert.equal(hit1.nextStage, 1);
  assert.ok(hit1.closeness > 0.3 && hit1.closeness < 0.6);

  const hit2 = evaluateSideCollisionEscalation(hit1.nextStage);
  assert.equal(hit2.fatal, false);
  assert.equal(hit2.nextStage, 2);
  assert.ok(hit2.closeness > hit1.closeness && hit2.closeness >= 0.85);

  const hit3 = evaluateSideCollisionEscalation(hit2.nextStage);
  assert.equal(hit3.fatal, true);
  assert.equal(hit3.nextStage, 3);
  assert.ok(hit3.closeness > 1.0);

  // Closeness and visual shadow intensity strictly escalate from stage 0 -> 1 -> 2 -> 3
  const c0 = computeChaserCloseness(0, 0);
  const c1 = computeChaserCloseness(1, 0);
  const c2 = computeChaserCloseness(2, 0);
  const c3 = computeChaserCloseness(3, 0);
  assert.equal(c0, 0);
  assert.ok(c1 > c0 && c2 > c1 && c3 > c2);

  const i0 = computeGhaflaShadowIntensity(0, 0);
  const i1 = computeGhaflaShadowIntensity(1, 0);
  const i2 = computeGhaflaShadowIntensity(2, 0);
  const i3 = computeGhaflaShadowIntensity(3, 0);
  assert.equal(i0, 0);
  assert.ok(i1 >= 0.4 && i1 <= 0.6);
  assert.ok(i2 > i1 && i2 >= 0.8);
  assert.equal(i3, 1.0);
  assert.ok(SHADOW_LOSS_SEQUENCE_DURATION_S >= 2.2);

  // Collecting 3 positive values steps stage 2 back to stage 1, then another 3 hides «الغفلة» completely
  const r1 = applyChaserPositiveRecovery(2, 0);
  assert.equal(r1.nextStage, 2);
  assert.equal(r1.nextCounter, 1);
  assert.equal(r1.chaserActive, true);

  const r2 = applyChaserPositiveRecovery(r1.nextStage, r1.nextCounter);
  assert.equal(r2.nextStage, 2);
  assert.equal(r2.nextCounter, 2);
  assert.equal(r2.chaserActive, true);

  const r3 = applyChaserPositiveRecovery(r2.nextStage, r2.nextCounter);
  assert.equal(r3.nextStage, 1);
  assert.equal(r3.nextCounter, 0);
  assert.equal(r3.chaserActive, true);

  const r4 = applyChaserPositiveRecovery(1, 2);
  assert.equal(r4.nextStage, 0);
  assert.equal(r4.nextCounter, 0);
  assert.equal(r4.chaserActive, false);
});

test('Ghafla shadow gradually falls behind and fades out over 10s of clean running', () => {
  assert.equal(GHAFLA_OUTRUN_DURATION_S, 10.0);

  const s0 = computeGhaflaOutrunState(0);
  const s3 = computeGhaflaOutrunState(3.5);
  const s7 = computeGhaflaOutrunState(7.5);
  const s10 = computeGhaflaOutrunState(10.0);

  assert.equal(s0.fadeFactor, 1);
  assert.equal(s0.extraLagZ, 0);
  assert.equal(s0.cleared, false);

  assert.ok(s3.extraLagZ > s0.extraLagZ);
  assert.ok(s7.extraLagZ > s3.extraLagZ && s7.fadeFactor < s3.fadeFactor);
  assert.equal(s10.fadeFactor, 0);
  assert.equal(s10.cleared, true);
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
