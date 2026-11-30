import * as THREE from 'three';
import { GAME_TUNING } from './config';
import type { CharacterCustomization, PlayerActionState } from './types';
import type { ProceduralTextures } from './ProceduralTextures';
import {
  advanceSynchronizedFlip,
  type AnimBlendState,
  type AnimWeights,
  computeRemainingAirtime,
  createInitialAnimWeights,
  evaluateHoverboardStance,
  evaluateHumanSprintGait,
  evaluateJumpPosePhases,
  evaluateLandingAbsorption,
  evaluateSmoothFlipProgress,
  HOVERBOARD_DECK_TOP_Y,
  shortestAngleDelta,
  stepAnimationWeights,
  wrapAngleNear,
} from './rules';

interface JointPose {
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
  lHipX: number;
  lHipY: number;
  lHipZ: number;
  lKneeX: number;
  lAnkleX: number;
  lAnkleZ: number;
  rHipX: number;
  rHipY: number;
  rHipZ: number;
  rKneeX: number;
  rAnkleX: number;
  rAnkleZ: number;
  lShPosY: number;
  lShPosZ: number;
  lShX: number;
  lShY: number;
  lShZ: number;
  lElbX: number;
  lElbZ: number;
  rShPosY: number;
  rShPosZ: number;
  rShX: number;
  rShY: number;
  rShZ: number;
  rElbX: number;
  rElbZ: number;
}

function createZeroPose(): JointPose {
  return {
    hipX: 0,
    hipY: 0,
    hipRotX: 0,
    hipRotY: 0,
    hipRotZ: 0,
    torsoRotX: 0,
    torsoRotY: 0,
    torsoRotZ: 0,
    chestRotX: 0,
    chestRotY: 0,
    chestRotZ: 0,
    headRotX: 0,
    headRotY: 0,
    lHipX: 0,
    lHipY: 0,
    lHipZ: 0,
    lKneeX: 0,
    lAnkleX: 0,
    lAnkleZ: 0,
    rHipX: 0,
    rHipY: 0,
    rHipZ: 0,
    rKneeX: 0,
    rAnkleX: 0,
    rAnkleZ: 0,
    lShPosY: 0.232,
    lShPosZ: 0,
    lShX: 0,
    lShY: 0,
    lShZ: 0,
    lElbX: 0,
    lElbZ: 0,
    rShPosY: 0.232,
    rShPosZ: 0,
    rShX: 0,
    rShY: 0,
    rShZ: 0,
    rElbX: 0,
    rElbZ: 0,
  };
}

function resetPose(p: JointPose): void {
  p.hipX = 0;
  p.hipY = 0;
  p.hipRotX = 0;
  p.hipRotY = 0;
  p.hipRotZ = 0;
  p.torsoRotX = 0;
  p.torsoRotY = 0;
  p.torsoRotZ = 0;
  p.chestRotX = 0;
  p.chestRotY = 0;
  p.chestRotZ = 0;
  p.headRotX = 0;
  p.headRotY = 0;
  p.lHipX = 0;
  p.lHipY = 0;
  p.lHipZ = 0;
  p.lKneeX = 0;
  p.lAnkleX = 0;
  p.lAnkleZ = 0;
  p.rHipX = 0;
  p.rHipY = 0;
  p.rHipZ = 0;
  p.rKneeX = 0;
  p.rAnkleX = 0;
  p.rAnkleZ = 0;
  p.lShPosY = 0;
  p.lShPosZ = 0;
  p.lShX = 0;
  p.lShY = 0;
  p.lShZ = 0;
  p.lElbX = 0;
  p.lElbZ = 0;
  p.rShPosY = 0;
  p.rShPosZ = 0;
  p.rShX = 0;
  p.rShY = 0;
  p.rShZ = 0;
  p.rElbX = 0;
  p.rElbZ = 0;
}

function accumulatePose(out: JointPose, src: JointPose, w: number): void {
  out.hipX += src.hipX * w;
  out.hipY += src.hipY * w;
  out.hipRotX += src.hipRotX * w;
  out.hipRotY += src.hipRotY * w;
  out.hipRotZ += src.hipRotZ * w;
  out.torsoRotX += src.torsoRotX * w;
  out.torsoRotY += src.torsoRotY * w;
  out.torsoRotZ += src.torsoRotZ * w;
  out.chestRotX += src.chestRotX * w;
  out.chestRotY += src.chestRotY * w;
  out.chestRotZ += src.chestRotZ * w;
  out.headRotX += src.headRotX * w;
  out.headRotY += src.headRotY * w;
  out.lHipX += src.lHipX * w;
  out.lHipY += src.lHipY * w;
  out.lHipZ += src.lHipZ * w;
  out.lKneeX += src.lKneeX * w;
  out.lAnkleX += src.lAnkleX * w;
  out.lAnkleZ += src.lAnkleZ * w;
  out.rHipX += src.rHipX * w;
  out.rHipY += src.rHipY * w;
  out.rHipZ += src.rHipZ * w;
  out.rKneeX += src.rKneeX * w;
  out.rAnkleX += src.rAnkleX * w;
  out.rAnkleZ += src.rAnkleZ * w;
  out.lShPosY += src.lShPosY * w;
  out.lShPosZ += src.lShPosZ * w;
  out.lShX += src.lShX * w;
  out.lShY += src.lShY * w;
  out.lShZ += src.lShZ * w;
  out.lElbX += src.lElbX * w;
  out.lElbZ += src.lElbZ * w;
  out.rShPosY += src.rShPosY * w;
  out.rShPosZ += src.rShPosZ * w;
  out.rShX += src.rShX * w;
  out.rShY += src.rShY * w;
  out.rShZ += src.rShZ * w;
  out.rElbX += src.rElbX * w;
  out.rElbZ += src.rElbZ * w;
}

interface MotionStreakItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
}

/**
 * Realistic composite articulated 3D male runner seen STRICTLY from behind.
 * Features anatomically sculpted male proportions, woven athletic fabric bump
 * materials, biomechanical gait with horizon-stabilized head & counter-rotated
 * pelvis/shoulders, multi-state normalized animation blending (idle, run, jump,
 * double-jump, slide, gameover), and kinetic motion VFX (air-ripple rings &
 * aerodynamic slipstream streaks). No facial features are ever exposed or framed.
 */
export class PlayerCharacter {
  public readonly root = new THREE.Group();
  private readonly bodyPivot = new THREE.Group();
  private readonly hips = new THREE.Group();
  private readonly torso = new THREE.Group();
  private readonly upperChest = new THREE.Group();
  private readonly headGroup = new THREE.Group();

  private readonly leftShoulder = new THREE.Group();
  private readonly leftElbow = new THREE.Group();
  private readonly rightShoulder = new THREE.Group();
  private readonly rightElbow = new THREE.Group();

  private readonly leftHip = new THREE.Group();
  private readonly leftKnee = new THREE.Group();
  private readonly leftAnkle = new THREE.Group();
  private readonly rightHip = new THREE.Group();
  private readonly rightKnee = new THREE.Group();
  private readonly rightAnkle = new THREE.Group();

  private readonly backpackGroup = new THREE.Group();
  private readonly capGroup = new THREE.Group();
  private readonly lowCapGroup = new THREE.Group();
  private readonly sunglassesGroup = new THREE.Group();
  private readonly headbandGroup = new THREE.Group();
  private readonly headbandTailL = new THREE.Group();
  private readonly headbandTailR = new THREE.Group();
  private readonly hoodGroup = new THREE.Group();
  private readonly shortCombedHairGroup = new THREE.Group();
  private readonly curlyHairGroup = new THREE.Group();
  private readonly shirtStripeGroup = new THREE.Group();
  private readonly jacketDetailsGroup = new THREE.Group();
  private readonly vestOverlay = new THREE.Group();
  private readonly collarRing = new THREE.Group();
  private readonly bareArmMeshes: THREE.Mesh[] = [];
  private readonly shortSleeveCuffMeshes: THREE.Mesh[] = [];
  private readonly longSleeveCuffMeshes: THREE.Mesh[] = [];
  private readonly hoverboardGroup = new THREE.Group();
  private readonly hoverWheels: THREE.Mesh[] = [];
  private readonly hoverboardDeckMat: THREE.MeshStandardMaterial;
  private readonly hoverboardTrimMat: THREE.MeshStandardMaterial;
  private readonly hoverboardGlowMat: THREE.MeshBasicMaterial;
  private readonly flightAuraGroup = new THREE.Group();
  private readonly jetpackGroup = new THREE.Group();
  private readonly jetFlameOuterL: THREE.Mesh;
  private readonly jetFlameOuterR: THREE.Mesh;
  private readonly jetFlameMidL: THREE.Mesh;
  private readonly jetFlameMidR: THREE.Mesh;
  private readonly jetFlameInnerL: THREE.Mesh;
  private readonly jetFlameInnerR: THREE.Mesh;
  private readonly jetFlameOuterMat: THREE.MeshBasicMaterial;
  private readonly jetFlameMidMat: THREE.MeshBasicMaterial;
  private readonly jetFlameInnerMat: THREE.MeshBasicMaterial;
  private readonly jetCoreMat: THREE.MeshStandardMaterial;

  // «التواضع» Giant Glowing Cartoony Shoes (attached to ankles, hidden when inactive)
  private readonly normalShoeGroups: THREE.Group[] = [];
  private readonly superShoeGroups: THREE.Group[] = [];
  private readonly superShoeUpperMat: THREE.MeshStandardMaterial;
  private readonly superShoeSoleMat: THREE.MeshStandardMaterial;
  private readonly superShoeStripeMat: THREE.MeshStandardMaterial;

  // «الصدقة» Floating glowing ×2 badge beside the runner
  private readonly multiplierBadge: THREE.Sprite;
  private readonly multiplierBadgeMat: THREE.SpriteMaterial;
  private multiplierPopScale = 0;

  // Anime Dizzy Stars halo above head (triggered on side obstacle graze)
  private readonly dizzyGroup = new THREE.Group();
  private readonly dizzyStars: THREE.Mesh[] = [];
  private readonly dizzyStarMat: THREE.MeshStandardMaterial;
  private readonly dizzyRingMat: THREE.MeshBasicMaterial;
  private dizzyTimer = 0;
  private dizzyDuration = 2.1;

  // Power-up visual auras
  private readonly shieldAura: THREE.Mesh;
  private readonly magnetRingA: THREE.Mesh;
  private readonly magnetRingB: THREE.Mesh;
  private readonly focusRing: THREE.Mesh;
  private readonly highJumpRing: THREE.Mesh;
  private readonly dominantAuraRing: THREE.Mesh;
  private readonly dominantAuraMat: THREE.MeshBasicMaterial;
  private readonly contactShadow: THREE.Mesh;

  // Movement VFX: expanding 3D air-wave rings & kinetic slipstream wind streaks
  private readonly airWaveOuter: THREE.Mesh;
  private readonly airWaveOuterMat: THREE.MeshBasicMaterial;
  private readonly airWaveInner: THREE.Mesh;
  private readonly airWaveInnerMat: THREE.MeshBasicMaterial;
  private airWaveTimer = 0;
  private airWaveDuration = 0.34;
  private airWaveLocalY = 0.08;
  private powerSurgeTimer = 0;
  private powerSurgeHex = 0x2dd4bf;
  private launchBurstTimer = 0;
  private readonly motionStreaks: MotionStreakItem[] = [];
  private laneCutPulse = 0;
  private laneCutDir = 0;
  private userWantsBackpack = false;

  // Shared materials updated dynamically when customizing
  private readonly primaryClothMat: THREE.MeshStandardMaterial;
  private readonly secondaryClothMat: THREE.MeshStandardMaterial;
  private readonly shirtStripeMat: THREE.MeshStandardMaterial;
  private readonly cuffTrimMat: THREE.MeshStandardMaterial;
  private readonly accentTrimMat: THREE.MeshStandardMaterial;
  private readonly pantsMat: THREE.MeshStandardMaterial;
  private readonly sockMat: THREE.MeshStandardMaterial;
  private readonly shoeMat: THREE.MeshStandardMaterial;
  private readonly shoeSoleMat: THREE.MeshStandardMaterial;
  private readonly shoeTreadMat: THREE.MeshStandardMaterial;
  private readonly skinMat: THREE.MeshStandardMaterial;
  private readonly hairMat: THREE.MeshStandardMaterial;
  private readonly hairFadeMat: THREE.MeshStandardMaterial;
  private readonly packMat: THREE.MeshStandardMaterial;

  private runPhase = 0;
  private lastStepIndex = 0;
  private squashX = 1;
  private squashY = 1;
  private jumpTakeoffElapsed = 1;
  private landingDip = 0;
  private landingAbsorbProgress = 1;
  private landingAbsorbDuration: number = GAME_TUNING.animation.landingAbsorbDurationS;
  private landingAbsorbIntensity = 0;
  private doubleJumpImpulse = 0;
  private jumpFlipActive = false;
  private jumpFlipProgress = 0;
  private jumpFlipDuration = 0.52;
  private jumpFlipDirection: 1 | -1 = 1;
  private jumpFlipApexFired = false;
  private rollProgress = 0;
  private rollDuration: number = GAME_TUNING.physics.slideDuration;
  private isDiveRoll = false;
  private rollTrailActive = false;
  private readonly spinTrailArc: THREE.Mesh;
  private readonly spinTrailMat: THREE.MeshBasicMaterial;
  private sideBrushImpulse = 0;
  private hitFlashTimer = 0;
  private staggerTime = 0;

  // «الغفلة» 3rd side-hit shadow-consumption blackout, rising smoke, & collapse state
  private shadowConsumeActive = false;
  private shadowConsumeProgress = 0;
  private shadowFallProgress = 0;
  private readonly shadowSmokeGroup = new THREE.Group();
  private readonly shadowSmokePuffs: {
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    phase: number;
    angle: number;
    radius: number;
    bandOffset: number;
  }[] = [];
  private readonly shadowSavedMats = new Map<
    THREE.MeshStandardMaterial,
    {
      color: THREE.Color;
      emissive: THREE.Color;
      emissiveIntensity: number;
      roughness: number;
      metalness: number;
      tierStart: number;
    }
  >();
  private readonly shadowBlackColor = new THREE.Color(0x010102);
  private readonly shadowEmissiveColor = new THREE.Color(0x000000);

  // Multi-state normalized animation weights & zero-GC reusable pose buffers
  private animWeights: AnimWeights = createInitialAnimWeights('idle');
  private readonly poseIdle = createZeroPose();
  private readonly poseRun = createZeroPose();
  private readonly poseJump = createZeroPose();
  private readonly poseDoubleJump = createZeroPose();
  private readonly poseSlide = createZeroPose();
  private readonly poseFlight = createZeroPose();
  private readonly poseHoverboard = createZeroPose();
  private readonly poseHoverboardSlide = createZeroPose();
  private readonly poseGameOver = createZeroPose();
  private readonly blendedPose = createZeroPose();

  constructor(textures: ProceduralTextures, initial: CharacterCustomization) {
    const fabricBump = textures.getFabricBumpTexture();
    // Sleek, slightly shorter silhouette (~11% shorter than 1.15) for crisp proportions & clear forward road view
    this.root.scale.setScalar(1.02);

    this.hoverboardDeckMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.28,
      metalness: 0.52,
    });
    this.hoverboardTrimMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.65,
    });
    this.hoverboardGlowMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.primaryClothMat = new THREE.MeshStandardMaterial({
      color: initial.primaryColor,
      roughness: 0.84,
      metalness: 0.03,
      bumpMap: fabricBump,
      bumpScale: 0.012,
    });
    this.secondaryClothMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initial.primaryColor).multiplyScalar(0.84),
      roughness: 0.88,
      metalness: 0.02,
      bumpMap: fabricBump,
      bumpScale: 0.015,
    });
    this.shirtStripeMat = new THREE.MeshStandardMaterial({
      color: initial.shirtStripeColor ?? '#f5f5f5',
      roughness: 0.82,
      metalness: 0.02,
      bumpMap: fabricBump,
      bumpScale: 0.01,
    });
    this.cuffTrimMat = new THREE.MeshStandardMaterial({
      color: initial.cuffColor ?? '#f5f5f5',
      roughness: 0.84,
      metalness: 0.02,
      bumpMap: fabricBump,
      bumpScale: 0.01,
    });
    this.accentTrimMat = new THREE.MeshStandardMaterial({
      color: initial.accentColor,
      roughness: 0.38,
      metalness: 0.24,
    });
    this.pantsMat = new THREE.MeshStandardMaterial({
      color: initial.pantsColor,
      roughness: 0.88,
      metalness: 0.02,
      bumpMap: fabricBump,
      bumpScale: 0.014,
    });
    this.sockMat = new THREE.MeshStandardMaterial({
      color: 0xf0eee9,
      roughness: 0.9,
      metalness: 0.01,
    });
    this.shoeMat = new THREE.MeshStandardMaterial({
      color: initial.shoeColor,
      roughness: 0.62,
      metalness: 0.06,
      bumpMap: fabricBump,
      bumpScale: 0.008,
    });
    this.shoeSoleMat = new THREE.MeshStandardMaterial({
      color: 0xf4f2ec,
      roughness: 0.72,
      metalness: 0.03,
    });
    this.shoeTreadMat = new THREE.MeshStandardMaterial({
      color: 0x1d2024,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.skinMat = new THREE.MeshStandardMaterial({
      color: initial.skinColor ?? '#cfa07a',
      roughness: 0.68,
      metalness: 0.02,
    });
    this.hairMat = new THREE.MeshStandardMaterial({
      color: initial.hairColor ?? '#2c1e16',
      roughness: 0.9,
      metalness: 0.02,
    });
    this.hairFadeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initial.hairColor ?? '#2c1e16').multiplyScalar(1.25),
      roughness: 0.93,
      metalness: 0.01,
    });
    this.packMat = new THREE.MeshStandardMaterial({
      color: 0x1f252c,
      roughness: 0.74,
      metalness: 0.08,
      bumpMap: fabricBump,
      bumpScale: 0.016,
    });

    // Shared materials for «التواضع» Giant Glowing Stylized Sneakers (Conan-inspired!)
    this.superShoeUpperMat = new THREE.MeshStandardMaterial({
      color: 0x9333ea,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.68,
      roughness: 0.22,
      metalness: 0.28,
    });
    this.superShoeSoleMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.25,
      roughness: 0.16,
      metalness: 0.2,
    });
    this.superShoeStripeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.15,
      roughness: 0.16,
      metalness: 0.3,
    });

    this.root.add(this.bodyPivot);

    // Grounded contact shadow disc on track
    const shadowGeo = new THREE.CircleGeometry(0.7, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.025;
    this.root.add(this.contactShadow);

    // -------------------------------------------------------------------------
    // REALISTIC MALE ANATOMICAL RIG (Hips -> Sculpted Torso -> Trapezius -> Head)
    // -------------------------------------------------------------------------
    this.hips.position.set(0, 0.96, 0);
    this.bodyPivot.add(this.hips);

    // Sculpted male pelvis & athletic jogger seat (eliminates blockiness at hip joints)
    const pelvisCore = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.145, 0.11, 10, 16),
      this.pantsMat
    );
    pelvisCore.rotation.z = Math.PI / 2;
    pelvisCore.scale.set(0.96, 1.0, 0.8);
    pelvisCore.castShadow = true;
    this.hips.add(pelvisCore);

    // Subtle contoured athletic glute / rear seat volume for realistic rear silhouette
    [-0.085, 0.085].forEach((gx) => {
      const seat = new THREE.Mesh(
        new THREE.SphereGeometry(0.098, 12, 12),
        this.pantsMat
      );
      seat.position.set(gx, -0.025, 0.048);
      seat.scale.set(1.02, 1.15, 0.85);
      seat.castShadow = true;
      this.hips.add(seat);
    });

    // Athletic trouser waistband matching pants seamlessly
    const waistband = new THREE.Mesh(
      new THREE.CylinderGeometry(0.158, 0.162, 0.052, 16),
      this.pantsMat
    );
    waistband.position.y = 0.055;
    waistband.scale.set(1.04, 1, 0.76);
    this.hips.add(waistband);

    // 2-Segment Spine: Lower Lumbar (torso) -> Upper Thoracic Chest (upperChest)
    this.torso.position.set(0, 0.08, 0);
    this.hips.add(this.torso);

    // Lean athletic teen lower waist-to-ribcage taper
    const lowerTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.168, 0.148, 0.255, 16),
      this.primaryClothMat
    );
    lowerTorso.position.y = 0.132;
    lowerTorso.scale.set(1.04, 1, 0.7);
    lowerTorso.castShadow = true;
    this.torso.add(lowerTorso);

    // Shirt bottom hem trim (matches cuffTrimMat on Omar's black-trimmed yellow tee, or primary on others)
    const hemTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.158, 0.028, 16),
      this.cuffTrimMat
    );
    hemTrim.position.y = 0.012;
    hemTrim.scale.set(1.06, 1, 0.73);
    this.torso.add(hemTrim);

    // Upper Thoracic Chest & Shoulder Ribcage (counter-rotates smoothly against pelvis!)
    this.upperChest.position.set(0, 0.23, 0);
    this.torso.add(this.upperChest);

    const upperTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.194, 0.168, 0.285, 16),
      this.primaryClothMat
    );
    upperTorso.position.y = 0.16;
    upperTorso.scale.set(1.08, 1, 0.72);
    upperTorso.castShadow = true;
    this.upperChest.add(upperTorso);

    // Signature horizontal chest/back stripe for Mohammed (red+white) & Ali (blue+white)
    const chestStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.189, 0.181, 0.068, 18),
      this.shirtStripeMat
    );
    chestStripe.position.y = 0.135;
    chestStripe.scale.set(1.095, 1, 0.735);
    this.shirtStripeGroup.add(chestStripe);
    this.upperChest.add(this.shirtStripeGroup);

    // Natural sloped teen trapezius & shoulder line leading smoothly into neck
    const shoulderYoke = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.064, 0.24, 8, 14),
      this.primaryClothMat
    );
    shoulderYoke.rotation.z = Math.PI / 2;
    shoulderYoke.position.set(0, 0.242, 0.0);
    shoulderYoke.scale.set(0.76, 1.0, 0.9);
    shoulderYoke.castShadow = true;
    this.upperChest.add(shoulderYoke);

    const trapSlope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.074, 0.16, 0.095, 14),
      this.primaryClothMat
    );
    trapSlope.position.set(0, 0.305, -0.004);
    trapSlope.scale.set(1.06, 1, 0.68);
    this.upperChest.add(trapSlope);

    // Jacket-only seam & chevron accents (hidden when wearing clean short-sleeve T-shirt)
    [-0.16, 0.16].forEach((sx) => {
      const sidePanel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.036, 0.26, 10),
        this.secondaryClothMat
      );
      sidePanel.position.set(sx, 0.13, 0.0);
      sidePanel.scale.set(0.5, 1, 1.24);
      this.jacketDetailsGroup.add(sidePanel);
    });
    const centerSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.26, 0.012),
      this.secondaryClothMat
    );
    centerSeam.position.set(0, 0.14, 0.148);
    this.jacketDetailsGroup.add(centerSeam);
    const backStripeLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.02, 0.012),
      this.accentTrimMat
    );
    backStripeLeft.position.set(-0.06, 0.215, 0.156);
    backStripeLeft.rotation.z = 0.26;
    this.jacketDetailsGroup.add(backStripeLeft);
    const backStripeRight = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.02, 0.012),
      this.accentTrimMat
    );
    backStripeRight.position.set(0.06, 0.215, 0.156);
    backStripeRight.rotation.z = -0.26;
    this.jacketDetailsGroup.add(backStripeRight);
    this.upperChest.add(this.jacketDetailsGroup);

    // Clean crewneck T-shirt / athletic mock collar
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.094, 0.052, 16),
      this.primaryClothMat
    );
    collar.position.set(0, 0.336, 0.004);
    this.collarRing.add(collar);
    this.upperChest.add(this.collarRing);

    // Optional runner vest overlay panels
    const vestBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.34, 0.045),
      this.accentTrimMat
    );
    vestBack.position.set(0, 0.11, 0.142);
    this.vestOverlay.add(vestBack);
    this.upperChest.add(this.vestOverlay);

    // Head & Neck (facing -Z, stylized smooth head matching reference sheet — ZERO face exposed)
    this.headGroup.position.set(0, 0.355, -0.005);
    this.upperChest.add(this.headGroup);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.053, 0.064, 0.098, 14),
      this.skinMat
    );
    neck.position.set(0, 0.036, 0.004);
    neck.scale.set(0.95, 1, 1.04);
    this.headGroup.add(neck);

    const cranium = new THREE.Mesh(
      new THREE.SphereGeometry(0.114, 18, 16),
      this.skinMat
    );
    cranium.position.set(0, 0.16, 0);
    cranium.scale.set(0.89, 1.08, 0.98);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    // Realistic subtle ears framing the silhouette
    [-0.102, 0.102].forEach((ex) => {
      const ear = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 8, 8),
        this.skinMat
      );
      ear.position.set(ex, 0.148, 0.004);
      ear.scale.set(0.42, 1.15, 0.72);
      this.headGroup.add(ear);
    });

    // Hair Style 1: Short neat combed teen haircut (Mohammed & Ali base)
    const napeFade = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.117,
        18,
        14,
        0,
        Math.PI * 2,
        Math.PI * 0.34,
        Math.PI * 0.42
      ),
      this.hairFadeMat
    );
    napeFade.position.set(0, 0.156, 0.005);
    napeFade.rotation.x = 0.24;
    napeFade.scale.set(0.91, 1.05, 1.01);
    this.shortCombedHairGroup.add(napeFade);

    const crownHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.123, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
      this.hairMat
    );
    crownHair.position.set(0, 0.168, 0.006);
    crownHair.rotation.x = 0.22;
    crownHair.scale.set(0.93, 1.05, 1.03);
    crownHair.castShadow = true;
    this.shortCombedHairGroup.add(crownHair);
    this.headGroup.add(this.shortCombedHairGroup);

    // Hair Style 2: Textured short dark curly/coily hair (Omar)
    const curlyBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.122, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.64),
      this.hairMat
    );
    curlyBase.position.set(0, 0.17, 0.006);
    curlyBase.rotation.x = 0.18;
    curlyBase.scale.set(0.94, 1.06, 1.03);
    curlyBase.castShadow = true;
    this.curlyHairGroup.add(curlyBase);

    const curlGeo = new THREE.SphereGeometry(0.028, 7, 6);
    const curlCoords: [number, number, number][] = [
      [0, 0.292, 0.005],
      [-0.048, 0.28, 0.025],
      [0.048, 0.28, 0.025],
      [-0.048, 0.278, -0.032],
      [0.048, 0.278, -0.032],
      [0, 0.282, 0.056],
      [0, 0.28, -0.052],
      [-0.086, 0.245, 0.01],
      [0.086, 0.245, 0.01],
      [-0.082, 0.238, 0.06],
      [0.082, 0.238, 0.06],
      [-0.075, 0.24, -0.048],
      [0.075, 0.24, -0.048],
      [0, 0.248, 0.092],
      [-0.044, 0.235, 0.095],
      [0.044, 0.235, 0.095],
      [-0.092, 0.205, 0.045],
      [0.092, 0.205, 0.045],
      [0, 0.205, 0.112],
      [-0.052, 0.198, 0.106],
      [0.052, 0.198, 0.106],
      [-0.036, 0.155, 0.112],
      [0.036, 0.155, 0.112],
      [0, 0.145, 0.116],
    ];
    for (const [cx, cy, cz] of curlCoords) {
      const tuft = new THREE.Mesh(curlGeo, this.hairMat);
      tuft.position.set(cx, cy, cz);
      tuft.scale.set(1.08, 0.85, 1.05);
      this.curlyHairGroup.add(tuft);
    }
    this.curlyHairGroup.visible = false;
    this.headGroup.add(this.curlyHairGroup);

    // Signature Accessory 1 (Mohammed): Sleek black sunglasses with wraparound ear temples
    const glassesFrameMat = new THREE.MeshStandardMaterial({
      color: 0x101216,
      roughness: 0.2,
      metalness: 0.42,
    });
    const glassesLensMat = new THREE.MeshStandardMaterial({
      color: 0x090b0f,
      roughness: 0.08,
      metalness: 0.65,
    });
    [-0.046, 0.046].forEach((lx) => {
      const lens = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.025, 0.02, 6, 10),
        glassesLensMat
      );
      lens.rotation.z = Math.PI / 2;
      lens.position.set(lx, 0.168, -0.108);
      lens.scale.set(0.86, 1.0, 0.42);
      this.sunglassesGroup.add(lens);
    });
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.01, 0.01),
      glassesFrameMat
    );
    bridge.position.set(0, 0.172, -0.112);
    this.sunglassesGroup.add(bridge);
    [-0.103, 0.103].forEach((tx) => {
      const temple = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.013, 0.135),
        glassesFrameMat
      );
      temple.position.set(tx, 0.168, -0.045);
      this.sunglassesGroup.add(temple);
      const earHook = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.032, 0.014),
        glassesFrameMat
      );
      earHook.position.set(tx, 0.152, 0.018);
      this.sunglassesGroup.add(earHook);
    });
    this.sunglassesGroup.visible = false;
    this.headGroup.add(this.sunglassesGroup);

    // Signature Accessory 2 (Omar): Matte black wrapped cloth headband with fluttering rear tails
    const headbandMat = new THREE.MeshStandardMaterial({
      color: 0x14161a,
      roughness: 0.88,
      metalness: 0.03,
      bumpMap: fabricBump,
      bumpScale: 0.014,
    });
    const bandWrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.022, 10, 24),
      headbandMat
    );
    bandWrap.rotation.x = Math.PI / 2 + 0.08;
    bandWrap.position.set(0, 0.166, 0.002);
    bandWrap.scale.set(0.94, 1.02, 1.15);
    bandWrap.castShadow = true;
    this.headbandGroup.add(bandWrap);

    const bandKnot = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 10, 8),
      headbandMat
    );
    bandKnot.position.set(0, 0.156, 0.118);
    bandKnot.scale.set(1.15, 0.9, 0.85);
    this.headbandGroup.add(bandKnot);

    // Two articulated cloth tails hanging & fluttering cleanly behind Omar's head
    this.headbandTailL.position.set(-0.012, 0.152, 0.122);
    const tailMeshL = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.013, 0.105, 6, 8),
      headbandMat
    );
    tailMeshL.position.set(-0.008, -0.058, 0.012);
    tailMeshL.scale.set(1.15, 1.0, 0.48);
    tailMeshL.rotation.z = -0.18;
    this.headbandTailL.add(tailMeshL);
    this.headbandGroup.add(this.headbandTailL);

    this.headbandTailR.position.set(0.014, 0.15, 0.122);
    const tailMeshR = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, 0.085, 6, 8),
      headbandMat
    );
    tailMeshR.position.set(0.01, -0.048, 0.014);
    tailMeshR.scale.set(1.1, 1.0, 0.45);
    tailMeshR.rotation.z = 0.24;
    this.headbandTailR.add(tailMeshR);
    this.headbandGroup.add(this.headbandTailR);
    this.headbandGroup.visible = false;
    this.headGroup.add(this.headbandGroup);

    // Signature Accessory 3 (Ali): Low-profile dark navy/black baseball cap
    const lowCapMat = new THREE.MeshStandardMaterial({
      color: 0x181f2c,
      roughness: 0.78,
      metalness: 0.06,
      bumpMap: fabricBump,
      bumpScale: 0.01,
    });
    const lowCapDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.128, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      lowCapMat
    );
    lowCapDome.position.set(0, 0.172, 0.002);
    lowCapDome.scale.set(0.94, 1.02, 1.02);
    lowCapDome.castShadow = true;
    this.lowCapGroup.add(lowCapDome);

    const lowCapBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.118,
        0.128,
        0.014,
        16,
        1,
        false,
        Math.PI * 0.62,
        Math.PI * 0.76
      ),
      lowCapMat
    );
    lowCapBrim.position.set(0, 0.166, -0.078);
    lowCapBrim.rotation.x = 0.08;
    this.lowCapGroup.add(lowCapBrim);

    const lowCapButton = new THREE.Mesh(
      new THREE.SphereGeometry(0.013, 8, 8),
      lowCapMat
    );
    lowCapButton.position.set(0, 0.302, 0.002);
    this.lowCapGroup.add(lowCapButton);
    this.lowCapGroup.visible = false;
    this.headGroup.add(this.lowCapGroup);

    // Optional Sport Cap (customizable color cap)
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      this.primaryClothMat
    );
    capDome.position.set(0, 0.178, 0.004);
    this.capGroup.add(capDome);

    const capBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.122,
        0.132,
        0.015,
        14,
        1,
        false,
        Math.PI * 0.65,
        Math.PI * 0.7
      ),
      this.accentTrimMat
    );
    capBrim.position.set(0, 0.172, -0.075);
    this.capGroup.add(capBrim);

    const capButton = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 8, 8),
      this.accentTrimMat
    );
    capButton.position.set(0, 0.308, 0.004);
    this.capGroup.add(capButton);

    const capBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.123, 0.01, 8, 20, Math.PI * 0.8),
      this.accentTrimMat
    );
    capBand.rotation.x = Math.PI / 2;
    capBand.rotation.z = Math.PI * 0.1;
    capBand.position.set(0, 0.16, 0.008);
    this.capGroup.add(capBand);
    this.headGroup.add(this.capGroup);

    // Raised Hoodie Hood (realistic cloth drape from behind)
    const hoodShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 16, 14),
      this.primaryClothMat
    );
    hoodShell.position.set(0, 0.165, 0.02);
    hoodShell.scale.set(0.98, 1.12, 1.06);
    hoodShell.castShadow = true;
    this.hoodGroup.add(hoodShell);

    const hoodSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.24, 0.032),
      this.accentTrimMat
    );
    hoodSeam.position.set(0, 0.172, 0.154);
    this.hoodGroup.add(hoodSeam);
    this.headGroup.add(this.hoodGroup);

    // Sculpted ergonomic athletic backpack (optional, mounted on upperChest posterior +Z)
    this.backpackGroup.position.set(0, 0.09, 0.195);
    const packBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.122, 0.145, 8, 14),
      this.packMat
    );
    packBody.scale.set(1.1, 1.0, 0.56);
    packBody.castShadow = true;
    this.backpackGroup.add(packBody);

    const packPocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.125, 0.04),
      this.packMat
    );
    packPocket.position.set(0, -0.072, 0.06);
    this.backpackGroup.add(packPocket);

    const packReflector = new THREE.Mesh(
      new THREE.BoxGeometry(0.165, 0.018, 0.012),
      this.accentTrimMat
    );
    packReflector.position.set(0, 0.062, 0.064);
    this.backpackGroup.add(packReflector);

    [-0.126, 0.126].forEach((sx) => {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.32, 0.195),
        this.packMat
      );
      strap.position.set(sx, 0.04, -0.102);
      this.backpackGroup.add(strap);
    });
    this.upperChest.add(this.backpackGroup);

    // Articulated anatomically tapered teen arms & legs
    this.buildArm(this.leftShoulder, this.leftElbow, -0.222, -1);
    this.buildArm(this.rightShoulder, this.rightElbow, 0.222, 1);
    this.buildLeg(this.leftHip, this.leftKnee, this.leftAnkle, -0.098);
    this.buildLeg(this.rightHip, this.rightKnee, this.rightAnkle, 0.098);

    // -------------------------------------------------------------------------
    // MOVEMENT VFX: Sleek Expanding 3D Air-Ripple Rings + Kinetic Slipstream Streaks
    // -------------------------------------------------------------------------
    this.airWaveOuterMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.airWaveOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.59, 32),
      this.airWaveOuterMat
    );
    this.airWaveOuter.rotation.x = -Math.PI / 2;
    this.airWaveOuter.visible = false;
    this.root.add(this.airWaveOuter);

    this.airWaveInnerMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.airWaveInner = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.34, 28),
      this.airWaveInnerMat
    );
    this.airWaveInner.rotation.x = -Math.PI / 2;
    this.airWaveInner.visible = false;
    this.root.add(this.airWaveInner);

    // Curved sagittal motion-blur / whoosh trail arc for 360° jump flips & PS1 forward rolls
    this.spinTrailMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const spinArcGeo = new THREE.TorusGeometry(0.56, 0.045, 8, 28, Math.PI * 1.18);
    // Align torus into the YZ sagittal plane (so it wraps front-over-top-to-back along spin direction)
    spinArcGeo.rotateY(Math.PI / 2);
    this.spinTrailArc = new THREE.Mesh(spinArcGeo, this.spinTrailMat);
    this.spinTrailArc.visible = false;
    this.bodyPivot.add(this.spinTrailArc);

    // Subtle streamlined aerodynamic wind streaks flanking the runner
    const streakGeo = new THREE.PlaneGeometry(0.038, 1.05);
    streakGeo.rotateX(Math.PI / 2);
    const streakDefs = [
      { x: -0.44, y: 1.25, z: 0.45, phase: 0.0 },
      { x: 0.44, y: 1.18, z: 0.55, phase: 1.7 },
      { x: -0.34, y: 0.62, z: 0.5, phase: 3.1 },
      { x: 0.34, y: 0.72, z: 0.42, phase: 4.5 },
    ];
    for (const sd of streakDefs) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf1f5f9,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(streakGeo, mat);
      mesh.position.set(sd.x, sd.y, sd.z);
      mesh.visible = false;
      this.root.add(mesh);
      this.motionStreaks.push({
        mesh,
        mat,
        baseX: sd.x,
        baseY: sd.y,
        baseZ: sd.z,
        phase: sd.phase,
      });
    }

    // Power-up visual auras attached to player root
    this.shieldAura = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 22, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.58,
        transparent: true,
        opacity: 0.24,
        roughness: 0.14,
        metalness: 0.25,
        depthWrite: false,
      })
    );
    const shieldBandMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const shieldBandA = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.022, 8, 32),
      shieldBandMat
    );
    shieldBandA.rotation.x = Math.PI / 2;
    this.shieldAura.add(shieldBandA);
    const shieldBandB = new THREE.Mesh(
      new THREE.TorusGeometry(1.14, 0.016, 8, 32),
      shieldBandMat
    );
    shieldBandB.rotation.x = Math.PI / 3;
    shieldBandB.rotation.y = Math.PI / 5;
    this.shieldAura.add(shieldBandB);

    this.shieldAura.position.y = 1.02;
    this.shieldAura.visible = false;
    this.root.add(this.shieldAura);

    // Sleek turquoise + gold dual magnet aura rings for unmistakable visual identity
    const ringGeo = new THREE.TorusGeometry(0.62, 0.02, 8, 28);
    const ringMatCyan = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.42,
      roughness: 0.22,
      metalness: 0.45,
      depthWrite: false,
    });
    const ringMatGold = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.68,
      transparent: true,
      opacity: 0.36,
      roughness: 0.22,
      metalness: 0.5,
      depthWrite: false,
    });
    this.magnetRingA = new THREE.Mesh(ringGeo, ringMatCyan);
    this.magnetRingA.position.y = 0.96;
    this.magnetRingA.visible = false;
    this.root.add(this.magnetRingA);

    this.magnetRingB = new THREE.Mesh(ringGeo, ringMatGold);
    this.magnetRingB.position.y = 0.96;
    this.magnetRingB.rotation.x = Math.PI / 2;
    this.magnetRingB.visible = false;
    this.root.add(this.magnetRingB);

    this.focusRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.76, 24),
      new THREE.MeshBasicMaterial({
        color: 0x818cf8,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.focusRing.rotation.x = -Math.PI / 2;
    this.focusRing.position.y = 0.05;
    this.focusRing.visible = false;
    this.root.add(this.focusRing);

    // Glowing violet spring aura beneath runner's shoes during «قفزات التواضع» (High Jump)
    this.highJumpRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.032, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 0.78,
        transparent: true,
        opacity: 0.56,
        roughness: 0.2,
        metalness: 0.35,
        depthWrite: false,
      })
    );
    this.highJumpRing.rotation.x = Math.PI / 2;
    this.highJumpRing.position.y = 0.14;
    this.highJumpRing.visible = false;
    this.root.add(this.highJumpRing);

    // Radiant superpower empowerment aura ring beneath runner (tinted to active superpower)
    this.dominantAuraMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.dominantAuraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.78, 32),
      this.dominantAuraMat
    );
    this.dominantAuraRing.rotation.x = -Math.PI / 2;
    this.dominantAuraRing.position.y = 0.06;
    this.dominantAuraRing.visible = false;
    this.root.add(this.dominantAuraRing);

    // Pooled soft feathered dark smoke wisps rising from feet to head when «الغفلة» enters inside the runner
    const smokeCanvas = document.createElement('canvas');
    smokeCanvas.width = 128;
    smokeCanvas.height = 128;
    const sCtx = smokeCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(5, 2, 10, 0.98)');
      grad.addColorStop(0.46, 'rgba(12, 4, 20, 0.82)');
      grad.addColorStop(0.76, 'rgba(42, 8, 22, 0.36)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const smokeTex = new THREE.CanvasTexture(smokeCanvas);
    smokeTex.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < 14; i++) {
      const isCrimsonTint = i % 4 === 3;
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: isCrimsonTint ? 0x6b1028 : 0x160a22,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.renderOrder = 6;
      this.shadowSmokeGroup.add(sprite);
      this.shadowSmokePuffs.push({
        sprite,
        mat,
        phase: (i / 14) * Math.PI * 2,
        angle: (i / 14) * Math.PI * 2,
        radius: 0.1 + (i % 3) * 0.08,
        bandOffset: (i / 14) * 0.56,
      });
    }
    this.shadowSmokeGroup.visible = false;
    this.root.add(this.shadowSmokeGroup);

    // Sculpted Pro 3D Hoverboard «زلاجة بر الوالدين» mounted inside bodyPivot
    // Flat grip-deck surface sits at EXACT y = HOVERBOARD_DECK_TOP_Y (0.175) so both shoe soles lock flush!
    const createBoardOutline = (halfW: number, halfL: number): THREE.Shape => {
      const s = new THREE.Shape();
      s.moveTo(0, halfL);
      s.bezierCurveTo(halfW * 0.72, halfL * 0.96, halfW, halfL * 0.62, halfW, halfL * 0.16);
      s.bezierCurveTo(halfW * 0.94, 0, halfW, -halfL * 0.16, halfW, -halfL * 0.62);
      s.bezierCurveTo(halfW * 0.72, -halfL * 0.96, halfW * 0.25, -halfL, 0, -halfL);
      s.bezierCurveTo(-halfW * 0.25, -halfL, -halfW * 0.72, -halfL * 0.96, -halfW, -halfL * 0.62);
      s.bezierCurveTo(-halfW, -halfL * 0.16, -halfW * 0.94, 0, -halfW, halfL * 0.16);
      s.bezierCurveTo(-halfW, halfL * 0.62, -halfW * 0.72, halfL * 0.96, 0, halfL);
      return s;
    };

    const deckGeom = new THREE.ExtrudeGeometry(createBoardOutline(0.245, 0.66), {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.015,
      bevelSegments: 4,
      curveSegments: 18,
    });
    const boardDeck = new THREE.Mesh(deckGeom, this.hoverboardDeckMat);
    boardDeck.rotation.x = -Math.PI / 2;
    // Top flat surface of ExtrudeGeometry (z = depth + bevelThickness = 0.044) maps to y = HOVERBOARD_DECK_TOP_Y
    boardDeck.position.y = HOVERBOARD_DECK_TOP_Y - 0.044;
    boardDeck.castShadow = true;
    boardDeck.receiveShadow = true;
    this.hoverboardGroup.add(boardDeck);

    // Textured dark matte grip-tape top pad inset flush on the riding surface
    const gripMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.94,
      metalness: 0.06,
    });
    const gripGeom = new THREE.ExtrudeGeometry(createBoardOutline(0.205, 0.57), {
      depth: 0.005,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 16,
    });
    const gripPad = new THREE.Mesh(gripGeom, gripMat);
    gripPad.rotation.x = -Math.PI / 2;
    gripPad.position.y = HOVERBOARD_DECK_TOP_Y - 0.004;
    gripPad.receiveShadow = true;
    this.hoverboardGroup.add(gripPad);

    // Luminous center spine & twin racing chevron stripes along grip surface
    const centerStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.058, 0.006, 1.12),
      this.hoverboardTrimMat
    );
    centerStripe.position.set(0, HOVERBOARD_DECK_TOP_Y + 0.002, 0);
    this.hoverboardGroup.add(centerStripe);

    [-0.125, 0.125].forEach((sx) => {
      const sidePin = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.005, 0.92),
        this.hoverboardTrimMat
      );
      sidePin.position.set(sx, HOVERBOARD_DECK_TOP_Y + 0.002, 0);
      this.hoverboardGroup.add(sidePin);
    });

    // Sculpted upturned aerodynamic nose & tail kicktails (visible silhouette during Ollie jumps!)
    const kickShape = new THREE.Shape();
    kickShape.moveTo(-0.18, 0);
    kickShape.quadraticCurveTo(-0.16, 0.16, 0, 0.21);
    kickShape.quadraticCurveTo(0.16, 0.16, 0.18, 0);
    kickShape.closePath();

    const kickGeom = new THREE.ExtrudeGeometry(kickShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 14,
    });

    const boardNose = new THREE.Mesh(kickGeom, this.hoverboardDeckMat);
    boardNose.rotation.x = -Math.PI / 2 + 0.34;
    boardNose.position.set(0, HOVERBOARD_DECK_TOP_Y - 0.032, -0.57);
    boardNose.castShadow = true;
    this.hoverboardGroup.add(boardNose);

    const noseTipTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.014, 8, 16, Math.PI),
      this.hoverboardTrimMat
    );
    noseTipTrim.rotation.x = -Math.PI / 2 + 0.34;
    noseTipTrim.position.set(0, HOVERBOARD_DECK_TOP_Y + 0.028, -0.68);
    this.hoverboardGroup.add(noseTipTrim);

    const boardTail = new THREE.Mesh(kickGeom, this.hoverboardDeckMat);
    boardTail.rotation.x = -Math.PI / 2 - 0.32;
    boardTail.rotation.z = Math.PI;
    boardTail.position.set(0, HOVERBOARD_DECK_TOP_Y - 0.032, 0.57);
    boardTail.castShadow = true;
    this.hoverboardGroup.add(boardTail);

    // Contoured glowing edge-trim rails hugging both flanks of the deck
    [-0.258, 0.258].forEach((rx) => {
      const rail = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.016, 0.94, 6, 10),
        this.hoverboardTrimMat
      );
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rx, HOVERBOARD_DECK_TOP_Y - 0.026, 0);
      this.hoverboardGroup.add(rail);
    });

    // Twin underside hover-repulsor turbine pods + glowing energy rings
    const podCoreMat = new THREE.MeshBasicMaterial({
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.92,
    });
    [-0.38, 0.38].forEach((pz) => {
      const podHousing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.165, 0.135, 0.056, 16),
        gripMat
      );
      podHousing.position.set(0, 0.092, pz);
      this.hoverboardGroup.add(podHousing);

      const podRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.148, 0.022, 10, 20),
        this.hoverboardTrimMat
      );
      podRing.rotation.x = Math.PI / 2;
      podRing.position.set(0, 0.068, pz);
      this.hoverboardGroup.add(podRing);

      const podCore = new THREE.Mesh(
        new THREE.CircleGeometry(0.115, 16),
        podCoreMat
      );
      podCore.rotation.x = Math.PI / 2;
      podCore.position.set(0, 0.062, pz);
      this.hoverboardGroup.add(podCore);
    });

    // 4 Stylized glowing underside hover-wheels/rollers tucked beneath deck (HOVERBOARD_DECK_TOP_Y unchanged!)
    const hoverWheelGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.048, 12);
    hoverWheelGeo.rotateZ(Math.PI / 2);
    const hoverHubGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.056, 8);
    hoverHubGeo.rotateZ(Math.PI / 2);
    const wheelTruckMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
    });
    [
      [-0.175, -0.42],
      [0.175, -0.42],
      [-0.175, 0.42],
      [0.175, 0.42],
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(hoverWheelGeo, wheelTruckMat);
      wheel.position.set(wx, 0.058, wz);
      const hub = new THREE.Mesh(hoverHubGeo, this.hoverboardTrimMat);
      wheel.add(hub);
      this.hoverboardGroup.add(wheel);
      this.hoverWheels.push(wheel);
    });
    [-0.42, 0.42].forEach((az) => {
      const axle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8),
        wheelTruckMat
      );
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, 0.068, az);
      this.hoverboardGroup.add(axle);
    });

    // Soft hovering under-glow cushion hovering above asphalt
    const boardThruster = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 24),
      this.hoverboardGlowMat
    );
    boardThruster.rotation.x = -Math.PI / 2;
    boardThruster.scale.set(0.72, 1.85, 1);
    boardThruster.position.y = 0.026;
    this.hoverboardGroup.add(boardThruster);
    this.hoverboardGroup.visible = false;
    this.bodyPivot.add(this.hoverboardGroup);

    // Floating Glowing «×2» Charity Badge mounted cleanly beside the runner's right shoulder
    const x2Canvas = document.createElement('canvas');
    x2Canvas.width = 256;
    x2Canvas.height = 256;
    const x2Ctx = x2Canvas.getContext('2d');
    if (x2Ctx) {
      const cx = 128;
      const cy = 128;
      const halo = x2Ctx.createRadialGradient(cx, cy, 18, cx, cy, 124);
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
      halo.addColorStop(0.55, 'rgba(245, 158, 11, 0.85)');
      halo.addColorStop(0.82, 'rgba(217, 119, 6, 0.35)');
      halo.addColorStop(1, 'rgba(217, 119, 6, 0)');
      x2Ctx.fillStyle = halo;
      x2Ctx.beginPath();
      x2Ctx.arc(cx, cy, 124, 0, Math.PI * 2);
      x2Ctx.fill();

      const discGrad = x2Ctx.createLinearGradient(44, 34, 212, 222);
      discGrad.addColorStop(0, '#fffbeb');
      discGrad.addColorStop(0.35, '#fde047');
      discGrad.addColorStop(0.8, '#f59e0b');
      discGrad.addColorStop(1, '#d97706');
      x2Ctx.fillStyle = discGrad;
      x2Ctx.beginPath();
      x2Ctx.arc(cx, cy, 86, 0, Math.PI * 2);
      x2Ctx.fill();

      x2Ctx.strokeStyle = '#ffffff';
      x2Ctx.lineWidth = 8;
      x2Ctx.beginPath();
      x2Ctx.arc(cx, cy, 86, 0, Math.PI * 2);
      x2Ctx.stroke();

      x2Ctx.textAlign = 'center';
      x2Ctx.textBaseline = 'middle';
      x2Ctx.font = '900 104px "Cairo", "Segoe UI", system-ui, sans-serif';
      x2Ctx.lineWidth = 13;
      x2Ctx.strokeStyle = '#78350f';
      x2Ctx.strokeText('×2', cx, cy + 5);
      x2Ctx.fillStyle = '#ffffff';
      x2Ctx.fillText('×2', cx, cy + 5);
    }
    const x2Tex = new THREE.CanvasTexture(x2Canvas);
    x2Tex.colorSpace = THREE.SRGBColorSpace;
    this.multiplierBadgeMat = new THREE.SpriteMaterial({
      map: x2Tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.multiplierBadge = new THREE.Sprite(this.multiplierBadgeMat);
    this.multiplierBadge.position.set(0.72, 1.56, 0.06);
    this.multiplierBadge.scale.set(0.76, 0.76, 1);
    this.multiplierBadge.renderOrder = 8;
    this.multiplierBadge.visible = false;
    this.root.add(this.multiplierBadge);

    // Sleek aerodynamic slipstream ribbons trailing behind shoulders during Jetpack Flight
    const streamMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const streamGeo = new THREE.PlaneGeometry(0.11, 1.35);
    [-0.24, 0.24].forEach((sx) => {
      const ribbon = new THREE.Mesh(streamGeo, streamMat);
      ribbon.position.set(sx, -0.18, 0.14);
      ribbon.rotation.x = 0.08;
      this.flightAuraGroup.add(ribbon);
    });
    const centerRibbon = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 1.55),
      streamMat
    );
    centerRibbon.position.set(0, -0.25, 0.17);
    this.flightAuraGroup.add(centerRibbon);
    this.flightAuraGroup.visible = false;
    this.upperChest.add(this.flightAuraGroup);

    // Sleek 3D Jetpack mounted on upper back during «طيران الإخلاص» (Flight)
    // FIXED: Twin 3-layer Red / Orange / Golden-Yellow flames erupt strictly from REAR nozzles (-Y -> +Z behind runner!)
    const jetBodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.25,
      metalness: 0.78,
    });
    const jetTrimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.48,
      roughness: 0.22,
      metalness: 0.85,
    });
    const jetNozzleMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.3,
      metalness: 0.86,
    });
    const nozzleGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
    });
    this.jetCoreMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.35,
      roughness: 0.16,
      metalness: 0.45,
    });
    // Vibrant 3-layer fiery rocket exhaust (Crimson Red outer -> Blazing Orange mid -> Hot Yellow-White core)
    this.jetFlameOuterMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.jetFlameMidMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    this.jetFlameInnerMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
    });

    const jetCenterHub = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.28, 0.12),
      jetBodyMat
    );
    this.jetpackGroup.add(jetCenterHub);

    const jetEnergyCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.048, 14),
      this.jetCoreMat
    );
    jetEnergyCore.rotation.x = Math.PI / 2;
    jetEnergyCore.position.set(0, 0.01, 0.06);
    this.jetpackGroup.add(jetEnergyCore);

    const jetTopBridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.042, 0.095),
      jetTrimMat
    );
    jetTopBridge.position.set(0, 0.115, 0.01);
    this.jetpackGroup.add(jetTopBridge);

    // Twin fuel cylinders, domes, mini aero winglets, flared rear nozzles, and TRUE REAR-FIRING 3-layer flames
    const tankGeo = new THREE.CylinderGeometry(0.072, 0.068, 0.34, 14);
    const domeGeo = new THREE.SphereGeometry(0.072, 12, 10);
    const collarGeo = new THREE.TorusGeometry(0.072, 0.015, 8, 16);
    const nozzleGeo = new THREE.CylinderGeometry(0.048, 0.072, 0.09, 14);
    const nozzleRingGeo = new THREE.TorusGeometry(0.056, 0.012, 8, 14);
    const wingGeo = new THREE.BoxGeometry(0.13, 0.028, 0.09);

    // Rotate ConeGeometry by PI FIRST so tip points -Y (REAR/DOWN away from head!),
    // then translate by -h/2 so wide hot base sits flush inside rear nozzle at y = 0 and tip streams to y = -h!
    const flameOuterGeo = new THREE.ConeGeometry(0.088, 0.72, 14);
    flameOuterGeo.rotateX(Math.PI);
    flameOuterGeo.translate(0, -0.36, 0);

    const flameMidGeo = new THREE.ConeGeometry(0.062, 0.54, 12);
    flameMidGeo.rotateX(Math.PI);
    flameMidGeo.translate(0, -0.27, 0);

    const flameInnerGeo = new THREE.ConeGeometry(0.036, 0.36, 10);
    flameInnerGeo.rotateX(Math.PI);
    flameInnerGeo.translate(0, -0.18, 0);

    const buildJetThruster = (
      side: -1 | 1
    ): { outer: THREE.Mesh; mid: THREE.Mesh; inner: THREE.Mesh } => {
      const tx = side * 0.122;
      const tank = new THREE.Mesh(tankGeo, jetBodyMat);
      tank.position.set(tx, 0, 0.02);
      tank.castShadow = true;
      this.jetpackGroup.add(tank);

      const dome = new THREE.Mesh(domeGeo, jetTrimMat);
      dome.position.set(tx, 0.17, 0.02);
      this.jetpackGroup.add(dome);

      const collar = new THREE.Mesh(collarGeo, jetTrimMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(tx, -0.05, 0.02);
      this.jetpackGroup.add(collar);

      const wing = new THREE.Mesh(wingGeo, jetTrimMat);
      wing.position.set(side * 0.22, 0.03, 0.03);
      wing.rotation.z = side * -0.28;
      this.jetpackGroup.add(wing);

      const nozzle = new THREE.Mesh(nozzleGeo, jetNozzleMat);
      nozzle.position.set(tx, -0.2, 0.02);
      this.jetpackGroup.add(nozzle);

      const glowRing = new THREE.Mesh(nozzleRingGeo, nozzleGlowMat);
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.set(tx, -0.242, 0.02);
      this.jetpackGroup.add(glowRing);

      // Zero mesh X-rotation: flame shoots strictly OUT THE REAR NOZZLE (-Y local -> +Z behind runner!)
      const outer = new THREE.Mesh(flameOuterGeo, this.jetFlameOuterMat);
      outer.position.set(tx, -0.238, 0.02);
      this.jetpackGroup.add(outer);

      const mid = new THREE.Mesh(flameMidGeo, this.jetFlameMidMat);
      mid.position.set(tx, -0.238, 0.02);
      this.jetpackGroup.add(mid);

      const inner = new THREE.Mesh(flameInnerGeo, this.jetFlameInnerMat);
      inner.position.set(tx, -0.238, 0.02);
      this.jetpackGroup.add(inner);

      return { outer, mid, inner };
    };

    const leftThruster = buildJetThruster(-1);
    const rightThruster = buildJetThruster(1);
    this.jetFlameOuterL = leftThruster.outer;
    this.jetFlameMidL = leftThruster.mid;
    this.jetFlameInnerL = leftThruster.inner;
    this.jetFlameOuterR = rightThruster.outer;
    this.jetFlameMidR = rightThruster.mid;
    this.jetFlameInnerR = rightThruster.inner;

    this.jetpackGroup.position.set(0, 0.1, 0.17);
    this.jetpackGroup.visible = false;
    this.upperChest.add(this.jetpackGroup);

    // Anime Dizzy Stars Halo (3 orbiting 4-point golden stars + delicate tilted swirl rings above head)
    const starShape = new THREE.Shape();
    const starPts = 4;
    for (let i = 0; i < starPts * 2; i++) {
      const r = i % 2 === 0 ? 0.068 : 0.026;
      const a = (i / (starPts * 2)) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(px, py);
      else starShape.lineTo(px, py);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 1,
    });
    starGeo.center();

    this.dizzyStarMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.65,
      transparent: true,
      opacity: 0,
    });
    this.dizzyRingMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const swirlRingA = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.009, 6, 28),
      this.dizzyRingMat
    );
    swirlRingA.rotation.x = Math.PI / 2 + 0.16;
    this.dizzyGroup.add(swirlRingA);

    const swirlRingB = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.007, 6, 24),
      this.dizzyRingMat
    );
    swirlRingB.rotation.x = Math.PI / 2 - 0.18;
    swirlRingB.position.y = 0.04;
    this.dizzyGroup.add(swirlRingB);

    for (let i = 0; i < 3; i++) {
      const star = new THREE.Mesh(starGeo, this.dizzyStarMat);
      this.dizzyGroup.add(star);
      this.dizzyStars.push(star);
    }

    this.dizzyGroup.position.set(0, 0.4, 0);
    this.dizzyGroup.visible = false;
    this.headGroup.add(this.dizzyGroup);

    this.applyCustomization(initial);
  }

  private buildArm(
    shoulder: THREE.Group,
    elbow: THREE.Group,
    xPos: number,
    sideSign: -1 | 1
  ): void {
    shoulder.position.set(xPos, 0.232, 0);
    this.upperChest.add(shoulder);

    // Sculpted deltoid shoulder cap & short-sleeve upper section
    const deltoid = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 12, 12),
      this.primaryClothMat
    );
    deltoid.scale.set(0.92, 1.04, 0.94);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const shortSleeveUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.051, 0.132, 12),
      this.primaryClothMat
    );
    shortSleeveUpper.position.y = -0.068;
    shortSleeveUpper.castShadow = true;
    shoulder.add(shortSleeveUpper);

    // Crisp short-sleeve contrast cuff (white for Mohammed & Ali, black for Omar)
    const shortSleeveCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.053, 0.052, 0.024, 12),
      this.cuffTrimMat
    );
    shortSleeveCuff.position.y = -0.134;
    shoulder.add(shortSleeveCuff);
    this.shortSleeveCuffMeshes.push(shortSleeveCuff);

    // Lower bicep (bare skin on short-sleeve tee, primary cloth on long-sleeve jacket)
    const lowerBicep = new THREE.Mesh(
      new THREE.CylinderGeometry(0.047, 0.043, 0.125, 12),
      this.skinMat
    );
    lowerBicep.position.y = -0.2;
    lowerBicep.castShadow = true;
    shoulder.add(lowerBicep);
    this.bareArmMeshes.push(lowerBicep);

    // Rounded elbow joint cap
    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.043, 10, 10),
      this.skinMat
    );
    elbowJoint.position.y = -0.268;
    shoulder.add(elbowJoint);
    this.bareArmMeshes.push(elbowJoint);

    elbow.position.set(0, -0.272, 0);
    shoulder.add(elbow);

    // Tapered forearm down to wrist
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.033, 0.228, 12),
      this.skinMat
    );
    forearm.position.y = -0.118;
    forearm.castShadow = true;
    elbow.add(forearm);
    this.bareArmMeshes.push(forearm);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.038, 0.034, 12),
      this.secondaryClothMat
    );
    cuff.position.y = -0.23;
    elbow.add(cuff);
    this.longSleeveCuffMeshes.push(cuff);

    const wrist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.031, 0.033, 0.032, 10),
      this.skinMat
    );
    wrist.position.y = -0.255;
    elbow.add(wrist);

    // Realistic cupped athletic running hand (palm + curled fingers + thumb)
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.285, -0.006);

    const palm = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.068, 0.058),
      this.skinMat
    );
    handGroup.add(palm);

    const curledFingers = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.02, 0.026, 6, 8),
      this.skinMat
    );
    curledFingers.position.set(-sideSign * 0.008, -0.032, -0.01);
    curledFingers.rotation.z = Math.PI / 2;
    handGroup.add(curledFingers);

    const thumb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, 0.024, 5, 6),
      this.skinMat
    );
    thumb.position.set(-sideSign * 0.02, -0.005, -0.024);
    thumb.rotation.x = 0.5;
    handGroup.add(thumb);

    elbow.add(handGroup);
  }

  private buildLeg(
    hip: THREE.Group,
    knee: THREE.Group,
    ankle: THREE.Group,
    xPos: number
  ): void {
    hip.position.set(xPos, -0.025, 0);
    this.hips.add(hip);

    // Anatomically tapered athletic thigh (wider upper quad/hamstring tapering to knee)
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.068, 0.4, 14),
      this.pantsMat
    );
    thigh.position.y = -0.21;
    thigh.scale.set(0.96, 1, 1.06);
    thigh.castShadow = true;
    hip.add(thigh);

    // Rounded knee joint sphere so high-flexion knees never crease harshly
    const kneeJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.066, 12, 12),
      this.pantsMat
    );
    kneeJoint.position.y = -0.42;
    hip.add(kneeJoint);

    knee.position.set(0, -0.425, 0);
    hip.add(knee);

    // Sculpted calf muscle (upper gastrocnemius curve tapering down to Achilles)
    const upperCalf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.066, 0.058, 0.18, 14),
      this.pantsMat
    );
    upperCalf.position.set(0, -0.095, 0.006);
    upperCalf.scale.set(0.94, 1, 1.06);
    upperCalf.castShadow = true;
    knee.add(upperCalf);

    const lowerShin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.042, 0.21, 12),
      this.pantsMat
    );
    lowerShin.position.set(0, -0.285, 0.0);
    lowerShin.castShadow = true;
    knee.add(lowerShin);

    // Clean trouser hem matching pants color (jeans / black / beige)
    const ankleCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.042, 0.042, 12),
      this.pantsMat
    );
    ankleCuff.position.y = -0.395;
    knee.add(ankleCuff);

    const sock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.038, 0.036, 12),
      this.sockMat
    );
    sock.position.y = -0.422;
    knee.add(sock);

    ankle.position.set(0, -0.44, 0);
    knee.add(ankle);

    // Contoured multi-part realistic running sneaker
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.015, -0.048);

    // Sculpted heel & collar cup
    const shoeHeel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.054, 0.088, 12),
      this.shoeMat
    );
    shoeHeel.position.set(0, 0.032, 0.072);
    shoeHeel.castShadow = true;
    shoeGroup.add(shoeHeel);

    // Midfoot upper
    const shoeMid = new THREE.Mesh(
      new THREE.BoxGeometry(0.104, 0.076, 0.14),
      this.shoeMat
    );
    shoeMid.position.set(0, 0.026, -0.008);
    shoeMid.castShadow = true;
    shoeGroup.add(shoeMid);

    // Rounded aerodynamic toe box
    const shoeToe = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 12, 10),
      this.shoeMat
    );
    shoeToe.position.set(0, 0.018, -0.082);
    shoeToe.scale.set(0.98, 0.68, 1.38);
    shoeToe.castShadow = true;
    shoeGroup.add(shoeToe);

    // Cushioned foam midsole wedge
    const shoeMidsole = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.054, 0.175, 8, 12),
      this.shoeSoleMat
    );
    shoeMidsole.rotation.x = Math.PI / 2;
    shoeMidsole.position.set(0, -0.014, -0.002);
    shoeMidsole.scale.set(1.04, 1.0, 0.42);
    shoeGroup.add(shoeMidsole);

    // Crisp colored sneaker side/sole stripe matching reference character trim (red / black / blue)
    const soleAccentBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.112, 0.016, 0.238),
      this.accentTrimMat
    );
    soleAccentBand.position.set(0, -0.014, -0.002);
    shoeGroup.add(soleAccentBand);

    // Dark rubber outsole tread
    const outsole = new THREE.Mesh(
      new THREE.BoxGeometry(0.108, 0.014, 0.265),
      this.shoeTreadMat
    );
    outsole.position.set(0, -0.034, -0.004);
    shoeGroup.add(outsole);

    // Rear heel stabilizer counter + pull-tab
    const heelCounter = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.052,
        0.056,
        0.044,
        12,
        1,
        false,
        -Math.PI * 0.45,
        Math.PI * 0.9
      ),
      this.accentTrimMat
    );
    heelCounter.position.set(0, 0.024, 0.076);
    shoeGroup.add(heelCounter);

    const pullTab = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.032, 0.014),
      this.accentTrimMat
    );
    pullTab.position.set(0, 0.076, 0.116);
    pullTab.rotation.x = 0.25;
    shoeGroup.add(pullTab);

    ankle.add(shoeGroup);
    this.normalShoeGroups.push(shoeGroup);

    // «التواضع» Giant Glowing Stylized Super Sneakers (Conan-inspired oversized glowing shoes!)
    // Mounted directly on each ankle so they animate 100% seamlessly with every stride, jump & landing!
    const superShoe = new THREE.Group();
    superShoe.position.set(0, -0.015, -0.068);

    const sHeel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.098, 0.155, 14),
      this.superShoeUpperMat
    );
    sHeel.position.set(0, 0.06, 0.11);
    sHeel.castShadow = true;
    superShoe.add(sHeel);

    const sMid = new THREE.Mesh(
      new THREE.BoxGeometry(0.195, 0.135, 0.24),
      this.superShoeUpperMat
    );
    sMid.position.set(0, 0.048, -0.015);
    sMid.castShadow = true;
    superShoe.add(sMid);

    // Chunky rounded cartoon toe cap
    const sToe = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 14, 12),
      this.shoeSoleMat
    );
    sToe.position.set(0, 0.032, -0.155);
    sToe.scale.set(1.02, 0.78, 1.38);
    sToe.castShadow = true;
    superShoe.add(sToe);

    // Thick glowing electric platform sole
    const sSole = new THREE.Mesh(
      new THREE.BoxGeometry(0.215, 0.062, 0.43),
      this.superShoeSoleMat
    );
    sSole.position.set(0, -0.028, -0.015);
    superShoe.add(sSole);

    // Glowing electric side energy strips & rear heel thruster bar (clearly readable from rear camera!)
    [-0.104, 0.104].forEach((sx) => {
      const bolt = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.042, 0.28),
        this.superShoeStripeMat
      );
      bolt.position.set(sx, 0.042, -0.02);
      superShoe.add(bolt);
    });

    const sHeelGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.055, 0.035),
      this.superShoeStripeMat
    );
    sHeelGlow.position.set(0, 0.045, 0.206);
    superShoe.add(sHeelGlow);

    const sCollarRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.018, 8, 16),
      this.superShoeSoleMat
    );
    sCollarRing.rotation.x = Math.PI / 2;
    sCollarRing.position.set(0, 0.132, 0.095);
    superShoe.add(sCollarRing);

    superShoe.visible = false;
    ankle.add(superShoe);
    this.superShoeGroups.push(superShoe);
  }

  public applyCustomization(c: CharacterCustomization): void {
    this.restoreShadowMaterials();
    this.primaryClothMat.color.set(c.primaryColor);
    this.secondaryClothMat.color.set(c.primaryColor).multiplyScalar(0.8);
    this.accentTrimMat.color.set(c.accentColor);
    this.pantsMat.color.set(c.pantsColor);
    this.shoeMat.color.set(c.shoeColor);
    this.skinMat.color.set(c.skinColor || '#cfa07a');
    this.hairMat.color.set(c.hairColor || '#2c1e16');
    this.hairFadeMat.color
      .set(c.hairColor || '#2c1e16')
      .lerp(new THREE.Color(c.skinColor || '#cfa07a'), 0.22);

    const isShortTee = c.outfitStyle === 'short_sleeve_tee';
    this.shirtStripeGroup.visible = isShortTee && Boolean(c.shirtStripeColor);
    if (c.shirtStripeColor) {
      this.shirtStripeMat.color.set(c.shirtStripeColor);
    }
    this.cuffTrimMat.color.set(
      isShortTee ? c.cuffColor || c.primaryColor : c.primaryColor
    );
    this.jacketDetailsGroup.visible = !isShortTee;

    // Bare teen forearms on short-sleeve T-shirt; full sleeves on jacket/hoodie/vest
    const armMat = isShortTee ? this.skinMat : this.primaryClothMat;
    for (const mesh of this.bareArmMeshes) {
      mesh.material = armMat;
    }
    for (const cuff of this.shortSleeveCuffMeshes) {
      cuff.visible = isShortTee;
    }
    for (const cuff of this.longSleeveCuffMeshes) {
      cuff.visible = !isShortTee;
    }

    this.vestOverlay.visible = c.outfitStyle === 'runner_vest';
    this.collarRing.visible = c.outfitStyle !== 'runner_vest';

    this.userWantsBackpack = c.backpack !== 'none';
    this.backpackGroup.visible = this.userWantsBackpack && !this.jetpackGroup.visible;
    if (c.backpack === 'slim_pack') {
      this.backpackGroup.scale.set(0.86, 0.88, 0.74);
    } else if (c.backpack === 'sport_bag') {
      this.backpackGroup.scale.set(1.06, 1.05, 1.08);
    }

    // Hair style switching (Omar's curly coily hair vs neat short combed hair)
    const isCurly = c.hairStyle === 'curly_short';
    this.curlyHairGroup.visible = isCurly;
    this.shortCombedHairGroup.visible = !isCurly;

    // Signature accessories (sunglasses / black headband / low dark cap / sport cap / hood)
    const showHood =
      c.accessory === 'hood_up' || c.outfitStyle === 'modest_hoodie';
    this.hoodGroup.visible = showHood;
    this.sunglassesGroup.visible = !showHood && c.accessory === 'sunglasses';
    this.headbandGroup.visible = !showHood && c.accessory === 'headband';
    this.lowCapGroup.visible = !showHood && c.accessory === 'low_cap';
    this.capGroup.visible = !showHood && c.accessory === 'sport_cap';

    // Hoverboard color styling
    const boardStyle = c.hoverboardStyle || 'emerald_glide';
    if (boardStyle === 'golden_sand') {
      this.hoverboardDeckMat.color.setHex(0x8b6a2c);
      this.hoverboardTrimMat.color.setHex(0xfbbf24);
      this.hoverboardTrimMat.emissive.setHex(0xb45309);
      this.hoverboardGlowMat.color.setHex(0xfde68a);
    } else if (boardStyle === 'sapphire_aero') {
      this.hoverboardDeckMat.color.setHex(0x1e3a5f);
      this.hoverboardTrimMat.color.setHex(0x38bdf8);
      this.hoverboardTrimMat.emissive.setHex(0x0284c7);
      this.hoverboardGlowMat.color.setHex(0x7dd3fc);
    } else if (boardStyle === 'crimson_spark') {
      this.hoverboardDeckMat.color.setHex(0x5c242b);
      this.hoverboardTrimMat.color.setHex(0xf97316);
      this.hoverboardTrimMat.emissive.setHex(0xc2410c);
      this.hoverboardGlowMat.color.setHex(0xfdba74);
    } else {
      this.hoverboardDeckMat.color.setHex(0x0f5c4e);
      this.hoverboardTrimMat.color.setHex(0x34d399);
      this.hoverboardTrimMat.emissive.setHex(0x059669);
      this.hoverboardGlowMat.color.setHex(0x2dd4bf);
    }
  }

  private triggerAirWave(colorHex: number, innerHex: number, localY: number, duration: number): void {
    this.airWaveOuterMat.color.setHex(colorHex);
    this.airWaveInnerMat.color.setHex(innerHex);
    this.airWaveLocalY = localY;
    this.airWaveDuration = duration;
    this.airWaveTimer = duration;
    this.airWaveOuter.visible = true;
    this.airWaveInner.visible = true;
  }

  public triggerJumpSquash(
    enableFlip = false,
    isHighJump = false,
    flipDirection: 1 | -1 = 1,
    flipDuration = 0.52
  ): void {
    // Smooth continuous takeoff curve: brief anticipation crouch -> springy vertical stretch -> neutral
    this.jumpTakeoffElapsed = 0;
    this.landingAbsorbProgress = 1;
    this.landingAbsorbIntensity = 0;
    this.jumpFlipActive = enableFlip;
    this.jumpFlipProgress = 0;
    this.jumpFlipDirection = flipDirection;
    this.jumpFlipDuration = Math.max(0.32, flipDuration);
    this.jumpFlipApexFired = false;
    this.rollProgress = 0;
    this.rollTrailActive = false;
    if (isHighJump) {
      // Vivid shockwave ring on every «قفزات التواضع» super-jump
      this.triggerAirWave(0xa855f7, 0xfef08a, 0.08, 0.44);
    } else {
      this.triggerAirWave(
        enableFlip ? 0x38bdf8 : 0xe2dfd5,
        enableFlip ? 0xfef08a : 0xf8fafc,
        0.06,
        enableFlip ? 0.34 : 0.28
      );
    }
  }

  public triggerLaunchBurst(): void {
    this.launchBurstTimer = 0.92;
    this.squashX = 0.86;
    this.squashY = 1.15;
    this.triggerAirWave(0x2dd4bf, 0xfef08a, 0.14, 0.42);
  }

  public triggerDizzy(duration = 2.1): void {
    this.dizzyDuration = Math.max(0.8, duration);
    this.dizzyTimer = this.dizzyDuration;
    this.dizzyGroup.visible = true;
    this.staggerTime = Math.max(this.staggerTime, 0.55);
  }

  public getShadowConsumeProgress(): number {
    return this.shadowConsumeActive ? this.shadowConsumeProgress : 0;
  }

  private resolveShadowTierStart(mat: THREE.MeshStandardMaterial): number {
    if (
      mat === this.shoeMat ||
      mat === this.shoeSoleMat ||
      mat === this.shoeTreadMat ||
      mat === this.sockMat ||
      mat === this.accentTrimMat
    ) {
      return 0.0; // Feet & shoes turn black first
    }
    if (mat === this.pantsMat) {
      return 0.2; // Legs & trousers next
    }
    if (
      mat === this.primaryClothMat ||
      mat === this.secondaryClothMat ||
      mat === this.shirtStripeMat ||
      mat === this.cuffTrimMat ||
      mat === this.packMat ||
      mat === this.skinMat
    ) {
      return 0.42; // Torso, arms & skin
    }
    return 0.62; // Head, hair, sunglasses, cap & headband last
  }

  public triggerShadowConsumption(
    instant = false,
    initialConsumeProgress?: number
  ): void {
    if (!this.shadowConsumeActive) {
      this.shadowSavedMats.clear();
      this.hips.traverse((obj) => {
        if (
          obj === this.dizzyGroup ||
          obj === this.jetpackGroup ||
          obj === this.flightAuraGroup
        ) {
          return;
        }
        if (obj instanceof THREE.Mesh) {
          // Skip transient VFX overlays nested inside head/chest
          let p: THREE.Object3D | null = obj.parent;
          while (p && p !== this.hips) {
            if (
              p === this.dizzyGroup ||
              p === this.jetpackGroup ||
              p === this.flightAuraGroup
            ) {
              return;
            }
            p = p.parent;
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (
              m instanceof THREE.MeshStandardMaterial &&
              !this.shadowSavedMats.has(m)
            ) {
              this.shadowSavedMats.set(m, {
                color: m.color.clone(),
                emissive: m.emissive.clone(),
                emissiveIntensity: m.emissiveIntensity,
                roughness: m.roughness,
                metalness: m.metalness,
                tierStart: this.resolveShadowTierStart(m),
              });
            }
          }
        }
      });
    }
    this.shadowConsumeActive = true;
    const startP =
      initialConsumeProgress !== undefined
        ? THREE.MathUtils.clamp(initialConsumeProgress, 0, 1)
        : instant
        ? 1
        : 0;
    this.shadowConsumeProgress = startP;
    this.shadowFallProgress = instant ? 1 : startP > 0.55 ? (startP - 0.55) / 0.45 * 0.25 : 0;
    this.dizzyTimer = 0;
    this.dizzyGroup.visible = false;
    this.hitFlashTimer = 0;
    this.jumpFlipActive = false;
    if (instant) {
      this.animWeights = createInitialAnimWeights('gameover');
      this.applyShadowBlackout(1);
    } else if (startP > 0) {
      this.applyShadowBlackout(startP);
    }
  }

  private applyShadowBlackout(progress: number): void {
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    this.shadowSavedMats.forEach((orig, mat) => {
      // Progressive bottom-to-top darkness wave climbing from feet to head
      const localT = THREE.MathUtils.clamp((p - orig.tierStart) / 0.36, 0, 1);
      const k = localT * localT * (3 - 2 * localT);
      mat.color.copy(orig.color).lerp(this.shadowBlackColor, k);
      mat.emissive.copy(orig.emissive).lerp(this.shadowEmissiveColor, k);
      mat.emissiveIntensity = THREE.MathUtils.lerp(orig.emissiveIntensity, 0, k);
      mat.roughness = THREE.MathUtils.lerp(orig.roughness, 0.98, k);
      mat.metalness = THREE.MathUtils.lerp(orig.metalness, 0.0, k);
      if (mat.transparent) {
        mat.transparent = false;
        mat.opacity = 1;
      }
    });
  }

  private restoreShadowMaterials(): void {
    if (this.shadowSavedMats.size > 0) {
      this.shadowSavedMats.forEach((orig, mat) => {
        mat.color.copy(orig.color);
        mat.emissive.copy(orig.emissive);
        mat.emissiveIntensity = orig.emissiveIntensity;
        mat.roughness = orig.roughness;
        mat.metalness = orig.metalness;
      });
      this.shadowSavedMats.clear();
    }
    this.shadowConsumeActive = false;
    this.shadowConsumeProgress = 0;
    this.shadowFallProgress = 0;
    this.shadowSmokeGroup.visible = false;
  }

  public clearTransientEffects(): void {
    this.restoreShadowMaterials();
    this.dizzyTimer = 0;
    this.dizzyGroup.visible = false;
    this.shadowSmokeGroup.visible = false;
    this.jumpFlipActive = false;
    this.jumpFlipProgress = 0;
    this.jumpFlipApexFired = false;
    this.jumpTakeoffElapsed = 1;
    this.landingAbsorbProgress = 1;
    this.landingAbsorbIntensity = 0;
    this.landingDip = 0;
    this.rollProgress = 0;
    this.isDiveRoll = false;
    this.rollTrailActive = false;
    this.spinTrailArc.visible = false;
    this.launchBurstTimer = 0;
    this.powerSurgeTimer = 0;
    this.staggerTime = 0;
    this.hitFlashTimer = 0;
    this.sideBrushImpulse = 0;
    this.bodyPivot.position.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
  }

  public triggerDoubleJumpBoost(): void {
    this.squashX = 0.88;
    this.squashY = 1.14;
    this.doubleJumpImpulse = 1.0;
    this.triggerAirWave(0x34d399, 0xfcd34d, 0.04, 0.36);
  }

  public triggerLandSquash(impactSpeed = 16.5): void {
    this.jumpTakeoffElapsed = 1;
    // Start cushioned landing absorption curve scaled softly to landing impact speed
    this.landingAbsorbProgress = 0;
    this.landingAbsorbDuration = GAME_TUNING.animation.landingAbsorbDurationS;
    this.landingAbsorbIntensity = THREE.MathUtils.clamp(impactSpeed / 17.5, 0.55, 1.25);
    // Normalize hip pitch modulo 2*PI before ending flip so hips settle smoothly without unwinding 360°
    if (this.jumpFlipActive) {
      this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, -0.1);
    }
    this.jumpFlipActive = false;
    this.jumpFlipProgress = 0;
    this.jumpFlipApexFired = false;
    this.triggerAirWave(0xd6d1c4, 0xe5e0d5, 0.05, 0.26);
  }

  public triggerSlideSquash(isDiveRoll = false, duration: number = GAME_TUNING.physics.slideDuration): void {
    this.jumpTakeoffElapsed = 1;
    this.landingAbsorbProgress = 1;
    this.landingAbsorbIntensity = 0;
    this.squashX = isDiveRoll ? 1.24 : GAME_TUNING.animation.slideSquashX;
    this.squashY = isDiveRoll ? 0.76 : GAME_TUNING.animation.slideSquashY;
    this.landingDip = isDiveRoll ? 0.24 : 0.12;
    if (this.jumpFlipActive) {
      this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, -0.2);
    }
    this.jumpFlipActive = false;
    this.jumpFlipProgress = 0;
    this.jumpFlipApexFired = false;
    this.rollProgress = 0;
    this.rollDuration = Math.max(0.35, duration);
    this.isDiveRoll = isDiveRoll;
    this.rollTrailActive = true;
    this.triggerAirWave(
      isDiveRoll ? 0xf59e0b : 0xcbd5e1,
      isDiveRoll ? 0xfef3c7 : 0xf8fafc,
      0.06,
      isDiveRoll ? 0.34 : 0.24
    );
  }

  public pulseMultiplierBadge(): void {
    this.multiplierPopScale = Math.max(this.multiplierPopScale, 1.24);
  }

  public triggerLaneCutVfx(direction: -1 | 1): void {
    this.laneCutPulse = 1.0;
    this.laneCutDir = direction;
  }

  public triggerSideBrush(pushDir: number): void {
    this.sideBrushImpulse = pushDir * 0.95;
    this.squashX = 1.08;
    this.squashY = 0.92;
  }

  public triggerHitFlash(): void {
    this.hitFlashTimer = 0.14;
    this.staggerTime = 0.45;
    this.jumpFlipActive = false;
  }

  public triggerPowerActivationVfx(colorHex: number): void {
    this.powerSurgeTimer = 0.72;
    this.powerSurgeHex = colorHex;
    this.squashX = 0.9;
    this.squashY = 1.12;
    this.triggerAirWave(colorHex, 0xfef08a, 0.48, 0.46);
  }

  public update(params: {
    dt: number;
    elapsed: number;
    action: PlayerActionState;
    isDoubleJumping?: boolean;
    speed: number;
    speedRatio?: number;
    playerY: number;
    floorY?: number;
    playerVy: number;
    gravityUp?: number;
    gravityDown?: number;
    lateralVelocity: number;
    hasShield: boolean;
    hasMagnet: boolean;
    hasFocus: boolean;
    hasFlight?: boolean;
    jetpackThrust?: number;
    hasHoverboard?: boolean;
    hasHighJump?: boolean;
    hasMultiplier?: boolean;
    activePowerHex?: number | null;
    isInvulnerable: boolean;
    onFootstep: () => void;
    onFlipApex?: () => void;
  }): void {
    const {
      dt,
      elapsed,
      action,
      isDoubleJumping = false,
      speed,
      speedRatio = 0,
      playerY,
      floorY = 0,
      playerVy,
      gravityUp,
      gravityDown,
      lateralVelocity,
      hasFlight = false,
      jetpackThrust = hasFlight ? 1 : 0,
      hasHoverboard = false,
      hasHighJump = false,
      hasMultiplier = false,
      activePowerHex = null,
      onFlipApex,
    } = params;

    const heightAboveFloor = Math.max(0, playerY - floorY);
    const effGravUp =
      gravityUp ??
      (hasHighJump
        ? GAME_TUNING.physics.highJumpGravityUp
        : GAME_TUNING.physics.gravityUp);
    const effGravDown =
      gravityDown ??
      (hasHighJump
        ? GAME_TUNING.physics.highJumpGravityDown
        : GAME_TUNING.physics.gravityDown);

    // Smooth FPS-independent squash/stretch for takeoff anticipation -> stretch AND cushioned landing absorption
    let targetSquashX = 1;
    let targetSquashY = 1;
    if (this.jumpTakeoffElapsed < 0.26) {
      this.jumpTakeoffElapsed = Math.min(0.26, this.jumpTakeoffElapsed + dt);
      const antS = Math.max(0.03, GAME_TUNING.animation.jumpAnticipationS);
      if (this.jumpTakeoffElapsed < antS) {
        // Gentle anticipation squash peaking smoothly before spring launch
        const u = Math.sin((this.jumpTakeoffElapsed / antS) * Math.PI);
        targetSquashX = THREE.MathUtils.lerp(
          1,
          GAME_TUNING.animation.jumpAnticipationSquashX,
          u * 0.72
        );
        targetSquashY = THREE.MathUtils.lerp(
          1,
          GAME_TUNING.animation.jumpAnticipationSquashY,
          u * 0.72
        );
      } else {
        // Smooth vertical stretch peaking just after takeoff and relaxing naturally
        const v = THREE.MathUtils.clamp(
          (this.jumpTakeoffElapsed - antS) / (0.26 - antS),
          0,
          1
        );
        const stretchEnv = Math.sin(v * Math.PI);
        targetSquashX = THREE.MathUtils.lerp(
          1,
          GAME_TUNING.animation.jumpStretchX,
          stretchEnv
        );
        targetSquashY = THREE.MathUtils.lerp(
          1,
          GAME_TUNING.animation.jumpStretchY,
          stretchEnv
        );
      }
    }

    if (this.landingAbsorbProgress < 1) {
      this.landingAbsorbProgress = Math.min(
        1,
        this.landingAbsorbProgress + dt / Math.max(0.12, this.landingAbsorbDuration)
      );
      const absorb =
        evaluateLandingAbsorption(
          this.landingAbsorbProgress,
          GAME_TUNING.animation.landingAbsorbPeakFrac
        ) * this.landingAbsorbIntensity;
      this.landingDip = absorb * GAME_TUNING.animation.landingAbsorbDipM;
      const squashAmt = Math.min(1.15, absorb);
      targetSquashX = THREE.MathUtils.lerp(
        targetSquashX,
        GAME_TUNING.animation.landSquashX,
        squashAmt * 0.85
      );
      targetSquashY = THREE.MathUtils.lerp(
        targetSquashY,
        GAME_TUNING.animation.landSquashY,
        squashAmt * 0.85
      );
    } else {
      this.landingDip += (0 - this.landingDip) * (1 - Math.exp(-12.0 * dt));
    }

    const squashDamp = 1 - Math.exp(-18.5 * dt);
    this.squashX += (targetSquashX - this.squashX) * squashDamp;
    this.squashY += (targetSquashY - this.squashY) * squashDamp;

    this.doubleJumpImpulse *= Math.exp(-5.6 * dt);
    this.laneCutPulse *= Math.exp(-7.5 * dt);
    this.sideBrushImpulse *= Math.exp(-9.5 * dt);
    if (this.powerSurgeTimer > 0) {
      this.powerSurgeTimer = Math.max(0, this.powerSurgeTimer - dt);
    }
    if (this.launchBurstTimer > 0) {
      this.launchBurstTimer = Math.max(0, this.launchBurstTimer - dt);
    }
    this.bodyPivot.scale.set(this.squashX, this.squashY, this.squashX);

    // Advance 360° flip dynamically synced with remaining airtime so rotation completes smoothly BEFORE touchdown
    if (this.jumpFlipActive) {
      if (action !== 'jumping' && action !== 'falling') {
        this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, this.blendedPose.hipRotX);
        this.jumpFlipActive = false;
        this.jumpFlipProgress = 0;
        this.jumpFlipApexFired = false;
      } else {
        const remainingAir = computeRemainingAirtime(
          heightAboveFloor,
          playerVy,
          effGravUp,
          effGravDown
        );
        const flipStep = advanceSynchronizedFlip({
          progress: this.jumpFlipProgress,
          dt,
          nominalDuration: this.jumpFlipDuration,
          remainingAirtime: remainingAir,
        });
        this.jumpFlipProgress = flipStep.progress;
        if (!this.jumpFlipApexFired && this.jumpFlipProgress >= 0.48) {
          this.jumpFlipApexFired = true;
          onFlipApex?.();
        }
        if (flipStep.completed) {
          // Wrap hip pitch modulo 2*PI so transition into landing-prep has ZERO 360° backward unwind!
          this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, this.blendedPose.hipRotX);
          this.jumpFlipActive = false;
          this.jumpFlipProgress = 0;
          this.jumpFlipApexFired = false;
        }
      }
    }

    // Advance PS1 Jackie Chan Stuntmaster forward somersault roll progress (0 -> 1 over rollDuration)
    if (action === 'sliding' && !hasHoverboard) {
      this.rollProgress = Math.min(1, this.rollProgress + dt / this.rollDuration);
      this.rollTrailActive = this.rollProgress > 0.08 && this.rollProgress < 0.88;
    } else {
      if (this.rollProgress > 0.2) {
        this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, this.blendedPose.hipRotX);
      }
      this.rollProgress = 0;
      this.rollTrailActive = false;
      this.isDiveRoll = false;
    }

    // Update curved whoosh / motion-blur trail arc during active flips or PS1 rolls
    if (this.jumpFlipActive) {
      const f = evaluateSmoothFlipProgress(this.jumpFlipProgress);
      const env = Math.sin(f * Math.PI);
      this.spinTrailArc.visible = env > 0.04;
      this.spinTrailArc.position.set(0, GAME_TUNING.flips.centerOfMassY + 0.08, 0);
      this.spinTrailArc.scale.setScalar(1.02 + env * 0.16);
      this.spinTrailArc.rotation.x = -this.jumpFlipDirection * f * Math.PI * 2;
      this.spinTrailMat.color.setHex(
        hasHighJump ? 0xc084fc : this.jumpFlipDirection < 0 ? 0xfbbf24 : 0x38bdf8
      );
      this.spinTrailMat.opacity = env * 0.56;
    } else if (this.rollTrailActive) {
      const rT = THREE.MathUtils.clamp((this.rollProgress - 0.1) / 0.76, 0, 1);
      const env = Math.sin(rT * Math.PI);
      this.spinTrailArc.visible = env > 0.04;
      this.spinTrailArc.position.set(0, GAME_TUNING.roll.comHeightY, 0);
      this.spinTrailArc.scale.setScalar(0.84 + env * 0.12);
      this.spinTrailArc.rotation.x = -rT * Math.PI * 2.1;
      this.spinTrailMat.color.setHex(this.isDiveRoll ? 0xfde68a : 0xf1f5f9);
      this.spinTrailMat.opacity = env * (this.isDiveRoll ? 0.58 : 0.44);
    } else if (this.spinTrailArc.visible) {
      this.spinTrailArc.visible = false;
    }

    // Grounded contact shadow disc tracks active floorY and shrinks/fades smoothly with jump height
    this.contactShadow.position.y = Math.max(0.025, -heightAboveFloor / 1.02 + 0.025);
    const heightScale = Math.max(0.24, Math.exp(-heightAboveFloor * 0.28));
    const heightOpacity = Math.max(0.08, 0.62 * Math.exp(-heightAboveFloor * 0.36));
    this.contactShadow.scale.setScalar(heightScale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = heightOpacity;

    // Expanding 3D air-wave shock rings (Jump / High-Jump / Launch / Landing VFX)
    if (this.airWaveTimer > 0) {
      this.airWaveTimer = Math.max(0, this.airWaveTimer - dt);
      const t = 1 - this.airWaveTimer / this.airWaveDuration; // 0 -> 1
      const easeOut = 1 - Math.pow(1 - t, 3);
      const fade = (1 - t) * (1 - t);
      this.airWaveOuter.position.y = this.airWaveLocalY;
      this.airWaveInner.position.y = this.airWaveLocalY + 0.03;
      this.airWaveOuter.scale.setScalar(0.55 + easeOut * 2.15);
      this.airWaveInner.scale.setScalar(0.45 + easeOut * 1.65);
      this.airWaveOuterMat.opacity = fade * 0.48;
      this.airWaveInnerMat.opacity = fade * 0.58;
      if (this.airWaveTimer <= 0) {
        this.airWaveOuter.visible = false;
        this.airWaveInner.visible = false;
      }
    }

    // Subtle high-speed motion trail behind player above 25 m/s (or during active superpowers)
    const isActiveMotion =
      action !== 'idle' && action !== 'gameover' && action !== 'collision';
    const speedNorm = THREE.MathUtils.clamp(
      Math.max(speedRatio, (speed - 16) / 14),
      0,
      1
    );
    const surgeNorm = this.powerSurgeTimer / 0.72;
    const hasAnyPower = activePowerHex !== null;
    const minTrailSpeed = GAME_TUNING.animation.motionTrailMinSpeed; // 25 m/s
    const speedAbove25 =
      speed >= minTrailSpeed
        ? THREE.MathUtils.clamp((speed - minTrailSpeed) / 5.5, 0, 1) * 0.58
        : 0;
    const streakIntensity = isActiveMotion
      ? THREE.MathUtils.clamp(
          speedAbove25 +
            surgeNorm * 0.42 +
            (hasFlight ? 0.38 : 0) +
            (hasHoverboard ? 0.28 : 0) +
            (hasAnyPower ? 0.14 : 0),
          0,
          0.85
        )
      : 0;

    for (let i = 0; i < this.motionStreaks.length; i++) {
      const s = this.motionStreaks[i];
      if (streakIntensity < 0.04) {
        s.mesh.visible = false;
        continue;
      }
      s.mesh.visible = true;
      const cycle = (elapsed * (3.2 + speedNorm * 3.0 + (hasAnyPower ? 1.2 : 0)) + s.phase) % 1;
      const envelope = Math.sin(cycle * Math.PI);
      s.mat.opacity = streakIntensity * envelope * (hasAnyPower ? 0.68 : 0.46);
      s.mat.color.setHex(
        surgeNorm > 0.15
          ? this.powerSurgeHex
          : activePowerHex !== null
          ? activePowerHex
          : 0xe2e8f0
      );
      const lateralLag = -this.laneCutDir * this.laneCutPulse * 0.28;
      const slideDrop = action === 'sliding' ? -0.42 : 0;
      s.mesh.position.set(
        s.baseX + lateralLag,
        Math.max(0.18, s.baseY + slideDrop + (cycle - 0.5) * 0.12),
        s.baseZ + cycle * 1.15 - 0.35
      );
      s.mesh.scale.set(
        hasAnyPower ? 1.18 : 0.95,
        1,
        0.72 + speedNorm * 0.72 + this.laneCutPulse * 0.4 + surgeNorm * 0.5 + (hasAnyPower ? 0.22 : 0)
      );
    }

    // Power-up visual auras (lighter when stacked) + visible cyan shield aura during 2s revive protection
    const activeAuraCount =
      (params.hasShield ? 1 : 0) +
      (params.hasMagnet ? 1 : 0) +
      (params.hasFocus ? 1 : 0) +
      (hasFlight ? 1 : 0) +
      (hasHoverboard ? 1 : 0) +
      (hasHighJump ? 1 : 0);
    const auraDamp = activeAuraCount >= 2 ? 0.62 : 1.0;

    const showReviveShield = params.isInvulnerable && !params.hasShield && action !== 'idle';
    this.shieldAura.visible = params.hasShield || showReviveShield;
    if (this.shieldAura.visible) {
      this.shieldAura.rotation.y += dt * (showReviveShield ? 2.6 : 1.4);
      const pulse = 1 + Math.sin(elapsed * (showReviveShield ? 14 : 5)) * 0.04;
      this.shieldAura.scale.setScalar(pulse);
      (this.shieldAura.material as THREE.MeshStandardMaterial).opacity = showReviveShield
        ? 0.14 + (Math.sin(elapsed * 18) * 0.5 + 0.5) * 0.16
        : 0.22 * auraDamp;
    }

    this.magnetRingA.visible = params.hasMagnet;
    this.magnetRingB.visible = params.hasMagnet;
    if (params.hasMagnet) {
      const magPulse = 1 + Math.sin(elapsed * 6.5) * 0.06;
      this.magnetRingA.scale.setScalar(magPulse);
      this.magnetRingB.scale.setScalar(1.06 - Math.sin(elapsed * 6.5) * 0.05);
      this.magnetRingA.rotation.y = elapsed * 2.6;
      this.magnetRingA.rotation.x = Math.PI / 3 + Math.sin(elapsed * 2) * 0.18;
      this.magnetRingB.rotation.y = -elapsed * 2.2;
      this.magnetRingB.rotation.z = Math.cos(elapsed * 2.2) * 0.3;
      (this.magnetRingA.material as THREE.MeshStandardMaterial).opacity =
        0.42 * auraDamp;
      (this.magnetRingB.material as THREE.MeshStandardMaterial).opacity =
        0.36 * auraDamp;
    }

    this.focusRing.visible = params.hasFocus;
    if (params.hasFocus) {
      this.focusRing.position.y = Math.max(0.04, -heightAboveFloor / 1.02 + 0.04);
      this.focusRing.rotation.z = elapsed * 1.6;
    }

    // «التواضع» Giant Glowing Stylized Shoes: strictly visible while High Jump is active, animated with every step!
    const showSuperShoes =
      hasHighJump &&
      !hasFlight &&
      action !== 'gameover' &&
      action !== 'collision';
    for (let i = 0; i < this.superShoeGroups.length; i++) {
      this.superShoeGroups[i].visible = showSuperShoes;
    }
    for (let i = 0; i < this.normalShoeGroups.length; i++) {
      this.normalShoeGroups[i].visible = !showSuperShoes;
    }
    if (showSuperShoes) {
      const pulse = 1.05 + Math.sin(elapsed * 12) * 0.28;
      this.superShoeSoleMat.emissiveIntensity = 1.15 * pulse;
      this.superShoeStripeMat.emissiveIntensity = 1.05 * pulse;
    }

    this.highJumpRing.visible = showSuperShoes;
    if (this.highJumpRing.visible) {
      const springPulse = 1 + Math.sin(elapsed * 9.5) * 0.12;
      this.highJumpRing.scale.setScalar(springPulse);
      this.highJumpRing.position.y = 0.14 + Math.sin(elapsed * 9.5) * 0.05;
      this.highJumpRing.rotation.z = elapsed * 3.0;
      (this.highJumpRing.material as THREE.MeshStandardMaterial).opacity =
        0.52 * auraDamp;
    }

    // «الصدقة» Floating Glowing ×2 Badge beside the runner (elastic pop-in, subtle float, zero track clutter)
    const showMultiplierBadge =
      hasMultiplier && action !== 'gameover' && action !== 'collision' && action !== 'idle';
    const badgeTarget = showMultiplierBadge ? 1 : 0;
    this.multiplierPopScale +=
      (badgeTarget - this.multiplierPopScale) * (1 - Math.exp(-14 * dt));
    if (this.multiplierPopScale > 0.02) {
      this.multiplierBadge.visible = true;
      const pulse = 1 + Math.sin(elapsed * 7.5) * 0.08;
      const s = 0.78 * this.multiplierPopScale * pulse;
      this.multiplierBadge.scale.set(s, s, 1);
      this.multiplierBadge.position.set(
        0.74,
        (action === 'sliding' ? 0.96 : 1.56) + Math.sin(elapsed * 5.2) * 0.07,
        0.06
      );
      this.multiplierBadgeMat.opacity = Math.min(1, this.multiplierPopScale * 1.15);
    } else {
      this.multiplierBadge.visible = false;
    }

    // Dominant empowerment aura ring (pulses smoothly beneath runner while any superpower is active)
    const showDominantAura =
      activePowerHex !== null && action !== 'gameover' && action !== 'collision' && action !== 'idle';
    this.dominantAuraRing.visible = showDominantAura;
    if (showDominantAura && activePowerHex !== null) {
      this.dominantAuraMat.color.setHex(activePowerHex);
      const auraPulse = 1 + Math.sin(elapsed * 7.5) * 0.1 + surgeNorm * 0.45;
      this.dominantAuraRing.scale.setScalar(auraPulse);
      this.dominantAuraRing.position.y = Math.max(0.05, -heightAboveFloor / 1.02 + 0.05);
      this.dominantAuraRing.rotation.z = -elapsed * 2.2;
      this.dominantAuraMat.opacity = (0.32 + surgeNorm * 0.42) * auraDamp;
    }

    // Unified Pro Hoverboard «بر الوالدين»: board & rider share ONE locked transform on bodyPivot!
    const isHoverAir = action === 'jumping' || action === 'falling';
    const isHoverCrouch = hasHoverboard && action === 'sliding';
    const hoverStance = evaluateHoverboardStance({
      elapsed,
      lateralVelocity,
      playerVy,
      isAirborne: isHoverAir,
      landingDip: this.landingDip,
      isCrouchSlide: isHoverCrouch,
    });

    this.hoverboardGroup.visible =
      hasHoverboard && !hasFlight && action !== 'gameover' && action !== 'collision';
    if (this.hoverboardGroup.visible) {
      // Board sits locked at local origin inside bodyPivot so Ollie pitch, carve roll,
      // yaw turn, and hover bob move board + rider together as ONE cohesive unit!
      this.hoverboardGroup.position.set(0, 0, 0);
      this.hoverboardGroup.rotation.set(0, 0, 0);
      this.hoverboardGlowMat.opacity =
        (0.52 + Math.sin(elapsed * 14) * 0.16) * auraDamp;
      const wheelSpin = dt * Math.max(8, speed * 1.15);
      for (let i = 0; i < this.hoverWheels.length; i++) {
        this.hoverWheels[i].rotation.x -= wheelSpin;
      }
    }

    // 3D Jetpack visuals + vibrant 3-layer REAR-FIRING Red/Orange/Yellow thruster flames
    const showJetpack =
      (hasFlight || jetpackThrust > 0.02) &&
      action !== 'gameover' &&
      action !== 'collision';
    this.jetpackGroup.visible = showJetpack;
    this.backpackGroup.visible = this.userWantsBackpack && !showJetpack;
    if (showJetpack) {
      const thrust = THREE.MathUtils.clamp(jetpackThrust, 0.2, 1.25);
      const flickerL = 0.88 + Math.sin(elapsed * 46) * 0.18 + Math.cos(elapsed * 71) * 0.08;
      const flickerR = 0.88 + Math.cos(elapsed * 49) * 0.18 + Math.sin(elapsed * 65) * 0.08;
      const lateralTilt = THREE.MathUtils.clamp(-lateralVelocity * 0.024, -0.22, 0.22);
      const climbBoost = THREE.MathUtils.clamp(playerVy * 0.035, -0.15, 0.3);
      const flameLenL = (0.85 + thrust * 0.72 + climbBoost) * flickerL;
      const flameLenR = (0.85 + thrust * 0.72 + climbBoost) * flickerR;
      const flameRad = 0.88 + thrust * 0.28;

      this.jetFlameOuterL.scale.set(flameRad, flameLenL, flameRad);
      this.jetFlameOuterR.scale.set(flameRad, flameLenR, flameRad);
      this.jetFlameMidL.scale.set(flameRad * 0.92, flameLenL * 0.94, flameRad * 0.92);
      this.jetFlameMidR.scale.set(flameRad * 0.92, flameLenR * 0.94, flameRad * 0.92);
      this.jetFlameInnerL.scale.set(flameRad * 0.84, flameLenL * 0.86, flameRad * 0.84);
      this.jetFlameInnerR.scale.set(flameRad * 0.84, flameLenR * 0.86, flameRad * 0.84);

      this.jetFlameOuterL.rotation.z = lateralTilt;
      this.jetFlameOuterR.rotation.z = lateralTilt;
      this.jetFlameMidL.rotation.z = lateralTilt;
      this.jetFlameMidR.rotation.z = lateralTilt;
      this.jetFlameInnerL.rotation.z = lateralTilt;
      this.jetFlameInnerR.rotation.z = lateralTilt;

      this.jetFlameOuterMat.opacity = THREE.MathUtils.clamp(thrust * 0.92, 0.35, 0.94);
      this.jetFlameMidMat.opacity = THREE.MathUtils.clamp(thrust * 0.95, 0.4, 0.96);
      this.jetFlameInnerMat.opacity = THREE.MathUtils.clamp(thrust * 0.98, 0.45, 0.99);
      this.jetCoreMat.emissiveIntensity = 1.0 + Math.sin(elapsed * 18) * 0.35 + thrust * 0.45;
    }

    this.flightAuraGroup.visible = hasFlight && action !== 'gameover' && action !== 'collision';
    if (this.flightAuraGroup.visible) {
      this.flightAuraGroup.scale.setScalar(0.95 + Math.sin(elapsed * 10) * 0.08);
    }

    // Anime Dizzy Stars Halo above head (smooth fade-in/out & joyful 3D orbit after side collision)
    if (this.dizzyTimer > 0) {
      this.dizzyTimer = Math.max(0, this.dizzyTimer - dt);
      const elapsedDizzy = this.dizzyDuration - this.dizzyTimer;
      const fadeIn = THREE.MathUtils.clamp(elapsedDizzy / 0.14, 0, 1);
      const fadeOut = THREE.MathUtils.clamp(this.dizzyTimer / 0.45, 0, 1);
      const alpha = fadeIn * fadeOut;

      if (alpha <= 0.01 || action === 'idle' || action === 'gameover') {
        this.dizzyGroup.visible = false;
      } else {
        this.dizzyGroup.visible = true;
        this.dizzyGroup.rotation.y = elapsed * 5.2;
        this.dizzyGroup.rotation.z = Math.sin(elapsed * 7.5) * 0.14;
        this.dizzyStarMat.opacity = alpha;
        this.dizzyRingMat.opacity = alpha * 0.46;
        for (let i = 0; i < this.dizzyStars.length; i++) {
          const star = this.dizzyStars[i];
          const angle = (i / this.dizzyStars.length) * Math.PI * 2;
          const radius = 0.245;
          star.position.set(
            Math.cos(angle) * radius,
            Math.sin(elapsed * 8.5 + i * 2.1) * 0.036,
            Math.sin(angle) * radius
          );
          star.rotation.y = -this.dizzyGroup.rotation.y + elapsed * 3.5;
          star.rotation.z = elapsed * 4.2 + i;
          const starScale = (0.85 + Math.sin(elapsed * 11 + i * 1.9) * 0.2) * (0.65 + alpha * 0.35);
          star.scale.setScalar(starScale);
        }
      }
    } else if (this.dizzyGroup.visible) {
      this.dizzyGroup.visible = false;
    }

    // Hit flash, post-revive protection flicker, heroic surge, OR «الغفلة» full-body blackout
    const invulnMats = [
      this.primaryClothMat,
      this.secondaryClothMat,
      this.pantsMat,
      this.shoeMat,
    ];
    if (this.shadowConsumeActive) {
      // Stage-3 internal shadow absorption: dark smoke climbs from feet to head over 0.88s,
      // turning the runner pitch-black bottom-to-top before the slow dramatic collapse begins
      this.shadowConsumeProgress = Math.min(1, this.shadowConsumeProgress + dt / 0.88);
      if (this.shadowConsumeProgress > 0.55) {
        this.shadowFallProgress = Math.min(1, this.shadowFallProgress + dt / 1.45);
      }
      this.applyShadowBlackout(this.shadowConsumeProgress);

      const smokeGlobalFade =
        this.shadowFallProgress < 0.72
          ? 1
          : Math.max(0, 1 - (this.shadowFallProgress - 0.72) / 0.26);
      this.shadowSmokeGroup.visible =
        this.shadowConsumeProgress > 0.01 && smokeGlobalFade > 0.02;
      if (this.shadowSmokeGroup.visible) {
        const frontY = 0.06 + this.shadowConsumeProgress * 1.62;
        for (let i = 0; i < this.shadowSmokePuffs.length; i++) {
          const puff = this.shadowSmokePuffs[i];
          const localP = THREE.MathUtils.clamp(
            (this.shadowConsumeProgress - puff.bandOffset * 0.52) / 0.62,
            0,
            1
          );
          const puffY = Math.min(1.66, 0.08 + localP * 1.6);
          const swirlAng = puff.angle + elapsed * 4.2 + localP * 5.0;
          const tightRad =
            puff.radius * (1 - localP * 0.25) * (0.85 + Math.sin(elapsed * 6.5 + puff.phase) * 0.15);
          puff.sprite.position.set(
            Math.cos(swirlAng) * tightRad,
            puffY,
            Math.sin(swirlAng) * tightRad
          );
          // Feathered wispy smoke swells clearly as the rising shadow front climbs from feet to head
          const env = Math.sin(localP * Math.PI);
          const nearFront = Math.max(0, 1 - Math.abs(puffY - frontY) * 1.15);
          const s = (0.52 + env * 0.56 + nearFront * 0.26) * (0.8 + smokeGlobalFade * 0.2);
          puff.sprite.scale.set(s * 0.92, s * 1.42, 1);
          puff.mat.rotation = puff.phase + elapsed * 1.4;
          puff.mat.opacity =
            THREE.MathUtils.clamp(env * 0.84 + nearFront * 0.26, 0, 0.92) *
            smokeGlobalFade;
        }
      }
    } else if (this.hitFlashTimer > 0) {
      this.shadowSmokeGroup.visible = false;
      this.hitFlashTimer -= dt;
      this.primaryClothMat.emissive.setHex(0xaa2222);
      this.primaryClothMat.emissiveIntensity = 0.65;
      for (const m of invulnMats) {
        m.transparent = false;
        m.opacity = 1;
      }
    } else if (params.isInvulnerable) {
      const blinkOn = Math.sin(elapsed * 24) > 0;
      this.primaryClothMat.emissive.setHex(0x2dd4bf);
      this.primaryClothMat.emissiveIntensity = blinkOn ? 0.36 : 0.08;
      for (const m of invulnMats) {
        m.transparent = true;
        m.opacity = blinkOn ? 0.96 : 0.56;
      }
    } else if (surgeNorm > 0.05) {
      this.primaryClothMat.emissive.setHex(0xfef08a);
      this.primaryClothMat.emissiveIntensity = surgeNorm * 0.12;
      for (const m of invulnMats) {
        if (m.transparent) {
          m.transparent = false;
          m.opacity = 1;
        }
      }
    } else {
      this.primaryClothMat.emissive.setHex(0x000000);
      this.primaryClothMat.emissiveIntensity = 0;
      for (const m of invulnMats) {
        if (m.transparent) {
          m.transparent = false;
          m.opacity = 1;
        }
      }
    }

    if (this.staggerTime > 0) {
      this.staggerTime = Math.max(0, this.staggerTime - dt);
    }

    // Smooth agile lateral banking, yaw carving, and unified hoverboard Ollie pitch on bodyPivot!
    const hoverActive = this.hoverboardGroup.visible;
    const targetPivotX = hoverActive ? hoverStance.boardPivotX : 0;
    const targetPivotY = hoverActive ? hoverStance.boardHoverBobY : 0;
    const targetPitch = hoverActive ? hoverStance.boardOlliePitch : 0;
    const maxRunBank = GAME_TUNING.animation.laneLeanMaxRad; // ~20 deg (0.35 rad)
    const maxRunYaw = GAME_TUNING.animation.laneYawMaxRad;
    // Dynamic 15-20 degree body tilt toward lane-change movement direction
    const laneLeanScale = hasFlight ? 0.038 : 0.034;
    const rawLaneBank = -lateralVelocity * laneLeanScale;
    const minLean = GAME_TUNING.animation.laneLeanMinRad;
    const boostedBank =
      Math.abs(lateralVelocity) > 4.2
        ? Math.sign(rawLaneBank) * Math.max(Math.abs(rawLaneBank), minLean)
        : rawLaneBank;
    const targetBank = hoverActive
      ? THREE.MathUtils.clamp(
          hoverStance.boardCarveRoll + this.sideBrushImpulse * 0.18,
          -0.38,
          0.38
        )
      : THREE.MathUtils.clamp(
          boostedBank + this.sideBrushImpulse * 0.18,
          hasFlight ? -0.38 : -maxRunBank,
          hasFlight ? 0.38 : maxRunBank
        );
    const targetYaw = hoverActive
      ? THREE.MathUtils.clamp(
          hoverStance.boardCarveYaw + this.sideBrushImpulse * 0.12,
          -0.26,
          0.26
        )
      : THREE.MathUtils.clamp(
          -lateralVelocity * 0.018 + this.sideBrushImpulse * 0.12,
          -maxRunYaw,
          maxRunYaw
        );
    const pivotLerp = 1 - Math.exp(-17 * dt);
    this.bodyPivot.position.x +=
      (targetPivotX - this.bodyPivot.position.x) * pivotLerp;
    this.bodyPivot.position.y +=
      (targetPivotY - this.bodyPivot.position.y) * pivotLerp;
    this.bodyPivot.rotation.x +=
      (targetPitch - this.bodyPivot.rotation.x) * pivotLerp;
    this.bodyPivot.rotation.z +=
      (targetBank - this.bodyPivot.rotation.z) * pivotLerp;
    this.bodyPivot.rotation.y +=
      (targetYaw - this.bodyPivot.rotation.y) * pivotLerp;

    // 1. Resolve target animation state & advance normalized multi-state blend weights
    let targetState: AnimBlendState = 'run';
    let blendRate = 12.0;
    if (action === 'idle') {
      targetState = 'idle';
      blendRate = 10.0;
    } else if (action === 'gameover' || action === 'collision') {
      targetState = 'gameover';
      blendRate = 12.5;
    } else if (hasFlight || action === 'flying') {
      targetState = 'flight';
      blendRate = 11.0;
    } else if (action === 'sliding') {
      targetState = hasHoverboard ? 'hoverboard_slide' : 'slide';
      blendRate = 16.0;
    } else if (action === 'jumping' || action === 'falling') {
      // Keep feet planted on hoverboard deck during hoverboard jumps (ONE unified board+rider motion!)
      targetState = hasHoverboard
        ? 'hoverboard'
        : isDoubleJumping
        ? 'double_jump'
        : 'jump';
      blendRate = isDoubleJumping
        ? 15.0
        : GAME_TUNING.animation.jumpBlendInRate;
    } else if (hasHoverboard || action === 'hoverboard') {
      targetState = 'hoverboard';
      blendRate = 12.5;
    } else {
      targetState = 'run';
      blendRate =
        action === 'landing' || this.landingAbsorbProgress < 0.85
          ? GAME_TUNING.animation.landingBlendOutRate
          : 12.0;
    }

    this.animWeights = stepAnimationWeights(
      this.animWeights,
      targetState,
      dt,
      blendRate
    );

    const wIdle = this.animWeights.idle;
    const wRun = this.animWeights.run;
    const wJump = this.animWeights.jump;
    const wDoubleJump = this.animWeights.double_jump;
    const wSlide = this.animWeights.slide;
    const wFlight = this.animWeights.flight;
    const wHoverboard = this.animWeights.hoverboard;
    const wHoverboardSlide = this.animWeights.hoverboard_slide;
    const wGameOver = this.animWeights.gameover;

    // 2. True athletic sprinting biomechanics (fast, energetic cadence synced to game speed — NOT a slow jog!)
    let runBounceC2 = 0;
    if (wRun > 0.001) {
      const speedFactor = THREE.MathUtils.clamp((speed - 14.5) / 16, 0, 1);
      const strideRate = 11.4 + speedFactor * 4.4;
      this.runPhase += dt * strideRate * Math.max(0.45, wRun);
      const isGroundedRunning =
        heightAboveFloor <= 0.08 &&
        wRun > 0.45 &&
        !hasHoverboard &&
        !hasFlight &&
        (action === 'running' ||
          action === 'lane_changing' ||
          action === 'landing' ||
          action === 'recovering');
      const stepIdx = Math.floor(this.runPhase / Math.PI);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        if (isGroundedRunning) {
          params.onFootstep();
        }
      }

      runBounceC2 = Math.cos(this.runPhase * 2 - 0.32);
      const gait = evaluateHumanSprintGait(this.runPhase, speedFactor);
      const staggerTilt =
        this.staggerTime > 0 ? Math.sin(elapsed * 26) * 0.12 : 0;
      // Subtle natural look-ahead when cutting lanes
      const laneLookYaw = THREE.MathUtils.clamp(-lateralVelocity * 0.022, -0.18, 0.18);
      // Smooth cushioned landing absorption subtly bends hips, knees, ankles, torso, and steadies arms
      const absorbDip = this.landingDip;
      const absorbNorm = THREE.MathUtils.clamp(
        absorbDip / Math.max(0.05, GAME_TUNING.animation.landingAbsorbDipM),
        0,
        1.25
      );

      const pr = this.poseRun;
      pr.hipX = gait.hipX;
      pr.hipY = gait.hipY - absorbDip;
      pr.hipRotX = gait.hipRotX - absorbNorm * 0.09;
      pr.hipRotY = gait.hipRotY * (1 - absorbNorm * 0.35);
      pr.hipRotZ = gait.hipRotZ * (1 - absorbNorm * 0.35);
      pr.torsoRotX = gait.lumbarRotX - absorbNorm * 0.12;
      pr.torsoRotY = gait.lumbarRotY * (1 - absorbNorm * 0.3) + this.sideBrushImpulse * 0.1;
      pr.torsoRotZ = gait.lumbarRotZ;
      pr.chestRotX = gait.chestRotX - absorbNorm * 0.13;
      pr.chestRotY =
        gait.chestRotY * (1 - absorbNorm * 0.3) + staggerTilt + this.sideBrushImpulse * 0.18;
      pr.chestRotZ = gait.chestRotZ;
      pr.headRotX = gait.headRotX + absorbNorm * 0.24;
      pr.headRotY = gait.headRotY + laneLookYaw;

      pr.lHipX = gait.leftLeg.hipX + absorbNorm * 0.24;
      pr.lHipY = 0;
      pr.lHipZ = gait.leftLeg.hipZ;
      pr.lKneeX = gait.leftLeg.kneeX - absorbNorm * 0.42;
      pr.lAnkleX = gait.leftLeg.ankleX + absorbNorm * 0.18;

      pr.rHipX = gait.rightLeg.hipX + absorbNorm * 0.24;
      pr.rHipY = 0;
      pr.rHipZ = gait.rightLeg.hipZ;
      pr.rKneeX = gait.rightLeg.kneeX - absorbNorm * 0.42;
      pr.rAnkleX = gait.rightLeg.ankleX + absorbNorm * 0.18;

      pr.lShPosY = gait.leftArm.shPosY;
      pr.lShPosZ = gait.leftArm.shPosZ;
      pr.lShX = gait.leftArm.shX - absorbNorm * 0.14;
      pr.lShY = gait.leftArm.shY;
      pr.lShZ = gait.leftArm.shZ - absorbNorm * 0.12;
      pr.lElbX = gait.leftArm.elbX + absorbNorm * 0.18;
      pr.lElbZ = gait.leftArm.elbZ;

      pr.rShPosY = gait.rightArm.shPosY;
      pr.rShPosZ = gait.rightArm.shPosZ;
      pr.rShX = gait.rightArm.shX - absorbNorm * 0.14;
      pr.rShY = gait.rightArm.shY;
      pr.rShZ = gait.rightArm.shZ + absorbNorm * 0.12;
      pr.rElbX = gait.rightArm.elbX + absorbNorm * 0.18;
      pr.rElbZ = gait.rightArm.elbZ;
    }

    // 3. Evaluate all other active state poses (only when weight > 0.001)
    if (wIdle > 0.001) {
      const breathe = Math.sin(elapsed * 2.0);
      const shift = Math.sin(elapsed * 0.85) * 0.014;
      const pi = this.poseIdle;
      pi.hipX = shift;
      pi.hipY = 0.96 + breathe * 0.01;
      pi.hipRotX = -0.02;
      pi.hipRotY = shift * 1.3;
      pi.hipRotZ = -shift * 0.85;
      pi.torsoRotX = -0.02 - breathe * 0.008;
      pi.torsoRotY = -shift * 0.5;
      pi.torsoRotZ = shift * 0.25;
      pi.chestRotX = -0.025 - breathe * 0.008;
      pi.chestRotY = -shift * 0.6;
      pi.chestRotZ = shift * 0.3;
      pi.headRotX = -0.02;
      pi.headRotY = shift * 0.8;
      pi.lHipX = -0.04;
      pi.lHipY = 0;
      pi.lHipZ = 0;
      pi.lKneeX = -0.08;
      pi.lAnkleX = 0.04;
      pi.rHipX = 0.05;
      pi.rHipY = 0;
      pi.rHipZ = 0;
      pi.rKneeX = -0.07;
      pi.rAnkleX = 0.03;
      pi.lShPosY = 0.232 + breathe * 0.006;
      pi.lShPosZ = 0;
      pi.lShX = 0.06 + breathe * 0.02;
      pi.lShY = -0.05;
      pi.lShZ = -0.06;
      pi.lElbX = 0.28;
      pi.lElbZ = 0;
      pi.rShPosY = 0.232 + breathe * 0.006;
      pi.rShPosZ = 0;
      pi.rShX = -0.05 - breathe * 0.02;
      pi.rShY = 0.05;
      pi.rShZ = 0.06;
      pi.rElbX = 0.26;
      pi.rElbZ = 0;
    }

    if (wSlide > 0.001) {
      // Stylish PS1 Jackie Chan Stuntmaster forward somersault roll:
      // Phase 1 (0..0.14): ease-in forward dive tuck
      // Phase 2 (0.14..0.84): full 360° forward tumble around curled body COM (y >= 0.50, zero ground clipping!)
      // Phase 3 (0.84..1.00): energetic spring-up recovery hop back into sprint stride
      const r = THREE.MathUtils.clamp(this.rollProgress, 0, 1);
      const diveT = THREE.MathUtils.clamp(r / 0.14, 0, 1);
      const diveEase = diveT * diveT * (3 - 2 * diveT);
      const spinRaw = THREE.MathUtils.clamp((r - 0.14) / 0.7, 0, 1);
      const spinEase =
        spinRaw < 0.5
          ? 2 * spinRaw * spinRaw
          : 1 - Math.pow(-2 * spinRaw + 2, 2) / 2;
      const exitT = THREE.MathUtils.clamp((r - 0.84) / 0.16, 0, 1);
      const exitEase = 1 - Math.pow(1 - exitT, 2);
      const tuckAmount =
        r < 0.14 ? diveEase : r <= 0.84 ? 1 : Math.max(0, 1 - exitEase);
      const rollHop =
        r > 0.84
          ? Math.sin(exitT * Math.PI) * GAME_TUNING.roll.exitHopHeight
          : 0;
      const comY = GAME_TUNING.roll.comHeightY; // 0.50m keeps curled body strictly above ground

      const ps = this.poseSlide;
      ps.hipX = 0;
      ps.hipY =
        r < 0.14
          ? THREE.MathUtils.lerp(0.86, comY, diveEase)
          : r <= 0.84
          ? comY + Math.sin(spinEase * Math.PI) * 0.06
          : THREE.MathUtils.lerp(comY, 0.94, exitEase) + rollHop;

      // Full 360° forward somersault pitch applied smoothly around hips COM
      const baseDivePitch = -0.34 * tuckAmount;
      ps.hipRotX = baseDivePitch - spinEase * Math.PI * 2;
      ps.hipRotY = 0;
      ps.hipRotZ = 0.05 * Math.sin(spinEase * Math.PI);

      // Curled spine & chin tucked neatly during tumble, snapping upright on exit
      ps.torsoRotX = -0.52 * tuckAmount;
      ps.torsoRotY = 0;
      ps.torsoRotZ = 0;
      ps.chestRotX = -0.58 * tuckAmount;
      ps.chestRotY = 0;
      ps.chestRotZ = 0;
      ps.headRotX = -0.45 * tuckAmount + 0.14 * (1 - tuckAmount);
      ps.headRotY = 0;

      // Tightly tucked knees & shins during roll, springing open on energetic exit
      ps.lHipX = THREE.MathUtils.lerp(0.45, 1.62, tuckAmount);
      ps.lHipY = 0;
      ps.lHipZ = -0.08 * tuckAmount;
      ps.lKneeX = THREE.MathUtils.lerp(-0.42, -2.14, tuckAmount);
      ps.lAnkleX = -0.22 * tuckAmount;

      ps.rHipX = THREE.MathUtils.lerp(-0.18, 1.54, tuckAmount);
      ps.rHipY = 0;
      ps.rHipZ = 0.08 * tuckAmount;
      ps.rKneeX = THREE.MathUtils.lerp(-0.36, -2.08, tuckAmount);
      ps.rAnkleX = -0.2 * tuckAmount;

      // Arms tucked tightly around knees/shins during tumble, swinging back into stride on exit
      ps.lShPosY = 0.232;
      ps.lShPosZ = -0.02 * tuckAmount;
      ps.lShX = THREE.MathUtils.lerp(0.48, 1.24, tuckAmount);
      ps.lShY = -0.22 * tuckAmount;
      ps.lShZ = THREE.MathUtils.lerp(-0.24, -0.18, tuckAmount);
      ps.lElbX = THREE.MathUtils.lerp(1.1, 1.72, tuckAmount);
      ps.lElbZ = 0.22 * tuckAmount;

      ps.rShPosY = 0.232;
      ps.rShPosZ = -0.02 * tuckAmount;
      ps.rShX = THREE.MathUtils.lerp(-0.28, 1.24, tuckAmount);
      ps.rShY = 0.22 * tuckAmount;
      ps.rShZ = THREE.MathUtils.lerp(0.24, 0.18, tuckAmount);
      ps.rElbX = THREE.MathUtils.lerp(1.05, 1.72, tuckAmount);
      ps.rElbZ = -0.22 * tuckAmount;
    }

    if (wJump > 0.001) {
      // Fluid, continuous jump body language — zero abrupt boolean switches!
      // Smoothly blends Takeoff Drive (ascent) -> Compact Apex Tuck (apex) -> Landing Prep (descent)
      // plus silky C2 flip tuck envelope that enters cleanly and opens upright before touchdown.
      const refVy = hasHighJump ? 15.5 : 11.5;
      const phases = evaluateJumpPosePhases(playerVy, refVy);
      const airBlend = THREE.MathUtils.clamp(playerVy / refVy, -1, 1);
      const smoothFlipT = this.jumpFlipActive
        ? evaluateSmoothFlipProgress(this.jumpFlipProgress)
        : 0;
      const flipTuck = this.jumpFlipActive
        ? Math.pow(Math.sin(smoothFlipT * Math.PI), 0.85)
        : 0;

      const pj = this.poseJump;
      pj.hipX = 0;
      pj.hipY = 0.98 + phases.ascent * 0.05 + phases.apex * 0.04;
      // Smooth slight forward lean transitioning naturally from takeoff into landing prep
      pj.hipRotX =
        (-0.09 * phases.ascent - 0.13 * phases.apex - 0.17 * phases.descent) -
        flipTuck * 0.22;
      pj.hipRotY = 0.04 * airBlend * (1 - flipTuck);
      pj.hipRotZ = 0;
      pj.torsoRotX =
        (-0.06 * phases.ascent - 0.1 * phases.apex - 0.11 * phases.descent) -
        flipTuck * 0.34;
      pj.torsoRotY = -0.02 * airBlend * (1 - flipTuck);
      pj.torsoRotZ = 0;
      pj.chestRotX =
        (-0.07 * phases.ascent - 0.11 * phases.apex - 0.11 * phases.descent) -
        flipTuck * 0.36;
      pj.chestRotY = -0.02 * airBlend * (1 - flipTuck);
      pj.chestRotZ = 0;
      pj.headRotX =
        (0.18 * phases.ascent + 0.24 * phases.apex + 0.28 * phases.descent) -
        flipTuck * 0.4;
      pj.headRotY =
        THREE.MathUtils.clamp(-lateralVelocity * 0.018, -0.14, 0.14) * (1 - flipTuck);

      // Continuous leg kinematics across Ascent -> Apex -> Descent
      const baseLHip =
        0.84 * phases.ascent + 0.94 * phases.apex + 0.32 * phases.descent;
      const baseLKnee =
        -0.82 * phases.ascent - 1.28 * phases.apex - 0.34 * phases.descent;
      const baseLAnkle =
        0.16 * phases.ascent - 0.12 * phases.apex + 0.12 * phases.descent;

      const baseRHip =
        -0.28 * phases.ascent + 0.82 * phases.apex + 0.26 * phases.descent;
      const baseRKnee =
        -0.24 * phases.ascent - 1.18 * phases.apex - 0.3 * phases.descent;
      const baseRAnkle =
        -0.38 * phases.ascent - 0.14 * phases.apex + 0.1 * phases.descent;

      pj.lHipX = THREE.MathUtils.lerp(baseLHip, 1.46, flipTuck);
      pj.lHipY = 0;
      pj.lHipZ = -0.04;
      pj.lKneeX = THREE.MathUtils.lerp(baseLKnee, -1.94, flipTuck);
      pj.lAnkleX = THREE.MathUtils.lerp(baseLAnkle, -0.18, flipTuck);

      pj.rHipX = THREE.MathUtils.lerp(baseRHip, 1.4, flipTuck);
      pj.rHipY = 0;
      pj.rHipZ = 0.04;
      pj.rKneeX = THREE.MathUtils.lerp(baseRKnee, -1.9, flipTuck);
      pj.rAnkleX = THREE.MathUtils.lerp(baseRAnkle, -0.18, flipTuck);

      // Continuous arm kinematics: lift smoothly on takeoff, gather cleanly near apex/flip, lower for landing balance
      const baseLShX =
        1.14 * phases.ascent + 0.52 * phases.apex - 0.34 * phases.descent;
      const baseRShX =
        0.86 * phases.ascent + 0.44 * phases.apex - 0.38 * phases.descent;
      const baseShZ =
        0.31 * phases.ascent + 0.36 * phases.apex + 0.43 * phases.descent;
      const baseElb =
        0.96 * phases.ascent + 1.15 * phases.apex + 0.72 * phases.descent;

      pj.lShPosY = 0.244;
      pj.lShPosZ = -0.015;
      pj.lShX = THREE.MathUtils.lerp(baseLShX, 1.14, flipTuck);
      pj.lShY = -0.12;
      pj.lShZ = THREE.MathUtils.lerp(-baseShZ, -0.18, flipTuck);
      pj.lElbX = THREE.MathUtils.lerp(baseElb, 1.66, flipTuck);
      pj.lElbZ = 0.14 * flipTuck;

      pj.rShPosY = 0.242;
      pj.rShPosZ = -0.01;
      pj.rShX = THREE.MathUtils.lerp(baseRShX, 1.14, flipTuck);
      pj.rShY = 0.12;
      pj.rShZ = THREE.MathUtils.lerp(baseShZ, 0.18, flipTuck);
      pj.rElbX = THREE.MathUtils.lerp(baseElb - 0.03, 1.66, flipTuck);
      pj.rElbZ = -0.14 * flipTuck;
    }

    if (wDoubleJump > 0.001) {
      const airBlend = THREE.MathUtils.clamp(playerVy / 12, -1, 1);
      const boost = this.doubleJumpImpulse;
      const pd = this.poseDoubleJump;
      pd.hipX = 0;
      pd.hipY = 1.02 + boost * 0.06;
      pd.hipRotX = -(0.12 + boost * 0.08);
      pd.hipRotY = 0;
      pd.hipRotZ = 0;
      pd.torsoRotX = -0.08;
      pd.torsoRotY = 0;
      pd.torsoRotZ = 0;
      pd.chestRotX = -0.08;
      pd.chestRotY = 0;
      pd.chestRotZ = 0;
      pd.headRotX = 0.14;
      pd.headRotY = 0;
      pd.lHipX = 0.62 + Math.max(0, airBlend) * 0.24;
      pd.lHipY = 0;
      pd.lHipZ = -0.03;
      pd.lKneeX = -(0.78 + Math.max(0, airBlend) * 0.28);
      pd.lAnkleX = 0.16;
      pd.rHipX = 0.52 + Math.max(0, airBlend) * 0.22;
      pd.rHipY = 0;
      pd.rHipZ = 0.03;
      pd.rKneeX = -(0.68 + Math.max(0, airBlend) * 0.24);
      pd.rAnkleX = 0.12;
      pd.lShPosY = 0.246;
      pd.lShPosZ = -0.015;
      pd.lShX = 0.52 + airBlend * 0.22;
      pd.lShY = -0.1;
      pd.lShZ = -0.38;
      pd.lElbX = 1.08;
      pd.lElbZ = 0;
      pd.rShPosY = 0.246;
      pd.rShPosZ = -0.015;
      pd.rShX = 0.48 + airBlend * 0.22;
      pd.rShY = 0.1;
      pd.rShZ = 0.38;
      pd.rElbX = 1.05;
      pd.rElbZ = 0;
    }

    if (wFlight > 0.001) {
      // Natural Subway-Surfers Jetpack Flight Posture:
      // Smooth dynamic forward lean, head looking clearly ahead, twin rear nozzles firing fiery exhaust backward!
      const hoverBob = Math.sin(elapsed * 5.0) * 0.05;
      const bankArm = THREE.MathUtils.clamp(-lateralVelocity * 0.025, -0.22, 0.22);
      const pf = this.poseFlight;
      pf.hipX = 0;
      pf.hipY = 1.1 + hoverBob;
      pf.hipRotX = -0.64;
      pf.hipRotY = 0;
      pf.hipRotZ = 0;
      pf.torsoRotX = -0.12;
      pf.torsoRotY = 0;
      pf.torsoRotZ = 0;
      pf.chestRotX = -0.14;
      pf.chestRotY = 0;
      pf.chestRotZ = 0;
      pf.headRotX = 0.68;
      pf.headRotY = THREE.MathUtils.clamp(-lateralVelocity * 0.02, -0.16, 0.16);
      // Relaxed slightly staggered airborne legs trailing cleanly
      pf.lHipX = -0.14 + Math.sin(elapsed * 4.2) * 0.04;
      pf.lHipY = 0;
      pf.lHipZ = -0.04;
      pf.lKneeX = -0.34;
      pf.lAnkleX = -0.36;
      pf.rHipX = 0.06 - Math.sin(elapsed * 4.2) * 0.04;
      pf.rHipY = 0;
      pf.rHipZ = 0.04;
      pf.rKneeX = -0.46;
      pf.rAnkleX = -0.38;
      // Balanced aerodynamic arms holding natural flight poise (not awkward stiff horizontal plank)
      pf.lShPosY = 0.242;
      pf.lShPosZ = -0.015;
      pf.lShX = 0.58;
      pf.lShY = -0.12;
      pf.lShZ = -0.42 + bankArm;
      pf.lElbX = 0.92;
      pf.lElbZ = 0;
      pf.rShPosY = 0.242;
      pf.rShPosZ = -0.015;
      pf.rShX = 0.54;
      pf.rShY = 0.12;
      pf.rShZ = 0.42 + bankArm;
      pf.rElbX = 0.9;
      pf.rElbZ = 0;
    }

    if (wHoverboard > 0.001) {
      // Dynamic Sideways Subway-Surfers Stance («زلاجة بر الوالدين»):
      // Closed-form kinematics locks BOTH shoe soles flush onto y = HOVERBOARD_DECK_TOP_Y
      // across cruising, lane carves, Ollie jumps, and shock-absorbing landing crouches!
      const hs = isHoverCrouch
        ? evaluateHoverboardStance({
            elapsed,
            lateralVelocity,
            playerVy,
            isAirborne: isHoverAir,
            landingDip: this.landingDip,
            isCrouchSlide: false,
          })
        : hoverStance;
      const ph = this.poseHoverboard;
      ph.hipX = hs.hipX;
      ph.hipY = hs.hipY;
      ph.hipRotX = hs.hipRotX;
      ph.hipRotY = hs.hipRotY;
      ph.hipRotZ = hs.hipRotZ;
      ph.torsoRotX = hs.torsoRotX;
      ph.torsoRotY = hs.torsoRotY;
      ph.torsoRotZ = hs.torsoRotZ;
      ph.chestRotX = hs.chestRotX;
      ph.chestRotY = hs.chestRotY;
      ph.chestRotZ = hs.chestRotZ;
      ph.headRotX = hs.headRotX;
      ph.headRotY = hs.headRotY;
      ph.lHipX = hs.leftLeg.hipX;
      ph.lHipY = hs.leftLeg.hipY;
      ph.lHipZ = hs.leftLeg.hipZ;
      ph.lKneeX = hs.leftLeg.kneeX;
      ph.lAnkleX = hs.leftLeg.ankleX;
      ph.lAnkleZ = hs.leftLeg.ankleZ;
      ph.rHipX = hs.rightLeg.hipX;
      ph.rHipY = hs.rightLeg.hipY;
      ph.rHipZ = hs.rightLeg.hipZ;
      ph.rKneeX = hs.rightLeg.kneeX;
      ph.rAnkleX = hs.rightLeg.ankleX;
      ph.rAnkleZ = hs.rightLeg.ankleZ;
      ph.lShPosY = hs.leftArm.shPosY;
      ph.lShPosZ = hs.leftArm.shPosZ;
      ph.lShX = hs.leftArm.shX;
      ph.lShY = hs.leftArm.shY;
      ph.lShZ = hs.leftArm.shZ;
      ph.lElbX = hs.leftArm.elbX;
      ph.lElbZ = hs.leftArm.elbZ;
      ph.rShPosY = hs.rightArm.shPosY;
      ph.rShPosZ = hs.rightArm.shPosZ;
      ph.rShX = hs.rightArm.shX;
      ph.rShY = hs.rightArm.shY;
      ph.rShZ = hs.rightArm.shZ;
      ph.rElbX = hs.rightArm.elbX;
      ph.rElbZ = hs.rightArm.elbZ;
    }

    if (wHoverboardSlide > 0.001) {
      // Aerodynamic low crouch ON hoverboard maintaining sideways skate stance & exact foot-to-deck contact!
      const hcs = isHoverCrouch
        ? hoverStance
        : evaluateHoverboardStance({
            elapsed,
            lateralVelocity,
            playerVy,
            isAirborne: false,
            landingDip: this.landingDip,
            isCrouchSlide: true,
          });
      const phs = this.poseHoverboardSlide;
      phs.hipX = hcs.hipX;
      phs.hipY = hcs.hipY;
      phs.hipRotX = hcs.hipRotX;
      phs.hipRotY = hcs.hipRotY;
      phs.hipRotZ = hcs.hipRotZ;
      phs.torsoRotX = hcs.torsoRotX;
      phs.torsoRotY = hcs.torsoRotY;
      phs.torsoRotZ = hcs.torsoRotZ;
      phs.chestRotX = hcs.chestRotX;
      phs.chestRotY = hcs.chestRotY;
      phs.chestRotZ = hcs.chestRotZ;
      phs.headRotX = hcs.headRotX;
      phs.headRotY = hcs.headRotY;
      phs.lHipX = hcs.leftLeg.hipX;
      phs.lHipY = hcs.leftLeg.hipY;
      phs.lHipZ = hcs.leftLeg.hipZ;
      phs.lKneeX = hcs.leftLeg.kneeX;
      phs.lAnkleX = hcs.leftLeg.ankleX;
      phs.lAnkleZ = hcs.leftLeg.ankleZ;
      phs.rHipX = hcs.rightLeg.hipX;
      phs.rHipY = hcs.rightLeg.hipY;
      phs.rHipZ = hcs.rightLeg.hipZ;
      phs.rKneeX = hcs.rightLeg.kneeX;
      phs.rAnkleX = hcs.rightLeg.ankleX;
      phs.rAnkleZ = hcs.rightLeg.ankleZ;
      phs.lShPosY = hcs.leftArm.shPosY;
      phs.lShPosZ = hcs.leftArm.shPosZ;
      phs.lShX = hcs.leftArm.shX;
      phs.lShY = hcs.leftArm.shY;
      phs.lShZ = hcs.leftArm.shZ;
      phs.lElbX = hcs.leftArm.elbX;
      phs.lElbZ = hcs.leftArm.elbZ;
      phs.rShPosY = hcs.rightArm.shPosY;
      phs.rShPosZ = hcs.rightArm.shPosZ;
      phs.rShX = hcs.rightArm.shX;
      phs.rShY = hcs.rightArm.shY;
      phs.rShZ = hcs.rightArm.shZ;
      phs.rElbX = hcs.rightArm.elbX;
      phs.rElbZ = hcs.rightArm.elbZ;
    }

    if (wGameOver > 0.001) {
      const pg = this.poseGameOver;
      if (this.shadowConsumeActive) {
        // «الغفلة» Stage-3 Slow, Dramatic 3-Phase Collapse:
        // Phase 1 (0.00..0.28): Halted & seized by darkness — shuddering, knees beginning to buckle
        // Phase 2 (0.28..0.72): Slow collapse down onto knees — torso hunching heavy, arms draining limp
        // Phase 3 (0.72..1.00): Slow final topple flat onto the engulfing «الغفلة» shadow
        const f = THREE.MathUtils.clamp(this.shadowFallProgress, 0, 1);
        const smooth = (x: number) => x * x * (3 - 2 * x);
        const p1 = smooth(THREE.MathUtils.clamp(f / 0.28, 0, 1));
        const p2 = smooth(THREE.MathUtils.clamp((f - 0.28) / 0.44, 0, 1));
        const p3 = smooth(THREE.MathUtils.clamp((f - 0.72) / 0.28, 0, 1));

        const shiver = (1 - p2) * Math.sin(elapsed * 24) * 0.055;
        pg.hipX = p2 * 0.03 + p3 * 0.07;
        pg.hipY =
          f < 0.28
            ? THREE.MathUtils.lerp(0.92, 0.76, p1)
            : f < 0.72
            ? THREE.MathUtils.lerp(0.76, 0.42, p2)
            : THREE.MathUtils.lerp(0.42, 0.14, p3);
        pg.hipRotX =
          f < 0.28
            ? THREE.MathUtils.lerp(-0.08, -0.26, p1)
            : f < 0.72
            ? THREE.MathUtils.lerp(-0.26, -0.62, p2)
            : THREE.MathUtils.lerp(-0.62, -1.44, p3);
        pg.hipRotY = p2 * 0.1 + p3 * 0.12;
        pg.hipRotZ = p2 * 0.12 + p3 * 0.22 + shiver;

        pg.torsoRotX = THREE.MathUtils.lerp(-0.1, -0.34, p2) * (1 - p3 * 0.45);
        pg.torsoRotY = p2 * 0.08 + p3 * 0.06;
        pg.torsoRotZ = p2 * 0.08 + p3 * 0.1;
        pg.chestRotX = THREE.MathUtils.lerp(-0.08, -0.32, p2) * (1 - p3 * 0.5);
        pg.chestRotY = p2 * 0.06 + p3 * 0.06;
        pg.chestRotZ = p2 * 0.06 + p3 * 0.08;
        pg.headRotX =
          f < 0.72
            ? THREE.MathUtils.lerp(-0.12, -0.58, p2)
            : THREE.MathUtils.lerp(-0.58, -0.44, p3);
        pg.headRotY = p2 * 0.18 + p3 * 0.12;

        // Knees buckle deeply in Phase 2, then soften as body topples flat in Phase 3
        pg.lHipX =
          f < 0.72
            ? THREE.MathUtils.lerp(0.28, 1.15, p2)
            : THREE.MathUtils.lerp(1.15, 0.28, p3);
        pg.lHipY = 0;
        pg.lHipZ = -0.14 * (p2 * 0.6 + p3 * 0.4);
        pg.lKneeX =
          f < 0.72
            ? THREE.MathUtils.lerp(-0.45, -1.85, p2)
            : THREE.MathUtils.lerp(-1.85, -0.46, p3);
        pg.lAnkleX = -0.26 * p2;

        pg.rHipX =
          f < 0.72
            ? THREE.MathUtils.lerp(0.18, 0.96, p2)
            : THREE.MathUtils.lerp(0.96, 0.14, p3);
        pg.rHipY = 0;
        pg.rHipZ = 0.18 * (p2 * 0.6 + p3 * 0.4);
        pg.rKneeX =
          f < 0.72
            ? THREE.MathUtils.lerp(-0.35, -1.68, p2)
            : THREE.MathUtils.lerp(-1.68, -0.34, p3);
        pg.rAnkleX = -0.22 * p2;

        // Arms clutch briefly in Phase 1, droop limply in Phase 2, then splay onto the shadow in Phase 3
        pg.lShPosY = 0.235;
        pg.lShPosZ = 0;
        pg.lShX =
          f < 0.28
            ? THREE.MathUtils.lerp(0.32, 0.72, p1)
            : f < 0.72
            ? THREE.MathUtils.lerp(0.72, 0.48, p2)
            : THREE.MathUtils.lerp(0.48, 1.88, p3);
        pg.lShY = -0.18 * p3;
        pg.lShZ = THREE.MathUtils.lerp(-0.18, -0.62, p3);
        pg.lElbX =
          f < 0.72
            ? THREE.MathUtils.lerp(0.85, 0.55, p2)
            : THREE.MathUtils.lerp(0.55, 0.36, p3);
        pg.lElbZ = 0;

        pg.rShPosY = 0.235;
        pg.rShPosZ = 0;
        pg.rShX =
          f < 0.28
            ? THREE.MathUtils.lerp(0.28, 0.65, p1)
            : f < 0.72
            ? THREE.MathUtils.lerp(0.65, 0.42, p2)
            : THREE.MathUtils.lerp(0.42, 1.62, p3);
        pg.rShY = 0.22 * p3;
        pg.rShZ = THREE.MathUtils.lerp(0.18, 0.68, p3);
        pg.rElbX =
          f < 0.72
            ? THREE.MathUtils.lerp(0.78, 0.5, p2)
            : THREE.MathUtils.lerp(0.5, 0.32, p3);
        pg.rElbZ = 0;
      } else {
        // Iconic Pepsiman defeat pose (frontal crashes): sitting upright on the ground holding head
        const groanSway = Math.sin(elapsed * 3.8) * 0.05;
        const headShake = Math.sin(elapsed * 4.4) * 0.12;
        pg.hipX = 0;
        pg.hipY = 0.21;
        pg.hipRotX = 0.12;
        pg.hipRotY = 0.06;
        pg.hipRotZ = 0;
        pg.torsoRotX = -0.1;
        pg.torsoRotY = groanSway * 0.25;
        pg.torsoRotZ = groanSway * 0.45;
        pg.chestRotX = -0.12;
        pg.chestRotY = groanSway * 0.35;
        pg.chestRotZ = groanSway * 0.55;
        pg.headRotX = -0.26;
        pg.headRotY = headShake;
        pg.lHipX = 1.66;
        pg.lHipY = 0;
        pg.lHipZ = -0.22;
        pg.lKneeX = -0.78;
        pg.lAnkleX = 0.24;
        pg.rHipX = 1.6;
        pg.rHipY = 0;
        pg.rHipZ = 0.24;
        pg.rKneeX = -0.72;
        pg.rAnkleX = 0.22;
        pg.lShPosY = 0.246;
        pg.lShPosZ = -0.015;
        pg.lShX = 2.2;
        pg.lShY = -0.6;
        pg.lShZ = -0.9;
        pg.lElbX = 2.0;
        pg.lElbZ = 0.4;
        pg.rShPosY = 0.246;
        pg.rShPosZ = -0.015;
        pg.rShX = 2.2;
        pg.rShY = 0.6;
        pg.rShZ = 0.9;
        pg.rElbX = 2.0;
        pg.rElbZ = -0.4;
      }
    }

    // 4. Compute exact normalized weighted sum across all active states
    resetPose(this.blendedPose);
    if (wIdle > 0.001) accumulatePose(this.blendedPose, this.poseIdle, wIdle);
    if (wRun > 0.001) accumulatePose(this.blendedPose, this.poseRun, wRun);
    if (wJump > 0.001) accumulatePose(this.blendedPose, this.poseJump, wJump);
    if (wDoubleJump > 0.001) {
      accumulatePose(this.blendedPose, this.poseDoubleJump, wDoubleJump);
    }
    if (wSlide > 0.001) accumulatePose(this.blendedPose, this.poseSlide, wSlide);
    if (wFlight > 0.001) accumulatePose(this.blendedPose, this.poseFlight, wFlight);
    if (wHoverboard > 0.001) {
      accumulatePose(this.blendedPose, this.poseHoverboard, wHoverboard);
    }
    if (wHoverboardSlide > 0.001) {
      accumulatePose(this.blendedPose, this.poseHoverboardSlide, wHoverboardSlide);
    }
    if (wGameOver > 0.001) {
      accumulatePose(this.blendedPose, this.poseGameOver, wGameOver);
    }

    // 5. Apply blended pose with light FPS-independent exponential inertia smoothing (zero snapping)
    const p = this.blendedPose;
    const jointLerp = 1 - Math.exp(-24 * dt);
    this.hips.position.x += (p.hipX - this.hips.position.x) * jointLerp;
    if (this.jumpFlipActive) {
      // Smooth C2 360° flip around body center of mass (never feet) synced to airtime
      const smoothFlip = evaluateSmoothFlipProgress(this.jumpFlipProgress);
      const comY =
        Math.max(GAME_TUNING.flips.centerOfMassY, p.hipY) +
        Math.sin(smoothFlip * Math.PI) * 0.12;
      this.hips.position.y += (comY - this.hips.position.y) * jointLerp;
      this.hips.rotation.x = p.hipRotX - this.jumpFlipDirection * smoothFlip * Math.PI * 2;
    } else if (wSlide > 0.45 && !hasHoverboard) {
      // Apply direct 360° forward tumble rotation during PS1 roll without Euler lerp wrapping lag
      this.hips.position.y += (p.hipY - this.hips.position.y) * jointLerp;
      this.hips.rotation.x = p.hipRotX;
    } else {
      this.hips.position.y += (p.hipY - this.hips.position.y) * jointLerp;
      // Shortest angular path guarantees zero backward 360° unwind after flips or rolls!
      this.hips.rotation.x +=
        shortestAngleDelta(this.hips.rotation.x, p.hipRotX) * jointLerp;
    }
    this.hips.rotation.y += (p.hipRotY - this.hips.rotation.y) * jointLerp;
    this.hips.rotation.z += (p.hipRotZ - this.hips.rotation.z) * jointLerp;
    this.torso.rotation.x += (p.torsoRotX - this.torso.rotation.x) * jointLerp;
    this.torso.rotation.y += (p.torsoRotY - this.torso.rotation.y) * jointLerp;
    this.torso.rotation.z += (p.torsoRotZ - this.torso.rotation.z) * jointLerp;
    this.upperChest.rotation.x +=
      (p.chestRotX - this.upperChest.rotation.x) * jointLerp;
    this.upperChest.rotation.y +=
      (p.chestRotY - this.upperChest.rotation.y) * jointLerp;
    this.upperChest.rotation.z +=
      (p.chestRotZ - this.upperChest.rotation.z) * jointLerp;
    const dizzyHeadWobble =
      this.staggerTime > 0 ? Math.sin(elapsed * 24) * 0.14 * (this.staggerTime / 0.55) : 0;
    this.headGroup.rotation.x += (p.headRotX - this.headGroup.rotation.x) * jointLerp;
    this.headGroup.rotation.y +=
      (p.headRotY + dizzyHeadWobble - this.headGroup.rotation.y) * jointLerp;
    this.leftHip.rotation.x += (p.lHipX - this.leftHip.rotation.x) * jointLerp;
    this.leftHip.rotation.y += (p.lHipY - this.leftHip.rotation.y) * jointLerp;
    this.leftHip.rotation.z += (p.lHipZ - this.leftHip.rotation.z) * jointLerp;
    this.leftKnee.rotation.x += (p.lKneeX - this.leftKnee.rotation.x) * jointLerp;
    this.leftAnkle.rotation.x += (p.lAnkleX - this.leftAnkle.rotation.x) * jointLerp;
    this.leftAnkle.rotation.z += (p.lAnkleZ - this.leftAnkle.rotation.z) * jointLerp;
    this.rightHip.rotation.x += (p.rHipX - this.rightHip.rotation.x) * jointLerp;
    this.rightHip.rotation.y += (p.rHipY - this.rightHip.rotation.y) * jointLerp;
    this.rightHip.rotation.z += (p.rHipZ - this.rightHip.rotation.z) * jointLerp;
    this.rightKnee.rotation.x += (p.rKneeX - this.rightKnee.rotation.x) * jointLerp;
    this.rightAnkle.rotation.x += (p.rAnkleX - this.rightAnkle.rotation.x) * jointLerp;
    this.rightAnkle.rotation.z += (p.rAnkleZ - this.rightAnkle.rotation.z) * jointLerp;
    this.leftShoulder.position.y += (p.lShPosY - this.leftShoulder.position.y) * jointLerp;
    this.leftShoulder.position.z += (p.lShPosZ - this.leftShoulder.position.z) * jointLerp;
    this.leftShoulder.rotation.x += (p.lShX - this.leftShoulder.rotation.x) * jointLerp;
    this.leftShoulder.rotation.y += (p.lShY - this.leftShoulder.rotation.y) * jointLerp;
    this.leftShoulder.rotation.z += (p.lShZ - this.leftShoulder.rotation.z) * jointLerp;
    this.leftElbow.rotation.x += (p.lElbX - this.leftElbow.rotation.x) * jointLerp;
    this.leftElbow.rotation.z += (p.lElbZ - this.leftElbow.rotation.z) * jointLerp;
    this.rightShoulder.position.y += (p.rShPosY - this.rightShoulder.position.y) * jointLerp;
    this.rightShoulder.position.z += (p.rShPosZ - this.rightShoulder.position.z) * jointLerp;
    this.rightShoulder.rotation.x += (p.rShX - this.rightShoulder.rotation.x) * jointLerp;
    this.rightShoulder.rotation.y += (p.rShY - this.rightShoulder.rotation.y) * jointLerp;
    this.rightShoulder.rotation.z += (p.rShZ - this.rightShoulder.rotation.z) * jointLerp;
    this.rightElbow.rotation.x += (p.rElbX - this.rightElbow.rotation.x) * jointLerp;
    this.rightElbow.rotation.z += (p.rElbZ - this.rightElbow.rotation.z) * jointLerp;

    // Secondary dynamic wind flutter on Omar's black headband cloth tails
    if (this.headbandGroup.visible) {
      const windLift = isActiveMotion ? 0.58 + speedNorm * 0.42 : 0.08;
      const flutterFreq = isActiveMotion ? 15 + speedNorm * 8 : 3;
      this.headbandTailL.rotation.x =
        windLift + Math.sin(elapsed * flutterFreq) * (isActiveMotion ? 0.24 : 0.04);
      this.headbandTailL.rotation.z =
        -0.14 + Math.cos(elapsed * (flutterFreq * 0.72)) * (isActiveMotion ? 0.16 : 0.03);
      this.headbandTailR.rotation.x =
        windLift * 0.92 +
        Math.sin(elapsed * flutterFreq + 1.3) * (isActiveMotion ? 0.26 : 0.04);
      this.headbandTailR.rotation.z =
        0.18 + Math.sin(elapsed * (flutterFreq * 0.68) + 0.8) * (isActiveMotion ? 0.16 : 0.03);
    }

    // Subtle organic backpack secondary inertia blended smoothly with run weight
    const targetPackY = 0.09 + -runBounceC2 * 0.014 * wRun;
    const targetPackRotZ = THREE.MathUtils.clamp(-lateralVelocity * 0.008, -0.09, 0.09);
    this.backpackGroup.position.y +=
      (targetPackY - this.backpackGroup.position.y) * jointLerp;
    this.backpackGroup.rotation.z +=
      (targetPackRotZ - this.backpackGroup.rotation.z) * jointLerp;
  }
}

/**
 * Redesigned 3D Stalking Shadow Chaser «الغفلة» (Heedlessness):
 * A dramatic, dark cloaked shadow entity sprinting behind the runner near the bottom
 * of the viewport (Subway Surfers pursuit style — ZERO flat spiky text circle under feet!).
 * - Visible at the start of every run before smoothly receding off-screen behind.
 * - Surges menacingly close behind the runner on a side-swipe stumble for several seconds.
 * - Climbs bus ramps and rooftops with the runner and uses a clean circular Blob Shadow.
 */
export class ChaserCharacter {
  public readonly root = new THREE.Group();
  private readonly bodyGroup = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();
  private readonly cloakTailGroup = new THREE.Group();
  private readonly wisps: {
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
  }[] = [];

  private readonly wispTex: THREE.CanvasTexture;
  private readonly blobShadowTex: THREE.CanvasTexture;
  private readonly cloakMat: THREE.MeshStandardMaterial;
  private readonly innerCowlMat: THREE.MeshStandardMaterial;
  private readonly rimTrimMat: THREE.MeshStandardMaterial;
  private readonly eyeMat: THREE.MeshStandardMaterial;
  private readonly blobShadowMat: THREE.MeshBasicMaterial;
  private readonly blobShadowMesh: THREE.Mesh;
  private readonly geometries: THREE.BufferGeometry[] = [];

  private visibilityAlpha = 0;
  private sprintPhase = 0;

  constructor() {
    this.wispTex = this.createSoftSmokeTexture();
    this.blobShadowTex = this.createBlobShadowTexture();

    this.cloakMat = new THREE.MeshStandardMaterial({
      color: 0x0d0a18,
      emissive: 0x1a0b2e,
      emissiveIntensity: 0.35,
      roughness: 0.86,
      metalness: 0.08,
      transparent: true,
      opacity: 0,
    });

    this.innerCowlMat = new THREE.MeshStandardMaterial({
      color: 0x05030a,
      roughness: 0.95,
      metalness: 0.02,
      transparent: true,
      opacity: 0,
    });

    this.rimTrimMat = new THREE.MeshStandardMaterial({
      color: 0x4c1d95,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.55,
      roughness: 0.45,
      metalness: 0.2,
      transparent: true,
      opacity: 0,
    });

    this.eyeMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xf43f5e,
      emissiveIntensity: 2.1,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0,
    });

    this.blobShadowMat = new THREE.MeshBasicMaterial({
      map: this.blobShadowTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    // Clean circular Blob Shadow grounded under the chaser (zero shadow-map overhead)
    const shadowGeo = new THREE.CircleGeometry(0.74, 20);
    shadowGeo.rotateX(-Math.PI / 2);
    this.geometries.push(shadowGeo);
    this.blobShadowMesh = new THREE.Mesh(shadowGeo, this.blobShadowMat);
    this.blobShadowMesh.position.set(0, 0.018, 0);
    this.root.add(this.blobShadowMesh);

    // Main stalking 3D silhouette facing forward (-Z toward the runner)
    this.bodyGroup.position.set(0, 0.14, 0);
    this.root.add(this.bodyGroup);

    // 1. Primary sculpted dark cloak torso (sleek athletic runner silhouette)
    const torsoGeo = new THREE.CylinderGeometry(0.22, 0.34, 0.72, 12);
    this.geometries.push(torsoGeo);
    const torso = new THREE.Mesh(torsoGeo, this.cloakMat);
    torso.position.set(0, 0.84, 0);
    this.bodyGroup.add(torso);

    // 2. Sculpted rounded shoulders (sleek, never boxy)
    const mantleGeo = new THREE.SphereGeometry(0.28, 12, 10);
    this.geometries.push(mantleGeo);
    const mantle = new THREE.Mesh(mantleGeo, this.cloakMat);
    mantle.position.set(0, 1.14, 0.01);
    mantle.scale.set(1.22, 0.62, 0.78);
    this.bodyGroup.add(mantle);

    // 3. Subtle glowing violet-crimson collar rim separating shoulders from hood
    const collarGeo = new THREE.TorusGeometry(0.19, 0.026, 8, 18);
    collarGeo.rotateX(Math.PI / 2);
    this.geometries.push(collarGeo);
    const collar = new THREE.Mesh(collarGeo, this.rimTrimMat);
    collar.position.set(0, 1.24, -0.02);
    this.bodyGroup.add(collar);

    // 4. Lower billowing shadow cloak & striding legs (sprinting cleanly behind the runner)
    this.cloakTailGroup.position.set(0, 0.48, 0.04);
    const tailCenterGeo = new THREE.ConeGeometry(0.32, 0.52, 10);
    this.geometries.push(tailCenterGeo);
    const tailCenter = new THREE.Mesh(tailCenterGeo, this.cloakMat);
    tailCenter.rotation.x = Math.PI + 0.28;
    tailCenter.position.set(0, -0.08, 0.12);
    this.cloakTailGroup.add(tailCenter);

    const legGeo = new THREE.CylinderGeometry(0.068, 0.048, 0.54, 8);
    this.geometries.push(legGeo);
    [-0.14, 0.14].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, this.innerCowlMat);
      leg.position.set(lx, -0.22, lx < 0 ? -0.06 : 0.08);
      leg.rotation.x = lx < 0 ? 0.35 : -0.35;
      this.cloakTailGroup.add(leg);
    });
    this.bodyGroup.add(this.cloakTailGroup);

    // 5. Hooded shadow head with deep recessed cowl and glowing crimson eye slits
    this.headGroup.position.set(0, 1.38, -0.04);
    const hoodGeo = new THREE.SphereGeometry(0.22, 14, 12);
    this.geometries.push(hoodGeo);
    const hood = new THREE.Mesh(hoodGeo, this.cloakMat);
    hood.scale.set(0.95, 1.04, 1.1);
    this.headGroup.add(hood);

    const hoodTipGeo = new THREE.ConeGeometry(0.15, 0.3, 10);
    this.geometries.push(hoodTipGeo);
    const hoodTip = new THREE.Mesh(hoodTipGeo, this.cloakMat);
    hoodTip.rotation.x = Math.PI * 0.54;
    hoodTip.position.set(0, 0.06, 0.2);
    this.headGroup.add(hoodTip);

    const cowlFaceGeo = new THREE.SphereGeometry(0.16, 10, 10);
    this.geometries.push(cowlFaceGeo);
    const cowlFace = new THREE.Mesh(cowlFaceGeo, this.innerCowlMat);
    cowlFace.position.set(0, -0.02, -0.08);
    this.headGroup.add(cowlFace);

    const eyeGeo = new THREE.BoxGeometry(0.062, 0.022, 0.022);
    this.geometries.push(eyeGeo);
    [-0.062, 0.062].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, this.eyeMat);
      eye.position.set(ex, 0.01, -0.23);
      eye.rotation.z = ex < 0 ? -0.18 : 0.18;
      this.headGroup.add(eye);
    });
    this.bodyGroup.add(this.headGroup);

    // 6. Articulated stalking arms reaching toward the runner
    const upperArmGeo = new THREE.CylinderGeometry(0.064, 0.052, 0.34, 8);
    const forearmGeo = new THREE.CylinderGeometry(0.05, 0.036, 0.3, 8);
    const handGeo = new THREE.ConeGeometry(0.05, 0.14, 6);
    this.geometries.push(upperArmGeo, forearmGeo, handGeo);

    const buildArm = (target: THREE.Group, side: -1 | 1) => {
      target.position.set(side * 0.31, 1.12, -0.02);
      const upper = new THREE.Mesh(upperArmGeo, this.cloakMat);
      upper.position.set(0, -0.15, 0);
      target.add(upper);

      const lower = new THREE.Mesh(forearmGeo, this.innerCowlMat);
      lower.position.set(0, -0.39, -0.12);
      lower.rotation.x = -0.92;
      target.add(lower);

      const claw = new THREE.Mesh(handGeo, this.rimTrimMat);
      claw.position.set(0, -0.46, -0.29);
      claw.rotation.x = -Math.PI / 2;
      target.add(claw);

      this.bodyGroup.add(target);
    };
    buildArm(this.leftArm, -1);
    buildArm(this.rightArm, 1);

    // 7. Trailing dark smoke wisps drifting behind the stalking figure
    const wispConfigs = [
      { x: -0.28, y: 0.42, z: 0.36, phase: 0.0 },
      { x: 0.28, y: 0.48, z: 0.42, phase: 1.7 },
      { x: -0.1, y: 0.82, z: 0.5, phase: 3.1 },
      { x: 0.15, y: 0.3, z: 0.56, phase: 4.6 },
    ];
    for (const wc of wispConfigs) {
      const mat = new THREE.SpriteMaterial({
        map: this.wispTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(wc.x, wc.y, wc.z);
      sprite.scale.set(0.62, 0.62, 1);
      this.root.add(sprite);
      this.wisps.push({
        sprite,
        mat,
        baseX: wc.x,
        baseY: wc.y,
        baseZ: wc.z,
        phase: wc.phase,
      });
    }

    this.root.visible = false;
  }

  private createSoftSmokeTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
    grad.addColorStop(0, 'rgba(14, 8, 28, 0.78)');
    grad.addColorStop(0.5, 'rgba(34, 14, 58, 0.42)');
    grad.addColorStop(0.82, 'rgba(88, 16, 48, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createBlobShadowTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(4, 2, 10, 0.72)');
    grad.addColorStop(0.6, 'rgba(8, 4, 16, 0.35)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public update(params: {
    dt: number;
    elapsed: number;
    active: boolean;
    playerX: number;
    playerY: number;
    playerZ?: number;
    surfaceY?: number;
    surfacePitch?: number;
    speed: number;
    closeness: number;
    intensity?: number;
    outrunLagZ?: number;
    outrunFade?: number;
    absorbProgress?: number;
    overtaking?: boolean;
  }): void {
    const {
      dt,
      elapsed,
      active,
      playerX,
      playerZ = 0,
      surfaceY = 0,
      surfacePitch = 0,
      speed,
      closeness,
      intensity = Math.min(1, Math.max(0, closeness)),
      outrunLagZ = 0,
      outrunFade = 1,
      absorbProgress = 0,
      overtaking = false,
    } = params;

    const fade = overtaking ? 1 : THREE.MathUtils.clamp(outrunFade, 0, 1);
    const absorbRemain = overtaking
      ? Math.max(0, 1 - THREE.MathUtils.clamp(absorbProgress * 1.15, 0, 1))
      : 1;
    const clampedIntensity = overtaking ? 1.0 : THREE.MathUtils.clamp(intensity, 0, 1);
    const targetAlpha = active
      ? overtaking
        ? absorbRemain
        : Math.min(1, (0.85 + clampedIntensity * 0.15) * fade)
      : 0;

    this.visibilityAlpha +=
      (targetAlpha - this.visibilityAlpha) * (1 - Math.exp(-(overtaking ? 10 : 7.5) * dt));

    if (this.visibilityAlpha < 0.02) {
      this.root.visible = false;
      return;
    }

    this.root.visible = true;

    // Keep silhouette solid & crisp (opaque when active, fading smoothly only while receding)
    const isSolid = this.visibilityAlpha > 0.88;
    this.cloakMat.transparent = !isSolid;
    this.cloakMat.depthWrite = isSolid;
    this.cloakMat.opacity = isSolid ? 1 : this.visibilityAlpha;
    this.innerCowlMat.transparent = !isSolid;
    this.innerCowlMat.depthWrite = isSolid;
    this.innerCowlMat.opacity = isSolid ? 1 : this.visibilityAlpha;
    this.rimTrimMat.transparent = !isSolid;
    this.rimTrimMat.opacity = isSolid ? 1 : this.visibilityAlpha;
    this.eyeMat.opacity = Math.min(1, this.visibilityAlpha);
    this.eyeMat.emissiveIntensity = 1.8 + clampedIntensity * 1.2 + Math.sin(elapsed * 9) * 0.35;
    this.blobShadowMat.opacity = Math.min(0.75, this.visibilityAlpha * 0.72);

    // Keep chaser compact (<= bottom 15% of viewport) and flanked OUTSIDE the player's lane
    // during pursuit so it NEVER covers the player's lane (only converges on final stage-2 overtake).
    const clampedClose = Math.max(0, Math.min(1, closeness));
    const sideOffset = GAME_TUNING.chaser.sideLaneOffsetX;
    const flankSign = playerX >= 0.4 ? -1 : playerX <= -0.4 ? 1 : -1;
    const targetX = overtaking
      ? playerX
      : THREE.MathUtils.clamp(playerX + flankSign * sideOffset, -4.1, 4.1);
    const targetZ = overtaking
      ? playerZ + 0.65
      : playerZ +
        GAME_TUNING.chaser.chaseZBehind +
        (1 - clampedClose) * 1.45 +
        outrunLagZ;

    const xLerp = 1 - Math.exp(-(overtaking ? 11.0 : 6.2) * dt);
    const yLerp = 1 - Math.exp(-14.0 * dt);
    const zLerp = 1 - Math.exp(-(overtaking ? 10.5 : 5.8) * dt);
    const pitchLerp = 1 - Math.exp(-12.0 * dt);

    const prevX = this.root.position.x;
    this.root.position.x += (targetX - this.root.position.x) * xLerp;
    this.root.position.y += (surfaceY - this.root.position.y) * yLerp;
    this.root.position.z += (targetZ - this.root.position.z) * zLerp;
    this.root.rotation.x += (surfacePitch - this.root.rotation.x) * pitchLerp;

    // Dynamic stalking sprint cadence & predatory forward lean
    const strideRate = Math.max(8.5, speed * 0.58);
    this.sprintPhase += dt * strideRate;
    const strideSin = Math.sin(this.sprintPhase);
    const strideBob = Math.abs(Math.cos(this.sprintPhase)) * 0.06;
    const lateralBank = THREE.MathUtils.clamp(
      -((this.root.position.x - prevX) / Math.max(dt, 0.008)) * 0.025,
      -0.28,
      0.28
    );

    const maxScale = GAME_TUNING.chaser.maxScale;
    const lungeScale = overtaking
      ? 0.82 + absorbRemain * 0.22
      : maxScale * (0.9 + clampedIntensity * 0.1);
    this.bodyGroup.scale.setScalar(lungeScale);
    this.bodyGroup.position.y = 0.04 + strideBob;
    this.bodyGroup.rotation.x = -0.22 - clampedIntensity * 0.12;
    this.bodyGroup.rotation.z = lateralBank + strideSin * 0.055;
    this.bodyGroup.rotation.y = -strideSin * 0.09;

    // Head stays locked forward onto the runner
    this.headGroup.rotation.x = 0.2 + Math.sin(elapsed * 4.5) * 0.04;
    this.headGroup.rotation.y = strideSin * 0.07;

    // Reaching stalking arms pump rhythmically toward the runner
    this.leftArm.rotation.x = 0.45 + strideSin * 0.65;
    this.leftArm.rotation.z = -0.14;
    this.rightArm.rotation.x = 0.45 - strideSin * 0.65;
    this.rightArm.rotation.z = 0.14;

    // Lower cloak & striding legs pump in the slipstream
    this.cloakTailGroup.rotation.x = 0.14 + Math.sin(this.sprintPhase * 2) * 0.1;
    this.cloakTailGroup.rotation.z = strideSin * 0.09;

    // Trailing dark mist wisps drift backward behind the chaser
    for (let i = 0; i < this.wisps.length; i++) {
      const w = this.wisps[i];
      const cycle = (elapsed * 2.2 + w.phase) % 1;
      const env = Math.sin(cycle * Math.PI);
      w.sprite.position.set(
        w.baseX + Math.sin(elapsed * 4.2 + w.phase) * 0.14,
        w.baseY + cycle * 0.36,
        w.baseZ + cycle * 0.82
      );
      const ws = (0.48 + env * 0.42) * (0.8 + clampedIntensity * 0.25);
      w.sprite.scale.set(ws, ws, 1);
      w.mat.opacity = this.visibilityAlpha * env * 0.52;
    }
  }

  public dispose(): void {
    this.wispTex.dispose();
    this.blobShadowTex.dispose();
    this.cloakMat.dispose();
    this.innerCowlMat.dispose();
    this.rimTrimMat.dispose();
    this.eyeMat.dispose();
    this.blobShadowMat.dispose();
    for (const w of this.wisps) {
      w.mat.dispose();
    }
    for (const g of this.geometries) {
      g.dispose();
    }
  }
}
