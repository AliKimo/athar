import * as THREE from 'three';
import { GAME_TUNING, MOTION_CONFIG } from './config';
import type {
  CharacterCustomization,
  JumpVariant,
  PlayerActionState,
  RollVariant,
} from './types';
import type { ProceduralTextures } from './ProceduralTextures';
import {
  advanceSynchronizedFlip,
  type AnimBlendState,
  type AnimWeights,
  computeGroundShadowTransform,
  computeRemainingAirtime,
  computeRotationPivotLift,
  createInitialAnimWeights,
  evaluateHoverboardStance,
  evaluateHumanSprintGait,
  evaluateJumpPosePhases,
  evaluateLandingAbsorption,
  evaluateSaluteArmEnvelope,
  evaluateSaluteSpinProgress,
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
  private readonly lowCapMat: THREE.MeshStandardMaterial;
  private readonly lowCapClaspMat: THREE.MeshStandardMaterial;
  private readonly glassesFrameMat: THREE.MeshStandardMaterial;
  private readonly medFrameMat: THREE.MeshStandardMaterial;
  private readonly roundRimMat: THREE.MeshStandardMaterial;
  private readonly headbandMat: THREE.MeshStandardMaterial;
  private readonly sunglassesGroup = new THREE.Group();
  private readonly medicalGlassesGroup = new THREE.Group();
  private readonly headbandGroup = new THREE.Group();
  private readonly headbandTailL = new THREE.Group();
  private readonly headbandTailR = new THREE.Group();
  private readonly sportVisorGroup = new THREE.Group();
  private readonly skiGogglesGroup = new THREE.Group();
  private readonly roundShadesGroup = new THREE.Group();
  private readonly hoodGroup = new THREE.Group();
  private readonly hoodClothMat: THREE.MeshStandardMaterial;
  private readonly hoodInnerMat: THREE.MeshStandardMaterial;
  private readonly shortCombedHairGroup = new THREE.Group();
  private readonly shortHairCrownMeshes: THREE.Object3D[] = [];
  private readonly shortCrownDomeMesh: THREE.Mesh;
  private readonly curlyHairGroup = new THREE.Group();
  private readonly curlyHairTopMeshes: THREE.Object3D[] = [];
  private readonly shirtStripeGroup = new THREE.Group();
  private readonly poloCollarGroup = new THREE.Group();
  private readonly jacketDetailsGroup = new THREE.Group();
  private readonly jacketLowerGroup = new THREE.Group();
  private readonly vestOverlay = new THREE.Group();
  private readonly vestLowerGroup = new THREE.Group();
  private readonly hoodieBodyGroup = new THREE.Group();
  private readonly hoodieLowerGroup = new THREE.Group();
  private readonly collarRing = new THREE.Group();
  private readonly cargoPocketMeshes: THREE.Object3D[] = [];
  private readonly torsoBaseMeshes: THREE.Mesh[] = [];
  private readonly upperArmSleeveMeshes: THREE.Mesh[] = [];
  private readonly bareArmMeshes: THREE.Mesh[] = [];
  private readonly shortSleeveCuffMeshes: THREE.Mesh[] = [];
  private readonly longSleeveCuffMeshes: THREE.Mesh[] = [];
  private readonly jacketSleeveStripeMeshes: THREE.Mesh[] = [];
  private readonly vestUnderTeeMat: THREE.MeshStandardMaterial;
  private readonly vestShellMat: THREE.MeshStandardMaterial;
  private readonly vestTrimMat: THREE.MeshStandardMaterial;
  private readonly vestHardwareMat: THREE.MeshStandardMaterial;
  private readonly jacketZipperMat: THREE.MeshStandardMaterial;
  private readonly jacketCollarLiningMat: THREE.MeshStandardMaterial;
  // Authentic Male Sudanese Garments & Headwear (Jalabiya, Embroidered Heritage Shirt, Sadiriya, Sculpted Imma)
  private readonly jalabiyaMat: THREE.MeshStandardMaterial;
  private readonly jalabiyaTrimMat: THREE.MeshStandardMaterial;
  private readonly sudaneseShirtMat: THREE.MeshStandardMaterial;
  private readonly sudaneseTextileMat: THREE.MeshStandardMaterial;
  private readonly immaWhiteMat: THREE.MeshStandardMaterial;
  private readonly immaStripedMat: THREE.MeshStandardMaterial;
  private readonly sudaneseShalMat: THREE.MeshStandardMaterial;
  private readonly sudaneseTagiaMat: THREE.MeshStandardMaterial;
  private readonly tagiaCrownMat: THREE.MeshStandardMaterial;
  private readonly sudaneseModernStripeMat: THREE.MeshStandardMaterial;
  private readonly sudaneseGoldMat: THREE.MeshStandardMaterial;
  private readonly immaGroup = new THREE.Group();
  private readonly immaMeshes: THREE.Mesh[] = [];
  private readonly tagiaGroup = new THREE.Group();
  private readonly jalabiyaUpperGroup = new THREE.Group();
  private readonly jalabiyaLowerGroup = new THREE.Group();
  private readonly jalabiyaSkirtGroup = new THREE.Group();
  private readonly jalabiyaBackFlap = new THREE.Group();
  private readonly jalabiyaFrontFlap = new THREE.Group();
  private readonly jalabiyaLeftFlap = new THREE.Group();
  private readonly jalabiyaRightFlap = new THREE.Group();
  private readonly alallahUpperGroup = new THREE.Group();
  private readonly alallahLowerGroup = new THREE.Group();
  private readonly alallahSkirtGroup = new THREE.Group();
  private readonly alallahBackFlap = new THREE.Group();
  private readonly alallahFrontFlap = new THREE.Group();
  private readonly wideSirwalMeshes: THREE.Mesh[] = [];
  private readonly sudaneseShalGroup = new THREE.Group();
  private readonly sudaneseShalBackTail = new THREE.Group();
  private readonly jalabiyaSleeveMeshes: THREE.Mesh[] = [];
  private readonly sadiriyaUpperGroup = new THREE.Group();
  private readonly sadiriyaLowerGroup = new THREE.Group();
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
  private readonly pantsDetailMat: THREE.MeshStandardMaterial;
  private readonly sockMat: THREE.MeshStandardMaterial;
  private readonly shoeMat: THREE.MeshStandardMaterial;
  private readonly shoeSoleMat: THREE.MeshStandardMaterial;
  private readonly shoeTreadMat: THREE.MeshStandardMaterial;
  private readonly skinMat: THREE.MeshStandardMaterial;
  private readonly skinShadowMat: THREE.MeshStandardMaterial;
  private readonly hairMat: THREE.MeshStandardMaterial;
  private readonly hairFadeMat: THREE.MeshStandardMaterial;
  private readonly packMat: THREE.MeshStandardMaterial;

  // Always-on A2 Jump VFX (golden takeoff glow, faint vertical ascent streak, pooled apex sparkles)
  private readonly takeoffGlowMesh: THREE.Mesh;
  private readonly takeoffGlowMat: THREE.MeshBasicMaterial;
  private takeoffGlowTimer = 0;
  private readonly ascentStreakMesh: THREE.Mesh;
  private readonly ascentStreakMat: THREE.MeshBasicMaterial;
  private readonly apexSparkleGroup = new THREE.Group();
  private readonly apexSparkles: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    vx: number;
    vy: number;
    vz: number;
  }[] = [];
  private apexSparkleTimer = 0;
  private apexSparkleDuration = 0.36;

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
  private activeJumpVariant: JumpVariant = 'J1';
  private jumpElapsedS = 0;
  private predictedJumpAirtimeS = 0.85;
  private isSpringJump = false;
  private apexSparkleFired = false;
  private jumpFlipActive = false;
  private jumpFlipProgress = 0;
  private jumpFlipDuration = 0.52;
  private jumpFlipDirection: 1 | -1 = 1;
  private jumpFlipApexFired = false;
  private activeRollVariant: RollVariant = 'R1';
  private rollBarrelDir: -1 | 1 = 1;
  private rollProgress = 0;
  private rollDuration: number = GAME_TUNING.physics.slideDuration;
  private isDiveRoll = false;
  private rollTrailActive = false;
  private rollDustFired: [boolean, boolean, boolean] = [false, false, false];
  private rollSpringPopFired = false;
  private slideSparkCooldown = 0;
  private readonly spinTrailArc: THREE.Mesh;
  private readonly spinTrailMat: THREE.MeshBasicMaterial;
  private readonly rollVortexRing: THREE.Mesh;
  private readonly rollVortexMat: THREE.MeshBasicMaterial;
  private readonly rollSlashArcA: THREE.Mesh;
  private readonly rollSlashArcB: THREE.Mesh;
  private readonly rollSlashMat: THREE.MeshBasicMaterial;
  private readonly rollSkidGlowMesh: THREE.Mesh;
  private readonly rollSkidGlowMat: THREE.MeshBasicMaterial;
  // Additional Jump VFX: Rising kinetic ascent halo, twin flanking jump wind ribbons & landing shockwave ring
  private readonly jumpAscentHalo: THREE.Mesh;
  private readonly jumpAscentHaloMat: THREE.MeshBasicMaterial;
  private jumpAscentHaloTimer = 0;
  private jumpAscentHaloDuration = 0.48;
  private readonly jumpWindRibbonL: THREE.Mesh;
  private readonly jumpWindRibbonR: THREE.Mesh;
  private readonly jumpWindRibbonMat: THREE.MeshBasicMaterial;
  private readonly landShockwaveRing: THREE.Mesh;
  private readonly landShockwaveMat: THREE.MeshBasicMaterial;
  private landShockwaveTimer = 0;
  private landShockwaveDuration = 0.34;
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
    const denimBump = textures.getDenimBumpTexture();
    const hairBump = textures.getHairStrandBumpTexture();
    const jalabiyaBump = textures.getJalabiyaLinenBumpTexture();
    const sudaneseShirtTex = textures.getSudaneseEmbroideredShirtTexture();
    const sudaneseTextileTex = textures.getSudaneseTextileTexture();
    const stripedImmaTex = textures.getStripedImmaTexture();
    // Sleek, slightly shorter silhouette (~11% shorter than 1.15) for crisp proportions & clear forward road view
    this.root.scale.setScalar(1.02);

    // Authentic Sudanese Stylized 3D PBR Garment Materials
    this.jalabiyaMat = new THREE.MeshStandardMaterial({
      color: 0xfafbfd,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.34,
      bumpMap: jalabiyaBump,
      bumpScale: 0.022,
      side: THREE.DoubleSide,
    });
    this.jalabiyaTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe9eef4,
      roughness: 0.68,
      metalness: 0.04,
      envMapIntensity: 0.32,
      bumpMap: fabricBump,
      bumpScale: 0.01,
    });
    this.sudaneseShirtMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: sudaneseShirtTex,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.28,
      bumpMap: jalabiyaBump,
      bumpScale: 0.016,
      side: THREE.DoubleSide,
    });
    this.sudaneseTextileMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: sudaneseTextileTex,
      roughness: 0.76,
      metalness: 0.02,
      envMapIntensity: 0.28,
      bumpMap: fabricBump,
      bumpScale: 0.014,
      side: THREE.DoubleSide,
    });
    this.immaWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xfbfcfe,
      roughness: 0.74,
      metalness: 0.0,
      envMapIntensity: 0.36,
      bumpMap: jalabiyaBump,
      bumpScale: 0.02,
    });
    this.immaStripedMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stripedImmaTex,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.3,
      bumpMap: jalabiyaBump,
      bumpScale: 0.018,
    });
    this.sudaneseShalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getSudaneseShalTexture(),
      roughness: 0.74,
      metalness: 0.02,
      envMapIntensity: 0.32,
      bumpMap: jalabiyaBump,
      bumpScale: 0.016,
      side: THREE.DoubleSide,
    });
    this.sudaneseTagiaMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getSudaneseTagiaTexture(),
      roughness: 0.76,
      metalness: 0.02,
      envMapIntensity: 0.3,
      bumpMap: fabricBump,
      bumpScale: 0.018,
    });
    this.tagiaCrownMat = new THREE.MeshStandardMaterial({
      color: 0xfbfcfe,
      roughness: 0.74,
      metalness: 0.0,
      envMapIntensity: 0.34,
      bumpMap: jalabiyaBump,
      bumpScale: 0.018,
    });
    this.sudaneseModernStripeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getSudaneseModernStripeTexture(),
      roughness: 0.56,
      metalness: 0.08,
      envMapIntensity: 0.36,
      bumpMap: fabricBump,
      bumpScale: 0.012,
    });
    this.sudaneseGoldMat = new THREE.MeshStandardMaterial({
      color: 0xe6b835,
      emissive: 0x6b4c08,
      emissiveIntensity: 0.2,
      roughness: 0.28,
      metalness: 0.82,
    });

    this.hoverboardDeckMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.28,
      metalness: 0.52,
    });
    this.hoverboardTrimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.65,
    });
    this.hoverboardGlowMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.primaryClothMat = new THREE.MeshStandardMaterial({
      color: initial.primaryColor,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 0.2,
      bumpMap: fabricBump,
      bumpScale: 0.014,
    });
    this.secondaryClothMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initial.primaryColor).multiplyScalar(0.82),
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.2,
      bumpMap: fabricBump,
      bumpScale: 0.016,
    });
    this.shirtStripeMat = new THREE.MeshStandardMaterial({
      color: initial.shirtStripeColor ?? '#f8fafc',
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.24,
      bumpMap: fabricBump,
      bumpScale: 0.01,
    });
    this.cuffTrimMat = new THREE.MeshStandardMaterial({
      color: initial.cuffColor ?? '#f8fafc',
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.24,
      bumpMap: fabricBump,
      bumpScale: 0.01,
    });
    this.accentTrimMat = new THREE.MeshStandardMaterial({
      color: initial.accentColor,
      roughness: 0.36,
      metalness: 0.22,
    });
    // Dedicated technical garment materials for unmistakable outfit silhouettes
    this.vestUnderTeeMat = new THREE.MeshStandardMaterial({
      color: 0x1c232d,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.2,
      bumpMap: fabricBump,
      bumpScale: 0.012,
    });
    this.vestShellMat = new THREE.MeshStandardMaterial({
      color: initial.primaryColor,
      roughness: 0.46,
      metalness: 0.1,
      envMapIntensity: 0.44,
      bumpMap: fabricBump,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
    });
    this.vestTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.32,
      metalness: 0.28,
      envMapIntensity: 0.55,
    });
    this.vestHardwareMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.38,
      metalness: 0.42,
    });
    this.jacketZipperMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.2,
      metalness: 0.86,
      envMapIntensity: 0.95,
    });
    this.jacketCollarLiningMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.82,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    this.hoodClothMat = new THREE.MeshStandardMaterial({
      color: initial.primaryColor,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 0.22,
      bumpMap: fabricBump,
      bumpScale: 0.015,
      side: THREE.DoubleSide,
    });
    this.hoodInnerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initial.primaryColor).multiplyScalar(0.45),
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.1,
      side: THREE.BackSide,
    });
    this.pantsMat = new THREE.MeshStandardMaterial({
      color: initial.pantsColor,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.22,
      bumpMap: denimBump,
      bumpScale: 0.022,
    });
    this.pantsDetailMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initial.pantsColor).multiplyScalar(0.68),
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.18,
      bumpMap: denimBump,
      bumpScale: 0.024,
    });
    this.sockMat = new THREE.MeshStandardMaterial({
      color: 0xf4f2ed,
      roughness: 0.88,
      metalness: 0.01,
      envMapIntensity: 0.24,
    });
    this.shoeMat = new THREE.MeshStandardMaterial({
      color: initial.shoeColor,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.28,
      bumpMap: fabricBump,
      bumpScale: 0.01,
    });
    this.shoeSoleMat = new THREE.MeshStandardMaterial({
      color: 0xf8f7f3,
      roughness: 0.68,
      metalness: 0.02,
      envMapIntensity: 0.28,
    });
    this.shoeTreadMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e23,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.22,
    });
    this.skinMat = new THREE.MeshStandardMaterial({
      color: initial.skinColor ?? '#e4ad84',
      roughness: 0.66,
      metalness: 0.0,
      envMapIntensity: 0.22,
    });
    this.skinShadowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initial.skinColor ?? '#e4ad84').multiplyScalar(0.76),
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.16,
    });
    this.hairMat = new THREE.MeshStandardMaterial({
      color: initial.hairColor ?? '#2d1a0f',
      roughness: 0.54,
      metalness: 0.04,
      envMapIntensity: 0.42,
      bumpMap: hairBump,
      bumpScale: 0.022,
    });
    this.hairFadeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initial.hairColor ?? '#2d1a0f').multiplyScalar(1.16),
      roughness: 0.66,
      metalness: 0.02,
      envMapIntensity: 0.34,
      bumpMap: hairBump,
      bumpScale: 0.018,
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

    // Grounded contact shadow disc on track (polygonOffset prevents Z-fighting on roads & bus roofs)
    const shadowGeo = new THREE.CircleGeometry(0.72, 28);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.025;
    this.contactShadow.renderOrder = 2;
    this.root.add(this.contactShadow);

    // Always-on A2 Jump Takeoff Warm Golden Foot Glow (0.15 s)
    const takeoffGlowGeo = new THREE.CircleGeometry(0.56, 24);
    takeoffGlowGeo.rotateX(-Math.PI / 2);
    this.takeoffGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(MOTION_CONFIG.jump.takeoffGlowColor),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.takeoffGlowMesh = new THREE.Mesh(takeoffGlowGeo, this.takeoffGlowMat);
    this.takeoffGlowMesh.position.y = 0.05;
    this.takeoffGlowMesh.visible = false;
    this.root.add(this.takeoffGlowMesh);

    // Always-on A2 Faint Vertical Ascent Streak beneath feet during upward jump
    const ascentStreakGeo = new THREE.CylinderGeometry(0.055, 0.14, 0.82, 10, 1, true);
    this.ascentStreakMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ascentStreakMesh = new THREE.Mesh(ascentStreakGeo, this.ascentStreakMat);
    this.ascentStreakMesh.position.y = -0.35;
    this.ascentStreakMesh.visible = false;
    this.root.add(this.ascentStreakMesh);

    // Always-on A2 Pooled Apex Sparkle Stars (5 tiny 4-point sparkles, zero per-frame allocations)
    const sparkleGeo = new THREE.OctahedronGeometry(0.048, 0);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(sparkleGeo, mat);
      const ang = (i / 6) * Math.PI * 2;
      this.apexSparkleGroup.add(mesh);
      this.apexSparkles.push({
        mesh,
        mat,
        vx: Math.cos(ang) * (0.95 + (i % 2) * 0.45),
        vy: 0.45 + (i % 3) * 0.3,
        vz: Math.sin(ang) * (0.95 + (i % 2) * 0.45),
      });
    }
    this.apexSparkleGroup.position.set(0, 1.05, 0);
    this.apexSparkleGroup.visible = false;
    this.root.add(this.apexSparkleGroup);

    // -------------------------------------------------------------------------
    // STYLIZED PIXAR / SUBWAY-SURFERS RUNNER RIG (Matching Attached Reference!)
    // -------------------------------------------------------------------------
    this.hips.position.set(0, 0.96, 0);
    this.bodyPivot.add(this.hips);

    // Sculpted relaxed-fit denim pelvis & contoured athletic seat
    const pelvisCore = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.15, 0.115, 10, 16),
      this.pantsMat
    );
    pelvisCore.rotation.z = Math.PI / 2;
    pelvisCore.scale.set(0.98, 1.0, 0.84);
    pelvisCore.castShadow = true;
    this.hips.add(pelvisCore);

    // Subtle contoured athletic glute / rear seat volume for crisp rear jeans silhouette
    [-0.088, 0.088].forEach((gx) => {
      const seat = new THREE.Mesh(
        new THREE.SphereGeometry(0.104, 12, 12),
        this.pantsMat
      );
      seat.position.set(gx, -0.022, 0.048);
      seat.scale.set(1.04, 1.15, 0.88);
      seat.castShadow = true;
      this.hips.add(seat);
    });

    // Sculpted denim waistband + center rear seam + 4 belt loops
    const waistband = new THREE.Mesh(
      new THREE.CylinderGeometry(0.162, 0.168, 0.056, 18),
      this.pantsMat
    );
    waistband.position.y = 0.056;
    waistband.scale.set(1.06, 1, 0.78);
    this.hips.add(waistband);

    const waistSeamBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.167, 0.012, 18),
      this.pantsDetailMat
    );
    waistSeamBand.position.y = 0.032;
    waistSeamBand.scale.set(1.065, 1, 0.785);
    this.hips.add(waistSeamBand);

    const rearCenterSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.18, 0.016),
      this.pantsDetailMat
    );
    rearCenterSeam.position.set(0, -0.025, 0.132);
    this.hips.add(rearCenterSeam);

    [-0.12, -0.048, 0.048, 0.12].forEach((bx) => {
      const loop = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.048, 0.018),
        this.pantsDetailMat
      );
      const zCurve = 0.124 - Math.abs(bx) * 0.24;
      loop.position.set(bx, 0.055, zCurve);
      loop.rotation.y = bx * 2.2;
      this.hips.add(loop);
    });

    // Iconic twin pentagonal rear denim pockets with top-stitch seam bars (clearly visible from behind!)
    const pocketShape = new THREE.Shape();
    pocketShape.moveTo(-0.046, 0.044);
    pocketShape.lineTo(0.046, 0.044);
    pocketShape.lineTo(0.042, -0.022);
    pocketShape.lineTo(0, -0.052);
    pocketShape.lineTo(-0.042, -0.022);
    pocketShape.closePath();
    const pocketGeo = new THREE.ExtrudeGeometry(pocketShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    pocketGeo.center();
    const pocketTopTrimGeo = new THREE.BoxGeometry(0.09, 0.011, 0.012);

    [-0.084, 0.084].forEach((px) => {
      const pocketGroup = new THREE.Group();
      pocketGroup.position.set(px, -0.026, 0.126);
      pocketGroup.rotation.y = px > 0 ? 0.26 : -0.26;
      pocketGroup.rotation.x = 0.1;

      const pocketMesh = new THREE.Mesh(pocketGeo, this.pantsMat);
      pocketGroup.add(pocketMesh);

      // Darker stitched perimeter outline slightly recessed behind pocket face
      const pocketRim = new THREE.Mesh(pocketGeo, this.pantsDetailMat);
      pocketRim.scale.set(1.08, 1.07, 0.72);
      pocketRim.position.z = -0.002;
      pocketGroup.add(pocketRim);

      const topTrim = new THREE.Mesh(pocketTopTrimGeo, this.pantsDetailMat);
      topTrim.position.set(0, 0.042, 0.004);
      pocketGroup.add(topTrim);

      this.hips.add(pocketGroup);
    });

    // Subtle front jeans fly seam, button, & curved front pocket stitch accents (clean front detail!)
    const frontFlySeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.145, 0.012),
      this.pantsDetailMat
    );
    frontFlySeam.position.set(0, -0.012, -0.128);
    this.hips.add(frontFlySeam);

    const waistButton = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.009, 10),
      this.pantsDetailMat
    );
    waistButton.rotation.x = Math.PI / 2;
    waistButton.position.set(0, 0.055, -0.132);
    this.hips.add(waistButton);

    [-1, 1].forEach((side) => {
      const frontPocketArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.056, 0.0055, 6, 12, Math.PI * 0.58),
        this.pantsDetailMat
      );
      frontPocketArc.position.set(side * 0.115, 0.036, -0.104);
      frontPocketArc.rotation.y = side * -0.58;
      frontPocketArc.rotation.z = side > 0 ? Math.PI * 1.15 : -Math.PI * 0.72;
      this.hips.add(frontPocketArc);
    });

    // -------------------------------------------------------------------------
    // DYNAMIC ARTICULATED FLOWING SUDANESE JALABIYA SKIRT (الجلابية السودانية)
    // Mounted on hips with sculpted flare & 4 hinged hem panels so Sirwal legs
    // stride, jump, flip, slide & ride hoverboard cleanly with ZERO clipping!
    // -------------------------------------------------------------------------
    const skirtHipFlare = new THREE.Mesh(
      new THREE.CylinderGeometry(0.178, 0.228, 0.22, 24, 1, true),
      this.jalabiyaMat
    );
    skirtHipFlare.position.set(0, -0.018, 0.004);
    skirtHipFlare.scale.set(1.08, 1.0, 0.84);
    skirtHipFlare.castShadow = true;
    this.jalabiyaSkirtGroup.add(skirtHipFlare);

    // Sculpted back billowing robe panel (+Z rear — hero silhouette matching reference images!)
    this.jalabiyaBackFlap.position.set(0, -0.075, 0.018);
    const backFlapGeo = new THREE.CylinderGeometry(
      0.218,
      0.345,
      0.68,
      20,
      4,
      true,
      -Math.PI * 0.38,
      Math.PI * 0.76
    );
    // Soft sculpted billowing hem wave along bottom edge (authentic full-length Sudanese Jalabiya!)
    const bPos = backFlapGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const x = bPos.getX(i);
      const y = bPos.getY(i);
      const z = bPos.getZ(i);
      const t = Math.max(0, (0.34 - y) / 0.68);
      const ripple = Math.sin(x * 16) * 0.019 * t * t;
      bPos.setXYZ(i, x * (1 + t * 0.16), y, z + t * t * 0.082 + ripple);
    }
    backFlapGeo.computeVertexNormals();
    const backFlapMesh = new THREE.Mesh(backFlapGeo, this.jalabiyaMat);
    backFlapMesh.position.set(0, -0.325, 0);
    backFlapMesh.scale.set(1.08, 1.0, 0.88);
    backFlapMesh.castShadow = true;
    this.jalabiyaBackFlap.add(backFlapMesh);
    this.jalabiyaSkirtGroup.add(this.jalabiyaBackFlap);

    // Sculpted front flowing robe panel (-Z front)
    this.jalabiyaFrontFlap.position.set(0, -0.072, -0.012);
    const frontFlapGeo = new THREE.CylinderGeometry(
      0.212,
      0.305,
      0.62,
      18,
      3,
      true,
      Math.PI * 0.65,
      Math.PI * 0.7
    );
    const fPos = frontFlapGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const x = fPos.getX(i);
      const y = fPos.getY(i);
      const z = fPos.getZ(i);
      const t = Math.max(0, (0.31 - y) / 0.62);
      const ripple = Math.cos(x * 14) * 0.014 * t * t;
      fPos.setXYZ(i, x * (1 + t * 0.12), y, z - t * t * 0.036 + ripple);
    }
    frontFlapGeo.computeVertexNormals();
    const frontFlapMesh = new THREE.Mesh(frontFlapGeo, this.jalabiyaMat);
    frontFlapMesh.position.set(0, -0.295, 0);
    frontFlapMesh.scale.set(1.06, 1.0, 0.86);
    frontFlapMesh.castShadow = true;
    this.jalabiyaFrontFlap.add(frontFlapMesh);
    this.jalabiyaSkirtGroup.add(this.jalabiyaFrontFlap);

    // Sculpted left & right side skirt flares framing authentic Sudanese Jalabiya side slits
    const buildSideFlap = (
      flapGroup: THREE.Group,
      phiStart: number,
      xSign: -1 | 1
    ) => {
      flapGroup.position.set(xSign * 0.012, -0.072, 0);
      const sideGeo = new THREE.CylinderGeometry(
        0.214,
        0.312,
        0.6,
        12,
        2,
        true,
        phiStart,
        Math.PI * 0.38
      );
      const sideMesh = new THREE.Mesh(sideGeo, this.jalabiyaMat);
      sideMesh.position.set(0, -0.285, 0);
      sideMesh.scale.set(1.08, 1.0, 0.88);
      sideMesh.castShadow = true;
      flapGroup.add(sideMesh);
      this.jalabiyaSkirtGroup.add(flapGroup);
    };
    buildSideFlap(this.jalabiyaRightFlap, Math.PI * 0.31, 1);
    buildSideFlap(this.jalabiyaLeftFlap, -Math.PI * 0.69, -1);

    this.jalabiyaSkirtGroup.visible = false;
    this.hips.add(this.jalabiyaSkirtGroup);

    // -------------------------------------------------------------------------
    // AUTHENTIC SUDANESE «عالله» MID-THIGH LOOSE TUNIC HEM (الزي السوداني «عالله»)
    // Shorter airy tunic tail (~mid-thigh) with clean side slits so wide Sirwal shows clearly!
    // -------------------------------------------------------------------------
    const alallahHipFlare = new THREE.Mesh(
      new THREE.CylinderGeometry(0.188, 0.222, 0.15, 22, 1, true),
      this.jalabiyaMat
    );
    alallahHipFlare.position.set(0, -0.012, 0.004);
    alallahHipFlare.scale.set(1.12, 1.0, 0.87);
    alallahHipFlare.castShadow = true;
    this.alallahSkirtGroup.add(alallahHipFlare);

    this.alallahBackFlap.position.set(0, -0.06, 0.014);
    const alallahBackGeo = new THREE.CylinderGeometry(
      0.218,
      0.276,
      0.34,
      18,
      3,
      true,
      -Math.PI * 0.42,
      Math.PI * 0.84
    );
    const abPos = alallahBackGeo.attributes.position;
    for (let i = 0; i < abPos.count; i++) {
      const x = abPos.getX(i);
      const y = abPos.getY(i);
      const z = abPos.getZ(i);
      const t = Math.max(0, (0.17 - y) / 0.34);
      const wave = Math.sin(x * 18) * 0.012 * t * t;
      abPos.setXYZ(i, x * (1 + t * 0.1), y, z + t * t * 0.044 + wave);
    }
    alallahBackGeo.computeVertexNormals();
    const alallahBackMesh = new THREE.Mesh(alallahBackGeo, this.jalabiyaMat);
    alallahBackMesh.position.set(0, -0.165, 0);
    alallahBackMesh.scale.set(1.11, 1.0, 0.88);
    alallahBackMesh.castShadow = true;
    this.alallahBackFlap.add(alallahBackMesh);
    this.alallahSkirtGroup.add(this.alallahBackFlap);

    this.alallahFrontFlap.position.set(0, -0.06, -0.012);
    const alallahFrontGeo = new THREE.CylinderGeometry(
      0.214,
      0.262,
      0.32,
      16,
      2,
      true,
      Math.PI * 0.6,
      Math.PI * 0.8
    );
    const afPos = alallahFrontGeo.attributes.position;
    for (let i = 0; i < afPos.count; i++) {
      const x = afPos.getX(i);
      const y = afPos.getY(i);
      const z = afPos.getZ(i);
      const t = Math.max(0, (0.16 - y) / 0.32);
      afPos.setXYZ(i, x * (1 + t * 0.09), y, z - t * t * 0.024);
    }
    alallahFrontGeo.computeVertexNormals();
    const alallahFrontMesh = new THREE.Mesh(alallahFrontGeo, this.jalabiyaMat);
    alallahFrontMesh.position.set(0, -0.155, 0);
    alallahFrontMesh.scale.set(1.1, 1.0, 0.88);
    alallahFrontMesh.castShadow = true;
    this.alallahFrontFlap.add(alallahFrontMesh);
    this.alallahSkirtGroup.add(this.alallahFrontFlap);

    this.alallahSkirtGroup.visible = false;
    this.hips.add(this.alallahSkirtGroup);

    // 2-Segment Spine: Lower Lumbar (torso) -> Upper Thoracic Chest (upperChest)
    this.torso.position.set(0, 0.08, 0);
    this.hips.add(this.torso);

    // Relaxed Sudanese Jalabiya Lower Waist Drape (merges seamlessly into skirt!)
    const jalabiyaLowerDrape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.184, 0.194, 0.275, 22),
      this.jalabiyaMat
    );
    jalabiyaLowerDrape.position.y = 0.122;
    jalabiyaLowerDrape.scale.set(1.09, 1, 0.82);
    jalabiyaLowerDrape.castShadow = true;
    this.jalabiyaLowerGroup.add(jalabiyaLowerDrape);
    this.jalabiyaLowerGroup.visible = false;
    this.torso.add(this.jalabiyaLowerGroup);

    // Relaxed Loose Sudanese «عالله» Lower Waist Drape (wider airy boxy cotton silhouette!)
    const alallahLowerDrape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.196, 0.208, 0.275, 22),
      this.jalabiyaMat
    );
    alallahLowerDrape.position.y = 0.125;
    alallahLowerDrape.scale.set(1.13, 1, 0.86);
    alallahLowerDrape.castShadow = true;
    this.alallahLowerGroup.add(alallahLowerDrape);
    this.alallahLowerGroup.visible = false;
    this.torso.add(this.alallahLowerGroup);

    // Embroidered Sudanese Sadiriya Vest Lower Skirt Band (on torso, layered over Jalabiya!)
    const sadiriyaLowerBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.191, 0.184, 0.195, 22, 1, true, -Math.PI * 0.9, Math.PI * 1.8),
      this.vestShellMat
    );
    sadiriyaLowerBody.position.y = 0.145;
    sadiriyaLowerBody.scale.set(1.11, 1, 0.84);
    this.sadiriyaLowerGroup.add(sadiriyaLowerBody);

    const sadiriyaLowerBorder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.188, 0.187, 0.044, 22, 1, true, -Math.PI * 0.9, Math.PI * 1.8),
      this.sudaneseTextileMat
    );
    sadiriyaLowerBorder.position.y = 0.068;
    sadiriyaLowerBorder.scale.set(1.125, 1, 0.855);
    this.sadiriyaLowerGroup.add(sadiriyaLowerBorder);
    this.sadiriyaLowerGroup.visible = false;
    this.torso.add(this.sadiriyaLowerGroup);

    // Smooth athletic teen T-shirt lower body
    const lowerTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.172, 0.156, 0.255, 18),
      this.primaryClothMat
    );
    lowerTorso.position.y = 0.132;
    lowerTorso.scale.set(1.05, 1, 0.73);
    lowerTorso.castShadow = true;
    this.torso.add(lowerTorso);
    this.torsoBaseMeshes.push(lowerTorso);

    // Crisp white (or trim-colored) bottom hem band right above the denim waistband
    const hemTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.161, 0.166, 0.036, 18),
      this.cuffTrimMat
    );
    hemTrim.position.y = 0.014;
    hemTrim.scale.set(1.07, 1, 0.75);
    this.torso.add(hemTrim);

    // --- Athletic Jacket Lower Torso Details (Front Zipper Continuation + Angled Zip Hand Pockets + Ribbed Waistband) ---
    const jacketLowerZipTape = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.238, 0.012),
      this.jacketCollarLiningMat
    );
    jacketLowerZipTape.position.set(0, 0.132, -0.123);
    this.jacketLowerGroup.add(jacketLowerZipTape);

    const jacketLowerZipTrack = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.236, 0.014),
      this.jacketZipperMat
    );
    jacketLowerZipTrack.position.set(0, 0.132, -0.126);
    this.jacketLowerGroup.add(jacketLowerZipTrack);

    [-1, 1].forEach((side) => {
      const pocketWelt = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.105, 0.014),
        this.jacketCollarLiningMat
      );
      pocketWelt.position.set(side * 0.108, 0.102, -0.106);
      pocketWelt.rotation.y = side * -0.46;
      pocketWelt.rotation.z = side * -0.22;
      this.jacketLowerGroup.add(pocketWelt);

      const pocketZipLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.005, 0.095, 0.015),
        this.jacketZipperMat
      );
      pocketZipLine.position.set(side * 0.11, 0.102, -0.109);
      pocketZipLine.rotation.y = side * -0.46;
      pocketZipLine.rotation.z = side * -0.22;
      this.jacketLowerGroup.add(pocketZipLine);
    });

    const jacketHemBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.166, 0.164, 0.044, 20),
      this.secondaryClothMat
    );
    jacketHemBand.position.y = 0.022;
    jacketHemBand.scale.set(1.09, 1, 0.78);
    this.jacketLowerGroup.add(jacketHemBand);
    this.jacketLowerGroup.visible = false;
    this.torso.add(this.jacketLowerGroup);

    // --- Modest Hoodie Lower Torso Details (Beveled Kangaroo Pocket + Heavyweight Ribbed Knit Waist Hem) ---
    const hoodieRibHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.168, 0.162, 0.056, 22),
      this.secondaryClothMat
    );
    hoodieRibHem.position.y = 0.026;
    hoodieRibHem.scale.set(1.11, 1, 0.8);
    this.hoodieLowerGroup.add(hoodieRibHem);

    // Subtle horizontal knit rib seams on waistband
    [0.012, 0.036].forEach((ry) => {
      const ribRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.165, 0.0045, 6, 24),
        this.secondaryClothMat
      );
      ribRing.rotation.x = Math.PI / 2;
      ribRing.position.y = ry;
      ribRing.scale.set(1.11, 0.8, 1);
      this.hoodieLowerGroup.add(ribRing);
    });

    // Sculpted relaxed lower fleece drape
    const hoodieLowerDrape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.178, 0.169, 0.215, 20),
      this.primaryClothMat
    );
    hoodieLowerDrape.position.y = 0.15;
    hoodieLowerDrape.scale.set(1.08, 1, 0.77);
    hoodieLowerDrape.castShadow = true;
    this.hoodieLowerGroup.add(hoodieLowerDrape);

    // Authentic beveled front kangaroo pouch pocket (ExtrudeGeometry) sitting flush on lower abdomen (-Z)
    const pouchShape = new THREE.Shape();
    pouchShape.moveTo(-0.084, 0.054);
    pouchShape.lineTo(0.084, 0.054);
    pouchShape.lineTo(0.122, -0.022);
    pouchShape.quadraticCurveTo(0.122, -0.052, 0.096, -0.054);
    pouchShape.lineTo(-0.096, -0.054);
    pouchShape.quadraticCurveTo(-0.122, -0.052, -0.122, -0.022);
    pouchShape.closePath();

    const pouchGeo = new THREE.ExtrudeGeometry(pouchShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 3,
    });
    pouchGeo.center();
    // Curve pouch gently around front abdomen contour so outer edges tuck flush into torso sides
    const pAttr = pouchGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const px = pAttr.getX(i);
      const pz = pAttr.getZ(i);
      pAttr.setZ(i, pz + px * px * 1.45);
    }
    pouchGeo.computeVertexNormals();

    const kangarooPouch = new THREE.Mesh(pouchGeo, this.primaryClothMat);
    kangarooPouch.position.set(0, 0.108, -0.132);
    kangarooPouch.castShadow = true;
    this.hoodieLowerGroup.add(kangarooPouch);

    // Recessed dark-stitched diagonal hand entry welts on left & right of kangaroo pocket
    [-1, 1].forEach((side) => {
      const entryWelt = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0065, 0.072, 4, 8),
        this.secondaryClothMat
      );
      entryWelt.position.set(side * 0.106, 0.12, -0.119);
      entryWelt.rotation.y = side * -0.45;
      entryWelt.rotation.z = side * 0.44;
      this.hoodieLowerGroup.add(entryWelt);
    });

    const pouchTopStitch = new THREE.Mesh(
      new THREE.BoxGeometry(0.164, 0.007, 0.008),
      this.secondaryClothMat
    );
    pouchTopStitch.position.set(0, 0.162, -0.136);
    this.hoodieLowerGroup.add(pouchTopStitch);

    this.hoodieLowerGroup.visible = false;
    this.torso.add(this.hoodieLowerGroup);

    // --- Racing Vest Lower Torso Details (Segmented Padded Aero Lower Vest + Lower Hem Trim) ---
    const vestLowerShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.181, 0.167, 0.215, 20),
      this.vestShellMat
    );
    vestLowerShell.position.y = 0.145;
    vestLowerShell.scale.set(1.09, 1, 0.79);
    vestLowerShell.castShadow = true;
    this.vestLowerGroup.add(vestLowerShell);

    // Horizontal quilted racing baffle ribs around lower vest
    [0.085, 0.165].forEach((by) => {
      const baffle = new THREE.Mesh(
        new THREE.TorusGeometry(0.174, 0.0065, 6, 24),
        this.vestHardwareMat
      );
      baffle.rotation.x = Math.PI / 2;
      baffle.position.y = by;
      baffle.scale.set(1.1, 0.8, 1);
      this.vestLowerGroup.add(baffle);
    });

    // Dark side stretch gussets (cinched athletic waist panels on ±X)
    [-1, 1].forEach((side) => {
      const sideGusset = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.21, 0.076),
        this.vestHardwareMat
      );
      sideGusset.position.set(side * 0.186, 0.145, 0);
      this.vestLowerGroup.add(sideGusset);
    });

    const vestLowerPiping = new THREE.Mesh(
      new THREE.TorusGeometry(0.167, 0.0085, 8, 24),
      this.vestHardwareMat
    );
    vestLowerPiping.rotation.x = Math.PI / 2;
    vestLowerPiping.position.y = 0.04;
    vestLowerPiping.scale.set(1.09, 0.79, 1);
    this.vestLowerGroup.add(vestLowerPiping);
    this.vestLowerGroup.visible = false;
    this.torso.add(this.vestLowerGroup);

    // Upper Thoracic Chest & Shoulder Ribcage (counter-rotates smoothly against pelvis!)
    this.upperChest.position.set(0, 0.23, 0);
    this.torso.add(this.upperChest);

    const upperTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.194, 0.172, 0.285, 18),
      this.primaryClothMat
    );
    upperTorso.position.y = 0.16;
    upperTorso.scale.set(1.08, 1, 0.74);
    upperTorso.castShadow = true;
    this.upperChest.add(upperTorso);
    this.torsoBaseMeshes.push(upperTorso);

    // Signature bold horizontal chest/back stripe matching reference red+white tee
    const chestStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.191, 0.183, 0.082, 20),
      this.shirtStripeMat
    );
    chestStripe.position.y = 0.145;
    chestStripe.scale.set(1.102, 1, 0.758);
    this.shirtStripeGroup.add(chestStripe);
    this.upperChest.add(this.shirtStripeGroup);

    // Natural sloped shoulder yoke leading smoothly into neck
    const shoulderYoke = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.066, 0.245, 8, 14),
      this.primaryClothMat
    );
    shoulderYoke.rotation.z = Math.PI / 2;
    shoulderYoke.position.set(0, 0.244, 0.0);
    shoulderYoke.scale.set(0.78, 1.0, 0.92);
    shoulderYoke.castShadow = true;
    this.upperChest.add(shoulderYoke);
    this.torsoBaseMeshes.push(shoulderYoke);

    const trapSlope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.164, 0.095, 14),
      this.primaryClothMat
    );
    trapSlope.position.set(0, 0.305, -0.004);
    trapSlope.scale.set(1.06, 1, 0.7);
    this.upperChest.add(trapSlope);
    this.torsoBaseMeshes.push(trapSlope);

    // -------------------------------------------------------------------------
    // AUTHENTIC SUDANESE JALABIYA UPPER BODY (الجلابية السودانية — الصدر والياقة)
    // Soft tailored drape, mandarin stand collar, traditional vertical front placket
    // & subtle pleated rear yoke folds matching both reference images!
    // -------------------------------------------------------------------------
    const jalabiyaUpperBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.186, 0.295, 22),
      this.jalabiyaMat
    );
    jalabiyaUpperBody.position.y = 0.155;
    jalabiyaUpperBody.scale.set(1.1, 1, 0.8);
    jalabiyaUpperBody.castShadow = true;
    this.jalabiyaUpperGroup.add(jalabiyaUpperBody);

    const jalabiyaShoulderYoke = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.255, 8, 16),
      this.jalabiyaMat
    );
    jalabiyaShoulderYoke.rotation.z = Math.PI / 2;
    jalabiyaShoulderYoke.position.set(0, 0.246, 0.0);
    jalabiyaShoulderYoke.scale.set(0.84, 1.0, 0.96);
    jalabiyaShoulderYoke.castShadow = true;
    this.jalabiyaUpperGroup.add(jalabiyaShoulderYoke);

    // Traditional Sudanese Jalabiya mandarin collar ring
    const jalabiyaCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.098, 0.056, 20, 1, true, -Math.PI * 0.92, Math.PI * 1.84),
      this.jalabiyaMat
    );
    jalabiyaCollar.position.set(0, 0.342, 0.002);
    this.jalabiyaUpperGroup.add(jalabiyaCollar);

    const jalabiyaCollarEdge = new THREE.Mesh(
      new THREE.TorusGeometry(0.089, 0.008, 8, 22),
      this.jalabiyaTrimMat
    );
    jalabiyaCollarEdge.rotation.x = Math.PI / 2;
    jalabiyaCollarEdge.position.set(0, 0.368, 0.002);
    this.jalabiyaUpperGroup.add(jalabiyaCollarEdge);

    // Subtle traditional front vertical placket slit & tonal embroidered piping (-Z front)
    const jalabiyaPlacket = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.22, 0.012),
      this.jalabiyaTrimMat
    );
    jalabiyaPlacket.position.set(0, 0.21, -0.155);
    this.jalabiyaUpperGroup.add(jalabiyaPlacket);

    // Sculpted rear shoulder-blade yoke seam (visible from rear camera!)
    const jalabiyaBackYoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.012, 0.014),
      this.jalabiyaTrimMat
    );
    jalabiyaBackYoke.position.set(0, 0.248, 0.146);
    this.jalabiyaUpperGroup.add(jalabiyaBackYoke);

    this.jalabiyaUpperGroup.visible = false;
    this.upperChest.add(this.jalabiyaUpperGroup);

    // -------------------------------------------------------------------------
    // AUTHENTIC SUDANESE «عالله» UPPER TUNIC (قميص عالله الفضفاض — بدون ياقة وبأكمام واسعة)
    // Relaxed airy cotton cut with soft collarless open V-notch neckline & shoulder yoke!
    // -------------------------------------------------------------------------
    const alallahUpperBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.214, 0.198, 0.295, 22),
      this.jalabiyaMat
    );
    alallahUpperBody.position.y = 0.155;
    alallahUpperBody.scale.set(1.14, 1, 0.84);
    alallahUpperBody.castShadow = true;
    this.alallahUpperGroup.add(alallahUpperBody);

    const alallahShoulderYoke = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.076, 0.272, 8, 16),
      this.jalabiyaMat
    );
    alallahShoulderYoke.rotation.z = Math.PI / 2;
    alallahShoulderYoke.position.set(0, 0.244, 0.0);
    alallahShoulderYoke.scale.set(0.86, 1.0, 0.98);
    alallahShoulderYoke.castShadow = true;
    this.alallahUpperGroup.add(alallahShoulderYoke);

    // Collarless rolled cotton neckline trim + subtle traditional front V-slit placket (-Z)
    const alallahNeckRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.092, 0.009, 8, 24),
      this.jalabiyaTrimMat
    );
    alallahNeckRim.rotation.x = Math.PI / 2 + 0.14;
    alallahNeckRim.position.set(0, 0.338, 0.002);
    this.alallahUpperGroup.add(alallahNeckRim);

    const alallahChestPlacket = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.185, 0.012),
      this.jalabiyaTrimMat
    );
    alallahChestPlacket.position.set(0, 0.228, -0.164);
    this.alallahUpperGroup.add(alallahChestPlacket);

    // Subtle chest pocket welt & rear pleat yoke seam (clean Sudanese tailor finish)
    const alallahPocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.074, 0.076, 0.012),
      this.jalabiyaTrimMat
    );
    alallahPocket.position.set(0.098, 0.185, -0.158);
    alallahPocket.rotation.y = -0.22;
    this.alallahUpperGroup.add(alallahPocket);

    const alallahBackYoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.012, 0.014),
      this.jalabiyaTrimMat
    );
    alallahBackYoke.position.set(0, 0.245, 0.156);
    this.alallahUpperGroup.add(alallahBackYoke);

    this.alallahUpperGroup.visible = false;
    this.upperChest.add(this.alallahUpperGroup);

    // -------------------------------------------------------------------------
    // ICONIC EMBROIDERED SUDANESE SHOULDER SHAWL (الشال السوداني المطرز على الكتف)
    // Draped over left shoulder with embroidered crimson/emerald/gold borders
    // & billowing rear tail visible cleanly from behind while sprinting!
    // -------------------------------------------------------------------------
    const shalShoulderLoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.028, 10, 22),
      this.sudaneseShalMat
    );
    shalShoulderLoop.position.set(-0.145, 0.258, 0.005);
    shalShoulderLoop.rotation.set(0, Math.PI / 2, 0.14);
    shalShoulderLoop.scale.set(1.22, 0.72, 1.18);
    this.sudaneseShalGroup.add(shalShoulderLoop);

    // Front chest drape of the Sudanese Shal (-Z front)
    const shalFrontDrape = new THREE.Mesh(
      new THREE.BoxGeometry(0.112, 0.36, 0.018),
      this.sudaneseShalMat
    );
    shalFrontDrape.position.set(-0.125, 0.11, -0.156);
    shalFrontDrape.rotation.set(0.08, 0.14, 0.08);
    this.sudaneseShalGroup.add(shalFrontDrape);

    // Hinged billowing rear Shal tail cascading down left back (+Z rear — unmistakable from chase cam!)
    this.sudaneseShalBackTail.position.set(-0.122, 0.272, 0.146);
    const shalBackPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.122, 0.48, 0.018),
      this.sudaneseShalMat
    );
    shalBackPanel.position.set(0, -0.235, 0.018);
    shalBackPanel.rotation.x = 0.06;
    shalBackPanel.castShadow = true;
    this.sudaneseShalBackTail.add(shalBackPanel);

    // Golden-crimson woven bottom fringe trim on rear Shal hem
    const shalFringe = new THREE.Mesh(
      new THREE.BoxGeometry(0.126, 0.032, 0.02),
      this.sudaneseTextileMat
    );
    shalFringe.position.set(0, -0.482, 0.032);
    this.sudaneseShalBackTail.add(shalFringe);

    this.sudaneseShalGroup.add(this.sudaneseShalBackTail);
    this.sudaneseShalGroup.visible = false;
    this.upperChest.add(this.sudaneseShalGroup);

    // -------------------------------------------------------------------------
    // EMBROIDERED SUDANESE SADIRIYA VEST (السديري السوداني التراثي)
    // Open-front tailored heritage vest layered neatly over Jalabiya/tunic
    // with woven Sudanese geometric trim bands!
    // -------------------------------------------------------------------------
    const sadiriyaChest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.212, 0.194, 0.28, 22, 1, true, -Math.PI * 0.88, Math.PI * 1.76),
      this.vestShellMat
    );
    sadiriyaChest.position.set(0, 0.155, 0);
    sadiriyaChest.scale.set(1.11, 1, 0.82);
    sadiriyaChest.castShadow = true;
    this.sadiriyaUpperGroup.add(sadiriyaChest);

    // Woven Sudanese geometric rear back panel medallion, gold frame, buttons & front piping
    const sadiriyaBackBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.082, 0.016),
      this.sudaneseTextileMat
    );
    sadiriyaBackBand.position.set(0, 0.205, 0.165);
    this.sadiriyaUpperGroup.add(sadiriyaBackBand);

    const sadiriyaBackGoldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.014, 0.018),
      this.sudaneseGoldMat
    );
    sadiriyaBackGoldTrim.position.set(0, 0.25, 0.166);
    this.sadiriyaUpperGroup.add(sadiriyaBackGoldTrim);

    const sadiriyaBackGoldTrimBot = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.014, 0.018),
      this.sudaneseGoldMat
    );
    sadiriyaBackGoldTrimBot.position.set(0, 0.16, 0.166);
    this.sadiriyaUpperGroup.add(sadiriyaBackGoldTrimBot);

    // Ornate golden front Sadiriya buttons & pocket welt
    for (let bi = 0; bi < 4; bi++) {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.01, 10),
        this.sudaneseGoldMat
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0.042, 0.25 - bi * 0.062, -0.162);
      this.sadiriyaUpperGroup.add(btn);
    }
    const pocketTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.016, 0.014),
      this.sudaneseGoldMat
    );
    pocketTrim.position.set(0.105, 0.195, -0.155);
    pocketTrim.rotation.y = -0.24;
    this.sadiriyaUpperGroup.add(pocketTrim);

    [-1, 1].forEach((side) => {
      const shoulderStrap = new THREE.Mesh(
        new THREE.BoxGeometry(0.092, 0.022, 0.16),
        this.vestShellMat
      );
      shoulderStrap.position.set(side * 0.132, 0.296, 0.0);
      this.sadiriyaUpperGroup.add(shoulderStrap);

      const frontTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.27, 0.016),
        this.sudaneseTextileMat
      );
      frontTrim.position.set(side * 0.056, 0.155, -0.158);
      this.sadiriyaUpperGroup.add(frontTrim);
    });
    this.sadiriyaUpperGroup.visible = false;
    this.upperChest.add(this.sadiriyaUpperGroup);

    // -------------------------------------------------------------------------
    // ATHLETIC JACKET (سترة رياضية): Full-Sleeve Zippered Track Jacket
    // Stand-up funnel collar + full metallic front zipper + chest yoke piping + crest + rear chevron
    // -------------------------------------------------------------------------
    // CylinderGeometry theta=PI is -Z (front); thetaStart=-0.88*PI, length=1.76*PI leaves a crisp front zip notch at -Z!
    const jacketStandCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.094, 0.108, 0.094, 22, 1, true, -Math.PI * 0.88, Math.PI * 1.76),
      this.primaryClothMat
    );
    jacketStandCollar.position.set(0, 0.362, 0.004);
    this.jacketDetailsGroup.add(jacketStandCollar);

    const jacketCollarInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.089, 0.102, 0.09, 20, 1, true, -Math.PI * 0.88, Math.PI * 1.76),
      this.jacketCollarLiningMat
    );
    jacketCollarInner.position.set(0, 0.362, 0.004);
    this.jacketDetailsGroup.add(jacketCollarInner);

    const jacketCollarTopGeo = new THREE.TorusGeometry(0.092, 0.008, 8, 22, Math.PI * 1.76);
    jacketCollarTopGeo.rotateZ(-Math.PI * 0.38);
    jacketCollarTopGeo.rotateX(Math.PI / 2);
    const jacketCollarTopEdge = new THREE.Mesh(
      jacketCollarTopGeo,
      this.secondaryClothMat
    );
    jacketCollarTopEdge.position.set(0, 0.409, 0.004);
    this.jacketDetailsGroup.add(jacketCollarTopEdge);

    // Full-length front metallic zipper placket + metallic pull tab on upper chest (-Z)
    const jacketUpperZipTape = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.335, 0.014),
      this.jacketCollarLiningMat
    );
    jacketUpperZipTape.position.set(0, 0.165, -0.137);
    jacketUpperZipTape.rotation.x = -0.05;
    this.jacketDetailsGroup.add(jacketUpperZipTape);

    const jacketUpperZipTeeth = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.33, 0.016),
      this.jacketZipperMat
    );
    jacketUpperZipTeeth.position.set(0, 0.165, -0.141);
    jacketUpperZipTeeth.rotation.x = -0.05;
    this.jacketDetailsGroup.add(jacketUpperZipTeeth);

    const zipperPull = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.026, 0.008),
      this.jacketZipperMat
    );
    zipperPull.position.set(0, 0.315, -0.145);
    zipperPull.rotation.x = 0.25;
    this.jacketDetailsGroup.add(zipperPull);

    // Crisp horizontal contrast sport chest stripe / piping wrapping front chest
    [-1, 1].forEach((side) => {
      const frontPipe = new THREE.Mesh(
        new THREE.BoxGeometry(0.155, 0.016, 0.012),
        this.vestTrimMat
      );
      frontPipe.position.set(side * 0.098, 0.228, -0.132);
      frontPipe.rotation.y = side * -0.26;
      frontPipe.rotation.z = side * -0.14;
      this.jacketDetailsGroup.add(frontPipe);

      const sidePanel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.038, 0.27, 10),
        this.secondaryClothMat
      );
      sidePanel.position.set(side * 0.17, 0.14, 0.0);
      sidePanel.scale.set(0.55, 1, 1.32);
      this.jacketDetailsGroup.add(sidePanel);
    });

    // Left-chest metallic sport shield emblem
    const jacketCrest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.018, 0.008, 6),
      this.jacketZipperMat
    );
    jacketCrest.rotation.x = Math.PI / 2;
    jacketCrest.position.set(0.088, 0.182, -0.142);
    jacketCrest.rotation.y = -0.18;
    this.jacketDetailsGroup.add(jacketCrest);

    // Rear athletic seam & bold modern Sudanese Heritage woven back stripe (+Z)
    const centerSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.27, 0.012),
      this.secondaryClothMat
    );
    centerSeam.position.set(0, 0.145, 0.148);
    this.jacketDetailsGroup.add(centerSeam);

    const jacketSudanBackBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.068, 0.016),
      this.sudaneseModernStripeMat
    );
    jacketSudanBackBand.position.set(0, 0.202, 0.154);
    this.jacketDetailsGroup.add(jacketSudanBackBand);

    const jacketSudanFrontBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.29, 0.056, 0.014),
      this.sudaneseModernStripeMat
    );
    jacketSudanFrontBand.position.set(0, 0.205, -0.136);
    this.jacketDetailsGroup.add(jacketSudanFrontBand);

    [-1, 1].forEach((side) => {
      const backStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.145, 0.02, 0.012),
        this.sudaneseGoldMat
      );
      backStripe.position.set(side * 0.064, 0.246, 0.152);
      backStripe.rotation.z = side * -0.22;
      this.jacketDetailsGroup.add(backStripe);
    });
    this.upperChest.add(this.jacketDetailsGroup);

    // -------------------------------------------------------------------------
    // MODERN SUDANESE HERITAGE HOODIE (هودي الخرطوم التراثي): Tailored Heavyweight Fleece + Nubian Trim
    // -------------------------------------------------------------------------
    const hoodieUpperDrape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.202, 0.178, 0.282, 20),
      this.primaryClothMat
    );
    hoodieUpperDrape.position.y = 0.155;
    hoodieUpperDrape.scale.set(1.11, 1, 0.78);
    hoodieUpperDrape.castShadow = true;
    this.hoodieBodyGroup.add(hoodieUpperDrape);

    // Subtle tonal raglan stitch seams curving from collar down to underarms (front & back)
    [-1, 1].forEach((side) => {
      const frontRaglan = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.005, 0.165, 4, 8),
        this.secondaryClothMat
      );
      frontRaglan.position.set(side * 0.132, 0.238, -0.118);
      frontRaglan.rotation.z = side * 0.68;
      frontRaglan.rotation.x = 0.18;
      this.hoodieBodyGroup.add(frontRaglan);

      const backRaglan = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.005, 0.165, 4, 8),
        this.secondaryClothMat
      );
      backRaglan.position.set(side * 0.132, 0.238, 0.12);
      backRaglan.rotation.z = side * 0.68;
      backRaglan.rotation.x = -0.18;
      this.hoodieBodyGroup.add(backRaglan);
    });

    // Woven Sudanese Heritage geometric chest & back panel on modern hoodie!
    const hoodieSudanBackBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.066, 0.016),
      this.sudaneseModernStripeMat
    );
    hoodieSudanBackBand.position.set(0, 0.175, 0.158);
    this.hoodieBodyGroup.add(hoodieSudanBackBand);

    const hoodieSudanFrontBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.056, 0.014),
      this.sudaneseModernStripeMat
    );
    hoodieSudanFrontBand.position.set(0, 0.195, -0.152);
    this.hoodieBodyGroup.add(hoodieSudanFrontBand);

    this.hoodieBodyGroup.visible = false;
    this.upperChest.add(this.hoodieBodyGroup);

    // Clean crewneck T-shirt collar with crisp white neckline rim (matching reference image!)
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.098, 0.046, 18),
      this.primaryClothMat
    );
    collar.position.set(0, 0.332, 0.004);
    this.collarRing.add(collar);
    this.torsoBaseMeshes.push(collar);

    const collarWhiteRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.083, 0.012, 8, 22),
      this.cuffTrimMat
    );
    collarWhiteRim.rotation.x = Math.PI / 2;
    collarWhiteRim.position.set(0, 0.354, 0.004);
    this.collarRing.add(collarWhiteRim);
    this.upperChest.add(this.collarRing);

    // Ali's signature folded Polo Collar & 2-button front placket (matching «الشاب الأنيق» reference!)
    const poloNeckBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.102, 0.044, 18),
      this.primaryClothMat
    );
    poloNeckBand.position.set(0, 0.336, 0.004);
    this.poloCollarGroup.add(poloNeckBand);

    [-1, 1].forEach((side) => {
      const collarFlap = new THREE.Mesh(
        new THREE.BoxGeometry(0.082, 0.042, 0.016),
        this.primaryClothMat
      );
      collarFlap.position.set(side * 0.052, 0.326, -0.072);
      collarFlap.rotation.set(0.32, side * -0.44, side * -0.34);
      this.poloCollarGroup.add(collarFlap);
    });

    const poloBackFold = new THREE.Mesh(
      new THREE.TorusGeometry(0.089, 0.015, 8, 18, Math.PI * 1.15),
      this.primaryClothMat
    );
    poloBackFold.rotation.x = Math.PI / 2;
    poloBackFold.rotation.z = -Math.PI * 0.075;
    poloBackFold.position.set(0, 0.348, 0.012);
    this.poloCollarGroup.add(poloBackFold);

    const poloPlacket = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.115, 0.014),
      this.secondaryClothMat
    );
    poloPlacket.position.set(0, 0.258, -0.132);
    poloPlacket.rotation.x = -0.14;
    this.poloCollarGroup.add(poloPlacket);

    [0.278, 0.236].forEach((by) => {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0075, 0.0075, 0.008, 10),
        this.cuffTrimMat
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, by, -0.141);
      this.poloCollarGroup.add(btn);
    });
    this.poloCollarGroup.visible = false;
    this.upperChest.add(this.poloCollarGroup);

    // -------------------------------------------------------------------------
    // RACING VEST (سترة سباق): Sleeveless Padded Aero Gilet over Contrasting Base Shirt
    // Open athletic V-neck + sculpted shoulder straps + dark armhole piping + sternum buckle + "01" bib + rear aero backplate
    // -------------------------------------------------------------------------
    // Contoured sleeveless main upper vest shell (open front V-cutout centered at -Z exposing dark base tee underneath!)
    const vestMainWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.203, 0.181, 0.265, 22, 1, true, -Math.PI * 0.82, Math.PI * 1.64),
      this.vestShellMat
    );
    vestMainWrap.position.y = 0.145;
    vestMainWrap.scale.set(1.09, 1, 0.79);
    vestMainWrap.castShadow = true;
    this.vestOverlay.add(vestMainWrap);

    // Sculpted left & right front chest vest panels framing the crisp athletic V-neck
    [-1, 1].forEach((side) => {
      const chestPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.112, 0.235, 0.036),
        this.vestShellMat
      );
      chestPanel.position.set(side * 0.095, 0.15, -0.132);
      chestPanel.rotation.y = side * -0.22;
      chestPanel.castShadow = true;
      this.vestOverlay.add(chestPanel);

      // Angled dark V-neck collar piping framing the exposed compression base tee
      const vNeckTrim = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.007, 0.155, 4, 8),
        this.vestHardwareMat
      );
      vNeckTrim.position.set(side * 0.044, 0.236, -0.142);
      vNeckTrim.rotation.z = side * 0.34;
      vNeckTrim.rotation.x = 0.14;
      this.vestOverlay.add(vNeckTrim);

      // Padded shoulder vest straps bridging cleanly over shoulders to back plate
      const shoulderStrap = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.032, 0.14, 6, 10),
        this.vestShellMat
      );
      shoulderStrap.rotation.x = Math.PI / 2;
      shoulderStrap.position.set(side * 0.125, 0.295, -0.002);
      shoulderStrap.scale.set(1.25, 1.0, 0.52);
      shoulderStrap.castShadow = true;
      this.vestOverlay.add(shoulderStrap);

      // Contrasting dark sleeveless armhole piping rings making the sleeveless cut unmistakably clear!
      const armholeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.088, 0.011, 8, 22),
        this.vestHardwareMat
      );
      armholeRing.rotation.y = Math.PI / 2;
      armholeRing.position.set(side * 0.204, 0.212, 0.0);
      armholeRing.scale.set(0.88, 1.18, 1.0);
      this.vestOverlay.add(armholeRing);

      // Reflective silver racing harness stripes down front shoulder straps
      const frontHarness = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.24, 0.01),
        this.vestTrimMat
      );
      frontHarness.position.set(side * 0.108, 0.176, -0.152);
      frontHarness.rotation.y = side * -0.2;
      this.vestOverlay.add(frontHarness);
    });

    // Horizontal sternum chest strap + metallic quick-release racing buckle
    const sternumStrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.022, 0.014),
      this.vestHardwareMat
    );
    sternumStrap.position.set(0, 0.192, -0.151);
    this.vestOverlay.add(sternumStrap);

    const sternumBuckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.03, 0.018),
      this.jacketZipperMat
    );
    sternumBuckle.position.set(0, 0.192, -0.154);
    this.vestOverlay.add(sternumBuckle);

    // Procedural Crisp White & Emerald "01" Runner's Racing Bib Plate on front chest!
    const bibCanvas = document.createElement('canvas');
    bibCanvas.width = 256;
    bibCanvas.height = 176;
    const bibCtx = bibCanvas.getContext('2d');
    if (bibCtx) {
      bibCtx.fillStyle = '#f8fafc';
      bibCtx.fillRect(0, 0, 256, 176);
      bibCtx.fillStyle = '#10b981';
      bibCtx.fillRect(0, 0, 256, 32);
      bibCtx.fillStyle = '#0f172a';
      bibCtx.fillRect(0, 158, 256, 18);
      bibCtx.strokeStyle = '#cbd5e1';
      bibCtx.lineWidth = 6;
      bibCtx.strokeRect(3, 3, 250, 170);
      bibCtx.fillStyle = '#0f172a';
      bibCtx.font = '900 96px system-ui, -apple-system, sans-serif';
      bibCtx.textAlign = 'center';
      bibCtx.textBaseline = 'middle';
      bibCtx.fillText('01', 128, 100);
    }
    const bibTexture = new THREE.CanvasTexture(bibCanvas);
    bibTexture.colorSpace = THREE.SRGBColorSpace;
    const bibPlateMat = new THREE.MeshStandardMaterial({
      map: bibTexture,
      roughness: 0.42,
      metalness: 0.05,
    });
    const bibPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.164, 0.112, 0.008),
      bibPlateMat
    );
    bibPlate.position.set(0, 0.088, -0.154);
    this.vestOverlay.add(bibPlate);

    // Contoured rear aero racing backplate + dark breathable mesh core + reflective racing stripes (+Z)
    const vestBackPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.27, 0.032),
      this.vestShellMat
    );
    vestBackPlate.position.set(0, 0.15, 0.145);
    vestBackPlate.castShadow = true;
    this.vestOverlay.add(vestBackPlate);

    const vestBackMeshVent = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.18, 0.014),
      this.vestHardwareMat
    );
    vestBackMeshVent.position.set(0, 0.145, 0.16);
    this.vestOverlay.add(vestBackMeshVent);

    [-1, 1].forEach((side) => {
      const rearReflector = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.21, 0.014),
        this.vestTrimMat
      );
      rearReflector.position.set(side * 0.105, 0.152, 0.162);
      this.vestOverlay.add(rearReflector);
    });

    const rearTopBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.022, 0.014),
      this.vestTrimMat
    );
    rearTopBar.position.set(0, 0.252, 0.162);
    this.vestOverlay.add(rearTopBar);

    this.vestOverlay.visible = false;
    this.upperChest.add(this.vestOverlay);

    // Stylized Pixar/Subway-Surfers Head & Neck (expressive Pixar proportions, zero exposed eyes!)
    this.headGroup.position.set(0, 0.355, -0.005);
    this.upperChest.add(this.headGroup);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.066, 0.094, 18),
      this.skinMat
    );
    neck.position.set(0, 0.034, 0.004);
    neck.scale.set(0.95, 1, 1.02);
    this.headGroup.add(neck);

    // Seamless sculpted Pixar-style youthful head profile via LatheGeometry (soft cheeks + gently tapered chin, ZERO sphere seam shadows!)
    const headProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.002, 0.045),
      new THREE.Vector2(0.044, 0.052),
      new THREE.Vector2(0.082, 0.075),
      new THREE.Vector2(0.108, 0.112),
      new THREE.Vector2(0.123, 0.156),
      new THREE.Vector2(0.129, 0.202),
      new THREE.Vector2(0.122, 0.248),
      new THREE.Vector2(0.098, 0.286),
      new THREE.Vector2(0.056, 0.308),
      new THREE.Vector2(0.002, 0.316),
    ];
    const craniumGeo = new THREE.LatheGeometry(headProfile, 28);
    const cranium = new THREE.Mesh(craniumGeo, this.skinMat);
    cranium.scale.set(0.97, 1.0, 1.03);
    cranium.castShadow = true;
    cranium.receiveShadow = false;
    this.headGroup.add(cranium);

    // Cute subtle sculpted Pixar nose cleanly beneath the eye-hiding accessories (zero shadow artifacts!)
    const noseTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 14, 12),
      this.skinMat
    );
    noseTip.position.set(0, 0.138, -0.132);
    noseTip.scale.set(1.05, 0.85, 0.9);
    noseTip.castShadow = false;
    noseTip.receiveShadow = false;
    this.headGroup.add(noseTip);

    // Sculpted rounded Pixar ears with warm recessed inner ear depth bowls
    [-1, 1].forEach((side) => {
      const ex = side * 0.123;
      const ear = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 14, 12),
        this.skinMat
      );
      ear.position.set(ex, 0.158, 0.004);
      ear.scale.set(0.46, 1.16, 0.74);
      ear.rotation.z = side > 0 ? -0.18 : 0.18;
      ear.receiveShadow = false;
      this.headGroup.add(ear);

      const earInner = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 10, 10),
        this.skinShadowMat
      );
      earInner.position.set(ex + side * 0.003, 0.157, -0.004);
      earInner.scale.set(0.32, 0.92, 0.54);
      earInner.rotation.z = side > 0 ? -0.18 : 0.18;
      earInner.receiveShadow = false;
      this.headGroup.add(earInner);
    });

    // Hair Style 1: Plush Multi-Layered Pixar Boy Hair with Glossy Crown Flow & Feathered V-Nape (Matching Reference!)
    // Rear hemisphere ONLY (phi 0..PI = +Z back of skull) so the front face stays 100% smooth skin and caps stay spotless!
    const napeFade = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.131,
        24,
        16,
        0,
        Math.PI,
        Math.PI * 0.42,
        Math.PI * 0.36
      ),
      this.hairFadeMat
    );
    napeFade.position.set(0, 0.168, 0.005);
    napeFade.rotation.x = 0.14;
    napeFade.scale.set(0.97, 1.03, 1.01);
    this.shortCombedHairGroup.add(napeFade);

    // Top crown dome ONLY (theta 0..0.42*PI stays cleanly ABOVE the forehead hairline — zero layer covering the face!)
    const crownHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.144, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42),
      this.hairMat
    );
    crownHair.position.set(0, 0.194, 0.006);
    crownHair.rotation.x = 0.12;
    crownHair.scale.set(1.0, 1.05, 1.03);
    crownHair.castShadow = true;
    this.shortCrownDomeMesh = crownHair;
    this.shortCombedHairGroup.add(crownHair);

    // Rear-hemisphere hair shell ONLY (phi 0..PI = +Z back of head — wraps back of skull cleanly without ever crossing front face!)
    const crownRearShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.143, 24, 16, 0, Math.PI, Math.PI * 0.22, Math.PI * 0.44),
      this.hairMat
    );
    crownRearShell.position.set(0, 0.188, 0.006);
    crownRearShell.rotation.x = 0.15;
    crownRearShell.scale.set(1.0, 1.06, 1.04);
    crownRearShell.castShadow = true;
    this.shortCombedHairGroup.add(crownRearShell);

    // Sculpted plush volumetric crown crest (tucked cleanly under baseball cap)
    const crownVolume = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 20, 16),
      this.hairMat
    );
    crownVolume.position.set(0.005, 0.236, 0.012);
    crownVolume.scale.set(1.08, 0.88, 1.06);
    crownVolume.castShadow = true;
    this.shortCombedHairGroup.add(crownVolume);
    this.shortHairCrownMeshes.push(crownVolume);

    // Secondary sculpted Pixar side-parted crown swoop for soft dimensional hair fullness
    const crownSwoop = new THREE.Mesh(
      new THREE.SphereGeometry(0.098, 18, 14),
      this.hairMat
    );
    crownSwoop.position.set(-0.044, 0.252, -0.028);
    crownSwoop.scale.set(1.18, 0.72, 1.12);
    crownSwoop.rotation.z = 0.22;
    this.shortCombedHairGroup.add(crownSwoop);
    this.shortHairCrownMeshes.push(crownSwoop);

    // Smooth sculpted feathered hair locks along sides, rear layers, V-nape hairline, & lush brow bangs
    const hairLockGeo = new THREE.ConeGeometry(0.035, 0.098, 10);
    const hairTufts: {
      pos: [number, number, number];
      rot: [number, number, number];
      scale: [number, number, number];
      isCrown?: boolean;
    }[] = [
      // Gentle swept crown wisps lying along the dome silhouette (tucked under baseball cap!)
      { pos: [-0.074, 0.308, 0.014], rot: [0.34, 0.25, 1.14], scale: [1.06, 0.88, 0.68], isCrown: true },
      { pos: [-0.016, 0.326, 0.02], rot: [1.08, 0.12, 0.38], scale: [1.18, 0.92, 0.66], isCrown: true },
      { pos: [0.05, 0.315, 0.016], rot: [0.92, -0.22, -0.92], scale: [1.1, 0.9, 0.66], isCrown: true },
      { pos: [0.098, 0.286, 0.02], rot: [0.64, -0.32, -1.28], scale: [0.98, 0.86, 0.64], isCrown: true },
      // Mid-upper rear smoothly layered hair flow hugging the skull
      { pos: [-0.072, 0.256, 0.098], rot: [2.25, 0.26, 0.36], scale: [1.22, 1.0, 0.6], isCrown: true },
      { pos: [0.0, 0.264, 0.109], rot: [2.35, 0.0, -0.05], scale: [1.28, 1.04, 0.6], isCrown: true },
      { pos: [0.072, 0.256, 0.098], rot: [2.25, -0.26, -0.36], scale: [1.22, 1.0, 0.6], isCrown: true },
      // Soft tapered side locks & neat sideburns framing cleanly above & in front of the ears
      { pos: [-0.126, 0.224, 0.028], rot: [2.42, 0.2, 0.52], scale: [0.94, 0.86, 0.58], isCrown: true },
      { pos: [0.126, 0.224, 0.028], rot: [2.42, -0.2, -0.52], scale: [0.94, 0.86, 0.58], isCrown: true },
      { pos: [-0.12, 0.194, -0.036], rot: [-2.88, 0.42, 0.18], scale: [0.7, 0.64, 0.46] },
      { pos: [0.12, 0.194, -0.036], rot: [-2.88, -0.42, -0.18], scale: [0.7, 0.64, 0.46] },
      { pos: [-0.118, 0.194, 0.068], rot: [2.62, 0.24, 0.38], scale: [0.9, 0.84, 0.56] },
      { pos: [0.118, 0.194, 0.068], rot: [2.62, -0.24, -0.38], scale: [0.9, 0.84, 0.56] },
      // Rear downward-layered strands
      { pos: [-0.074, 0.192, 0.114], rot: [2.72, 0.22, 0.18], scale: [1.06, 0.96, 0.54] },
      { pos: [-0.026, 0.196, 0.124], rot: [2.8, 0.06, 0.06], scale: [1.1, 1.0, 0.54] },
      { pos: [0.026, 0.196, 0.124], rot: [2.8, -0.06, -0.06], scale: [1.1, 1.0, 0.54] },
      { pos: [0.074, 0.192, 0.114], rot: [2.72, -0.22, -0.18], scale: [1.06, 0.96, 0.54] },
      // Crisp feathered V-nape hairline pointing gently down back of neck (exact rear detail from reference!)
      { pos: [-0.068, 0.124, 0.106], rot: [2.88, 0.18, 0.14], scale: [0.8, 0.86, 0.48] },
      { pos: [-0.035, 0.112, 0.116], rot: [2.95, 0.08, 0.06], scale: [0.84, 0.92, 0.48] },
      { pos: [0.0, 0.102, 0.119], rot: [2.98, 0.0, 0.0], scale: [0.88, 0.98, 0.5] },
      { pos: [0.035, 0.112, 0.116], rot: [2.95, -0.08, -0.06], scale: [0.84, 0.92, 0.48] },
      { pos: [0.068, 0.124, 0.106], rot: [2.88, -0.18, -0.14], scale: [0.8, 0.86, 0.48] },
      // Clean upper-forehead hairline wisps (strictly ABOVE the eyes/face so 'بدون إكسسوار' leaves the face 100% uncovered!)
      { pos: [-0.082, 0.246, -0.098], rot: [-2.68, 0.36, 0.28], scale: [1.02, 0.72, 0.5], isCrown: true },
      { pos: [-0.038, 0.248, -0.116], rot: [-2.76, 0.14, 0.18], scale: [1.1, 0.74, 0.5], isCrown: true },
      { pos: [0.01, 0.25, -0.12], rot: [-2.78, -0.06, -0.12], scale: [1.14, 0.76, 0.5], isCrown: true },
      { pos: [0.056, 0.248, -0.112], rot: [-2.74, -0.22, -0.24], scale: [1.06, 0.74, 0.5], isCrown: true },
      { pos: [0.088, 0.244, -0.09], rot: [-2.64, -0.38, -0.34], scale: [0.94, 0.7, 0.48], isCrown: true },
    ];
    for (const t of hairTufts) {
      const lock = new THREE.Mesh(hairLockGeo, this.hairMat);
      lock.position.set(t.pos[0], t.pos[1], t.pos[2]);
      lock.rotation.set(t.rot[0], t.rot[1], t.rot[2]);
      lock.scale.set(t.scale[0], t.scale[1], t.scale[2]);
      this.shortCombedHairGroup.add(lock);
      if (t.isCrown) {
        this.shortHairCrownMeshes.push(lock);
      }
    }
    this.headGroup.add(this.shortCombedHairGroup);

    // Hair Style 2: Lush Plush Coily/Curly Hair (Omar) — top dome + rear hemisphere only (zero layer covering front face!)
    const curlyBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.126, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.42),
      this.hairMat
    );
    curlyBase.position.set(0, 0.182, 0.006);
    curlyBase.rotation.x = 0.12;
    curlyBase.scale.set(0.96, 1.05, 1.03);
    curlyBase.castShadow = true;
    this.curlyHairGroup.add(curlyBase);
    this.curlyHairTopMeshes.push(curlyBase);

    const curlyRearShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.126, 20, 14, 0, Math.PI, Math.PI * 0.24, Math.PI * 0.44),
      this.hairMat
    );
    curlyRearShell.position.set(0, 0.172, 0.006);
    curlyRearShell.rotation.x = 0.18;
    curlyRearShell.scale.set(0.96, 1.07, 1.04);
    curlyRearShell.castShadow = true;
    this.curlyHairGroup.add(curlyRearShell);

    const curlGeo = new THREE.SphereGeometry(0.03, 9, 8);
    const curlCoords: [number, number, number][] = [
      [0, 0.296, 0.005],
      [-0.048, 0.284, 0.025],
      [0.048, 0.284, 0.025],
      [-0.048, 0.282, -0.032],
      [0.048, 0.282, -0.032],
      [0, 0.286, 0.056],
      [0, 0.284, -0.052],
      [-0.088, 0.248, 0.01],
      [0.088, 0.248, 0.01],
      [-0.084, 0.24, 0.06],
      [0.084, 0.24, 0.06],
      [-0.078, 0.242, -0.048],
      [0.078, 0.242, -0.048],
      [0, 0.25, 0.094],
      [-0.046, 0.238, 0.096],
      [0.046, 0.238, 0.096],
      [-0.095, 0.206, 0.045],
      [0.095, 0.206, 0.045],
      [-0.096, 0.204, -0.02],
      [0.096, 0.204, -0.02],
      [0, 0.206, 0.114],
      [-0.054, 0.2, 0.108],
      [0.054, 0.2, 0.108],
      [-0.038, 0.156, 0.114],
      [0.038, 0.156, 0.114],
      [0, 0.146, 0.118],
      // Upper forehead hairline curls framing Omar's forehead cleanly without covering his face
      [-0.074, 0.244, -0.078],
      [-0.038, 0.248, -0.096],
      [0.0, 0.252, -0.102],
      [0.038, 0.248, -0.096],
      [0.074, 0.244, -0.078],
    ];
    for (const [cx, cy, cz] of curlCoords) {
      const tuft = new THREE.Mesh(curlGeo, this.hairMat);
      tuft.position.set(cx, cy, cz);
      tuft.scale.set(1.12, 0.88, 1.08);
      this.curlyHairGroup.add(tuft);
      if (cy >= 0.235) {
        this.curlyHairTopMeshes.push(tuft);
      }
    }
    this.curlyHairGroup.visible = false;
    this.headGroup.add(this.curlyHairGroup);

    // -------------------------------------------------------------------------
    // 4 EYE-HIDING 3D ACCESSORIES (Reference-Matched, Attached Directly to headGroup!)
    // Built at exact 1:1 headGroup scale so nothing ever clips or floats during motion.
    // -------------------------------------------------------------------------

    // Accessory 1: Black Sport Sunglasses (نظارة شمسية — 100% Opaque Dark Glossy Lenses)
    this.glassesFrameMat = new THREE.MeshStandardMaterial({
      color: 0x111419,
      roughness: 0.26,
      metalness: 0.34,
      envMapIntensity: 0.5,
    });
    const glassesLensMat = new THREE.MeshStandardMaterial({
      color: 0x05070a,
      roughness: 0.07,
      metalness: 0.62,
      envMapIntensity: 0.85,
      transparent: false,
      opacity: 1.0,
    });
    const sunLensShape = new THREE.Shape();
    sunLensShape.moveTo(-0.036, 0.02);
    sunLensShape.quadraticCurveTo(0, 0.025, 0.036, 0.019);
    sunLensShape.quadraticCurveTo(0.04, -0.002, 0.031, -0.02);
    sunLensShape.quadraticCurveTo(0, -0.028, -0.031, -0.019);
    sunLensShape.quadraticCurveTo(-0.04, -0.002, -0.036, 0.02);
    const sunLensGeo = new THREE.ExtrudeGeometry(sunLensShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.002,
      bevelSegments: 2,
    });
    sunLensGeo.center();

    [-1, 1].forEach((side) => {
      const lx = side * 0.052;
      const lensWrap = new THREE.Group();
      lensWrap.position.set(lx, 0.168, -0.135);
      lensWrap.rotation.y = side * -0.18;

      // Matte sport outer rim
      const rim = new THREE.Mesh(sunLensGeo, this.glassesFrameMat);
      rim.scale.set(1.12, 1.14, 0.9);
      rim.position.z = 0.001;
      lensWrap.add(rim);

      // Glossy 100% opaque jet-black lens seated cleanly in front
      const lens = new THREE.Mesh(sunLensGeo, glassesLensMat);
      lens.position.z = -0.0025;
      lensWrap.add(lens);

      this.sunglassesGroup.add(lensWrap);
    });

    // Sleek upper brow bar & nose bridge connecting both sport lenses
    const sunBrowBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.011, 0.01),
      this.glassesFrameMat
    );
    sunBrowBar.position.set(0, 0.184, -0.141);
    this.sunglassesGroup.add(sunBrowBar);

    const sunBridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.009, 0.01),
      this.glassesFrameMat
    );
    sunBridge.position.set(0, 0.172, -0.143);
    this.sunglassesGroup.add(sunBridge);

    // Wraparound sport temples hugging smoothly over both ears
    [-1, 1].forEach((side) => {
      const tx = side * 0.118;
      const templeFront = new THREE.Mesh(
        new THREE.BoxGeometry(0.011, 0.014, 0.145),
        this.glassesFrameMat
      );
      templeFront.position.set(tx, 0.174, -0.054);
      templeFront.rotation.y = side * -0.06;
      this.sunglassesGroup.add(templeFront);

      const earHook = new THREE.Mesh(
        new THREE.BoxGeometry(0.011, 0.036, 0.014),
        this.glassesFrameMat
      );
      earHook.position.set(side * 0.123, 0.156, 0.016);
      earHook.rotation.x = 0.22;
      this.sunglassesGroup.add(earHook);
    });
    this.sunglassesGroup.visible = false;
    this.headGroup.add(this.sunglassesGroup);

    // Accessory 5 (NEW): Dark Sport Visor (واقي بصري رياضي داكن — Sleek Wrap-Around Reflective Shield)
    const visorShieldMat = new THREE.MeshStandardMaterial({
      color: 0x050911,
      roughness: 0.08,
      metalness: 0.86,
      envMapIntensity: 1.15,
      side: THREE.DoubleSide,
    });
    const visorFrameMat = new THREE.MeshStandardMaterial({
      color: 0x151a22,
      roughness: 0.36,
      metalness: 0.32,
    });
    const visorAccentMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.28,
      metalness: 0.4,
    });
    const visorBackingMat = new THREE.MeshStandardMaterial({
      color: 0x030508,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });

    // Curved wrap-around panoramic visor spanning across the entire eye line (-Z centered at theta = PI)
    const visorShield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.146, 0.144, 0.066, 28, 1, true, Math.PI * 0.63, Math.PI * 0.74),
      visorShieldMat
    );
    visorShield.position.set(0, 0.168, -0.008);
    this.sportVisorGroup.add(visorShield);

    // Inner solid blackout layer behind shield so zero eye gap peeks from side or underside
    const visorBlackout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.141, 0.14, 0.062, 24, 1, true, Math.PI * 0.65, Math.PI * 0.7),
      visorBackingMat
    );
    visorBlackout.position.set(0, 0.168, -0.006);
    this.sportVisorGroup.add(visorBlackout);

    // Sculpted upper aero brow rail + subtle emerald sport stripe (curved along front -Z face)
    const visorTopBar = new THREE.Mesh(
      new THREE.TorusGeometry(0.147, 0.009, 8, 26, Math.PI * 0.76),
      visorFrameMat
    );
    visorTopBar.rotation.x = -Math.PI / 2;
    visorTopBar.rotation.z = Math.PI * 0.12;
    visorTopBar.position.set(0, 0.201, -0.008);
    this.sportVisorGroup.add(visorTopBar);

    const visorAccentStripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.151, 0.0038, 6, 24, Math.PI * 0.64),
      visorAccentMat
    );
    visorAccentStripe.rotation.x = -Math.PI / 2;
    visorAccentStripe.rotation.z = Math.PI * 0.18;
    visorAccentStripe.position.set(0, 0.202, -0.009);
    this.sportVisorGroup.add(visorAccentStripe);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.018, 0.132),
        visorFrameMat
      );
      arm.position.set(side * 0.128, 0.175, -0.025);
      arm.rotation.y = side * -0.05;
      this.sportVisorGroup.add(arm);

      const earTip = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.036, 0.015),
        visorFrameMat
      );
      earTip.position.set(side * 0.129, 0.158, 0.036);
      earTip.rotation.x = 0.2;
      this.sportVisorGroup.add(earTip);
    });
    this.sportVisorGroup.visible = false;
    this.headGroup.add(this.sportVisorGroup);

    // Accessory 6 (NEW): Tinted Ski Goggles (نظارة تزلج رياضية معتمة — Cushioned Frame + Panoramic Opaque Lens + Strap)
    const skiFrameMat = new THREE.MeshStandardMaterial({
      color: 0x1c222b,
      roughness: 0.44,
      metalness: 0.18,
    });
    const skiFoamMat = new THREE.MeshStandardMaterial({
      color: 0x0e1116,
      roughness: 0.92,
      metalness: 0.02,
    });
    const skiLensMat = new THREE.MeshStandardMaterial({
      color: 0x090e1c,
      roughness: 0.1,
      metalness: 0.74,
      envMapIntensity: 1.05,
    });
    const skiStrapMat = new THREE.MeshStandardMaterial({
      color: 0x161b22,
      roughness: 0.84,
      metalness: 0.04,
    });

    const skiShape = new THREE.Shape();
    skiShape.moveTo(-0.088, 0.032);
    skiShape.quadraticCurveTo(0, 0.04, 0.088, 0.032);
    skiShape.quadraticCurveTo(0.106, 0.004, 0.092, -0.028);
    skiShape.quadraticCurveTo(0.042, -0.038, 0.016, -0.02);
    skiShape.quadraticCurveTo(0, -0.01, -0.016, -0.02);
    skiShape.quadraticCurveTo(-0.042, -0.038, -0.092, -0.028);
    skiShape.quadraticCurveTo(-0.106, 0.004, -0.088, 0.032);

    const skiOuterGeo = new THREE.ExtrudeGeometry(skiShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    skiOuterGeo.center();

    const skiChassis = new THREE.Mesh(skiOuterGeo, skiFrameMat);
    skiChassis.position.set(0, 0.17, -0.136);
    this.skiGogglesGroup.add(skiChassis);

    const skiFoam = new THREE.Mesh(skiOuterGeo, skiFoamMat);
    skiFoam.scale.set(0.96, 0.94, 0.85);
    skiFoam.position.set(0, 0.17, -0.123);
    this.skiGogglesGroup.add(skiFoam);

    const skiLensGeo = new THREE.ExtrudeGeometry(skiShape, {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.002,
      bevelSegments: 2,
    });
    skiLensGeo.center();
    const skiLens = new THREE.Mesh(skiLensGeo, skiLensMat);
    skiLens.scale.set(0.88, 0.84, 1.0);
    skiLens.position.set(0, 0.17, -0.149);
    this.skiGogglesGroup.add(skiLens);

    // Wide elastic head strap wrapping cleanly around temples and rear of head
    const skiStrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.139, 0.139, 0.034, 28, 1, true, -Math.PI * 0.68, Math.PI * 1.36),
      skiStrapMat
    );
    skiStrap.position.set(0, 0.17, 0.008);
    this.skiGogglesGroup.add(skiStrap);

    [-1, 1].forEach((side) => {
      const buckle = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.036, 0.022),
        visorAccentMat
      );
      buckle.position.set(side * 0.126, 0.17, -0.088);
      buckle.rotation.y = side * -0.28;
      this.skiGogglesGroup.add(buckle);
    });
    this.skiGogglesGroup.visible = false;
    this.headGroup.add(this.skiGogglesGroup);

    // Accessory 7 (NEW): Classic Round Black Shades (نظارة دائرية سوداء كلاسيكية — Circular Opaque Lenses + Metallic Rim)
    this.roundRimMat = new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.24,
      metalness: 0.82,
      envMapIntensity: 0.9,
    });
    const roundLensMat = new THREE.MeshStandardMaterial({
      color: 0x060709,
      roughness: 0.1,
      metalness: 0.25,
      envMapIntensity: 0.85,
    });
    const roundLensGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.008, 24);
    roundLensGeo.rotateX(Math.PI / 2);
    const roundRimGeo = new THREE.TorusGeometry(0.039, 0.0042, 10, 26);

    [-1, 1].forEach((side) => {
      const wrap = new THREE.Group();
      wrap.position.set(side * 0.052, 0.168, -0.137);
      wrap.rotation.y = side * -0.15;

      const lens = new THREE.Mesh(roundLensGeo, roundLensMat);
      wrap.add(lens);

      const rim = new THREE.Mesh(roundRimGeo, this.roundRimMat);
      wrap.add(rim);

      this.roundShadesGroup.add(wrap);
    });

    // Arched keyhole bridge connecting the two circular lenses
    const roundBridge = new THREE.Mesh(
      new THREE.TorusGeometry(0.015, 0.0034, 8, 16, Math.PI),
      this.roundRimMat
    );
    roundBridge.position.set(0, 0.174, -0.142);
    this.roundShadesGroup.add(roundBridge);

    [-1, 1].forEach((side) => {
      const temple = new THREE.Mesh(
        new THREE.BoxGeometry(0.006, 0.007, 0.145),
        this.roundRimMat
      );
      temple.position.set(side * 0.114, 0.174, -0.056);
      temple.rotation.y = side * -0.06;
      this.roundShadesGroup.add(temple);

      const earHook = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, 0.034, 0.012),
        this.roundRimMat
      );
      earHook.position.set(side * 0.12, 0.156, 0.016);
      earHook.rotation.x = 0.22;
      this.roundShadesGroup.add(earHook);
    });
    this.roundShadesGroup.visible = false;
    this.headGroup.add(this.roundShadesGroup);

    // Accessory 2: Opaque Medical Glasses (نظارة طبية معتمة — Classic Rectangular Frame + 100% Opaque Dark Lenses)
    this.medFrameMat = new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.34,
      metalness: 0.22,
      envMapIntensity: 0.42,
    });
    const medHingeMat = new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.25,
      metalness: 0.78,
    });
    const medOpaqueLensMat = new THREE.MeshStandardMaterial({
      color: 0x0a0d12,
      roughness: 0.13,
      metalness: 0.36,
      envMapIntensity: 0.55,
      transparent: false,
      opacity: 1.0,
    });

    const medOuterShape = new THREE.Shape();
    const mw = 0.038;
    const mh = 0.025;
    const mr = 0.008;
    medOuterShape.moveTo(-mw + mr, mh);
    medOuterShape.lineTo(mw - mr, mh);
    medOuterShape.quadraticCurveTo(mw, mh, mw, mh - mr);
    medOuterShape.lineTo(mw, -mh + mr);
    medOuterShape.quadraticCurveTo(mw, -mh, mw - mr, -mh);
    medOuterShape.lineTo(-mw + mr, -mh);
    medOuterShape.quadraticCurveTo(-mw, -mh, -mw, -mh + mr);
    medOuterShape.lineTo(-mw, mh - mr);
    medOuterShape.quadraticCurveTo(-mw, mh, -mw + mr, mh);

    const medInnerHole = new THREE.Path();
    const iw = 0.0315;
    const ih = 0.019;
    const ir = 0.0055;
    medInnerHole.moveTo(-iw + ir, ih);
    medInnerHole.lineTo(iw - ir, ih);
    medInnerHole.quadraticCurveTo(iw, ih, iw, ih - ir);
    medInnerHole.lineTo(iw, -ih + ir);
    medInnerHole.quadraticCurveTo(iw, -ih, iw - ir, -ih);
    medInnerHole.lineTo(-iw + ir, -ih);
    medInnerHole.quadraticCurveTo(-iw, -ih, -iw, -ih + ir);
    medInnerHole.lineTo(-iw, ih - ir);
    medInnerHole.quadraticCurveTo(-iw, ih, -iw + ir, ih);
    medOuterShape.holes.push(medInnerHole);

    const medRimGeo = new THREE.ExtrudeGeometry(medOuterShape, {
      depth: 0.011,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.0015,
      bevelSegments: 2,
    });
    medRimGeo.center();

    const medLensShape = new THREE.Shape();
    medLensShape.moveTo(-iw + ir, ih);
    medLensShape.lineTo(iw - ir, ih);
    medLensShape.quadraticCurveTo(iw, ih, iw, ih - ir);
    medLensShape.lineTo(iw, -ih + ir);
    medLensShape.quadraticCurveTo(iw, -ih, iw - ir, -ih);
    medLensShape.lineTo(-iw + ir, -ih);
    medLensShape.quadraticCurveTo(-iw, -ih, -iw, -ih + ir);
    medLensShape.lineTo(-iw, ih - ir);
    medLensShape.quadraticCurveTo(-iw, ih, -iw + ir, ih);
    const medLensGeo = new THREE.ExtrudeGeometry(medLensShape, {
      depth: 0.005,
      bevelEnabled: false,
    });
    medLensGeo.center();

    [-1, 1].forEach((side) => {
      const mx = side * 0.049;
      const eyeUnit = new THREE.Group();
      eyeUnit.position.set(mx, 0.168, -0.136);
      eyeUnit.rotation.y = side * -0.12;

      const rimMesh = new THREE.Mesh(medRimGeo, this.medFrameMat);
      eyeUnit.add(rimMesh);

      // 100% opaque dark medical lens (zero transparency — eyes never visible!)
      const opaqueLens = new THREE.Mesh(medLensGeo, medOpaqueLensMat);
      opaqueLens.position.z = -0.0005;
      eyeUnit.add(opaqueLens);

      // Crisp metallic hinge accent at outer temple corner
      const hingePin = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, 0.004, 0.006),
        medHingeMat
      );
      hingePin.position.set(side * 0.036, 0.012, -0.005);
      eyeUnit.add(hingePin);

      this.medicalGlassesGroup.add(eyeUnit);
    });

    // Optical keyhole nose bridge
    const medBridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.008, 0.009),
      this.medFrameMat
    );
    medBridge.position.set(0, 0.175, -0.141);
    this.medicalGlassesGroup.add(medBridge);

    // Slim refined medical eyeglass temples curving cleanly behind the ears
    [-1, 1].forEach((side) => {
      const templeArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, 0.009, 0.148),
        this.medFrameMat
      );
      templeArm.position.set(side * 0.115, 0.175, -0.056);
      templeArm.rotation.y = side * -0.08;
      this.medicalGlassesGroup.add(templeArm);

      const earCurve = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, 0.034, 0.011),
        this.medFrameMat
      );
      earCurve.position.set(side * 0.123, 0.158, 0.017);
      earCurve.rotation.x = 0.24;
      this.medicalGlassesGroup.add(earCurve);
    });
    this.medicalGlassesGroup.visible = false;
    this.headGroup.add(this.medicalGlassesGroup);

    // Accessory 3: Gojo-Inspired Sleek Black Eye Blindfold (عصابة سوداء — Full Eye Wrap + Rear Knot & Tails)
    this.headbandMat = new THREE.MeshStandardMaterial({
      color: 0x121418,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.22,
      bumpMap: fabricBump,
      bumpScale: 0.016,
      side: THREE.DoubleSide,
    });
    // Wide cylindrical cloth wrap encircling the entire head cleanly across the eye line
    const bandWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.149, 0.147, 0.07, 28, 1, true),
      this.headbandMat
    );
    bandWrap.position.set(0, 0.174, 0.005);
    bandWrap.scale.set(0.965, 1.0, 1.075);
    bandWrap.rotation.x = 0.04;
    bandWrap.castShadow = true;
    this.headbandGroup.add(bandWrap);

    // Layered fabric fold edges (top, middle crease, bottom) matching the reference sheet's realistic cloth wrap!
    const bandTopFold = new THREE.Mesh(
      new THREE.TorusGeometry(0.149, 0.0088, 8, 28),
      this.headbandMat
    );
    bandTopFold.rotation.x = Math.PI / 2 + 0.04;
    bandTopFold.position.set(0, 0.206, 0.005);
    bandTopFold.scale.set(0.965, 1.075, 1.0);
    this.headbandGroup.add(bandTopFold);

    const bandMidFold = new THREE.Mesh(
      new THREE.TorusGeometry(0.1505, 0.0064, 6, 26),
      this.headbandMat
    );
    bandMidFold.rotation.x = Math.PI / 2 + 0.09;
    bandMidFold.position.set(0, 0.174, 0.005);
    bandMidFold.scale.set(0.968, 1.078, 1.0);
    this.headbandGroup.add(bandMidFold);

    const bandBotFold = new THREE.Mesh(
      new THREE.TorusGeometry(0.147, 0.0088, 8, 28),
      this.headbandMat
    );
    bandBotFold.rotation.x = Math.PI / 2 + 0.03;
    bandBotFold.position.set(0, 0.142, 0.005);
    bandBotFold.scale.set(0.965, 1.075, 1.0);
    this.headbandGroup.add(bandBotFold);

    // Rear sculpted cloth knot (visible cleanly from behind!)
    const bandKnot = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 10, 8),
      this.headbandMat
    );
    bandKnot.position.set(0.006, 0.168, 0.163);
    bandKnot.scale.set(1.22, 0.85, 0.72);
    this.headbandGroup.add(bandKnot);

    // Twin flat-ribbon cloth tails angling gracefully off the rear knot (matching reference sheet!)
    this.headbandTailL.position.set(-0.004, 0.164, 0.165);
    const tailMeshL = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, 0.095, 6, 8),
      this.headbandMat
    );
    tailMeshL.position.set(-0.026, -0.046, 0.018);
    tailMeshL.scale.set(1.25, 1.0, 0.36);
    tailMeshL.rotation.set(0.28, 0.15, -0.42);
    this.headbandTailL.add(tailMeshL);
    this.headbandGroup.add(this.headbandTailL);

    this.headbandTailR.position.set(0.016, 0.164, 0.165);
    const tailMeshR = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, 0.115, 6, 8),
      this.headbandMat
    );
    tailMeshR.position.set(0.044, -0.042, 0.012);
    tailMeshR.scale.set(1.3, 1.0, 0.35);
    tailMeshR.rotation.set(0.22, -0.22, 0.68);
    this.headbandTailR.add(tailMeshR);
    this.headbandGroup.add(this.headbandTailR);
    this.headbandGroup.visible = false;
    this.headGroup.add(this.headbandGroup);

    // Accessory 4: Low-Brim Baseball Cap (قبعة أمامية — Character-Matched Color, Low Visor Hiding Eyes, Rear Adjustment Strap)
    this.lowCapMat = new THREE.MeshStandardMaterial({
      color: 0x1c2026,
      roughness: 0.84,
      metalness: 0.02,
      envMapIntensity: 0.28,
      bumpMap: fabricBump,
      bumpScale: 0.012,
    });
    this.lowCapClaspMat = new THREE.MeshStandardMaterial({
      color: 0x111418,
      roughness: 0.62,
      metalness: 0.18,
      envMapIntensity: 0.32,
    });
    const lowCapShadowMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d11,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.15,
    });

    // Deep 6-panel baseball cap dome sitting snugly down to brow level
    const lowCapDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.149, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      this.lowCapMat
    );
    lowCapDome.position.set(0, 0.186, 0.005);
    lowCapDome.rotation.x = 0.06;
    lowCapDome.scale.set(0.985, 1.06, 1.055);
    lowCapDome.castShadow = true;
    this.lowCapGroup.add(lowCapDome);

    // Subtle baseball cap crown rim band hugging around head cleanly
    const lowCapRimBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.147, 0.006, 8, 28),
      this.lowCapMat
    );
    lowCapRimBand.rotation.x = Math.PI / 2 + 0.06;
    lowCapRimBand.position.set(0, 0.198, 0.005);
    lowCapRimBand.scale.set(0.985, 1.055, 1.0);
    this.lowCapGroup.add(lowCapRimBand);

    // Wide curved front baseball visor tilted smoothly downward to completely conceal the eyes from front & sides!
    const visorShape = new THREE.Shape();
    visorShape.moveTo(-0.118, 0.0);
    visorShape.quadraticCurveTo(-0.112, -0.072, -0.056, -0.108);
    visorShape.quadraticCurveTo(0.0, -0.124, 0.056, -0.108);
    visorShape.quadraticCurveTo(0.112, -0.072, 0.118, 0.0);
    visorShape.quadraticCurveTo(0.0, -0.018, -0.118, 0.0);
    const visorGeo = new THREE.ExtrudeGeometry(visorShape, {
      depth: 0.011,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    // Bend the outer edges of the visor downward along X for an authentic curved baseball brim!
    // Under rotation.x = PI/2 - 0.22: y' = y*sin(0.22) - z*cos(0.22), z' = y*cos(0.22) + z*sin(0.22)
    // So +z drops y' downward, and y < 0 projects forward (-z') and downward (-y') over the eyes.
    const vPos = visorGeo.attributes.position;
    for (let i = 0; i < vPos.count; i++) {
      const vx = vPos.getX(i);
      const vy = vPos.getY(i);
      const vz = vPos.getZ(i);
      const curveDrop = vx * vx * 1.45;
      const forwardPitch = Math.abs(vy) * 0.1;
      vPos.setZ(i, vz + curveDrop + forwardPitch);
    }
    visorGeo.computeVertexNormals();

    const lowCapBrim = new THREE.Mesh(visorGeo, this.lowCapMat);
    lowCapBrim.rotation.x = Math.PI / 2 - 0.22;
    lowCapBrim.position.set(0, 0.204, -0.114);
    lowCapBrim.castShadow = true;
    this.lowCapGroup.add(lowCapBrim);

    // Dark under-visor liner + low brow shade so eyes stay 100% hidden even from low camera angles
    const underVisorShade = new THREE.Mesh(visorGeo, lowCapShadowMat);
    underVisorShade.rotation.x = Math.PI / 2 - 0.22;
    underVisorShade.position.set(0, 0.2, -0.114);
    underVisorShade.scale.set(0.96, 0.96, 0.45);
    this.lowCapGroup.add(underVisorShade);

    // Top baseball cap button
    const lowCapButton = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 10, 8),
      this.lowCapMat
    );
    lowCapButton.position.set(0, 0.343, 0.005);
    lowCapButton.scale.set(1.0, 0.65, 1.0);
    this.lowCapGroup.add(lowCapButton);

    // Rear adjustment cutout & strap clasp (matches reference sheet's back baseball cap view!)
    const rearCutout = new THREE.Mesh(
      new THREE.CircleGeometry(0.036, 16, 0, Math.PI),
      this.hairMat
    );
    rearCutout.position.set(0, 0.192, 0.158);
    this.lowCapGroup.add(rearCutout);

    const rearStrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.016, 0.01),
      this.lowCapClaspMat
    );
    rearStrap.position.set(0, 0.196, 0.16);
    this.lowCapGroup.add(rearStrap);

    const rearBuckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.02, 0.013),
      this.lowCapMat
    );
    rearBuckle.position.set(0.012, 0.196, 0.161);
    this.lowCapGroup.add(rearBuckle);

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

    // -------------------------------------------------------------------------
    // PRO SCULPTED OPEN-FACE HOODIE HOOD (هودي محتشم احترافي)
    // Anatomically tailored outer shell + shadowed interior lining + continuous rolled TubeGeometry face rim
    // + crossed throat cowl + metallic eyelets + curved gravity-draped drawstrings with brushed metal aglets
    // Covers ONLY head & hair cleanly while leaving the entire face & chosen eye-hiding accessory 100% clear!
    // -------------------------------------------------------------------------
    const hoodCordMat = new THREE.MeshStandardMaterial({
      color: 0xe8edf3,
      roughness: 0.72,
      metalness: 0.02,
    });
    const hoodMetalMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.88,
      envMapIntensity: 0.95,
    });

    // 1. Vertex-contoured tailored hood shell (organic streetwear back-crown drape + neck flare, NOT a stiff ball!)
    const buildHoodShellGeo = (radius: number) => {
      const geo = new THREE.SphereGeometry(
        radius,
        28,
        20,
        -Math.PI * 0.23,
        Math.PI * 1.46,
        0,
        Math.PI * 0.87
      );
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        // Gentle tapered streetwear hood peak & relaxed drape toward the back (+Z)
        if (z > 0.02) {
          const backFactor = Math.min(1, (z - 0.02) / radius);
          const crownFactor = Math.max(0, 1 - Math.abs(y - 0.065) / 0.15);
          z += backFactor * crownFactor * 0.036;
          x *= 1 - backFactor * crownFactor * 0.06;
        }
        // Subtle natural collar flare at the bottom neck edge (y < -0.05) so it merges seamlessly into shoulders
        if (y < -0.05) {
          const flare = Math.min(1, (-0.05 - y) / 0.11);
          x *= 1 + flare * 0.14;
          z += flare * 0.016;
        }
        pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      return geo;
    };

    const hoodOuterShell = new THREE.Mesh(
      buildHoodShellGeo(0.164),
      this.hoodClothMat
    );
    hoodOuterShell.position.set(0, 0.168, 0.01);
    hoodOuterShell.scale.set(1.01, 1.07, 1.05);
    hoodOuterShell.castShadow = true;
    this.hoodGroup.add(hoodOuterShell);

    // 2. Deep shadowed interior hood lining visible around the open face cavity for authentic layered fabric depth
    const hoodInnerLining = new THREE.Mesh(
      buildHoodShellGeo(0.155),
      this.hoodInnerMat
    );
    hoodInnerLining.position.set(0, 0.168, 0.01);
    hoodInnerLining.scale.set(1.01, 1.07, 1.05);
    this.hoodGroup.add(hoodInnerLining);

    // 3. Continuous organic double-hem rolled face opening frame (TubeGeometry along 3D CatmullRomCurve3)
    const faceOpeningCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.044, 0.044, -0.098),
      new THREE.Vector3(0.112, 0.088, -0.092),
      new THREE.Vector3(0.142, 0.164, -0.082),
      new THREE.Vector3(0.118, 0.252, -0.094),
      new THREE.Vector3(0.0, 0.302, -0.104),
      new THREE.Vector3(-0.118, 0.252, -0.094),
      new THREE.Vector3(-0.142, 0.164, -0.082),
      new THREE.Vector3(-0.112, 0.088, -0.092),
      new THREE.Vector3(-0.044, 0.044, -0.098),
    ]);
    const hoodFaceRim = new THREE.Mesh(
      new THREE.TubeGeometry(faceOpeningCurve, 40, 0.017, 10, false),
      this.hoodClothMat
    );
    hoodFaceRim.castShadow = true;
    this.hoodGroup.add(hoodFaceRim);

    // Inner contrast stitch piping tucked just inside the face rim
    const hoodInnerPiping = new THREE.Mesh(
      new THREE.TubeGeometry(faceOpeningCurve, 34, 0.0085, 8, false),
      this.secondaryClothMat
    );
    hoodInnerPiping.position.set(0, 0, 0.012);
    hoodInnerPiping.scale.set(0.95, 0.96, 1.0);
    this.hoodGroup.add(hoodInnerPiping);

    // 4. Tailored overlapped crossed throat cowl + shoulder-draping collar base
    const hoodShoulderBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.106, 0.156, 0.072, 24),
      this.hoodClothMat
    );
    hoodShoulderBase.position.set(0, 0.014, 0.006);
    hoodShoulderBase.scale.set(1.12, 1.0, 0.86);
    hoodShoulderBase.castShadow = true;
    this.hoodGroup.add(hoodShoulderBase);

    // Left & right crossed throat hood lapels overlapping cleanly under the chin
    [-1, 1].forEach((side) => {
      const cowlLapel = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 0.082, 6, 10),
        this.hoodClothMat
      );
      cowlLapel.position.set(side * 0.032, 0.042, -0.098 + (side > 0 ? -0.004 : 0.002));
      cowlLapel.rotation.z = side * 0.92;
      cowlLapel.rotation.x = 0.24;
      cowlLapel.scale.set(0.86, 1.0, 0.62);
      this.hoodGroup.add(cowlLapel);
    });

    // 5. Brushed metallic drawstring eyelets + naturally draped curved TubeGeometry cords + metallic aglets
    [-1, 1].forEach((side) => {
      const eyelet = new THREE.Mesh(
        new THREE.TorusGeometry(0.0082, 0.0024, 8, 16),
        hoodMetalMat
      );
      eyelet.position.set(side * 0.046, 0.024, -0.118);
      eyelet.rotation.y = side * -0.22;
      this.hoodGroup.add(eyelet);

      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.046, 0.022, -0.12),
        new THREE.Vector3(side * 0.052, -0.028, -0.136),
        new THREE.Vector3(side * 0.049, -0.086, -0.145),
        new THREE.Vector3(side * 0.044, -0.134, -0.147),
      ]);
      const cordMesh = new THREE.Mesh(
        new THREE.TubeGeometry(cordCurve, 14, 0.0048, 8, false),
        hoodCordMat
      );
      this.hoodGroup.add(cordMesh);

      const aglet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0056, 0.0054, 0.022, 10),
        hoodMetalMat
      );
      aglet.position.set(side * 0.044, -0.144, -0.147);
      this.hoodGroup.add(aglet);
    });

    // 6. Refined contoured crown-to-back center hood seam (smooth TubeGeometry hugging outer shell!)
    const rearSeamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.312, -0.092),
      new THREE.Vector3(0, 0.344, 0.018),
      new THREE.Vector3(0, 0.304, 0.148),
      new THREE.Vector3(0, 0.196, 0.214),
      new THREE.Vector3(0, 0.068, 0.172),
    ]);
    const hoodSeam = new THREE.Mesh(
      new THREE.TubeGeometry(rearSeamCurve, 22, 0.0065, 8, false),
      this.secondaryClothMat
    );
    this.hoodGroup.add(hoodSeam);

    this.hoodGroup.visible = false;
    this.headGroup.add(this.hoodGroup);

    // -------------------------------------------------------------------------
    // SCULPTED 3D SUDANESE IMMA (العمامة السودانية الأصيلة)
    // Layered coiled linen turban wraps + domed crown + crisp overlapping diagonal folds
    // Matches BOTH reference images (Snow White Imma for Mohammed/Ali, Striped Heritage Imma for Omar!)
    // -------------------------------------------------------------------------
    const addImmaMesh = (geo: THREE.BufferGeometry, pos: [number, number, number], rot: [number, number, number], scale: [number, number, number]) => {
      const m = new THREE.Mesh(geo, this.immaWhiteMat);
      m.position.set(pos[0], pos[1], pos[2]);
      m.rotation.set(rot[0], rot[1], rot[2]);
      m.scale.set(scale[0], scale[1], scale[2]);
      m.castShadow = true;
      this.immaGroup.add(m);
      this.immaMeshes.push(m);
      return m;
    };

    // Inner cushioned crown dome resting neatly above brow & nape hairline
    addImmaMesh(
      new THREE.SphereGeometry(0.154, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
      [0, 0.228, 0.008],
      [0.08, 0, 0],
      [1.08, 0.92, 1.1]
    );

    // Lower primary wrap coil hugging around temples and back of skull
    addImmaMesh(
      new THREE.TorusGeometry(0.146, 0.044, 14, 32),
      [0, 0.244, 0.006],
      [Math.PI / 2 + 0.08, 0, 0],
      [1.06, 1.09, 0.96]
    );

    // Mid overlapping diagonal wrap coil #1 (sweeping left-to-right upward)
    addImmaMesh(
      new THREE.TorusGeometry(0.142, 0.042, 14, 32),
      [0.005, 0.276, 0.005],
      [Math.PI / 2 + 0.22, 0.16, 0.12],
      [1.08, 1.1, 0.92]
    );

    // Mid overlapping diagonal wrap coil #2 (counter-crossed fold for authentic wrapped look!)
    addImmaMesh(
      new THREE.TorusGeometry(0.136, 0.04, 14, 32),
      [-0.006, 0.296, 0.008],
      [Math.PI / 2 - 0.18, -0.15, -0.1],
      [1.05, 1.07, 0.92]
    );

    // Upper sculpted crown fold coil completing the rounded Sudanese Imma silhouette
    addImmaMesh(
      new THREE.TorusGeometry(0.106, 0.038, 12, 28),
      [0, 0.328, 0.006],
      [Math.PI / 2 + 0.12, 0.1, 0.06],
      [1.06, 1.06, 0.88]
    );

    // Soft top tuck cap so crown never shows a hollow hole from elevated camera angle
    addImmaMesh(
      new THREE.SphereGeometry(0.118, 20, 14),
      [0, 0.332, 0.008],
      [0, 0, 0],
      [1.06, 0.56, 1.06]
    );

    // Sculpted rear tucked cotton fold & short authentic Sudanese Azaba tail (عذبة العمامة)
    addImmaMesh(
      new THREE.CapsuleGeometry(0.034, 0.095, 8, 12),
      [0.038, 0.268, 0.146],
      [0.18, 0.24, -0.92],
      [1.04, 1.02, 0.74]
    );
    addImmaMesh(
      new THREE.CapsuleGeometry(0.028, 0.115, 8, 12),
      [0.056, 0.195, 0.156],
      [0.22, 0.12, -0.28],
      [1.1, 1.0, 0.56]
    );

    this.immaGroup.position.set(0, -0.01, 0);
    this.immaGroup.scale.setScalar(1.1);
    this.immaGroup.visible = true;
    this.headGroup.add(this.immaGroup);

    // -------------------------------------------------------------------------
    // SCULPTED 3D EMBROIDERED SUDANESE TAGIA SKULLCAP (الطاقية السودانية المطرزة)
    // Authentic flat-topped cylindrical Sudanese embroidered cap worn with Sadiriya
    // or modern Khartoum streetwear for rich male wardrobe variety!
    // -------------------------------------------------------------------------
    const tagiaBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.154, 0.157, 0.112, 26),
      this.sudaneseTagiaMat
    );
    tagiaBand.position.set(0, 0.264, 0.006);
    tagiaBand.scale.set(1.03, 1.0, 1.06);
    tagiaBand.castShadow = true;
    this.tagiaGroup.add(tagiaBand);

    const tagiaCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.154, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
      this.tagiaCrownMat
    );
    tagiaCrown.position.set(0, 0.296, 0.006);
    tagiaCrown.scale.set(1.03, 0.42, 1.06);
    this.tagiaGroup.add(tagiaCrown);

    const tagiaRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.156, 0.01, 8, 28),
      this.sudaneseGoldMat
    );
    tagiaRim.rotation.x = Math.PI / 2;
    tagiaRim.position.set(0, 0.21, 0.006);
    tagiaRim.scale.set(1.03, 1.06, 1.0);
    this.tagiaGroup.add(tagiaRim);

    this.tagiaGroup.visible = false;
    this.headGroup.add(this.tagiaGroup);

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

    // Curved sagittal motion-blur / whoosh trail arc for 360° jump flips & forward rolls
    this.spinTrailMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const spinArcGeo = new THREE.TorusGeometry(0.58, 0.052, 8, 30, Math.PI * 1.28);
    // Align torus into the YZ sagittal plane (so it wraps front-over-top-to-back along spin direction)
    spinArcGeo.rotateY(Math.PI / 2);
    this.spinTrailArc = new THREE.Mesh(spinArcGeo, this.spinTrailMat);
    this.spinTrailArc.visible = false;
    this.bodyPivot.add(this.spinTrailArc);

    // Additional Roll VFX 1: Ground-skimming 3D swirling wind vortex ring during tumble/slide
    this.rollVortexMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rollVortexGeo = new THREE.TorusGeometry(0.68, 0.036, 8, 32, Math.PI * 1.65);
    rollVortexGeo.rotateX(Math.PI / 2);
    this.rollVortexRing = new THREE.Mesh(rollVortexGeo, this.rollVortexMat);
    this.rollVortexRing.position.set(0, 0.24, 0);
    this.rollVortexRing.visible = false;
    this.root.add(this.rollVortexRing);

    // Additional Roll VFX 2: Twin flanking aerodynamic wind-slash ribbons sweeping around the roll
    this.rollSlashMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rollSlashGeo = new THREE.TorusGeometry(0.66, 0.03, 7, 24, Math.PI * 0.95);
    rollSlashGeo.rotateY(Math.PI / 2);
    this.rollSlashArcA = new THREE.Mesh(rollSlashGeo, this.rollSlashMat);
    this.rollSlashArcA.visible = false;
    this.root.add(this.rollSlashArcA);
    this.rollSlashArcB = new THREE.Mesh(rollSlashGeo, this.rollSlashMat);
    this.rollSlashArcB.visible = false;
    this.root.add(this.rollSlashArcB);

    // Additional Roll VFX 3: Soft feathered elliptical kinetic skid glow beneath rolling player (zero hard rectangle!)
    this.rollSkidGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      map: textures.getSoftGlowStreakTexture(),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rollSkidGeo = new THREE.PlaneGeometry(0.92, 1.92);
    rollSkidGeo.rotateX(-Math.PI / 2);
    this.rollSkidGlowMesh = new THREE.Mesh(rollSkidGeo, this.rollSkidGlowMat);
    this.rollSkidGlowMesh.position.set(0, 0.045, 0.32);
    this.rollSkidGlowMesh.visible = false;
    this.root.add(this.rollSkidGlowMesh);

    // Additional Jump VFX 1: Rising kinetic ascent halo ring pulsing upward around runner on launch
    this.jumpAscentHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const jumpHaloGeo = new THREE.TorusGeometry(0.56, 0.032, 8, 32);
    jumpHaloGeo.rotateX(Math.PI / 2);
    this.jumpAscentHalo = new THREE.Mesh(jumpHaloGeo, this.jumpAscentHaloMat);
    this.jumpAscentHalo.visible = false;
    this.root.add(this.jumpAscentHalo);

    // Additional Jump VFX 2: Twin flanking upward aerodynamic wind-arc ribbons during jump ascent & apex
    this.jumpWindRibbonMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const jumpRibbonGeo = new THREE.TorusGeometry(0.62, 0.026, 7, 24, Math.PI * 0.85);
    this.jumpWindRibbonL = new THREE.Mesh(jumpRibbonGeo, this.jumpWindRibbonMat);
    this.jumpWindRibbonL.visible = false;
    this.root.add(this.jumpWindRibbonL);
    this.jumpWindRibbonR = new THREE.Mesh(jumpRibbonGeo, this.jumpWindRibbonMat);
    this.jumpWindRibbonR.visible = false;
    this.root.add(this.jumpWindRibbonR);

    // Additional Jump VFX 3: Crisp horizontal touchdown impact shockwave ring
    this.landShockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const landShockGeo = new THREE.RingGeometry(0.36, 0.62, 32);
    landShockGeo.rotateX(-Math.PI / 2);
    this.landShockwaveRing = new THREE.Mesh(landShockGeo, this.landShockwaveMat);
    this.landShockwaveRing.visible = false;
    this.root.add(this.landShockwaveRing);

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

    // Subtle golden Nubian/Sudanese diamond inlays along the Sapphire Blue hoverboard deck
    const nubianGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c430,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.72,
    });
    [-0.36, 0, 0.36].forEach((dz) => {
      const diamond = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.007, 0.085),
        nubianGoldMat
      );
      diamond.rotation.y = Math.PI / 4;
      diamond.position.set(0, HOVERBOARD_DECK_TOP_Y + 0.0035, dz);
      this.hoverboardGroup.add(diamond);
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
    this.upperArmSleeveMeshes.push(deltoid);

    const shortSleeveUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.051, 0.132, 12),
      this.primaryClothMat
    );
    shortSleeveUpper.position.y = -0.068;
    shortSleeveUpper.castShadow = true;
    shoulder.add(shortSleeveUpper);
    this.upperArmSleeveMeshes.push(shortSleeveUpper);

    // Crisp athletic track-jacket outer sleeve racing stripe (upper arm, visible ONLY on athletic_jacket!)
    const upperSleeveStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.24, 0.02),
      this.vestTrimMat
    );
    upperSleeveStripe.position.set(sideSign * 0.05, -0.128, 0);
    upperSleeveStripe.visible = false;
    shoulder.add(upperSleeveStripe);
    this.jacketSleeveStripeMeshes.push(upperSleeveStripe);

    // Crisp short-sleeve contrast cuff (generous crisp white cuff matching reference!)
    const shortSleeveCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.055, 0.034, 14),
      this.cuffTrimMat
    );
    shortSleeveCuff.position.y = -0.136;
    shoulder.add(shortSleeveCuff);
    this.shortSleeveCuffMeshes.push(shortSleeveCuff);

    // Authentic Wide Flared Sudanese Jalabiya / Embroidered Tunic Sleeve (أكمام الجلابية الواسعة)
    const jalabiyaSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.066, 0.088, 0.22, 16, 1, true),
      this.jalabiyaMat
    );
    jalabiyaSleeve.position.set(sideSign * 0.004, -0.112, 0);
    jalabiyaSleeve.castShadow = true;
    jalabiyaSleeve.visible = false;
    shoulder.add(jalabiyaSleeve);
    this.jalabiyaSleeveMeshes.push(jalabiyaSleeve);

    const jalabiyaSleeveCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 14, 12),
      this.jalabiyaMat
    );
    jalabiyaSleeveCap.scale.set(0.98, 1.06, 0.98);
    jalabiyaSleeveCap.castShadow = true;
    jalabiyaSleeveCap.visible = false;
    shoulder.add(jalabiyaSleeveCap);
    this.jalabiyaSleeveMeshes.push(jalabiyaSleeveCap);

    const jalabiyaSleeveHem = new THREE.Mesh(
      new THREE.TorusGeometry(0.086, 0.0085, 8, 18),
      this.jalabiyaMat
    );
    jalabiyaSleeveHem.rotation.x = Math.PI / 2;
    jalabiyaSleeveHem.position.set(sideSign * 0.004, -0.22, 0);
    jalabiyaSleeveHem.visible = false;
    shoulder.add(jalabiyaSleeveHem);
    this.jalabiyaSleeveMeshes.push(jalabiyaSleeveHem);

    // Lower bicep (bare skin on short-sleeve tee & sleeveless racing vest, primary cloth on jacket/hoodie)
    const lowerBicep = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.044, 0.125, 14),
      this.skinMat
    );
    lowerBicep.position.y = -0.2;
    lowerBicep.castShadow = true;
    shoulder.add(lowerBicep);
    this.bareArmMeshes.push(lowerBicep);

    // Rounded elbow joint cap
    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 12, 12),
      this.skinMat
    );
    elbowJoint.position.y = -0.268;
    shoulder.add(elbowJoint);
    this.bareArmMeshes.push(elbowJoint);

    elbow.position.set(0, -0.272, 0);
    shoulder.add(elbow);

    // Smooth tapered forearm down to wrist
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.034, 0.228, 14),
      this.skinMat
    );
    forearm.position.y = -0.118;
    forearm.castShadow = true;
    elbow.add(forearm);
    this.bareArmMeshes.push(forearm);

    // Athletic track-jacket forearm racing stripe (visible ONLY on athletic_jacket!)
    const forearmStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.009, 0.21, 0.018),
      this.vestTrimMat
    );
    forearmStripe.position.set(sideSign * 0.04, -0.114, 0);
    forearmStripe.visible = false;
    elbow.add(forearmStripe);
    this.jacketSleeveStripeMeshes.push(forearmStripe);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.04, 0.044, 14),
      this.secondaryClothMat
    );
    cuff.position.y = -0.226;
    elbow.add(cuff);
    this.longSleeveCuffMeshes.push(cuff);

    const wrist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.034, 0.032, 12),
      this.skinMat
    );
    wrist.position.y = -0.255;
    elbow.add(wrist);

    // Sculpted stylized closed running fist (rounded back of hand + curled finger roll + tucked thumb)
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.285, -0.006);

    const fistCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 12, 10),
      this.skinMat
    );
    fistCore.scale.set(0.84, 1.08, 0.96);
    handGroup.add(fistCore);

    const curledFingers = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.022, 0.026, 6, 10),
      this.skinMat
    );
    curledFingers.position.set(-sideSign * 0.01, -0.026, -0.008);
    curledFingers.rotation.z = Math.PI / 2;
    handGroup.add(curledFingers);

    const thumb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.014, 0.024, 6, 8),
      this.skinMat
    );
    thumb.position.set(-sideSign * 0.024, -0.004, -0.02);
    thumb.rotation.x = 0.55;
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

    // Relaxed-fit sculpted denim thigh matching reference proportions
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.076, 0.4, 16),
      this.pantsMat
    );
    thigh.position.y = -0.21;
    thigh.scale.set(0.98, 1, 1.07);
    thigh.castShadow = true;
    hip.add(thigh);

    // Wide flowing Sudanese Sirwal thigh volume (shown on «عالله» outfit!)
    const wideSirwalThigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.118, 0.41, 16),
      this.pantsMat
    );
    wideSirwalThigh.position.set(0, -0.205, 0.004);
    wideSirwalThigh.scale.set(1.06, 1, 1.14);
    wideSirwalThigh.castShadow = true;
    wideSirwalThigh.visible = false;
    hip.add(wideSirwalThigh);
    this.wideSirwalMeshes.push(wideSirwalThigh);

    // Optional outer-thigh Cargo Pocket with Flap (shown on Ali's beige cargo pants matching reference!)
    const sideSign = xPos < 0 ? -1 : 1;
    const cargoPocket = new THREE.Group();
    cargoPocket.position.set(sideSign * 0.088, -0.24, 0.002);
    const cargoBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.112, 0.092),
      this.pantsMat
    );
    cargoPocket.add(cargoBody);
    const cargoFlap = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.028, 0.096),
      this.pantsDetailMat
    );
    cargoFlap.position.set(sideSign * 0.002, 0.044, 0);
    cargoPocket.add(cargoFlap);
    cargoPocket.visible = false;
    hip.add(cargoPocket);
    this.cargoPocketMeshes.push(cargoPocket);

    // Rounded knee joint sphere + subtle denim crease band behind knee
    const kneeJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.074, 14, 12),
      this.pantsMat
    );
    kneeJoint.position.y = -0.42;
    hip.add(kneeJoint);

    knee.position.set(0, -0.425, 0);
    hip.add(knee);

    // Relaxed denim lower leg draping smoothly down over the sneaker collar
    const upperCalf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.074, 0.068, 0.185, 16),
      this.pantsMat
    );
    upperCalf.position.set(0, -0.095, 0.006);
    upperCalf.scale.set(0.98, 1, 1.06);
    upperCalf.castShadow = true;
    knee.add(upperCalf);

    const lowerShin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.062, 0.21, 14),
      this.pantsMat
    );
    lowerShin.position.set(0, -0.282, 0.0);
    lowerShin.castShadow = true;
    knee.add(lowerShin);

    // Wide flowing Sudanese Sirwal calf drape tapering smoothly into gathered ankle cuff (shown on «عالله»!)
    const wideSirwalCalf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.114, 0.082, 0.375, 16),
      this.pantsMat
    );
    wideSirwalCalf.position.set(0, -0.185, 0.004);
    wideSirwalCalf.scale.set(1.06, 1, 1.12);
    wideSirwalCalf.castShadow = true;
    wideSirwalCalf.visible = false;
    knee.add(wideSirwalCalf);
    this.wideSirwalMeshes.push(wideSirwalCalf);

    // Softly bunched/gathered denim ankle cuff folds draping naturally over sneaker collar (matching reference!)
    const bunchedFoldUpper = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.017, 8, 16),
      this.pantsMat
    );
    bunchedFoldUpper.rotation.x = Math.PI / 2 + 0.06;
    bunchedFoldUpper.position.set(0, -0.362, 0.004);
    knee.add(bunchedFoldUpper);

    const bunchedFoldLower = new THREE.Mesh(
      new THREE.TorusGeometry(0.059, 0.018, 8, 16),
      this.pantsMat
    );
    bunchedFoldLower.rotation.x = Math.PI / 2 - 0.05;
    bunchedFoldLower.position.set(0, -0.394, 0.002);
    knee.add(bunchedFoldLower);

    const ankleCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.058, 0.036, 14),
      this.pantsDetailMat
    );
    ankleCuff.position.y = -0.408;
    knee.add(ankleCuff);

    const sock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.042, 0.03, 12),
      this.sockMat
    );
    sock.position.y = -0.426;
    knee.add(sock);

    ankle.position.set(0, -0.44, 0);
    knee.add(ankle);

    // Chunky stylized Pixar/Subway-Surfers athletic sneaker (matching reference!)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.014, -0.048);

    // Contoured sneaker upper (bold red on Mohammed, crisp white/color on others)
    const shoeHeel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.063, 0.096, 16),
      this.shoeMat
    );
    shoeHeel.position.set(0, 0.036, 0.072);
    shoeHeel.castShadow = true;
    shoeGroup.add(shoeHeel);

    // Padded white sneaker ankle collar rim
    const shoeCollarRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.054, 0.011, 8, 16),
      this.shoeSoleMat
    );
    shoeCollarRim.rotation.x = Math.PI / 2;
    shoeCollarRim.position.set(0, 0.082, 0.064);
    shoeGroup.add(shoeCollarRim);

    const shoeMid = new THREE.Mesh(
      new THREE.BoxGeometry(0.118, 0.082, 0.146),
      this.shoeMat
    );
    shoeMid.position.set(0, 0.03, -0.008);
    shoeMid.castShadow = true;
    shoeGroup.add(shoeMid);

    // Rounded chunky sneaker toe box + crisp white front toe bumper cap
    const shoeToe = new THREE.Mesh(
      new THREE.SphereGeometry(0.059, 16, 12),
      this.shoeMat
    );
    shoeToe.position.set(0, 0.023, -0.082);
    shoeToe.scale.set(1.0, 0.74, 1.34);
    shoeToe.castShadow = true;
    shoeGroup.add(shoeToe);

    const shoeToeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.054, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      this.shoeSoleMat
    );
    shoeToeCap.position.set(0, 0.008, -0.106);
    shoeToeCap.rotation.x = -Math.PI * 0.48;
    shoeToeCap.scale.set(1.02, 0.92, 0.62);
    shoeGroup.add(shoeToeCap);

    // Sculpted sneaker tongue & 3 crisp criss-cross white shoelaces across the top instep!
    const shoeTongue = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.058, 0.072),
      this.shoeSoleMat
    );
    shoeTongue.position.set(0, 0.066, 0.004);
    shoeTongue.rotation.x = -0.34;
    shoeGroup.add(shoeTongue);

    const laceGeo = new THREE.CapsuleGeometry(0.0055, 0.066, 4, 6);
    [-0.058, -0.028, 0.002].forEach((lz, idx) => {
      const lace = new THREE.Mesh(laceGeo, this.shoeSoleMat);
      lace.rotation.z = Math.PI / 2;
      lace.position.set(0, 0.068 + idx * 0.007, lz);
      shoeGroup.add(lace);
    });

    // Subtle crisp white athletic side accent stripe on outer/inner flanks
    [-0.061, 0.061].forEach((sx) => {
      const sideTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.006, 0.018, 0.11),
        this.shoeSoleMat
      );
      sideTrim.position.set(sx, 0.032, -0.008);
      sideTrim.rotation.x = 0.14;
      shoeGroup.add(sideTrim);
    });

    // Signature crisp VERTICAL WHITE HEEL-TAB STRIPE down back of heel (clearly readable from behind!)
    const heelVerticalStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.078, 0.018),
      this.shoeSoleMat
    );
    heelVerticalStripe.position.set(0, 0.036, 0.126);
    shoeGroup.add(heelVerticalStripe);

    // Thick sculpted bright white midsole wrapping around heel, sides & toe
    const shoeMidsole = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.065, 0.186, 8, 16),
      this.shoeSoleMat
    );
    shoeMidsole.rotation.x = Math.PI / 2;
    shoeMidsole.position.set(0, -0.012, -0.002);
    shoeMidsole.scale.set(1.06, 1.0, 0.56);
    shoeGroup.add(shoeMidsole);

    // High-contrast dark charcoal rubber outsole clearly visible on every stride kick-up!
    const outsoleBase = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.059, 0.18, 6, 12),
      this.shoeTreadMat
    );
    outsoleBase.rotation.x = Math.PI / 2;
    outsoleBase.position.set(0, -0.034, -0.002);
    outsoleBase.scale.set(1.04, 1.0, 0.24);
    shoeGroup.add(outsoleBase);

    // Sculpted horizontal rubber outsole tread ribs (unmistakable sole detail when kicking up!)
    const treadRibGeo = new THREE.BoxGeometry(0.096, 0.009, 0.018);
    const treadZOffsets = [-0.095, -0.058, -0.02, 0.018, 0.056, 0.092];
    for (const tz of treadZOffsets) {
      const rib = new THREE.Mesh(treadRibGeo, this.shoeTreadMat);
      rib.position.set(0, -0.046, tz);
      shoeGroup.add(rib);
    }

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

    // -------------------------------------------------------------------------
    // AUTHENTIC SUDANESE MALE WARDROBE & UNIFIED ACCESSORIES (Strictly Male!)
    // 4 Clear Outfits:
    //   1. short_sleeve_tee -> جلابية (Sudanese Jalabiya + Shal + Sirwal)
    //   2. runner_vest      -> جلابية وسديري (White Jalabiya + Embroidered Sadiriya Vest)
    //   3. athletic_jacket  -> عالله (Loose Mid-Thigh Sudanese Tunic + Wide Sleeves + Wide Sirwal)
    //   4. modest_hoodie    -> بنطال مع فنيلة سادة (Clean Solid Plain Short-Sleeve Tee + Pants)
    // Unified Single-Choice Accessories:
    //   imma | tagia | headband | sunglasses | medical_glasses | low_cap | round_shades
    //   All tinted live by `c.accessoryColor`!
    // -------------------------------------------------------------------------
    const isJalabiyaOnly = c.outfitStyle === 'short_sleeve_tee';
    const isJalabiyaSadiriya = c.outfitStyle === 'runner_vest';
    const isAlallah = c.outfitStyle === 'athletic_jacket';
    const isPlainTeePants = c.outfitStyle === 'modest_hoodie';

    const useJalabiya = isJalabiyaOnly || isJalabiyaSadiriya;
    const useSadiriya = isJalabiyaSadiriya;

    // Authentic warm Sudanese brown skin tone & crisp black hair per male character
    const sudaneseSkinHex =
      c.characterId === 'omar'
        ? '#462614'
        : c.characterId === 'ali'
        ? '#6b3e24'
        : '#5a331d';
    const sudaneseHairHex = '#120f0e';

    this.skinMat.color.set(sudaneseSkinHex);
    this.skinShadowMat.color.set(sudaneseSkinHex).multiplyScalar(0.74);
    this.hairMat.color.set(sudaneseHairHex);
    this.hairFadeMat.color
      .set(sudaneseHairHex)
      .lerp(new THREE.Color(sudaneseSkinHex), 0.22);

    // Direct WYSIWYG garment coloring honoring every chosen color swatch
    const primaryHex = c.primaryColor || '#f8fafc';
    const pantsHex = c.pantsColor || '#f8fafc';
    const shoeHex = c.shoeColor || '#1b1f26';

    // On Jalabiya + Sadiriya, keep the underlying Jalabiya crisp white while `primaryColor` colors the Sadiriya vest!
    const jalabiyaBaseHex = isJalabiyaSadiriya ? '#fafbfd' : primaryHex;
    this.jalabiyaMat.color.set(jalabiyaBaseHex);
    this.jalabiyaTrimMat.color.set(jalabiyaBaseHex).multiplyScalar(0.9);

    this.primaryClothMat.color.set(primaryHex);
    this.secondaryClothMat.color.set(primaryHex).multiplyScalar(0.84);
    this.accentTrimMat.color.set(c.accentColor || primaryHex);
    this.pantsMat.color.set(pantsHex);
    this.pantsDetailMat.color.set(pantsHex).multiplyScalar(0.84);
    this.shoeMat.color.set(shoeHex);

    // Sadiriya vest color (if player selects crisp white while over white Jalabiya, warm ivory-pearl keeps vest distinct)
    const sadiriyaHex =
      primaryHex.toLowerCase() === '#f8fafc' ? '#e7decb' : primaryHex;
    this.vestShellMat.color.set(sadiriyaHex);

    const primaryLum =
      this.primaryClothMat.color.r * 0.299 +
      this.primaryClothMat.color.g * 0.587 +
      this.primaryClothMat.color.b * 0.114;
    this.vestUnderTeeMat.color.set(primaryLum < 0.18 ? '#d5dce6' : '#1b222c');

    this.shirtStripeGroup.visible = false;
    if (c.shirtStripeColor) {
      this.shirtStripeMat.color.set(c.shirtStripeColor);
    }
    // Plain tee hem & collar match primary tee color seamlessly (100% solid plain shirt!)
    this.cuffTrimMat.color.set(
      useJalabiya || isAlallah ? jalabiyaBaseHex : primaryHex
    );

    // Assign base torso & upper-arm sleeve materials cleanly
    const baseGarmentMat =
      useJalabiya || isAlallah ? this.jalabiyaMat : this.primaryClothMat;
    for (const mesh of this.torsoBaseMeshes) {
      mesh.material = baseGarmentMat;
    }
    for (const mesh of this.upperArmSleeveMeshes) {
      mesh.material = baseGarmentMat;
    }

    // All 4 outfits show bare Sudanese forearms cleanly (wide sleeves on Jalabiya/Sadiriya/Alallah, short sleeves on plain tee)
    for (const mesh of this.bareArmMeshes) {
      mesh.material = this.skinMat;
    }
    for (const cuff of this.shortSleeveCuffMeshes) {
      cuff.visible = false;
    }
    for (const cuff of this.longSleeveCuffMeshes) {
      cuff.visible = false;
    }
    for (const stripe of this.jacketSleeveStripeMeshes) {
      stripe.visible = false;
    }
    for (const cargo of this.cargoPocketMeshes) {
      cargo.visible = false;
    }

    // Wide flared Sudanese sleeves on Jalabiya, Jalabiya+Sadiriya & Alallah (hidden on Plain Tee)
    for (const sMesh of this.jalabiyaSleeveMeshes) {
      sMesh.visible = useJalabiya || isAlallah;
      sMesh.material = this.jalabiyaMat;
    }

    // Wide flowing Sudanese Sirwal legs on «عالله» outfit
    for (const sirwalMesh of this.wideSirwalMeshes) {
      sirwalMesh.visible = isAlallah;
    }

    // Toggle the 4 distinct 3D garment layers cleanly
    this.jalabiyaUpperGroup.visible = useJalabiya;
    this.jalabiyaLowerGroup.visible = useJalabiya;
    this.jalabiyaSkirtGroup.visible = useJalabiya;
    this.sudaneseShalGroup.visible = isJalabiyaOnly;

    this.sadiriyaUpperGroup.visible = useSadiriya;
    this.sadiriyaLowerGroup.visible = useSadiriya;

    this.alallahUpperGroup.visible = isAlallah;
    this.alallahLowerGroup.visible = isAlallah;
    this.alallahSkirtGroup.visible = isAlallah;

    // Hide legacy athletic jacket, racing vest & hoodie layers completely
    this.jacketDetailsGroup.visible = false;
    this.jacketLowerGroup.visible = false;
    this.vestOverlay.visible = false;
    this.vestLowerGroup.visible = false;
    this.hoodieBodyGroup.visible = false;
    this.hoodieLowerGroup.visible = false;
    this.poloCollarGroup.visible = false;
    this.collarRing.visible = isPlainTeePants;

    this.userWantsBackpack = c.backpack !== 'none';
    this.backpackGroup.visible =
      this.userWantsBackpack && !this.jetpackGroup.visible;
    if (c.backpack === 'slim_pack') {
      this.backpackGroup.scale.set(0.86, 0.88, 0.74);
    } else if (c.backpack === 'sport_bag') {
      this.backpackGroup.scale.set(1.06, 1.05, 1.08);
    }

    // -------------------------------------------------------------------------
    // UNIFIED SINGLE-CHOICE ACCESSORIES + FULL «لون الإكسسوار» TINTING
    // Imma & Tagia live directly in Accessories alongside Black Headband,
    // Sunglasses, Opaque Medical Glasses, Low Cap & Round Shades.
    // Ski Goggles & Sport Visor are permanently removed.
    // -------------------------------------------------------------------------
    const rawAcc = c.accessory;
    const effAccessory =
      !rawAcc || rawAcc === 'none' || rawAcc === 'hood_up' || rawAcc === 'sport_cap'
        ? 'imma'
        : rawAcc;

    const showImma = effAccessory === 'imma';
    const showTagia = effAccessory === 'tagia';
    const showHeadband = effAccessory === 'headband';
    const showLowCap = effAccessory === 'low_cap';
    const showSunglasses = effAccessory === 'sunglasses';
    const showMedGlasses = effAccessory === 'medical_glasses';
    const showRoundShades = effAccessory === 'round_shades';

    // Apply player-selected Accessory Color across EVERY accessory!
    const accColorHex =
      c.accessoryColor ||
      (showHeadband || showSunglasses || showMedGlasses || showRoundShades
        ? '#181a1f'
        : '#f8fafc');

    this.immaWhiteMat.color.set(accColorHex);
    this.sudaneseTagiaMat.color.set(accColorHex);
    this.tagiaCrownMat.color.set(accColorHex);
    this.headbandMat.color.set(accColorHex);
    this.lowCapMat.color.set(accColorHex);
    this.lowCapClaspMat.color.set(accColorHex).multiplyScalar(0.65);
    this.glassesFrameMat.color.set(accColorHex);
    this.medFrameMat.color.set(accColorHex);
    this.roundRimMat.color.set(accColorHex);

    for (const m of this.immaMeshes) {
      m.material = this.immaWhiteMat;
    }

    this.immaGroup.visible = showImma;
    this.tagiaGroup.visible = showTagia;
    this.headbandGroup.visible = showHeadband;
    this.lowCapGroup.visible = showLowCap;
    this.sunglassesGroup.visible = showSunglasses;
    this.sunglassesGroup.scale.setScalar(1.0);
    this.sunglassesGroup.position.set(0, 0, 0);
    this.medicalGlassesGroup.visible = showMedGlasses;
    this.medicalGlassesGroup.scale.setScalar(1.0);
    this.medicalGlassesGroup.position.set(0, 0, 0);
    this.roundShadesGroup.visible = showRoundShades;

    // Permanently hide removed accessories & unused hoodie/sport cap headwear
    this.sportVisorGroup.visible = false;
    this.skiGogglesGroup.visible = false;
    this.capGroup.visible = false;
    this.hoodGroup.visible = false;

    // Dynamic hair crown adaptation:
    // Tuck top crown hair neatly inside Imma, Tagia & Low Cap; display full Sudanese hair with Headband & Glasses!
    const isCurly = c.hairStyle === 'curly_short';
    const coversCrown = showImma || showTagia || showLowCap;

    this.curlyHairGroup.visible = isCurly;
    this.curlyHairGroup.scale.setScalar(coversCrown ? 1.04 : 1.0);
    this.curlyHairGroup.position.set(0, coversCrown ? -0.02 : 0, 0);
    for (const topCurl of this.curlyHairTopMeshes) {
      topCurl.visible = !coversCrown;
    }

    this.shortCombedHairGroup.visible = !isCurly;
    this.shortCrownDomeMesh.visible = !coversCrown;
    for (const crownMesh of this.shortHairCrownMeshes) {
      crownMesh.visible = !coversCrown;
    }

    // Hoverboard color styling locked to Sapphire Aero («أزرق الياقوت»)
    this.hoverboardDeckMat.color.setHex(0x1e3a5f);
    this.hoverboardTrimMat.color.setHex(0x38bdf8);
    this.hoverboardTrimMat.emissive.setHex(0x0284c7);
    this.hoverboardGlowMat.color.setHex(0x7dd3fc);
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

  private triggerApexSparkles(isPinkWhiteBurst = false): void {
    this.apexSparkleDuration = isPinkWhiteBurst ? 0.48 : 0.34;
    this.apexSparkleTimer = this.apexSparkleDuration;
    this.apexSparkleGroup.visible = true;
    for (let i = 0; i < this.apexSparkles.length; i++) {
      const sp = this.apexSparkles[i];
      sp.mesh.position.set(0, 0, 0);
      sp.mat.color.setHex(
        isPinkWhiteBurst
          ? i % 2 === 0
            ? 0xf472b6
            : 0xffffff
          : i % 2 === 0
          ? 0xfef08a
          : 0xffffff
      );
      sp.mat.opacity = 1;
    }
  }

  public getActiveJumpVariant(): JumpVariant {
    return this.activeJumpVariant;
  }

  public getActiveRollVariant(): RollVariant {
    return this.activeRollVariant;
  }

  public triggerJumpSquash(
    enableFlip = false,
    isHighJump = false,
    flipDirection: 1 | -1 = 1,
    flipDuration = 0.52,
    variant?: JumpVariant,
    predictedAirtimeS = 0.88,
    isSpringJump = false
  ): void {
    const resolvedVariant: JumpVariant =
      variant ?? (enableFlip ? (flipDirection < 0 ? 'J5' : 'J6') : 'J1');
    this.activeJumpVariant = resolvedVariant;
    this.jumpElapsedS = 0;
    this.predictedJumpAirtimeS = Math.max(0.45, predictedAirtimeS);
    this.isSpringJump = isSpringJump;
    this.apexSparkleFired = false;

    // A2: Always-on 0.15 s warm golden foot takeoff glow
    this.takeoffGlowTimer = MOTION_CONFIG.jump.takeoffGlowS;
    this.takeoffGlowMesh.visible = true;
    this.takeoffGlowMat.opacity = 0.92;
    this.takeoffGlowMesh.scale.setScalar(0.6);

    // Smooth continuous takeoff curve: 0.08 s anticipation crouch -> 0.06 s launch stretch -> neutral
    this.jumpTakeoffElapsed = 0;
    this.landingAbsorbProgress = 1;
    this.landingAbsorbIntensity = 0;

    const variantFlips =
      resolvedVariant === 'J4' ||
      resolvedVariant === 'J5' ||
      resolvedVariant === 'J6' ||
      resolvedVariant === 'J9';
    this.jumpFlipActive = enableFlip || variantFlips;
    this.jumpFlipProgress = 0;
    this.jumpFlipDirection = resolvedVariant === 'J5' ? -1 : flipDirection;
    const nominalFlipDur =
      resolvedVariant === 'J5'
        ? Math.min(
            MOTION_CONFIG.jump.backflipDurationS,
            this.predictedJumpAirtimeS * MOTION_CONFIG.jump.flipFinishFraction
          )
        : Math.max(
            0.34,
            Math.min(
              flipDuration,
              this.predictedJumpAirtimeS * MOTION_CONFIG.jump.flipFinishFraction
            )
          );
    this.jumpFlipDuration = Math.max(0.32, nominalFlipDur);
    this.jumpFlipApexFired = false;
    this.rollProgress = 0;
    this.rollTrailActive = false;

    if (isHighJump) {
      this.triggerAirWave(0xa855f7, 0xfef08a, 0.08, 0.48);
      this.jumpAscentHaloMat.color.setHex(0xc084fc);
      this.jumpWindRibbonMat.color.setHex(0xd8b4fe);
      this.jumpAscentHaloDuration = 0.56;
    } else if (isSpringJump) {
      this.triggerAirWave(0x34d399, 0xfef08a, 0.08, 0.42);
      this.jumpAscentHaloMat.color.setHex(0x34d399);
      this.jumpWindRibbonMat.color.setHex(0x6ee7b7);
      this.jumpAscentHaloDuration = 0.5;
    } else {
      this.triggerAirWave(
        this.jumpFlipActive ? 0x38bdf8 : 0xfde68a,
        this.jumpFlipActive ? 0xfef08a : 0xf8fafc,
        0.06,
        this.jumpFlipActive ? 0.4 : 0.34
      );
      this.jumpAscentHaloMat.color.setHex(
        this.jumpFlipActive ? 0x38bdf8 : 0xfde047
      );
      this.jumpWindRibbonMat.color.setHex(
        this.jumpFlipActive ? 0x7dd3fc : 0xe0f2fe
      );
      this.jumpAscentHaloDuration = this.jumpFlipActive ? 0.52 : 0.44;
    }
    this.jumpAscentHaloTimer = this.jumpAscentHaloDuration;
    this.jumpAscentHalo.visible = true;
    this.jumpAscentHalo.position.set(0, 0.14, 0);
    this.jumpAscentHalo.scale.setScalar(0.55);
    this.jumpAscentHaloMat.opacity = 0.85;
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
    this.activeJumpVariant = 'J1';
    this.jumpElapsedS = 0;
    this.isSpringJump = false;
    this.apexSparkleFired = false;
    this.takeoffGlowTimer = 0;
    this.takeoffGlowMesh.visible = false;
    this.ascentStreakMesh.visible = false;
    this.apexSparkleTimer = 0;
    this.apexSparkleGroup.visible = false;
    this.jumpFlipActive = false;
    this.jumpFlipProgress = 0;
    this.jumpFlipApexFired = false;
    this.jumpTakeoffElapsed = 1;
    this.landingAbsorbProgress = 1;
    this.landingAbsorbIntensity = 0;
    this.landingDip = 0;
    this.activeRollVariant = 'R1';
    this.rollProgress = 0;
    this.isDiveRoll = false;
    this.rollTrailActive = false;
    this.rollDustFired = [false, false, false];
    this.rollSpringPopFired = false;
    this.slideSparkCooldown = 0;
    this.spinTrailArc.visible = false;
    this.rollVortexRing.visible = false;
    this.rollSlashArcA.visible = false;
    this.rollSlashArcB.visible = false;
    this.rollSkidGlowMesh.visible = false;
    this.jumpAscentHaloTimer = 0;
    this.jumpAscentHalo.visible = false;
    this.jumpWindRibbonL.visible = false;
    this.jumpWindRibbonR.visible = false;
    this.landShockwaveTimer = 0;
    this.landShockwaveRing.visible = false;
    this.launchBurstTimer = 0;
    this.powerSurgeTimer = 0;
    this.staggerTime = 0;
    this.hitFlashTimer = 0;
    this.sideBrushImpulse = 0;
    this.bodyPivot.position.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
    this.hips.rotation.set(0, 0, 0);
    this.hoverboardGroup.visible = false;
    this.jetpackGroup.visible = false;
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
    this.landingAbsorbDuration =
      MOTION_CONFIG.jump.landingSquashS + MOTION_CONFIG.jump.recoveryS;
    const isCannonball = this.activeJumpVariant === 'J8';
    this.landingAbsorbIntensity = THREE.MathUtils.clamp(
      (impactSpeed / 17.5) * (isCannonball ? 1.28 : 1.0),
      0.55,
      1.35
    );
    // Always settle upright forward-facing with zero 360° unwind!
    this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, -0.08);
    this.hips.rotation.y = wrapAngleNear(this.hips.rotation.y, 0);
    this.hips.rotation.z = wrapAngleNear(this.hips.rotation.z, 0);
    this.jumpFlipActive = false;
    this.jumpFlipProgress = 0;
    this.jumpFlipApexFired = false;
    this.isSpringJump = false;
    if (isCannonball) {
      // J8 Cannonball Tuck lands with a punchy wider shockwave ring
      this.triggerAirWave(0xfbbf24, 0xfef3c7, 0.05, 0.4);
      this.landShockwaveMat.color.setHex(0xfbbf24);
      this.landShockwaveDuration = 0.42;
    } else {
      this.triggerAirWave(0xe2ddd2, 0xfef3c7, 0.05, 0.3);
      this.landShockwaveMat.color.setHex(0xfef3c7);
      this.landShockwaveDuration = 0.32;
    }
    this.landShockwaveTimer = this.landShockwaveDuration;
    this.landShockwaveRing.visible = true;
    this.landShockwaveRing.position.set(0, 0.04, 0);
    this.landShockwaveRing.scale.setScalar(0.5);
    this.landShockwaveMat.opacity = 0.82;
  }

  public triggerSlideSquash(
    isDiveRoll = false,
    duration: number = MOTION_CONFIG.roll.totalDurationS,
    variant?: RollVariant,
    barrelDirection: -1 | 1 = 1
  ): void {
    const resolvedRoll: RollVariant = variant ?? (isDiveRoll ? 'R3' : 'R1');
    this.activeRollVariant = resolvedRoll;
    this.rollBarrelDir = barrelDirection;
    this.rollDustFired = [false, false, false];
    this.rollSpringPopFired = false;
    this.slideSparkCooldown = 0;

    this.jumpTakeoffElapsed = 1;
    this.landingAbsorbProgress = 1;
    this.landingAbsorbIntensity = 0;
    this.squashX = isDiveRoll ? 1.18 : GAME_TUNING.animation.slideSquashX;
    this.squashY = isDiveRoll ? 0.82 : GAME_TUNING.animation.slideSquashY;
    this.landingDip = isDiveRoll ? 0.22 : 0.1;

    this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, -0.15);
    this.hips.rotation.y = wrapAngleNear(this.hips.rotation.y, 0);
    this.hips.rotation.z = wrapAngleNear(this.hips.rotation.z, 0);
    this.jumpFlipActive = false;
    this.jumpFlipProgress = 0;
    this.jumpFlipApexFired = false;
    this.rollProgress = 0;
    this.rollDuration = Math.max(0.35, duration);
    this.isDiveRoll = isDiveRoll || resolvedRoll === 'R3';
    this.rollTrailActive = resolvedRoll !== 'R4';
    this.triggerAirWave(
      this.isDiveRoll ? 0xf59e0b : resolvedRoll === 'R2' ? 0x38bdf8 : 0xcbd5e1,
      this.isDiveRoll ? 0xfef3c7 : 0xf8fafc,
      0.06,
      this.isDiveRoll ? 0.34 : 0.24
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
    onRollDust?: () => void;
    onSlideSpark?: () => void;
    onRollSpringPop?: () => void;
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
      onRollDust,
      onSlideSpark,
      onRollSpringPop,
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

    // Track jump elapsed time & fire always-on A2 apex sparkle stars near jump apex
    const isAirborneJump =
      (action === 'jumping' || action === 'falling') && !hasHoverboard && !hasFlight;
    if (isAirborneJump) {
      this.jumpElapsedS += dt;
      if (!this.apexSparkleFired && playerVy <= 1.2 && heightAboveFloor > 0.65) {
        this.apexSparkleFired = true;
        this.triggerApexSparkles(this.activeJumpVariant === 'J5');
      }
    } else {
      this.jumpElapsedS = 0;
    }

    // A1: Smooth FPS-independent squash/stretch (0.08s anticipation -12% -> 0.06s takeoff +8% -> 0.10s landing -14%)
    let targetSquashX = 1;
    let targetSquashY = 1;
    const antS = MOTION_CONFIG.jump.anticipationS;
    const takeS = MOTION_CONFIG.jump.takeoffS;
    const totalTakeoffAnim = antS + takeS + 0.1;
    if (this.jumpTakeoffElapsed < totalTakeoffAnim) {
      this.jumpTakeoffElapsed = Math.min(totalTakeoffAnim, this.jumpTakeoffElapsed + dt);
      if (this.jumpTakeoffElapsed < antS) {
        const u = Math.sin((this.jumpTakeoffElapsed / antS) * Math.PI);
        const sqY = 1 + MOTION_CONFIG.jump.anticipationSquashY; // 0.88 (-12%)
        targetSquashY = THREE.MathUtils.lerp(1, sqY, u);
        targetSquashX = 1 / Math.sqrt(Math.max(0.7, targetSquashY));
      } else {
        const v = THREE.MathUtils.clamp(
          (this.jumpTakeoffElapsed - antS) / (totalTakeoffAnim - antS),
          0,
          1
        );
        const stretchEnv = Math.sin(v * Math.PI);
        const stY = 1 + MOTION_CONFIG.jump.takeoffStretchY; // 1.08 (+8%)
        targetSquashY = THREE.MathUtils.lerp(1, stY, stretchEnv);
        targetSquashX = 1 / Math.sqrt(Math.max(0.7, targetSquashY));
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
      const landY = 1 + MOTION_CONFIG.jump.landingSquashY; // 0.86 (-14%)
      targetSquashY = THREE.MathUtils.lerp(targetSquashY, landY, squashAmt * 0.88);
      targetSquashX = 1 / Math.sqrt(Math.max(0.7, targetSquashY));
    } else {
      this.landingDip += (0 - this.landingDip) * (1 - Math.exp(-12.0 * dt));
    }

    const squashDamp = 1 - Math.exp(-20.0 * dt);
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

    // Advance acrobatic flip/spin variants (J4, J5, J6, J9) synced to airtime so landing is ALWAYS upright!
    if (this.jumpFlipActive) {
      if (action !== 'jumping' && action !== 'falling') {
        this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, this.blendedPose.hipRotX);
        this.hips.rotation.y = wrapAngleNear(this.hips.rotation.y, 0);
        this.hips.rotation.z = wrapAngleNear(this.hips.rotation.z, 0);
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
          if (this.activeJumpVariant === 'J5') {
            this.triggerApexSparkles(true);
          }
        }
        if (flipStep.completed) {
          this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, this.blendedPose.hipRotX);
          this.hips.rotation.y = wrapAngleNear(this.hips.rotation.y, 0);
          this.hips.rotation.z = wrapAngleNear(this.hips.rotation.z, 0);
          this.jumpFlipActive = false;
          this.jumpFlipProgress = 0;
          this.jumpFlipApexFired = false;
        }
      }
    }

    // Advance R1..R5 roll progress + trigger layered ground dust puffs, friction sparks, & spring-up pop!
    if (action === 'sliding' && !hasHoverboard) {
      this.rollProgress = Math.min(1, this.rollProgress + dt / this.rollDuration);
      this.rollTrailActive =
        this.rollProgress > 0.04 &&
        this.rollProgress < 0.92;

      if (this.activeRollVariant !== 'R4') {
        const tumbleT = THREE.MathUtils.clamp((this.rollProgress - 0.1) / 0.72, 0, 1);
        const deg = tumbleT * 360;
        const angles = MOTION_CONFIG.roll.r1DustAnglesDeg;
        for (let k = 0; k < 3; k++) {
          if (!this.rollDustFired[k] && deg >= angles[k]) {
            this.rollDustFired[k] = true;
            onRollDust?.();
          }
        }
        this.slideSparkCooldown -= dt;
        if (this.slideSparkCooldown <= 0 && this.rollProgress > 0.18 && this.rollProgress < 0.8) {
          this.slideSparkCooldown = this.isDiveRoll ? 0.12 : 0.17;
          onSlideSpark?.();
        }
      } else {
        this.slideSparkCooldown -= dt;
        if (this.slideSparkCooldown <= 0 && this.rollProgress < 0.82) {
          this.slideSparkCooldown = 0.14;
          onSlideSpark?.();
        }
      }

      if (!this.rollSpringPopFired && this.rollProgress >= 0.84) {
        this.rollSpringPopFired = true;
        onRollSpringPop?.();
      }
    } else {
      if (this.rollProgress > 0.2) {
        this.hips.rotation.x = wrapAngleNear(this.hips.rotation.x, this.blendedPose.hipRotX);
        this.hips.rotation.z = wrapAngleNear(this.hips.rotation.z, 0);
      }
      this.rollProgress = 0;
      this.rollTrailActive = false;
      this.isDiveRoll = false;
    }

    // A2: Always-on golden takeoff foot glow (0.15 s)
    if (this.takeoffGlowTimer > 0) {
      this.takeoffGlowTimer = Math.max(0, this.takeoffGlowTimer - dt);
      const t = 1 - this.takeoffGlowTimer / MOTION_CONFIG.jump.takeoffGlowS;
      this.takeoffGlowMesh.position.y = (-heightAboveFloor + 0.04) / 1.02;
      this.takeoffGlowMesh.scale.setScalar(0.65 + t * 1.15);
      this.takeoffGlowMat.opacity = (1 - t) * 0.85;
      if (this.takeoffGlowTimer <= 0) {
        this.takeoffGlowMesh.visible = false;
      }
    }

    // A2: Always-on faint vertical ascent streak under feet + rich rising halo & twin wind ribbons during jump
    if (isAirborneJump && playerVy > 0.6) {
      const climbAlpha = THREE.MathUtils.clamp(playerVy / 14.0, 0, 1);
      this.ascentStreakMesh.visible = true;
      this.ascentStreakMesh.position.y = -0.32;
      this.ascentStreakMesh.scale.set(
        1.15,
        0.7 + climbAlpha * 1.05,
        1.15
      );
      this.ascentStreakMat.opacity = climbAlpha * 0.42;
      this.ascentStreakMat.color.setHex(
        hasHighJump ? 0xd8b4fe : this.isSpringJump ? 0x6ee7b7 : 0xfef3c7
      );
    } else if (this.ascentStreakMesh.visible) {
      this.ascentStreakMesh.visible = false;
    }

    // Additional Jump VFX 1: Rising kinetic ascent halo ring pulsing smoothly upward
    if (this.jumpAscentHaloTimer > 0) {
      this.jumpAscentHaloTimer = Math.max(0, this.jumpAscentHaloTimer - dt);
      const t = 1 - this.jumpAscentHaloTimer / this.jumpAscentHaloDuration;
      const easeOut = 1 - Math.pow(1 - t, 3);
      this.jumpAscentHalo.position.set(0, 0.14 + easeOut * 1.15, 0);
      this.jumpAscentHalo.rotation.y = elapsed * 6.5;
      this.jumpAscentHalo.scale.setScalar(0.58 + easeOut * 1.35);
      this.jumpAscentHaloMat.opacity = (1 - t) * (1 - t) * 0.78;
      if (this.jumpAscentHaloTimer <= 0) {
        this.jumpAscentHalo.visible = false;
      }
    }

    // Additional Jump VFX 2: Twin flanking upward aerodynamic wind-arc ribbons during jump ascent & apex
    if (isAirborneJump && heightAboveFloor > 0.12) {
      const jumpFrac = THREE.MathUtils.clamp(
        this.jumpElapsedS / Math.max(0.4, this.predictedJumpAirtimeS),
        0,
        1
      );
      const ribEnv = Math.sin(jumpFrac * Math.PI);
      const showRib = ribEnv > 0.06;
      this.jumpWindRibbonL.visible = showRib;
      this.jumpWindRibbonR.visible = showRib;
      if (showRib) {
        const liftY = 0.55 + jumpFrac * 0.58;
        const spin = elapsed * 5.2 + jumpFrac * Math.PI * 1.4;
        this.jumpWindRibbonL.position.set(-0.42, liftY, 0.08);
        this.jumpWindRibbonL.rotation.set(0.35, 0.45, spin);
        this.jumpWindRibbonL.scale.setScalar(0.68 + ribEnv * 0.34);

        this.jumpWindRibbonR.position.set(0.42, liftY, 0.08);
        this.jumpWindRibbonR.rotation.set(0.35, -0.45, -spin + 0.7);
        this.jumpWindRibbonR.scale.setScalar(0.68 + ribEnv * 0.34);

        this.jumpWindRibbonMat.opacity = ribEnv * (hasHighJump ? 0.62 : 0.46);
      }
    } else if (this.jumpWindRibbonL.visible || this.jumpWindRibbonR.visible) {
      this.jumpWindRibbonL.visible = false;
      this.jumpWindRibbonR.visible = false;
    }

    // Additional Jump VFX 3: Expanding landing touchdown shockwave ring
    if (this.landShockwaveTimer > 0) {
      this.landShockwaveTimer = Math.max(0, this.landShockwaveTimer - dt);
      const t = 1 - this.landShockwaveTimer / this.landShockwaveDuration;
      const easeOut = 1 - Math.pow(1 - t, 3);
      this.landShockwaveRing.position.set(0, (-heightAboveFloor + 0.04) / 1.02, 0);
      this.landShockwaveRing.scale.setScalar(0.55 + easeOut * 2.25);
      this.landShockwaveMat.opacity = (1 - t) * (1 - t) * 0.72;
      if (this.landShockwaveTimer <= 0) {
        this.landShockwaveRing.visible = false;
      }
    }

    // A2: Always-on pooled apex sparkle stars (and J5 pink/white star burst)
    if (this.apexSparkleTimer > 0) {
      this.apexSparkleTimer = Math.max(0, this.apexSparkleTimer - dt);
      const p = 1 - this.apexSparkleTimer / this.apexSparkleDuration;
      const fade = (1 - p) * (1 - p);
      for (let i = 0; i < this.apexSparkles.length; i++) {
        const sp = this.apexSparkles[i];
        sp.mesh.position.set(
          sp.vx * p * 0.72,
          sp.vy * p * 0.55 - p * p * 0.25,
          sp.vz * p * 0.72
        );
        sp.mesh.rotation.y = elapsed * 8 + i;
        sp.mesh.rotation.z = elapsed * 6 + i;
        const sc = (0.55 + Math.sin(p * Math.PI) * 0.85);
        sp.mesh.scale.setScalar(sc);
        sp.mat.opacity = fade * 0.92;
      }
      if (this.apexSparkleTimer <= 0) {
        this.apexSparkleGroup.visible = false;
      }
    }

    // Update curved whoosh / motion-blur trail arc during active flips or rolls
    if (this.jumpFlipActive) {
      const f = evaluateSmoothFlipProgress(this.jumpFlipProgress);
      const env = Math.sin(f * Math.PI);
      this.spinTrailArc.visible = env > 0.04;
      this.spinTrailArc.position.set(0, GAME_TUNING.flips.centerOfMassY + 0.08, 0);
      this.spinTrailArc.scale.setScalar(1.02 + env * 0.16);
      if (this.activeJumpVariant === 'J4') {
        this.spinTrailArc.rotation.set(Math.PI / 2, 0, f * Math.PI * 2);
      } else {
        this.spinTrailArc.rotation.set(-this.jumpFlipDirection * f * Math.PI * 2, 0, 0);
      }
      this.spinTrailMat.color.setHex(
        this.activeJumpVariant === 'J5'
          ? 0xf472b6
          : hasHighJump
          ? 0xc084fc
          : 0x38bdf8
      );
      this.spinTrailMat.opacity = env * 0.56;
    } else if (this.rollTrailActive) {
      const rT = THREE.MathUtils.clamp((this.rollProgress - 0.06) / 0.82, 0, 1);
      const env = Math.sin(rT * Math.PI);
      const isSlide = this.activeRollVariant === 'R4';
      const isBarrel = this.activeRollVariant === 'R2';
      const vfxScale = MOTION_CONFIG.roll.vfxIntensityScale;
      const primaryRollHex = this.isDiveRoll
        ? 0xfde047
        : isBarrel
        ? 0x38bdf8
        : isSlide
        ? 0xfbbf24
        : 0xe0f2fe;

      // Primary sagittal / barrel spin arc (subtler opacity; hidden on classic R4 slide)
      this.spinTrailArc.visible = !isSlide && env > 0.05;
      this.spinTrailArc.position.set(0, GAME_TUNING.roll.comHeightY, 0);
      this.spinTrailArc.scale.setScalar(0.86 + env * 0.18);
      if (isBarrel) {
        this.spinTrailArc.rotation.set(0, Math.PI / 2, this.rollBarrelDir * rT * Math.PI * 2.4);
      } else {
        this.spinTrailArc.rotation.set(-rT * Math.PI * 2.35, 0, 0);
      }
      this.spinTrailMat.color.setHex(primaryRollHex);
      this.spinTrailMat.opacity = env * (this.isDiveRoll ? 0.64 : 0.52) * vfxScale;

      // Roll VFX 1: Lighter ground-level wind vortex ring (omitted on classic R4 low slide)
      this.rollVortexRing.visible = !isSlide && env > 0.06;
      this.rollVortexRing.position.set(0, 0.2 + env * 0.06, 0.05);
      this.rollVortexRing.rotation.set(
        isBarrel ? 0.28 : 0.14,
        (isBarrel ? this.rollBarrelDir : 1) * rT * Math.PI * 3.4,
        isBarrel ? this.rollBarrelDir * 0.24 : 0
      );
      this.rollVortexRing.scale.setScalar(0.68 + env * 0.42);
      this.rollVortexMat.color.setHex(this.isDiveRoll ? 0xfef08a : isBarrel ? 0x7dd3fc : 0xf1f5f9);
      this.rollVortexMat.opacity = env * (this.isDiveRoll ? 0.56 : 0.42) * vfxScale;

      // Roll VFX 2: Lighter flanking curved wind-slash ribbons (omitted on classic R4 low slide)
      const showSlash = !isSlide && env > 0.08;
      this.rollSlashArcA.visible = showSlash;
      this.rollSlashArcB.visible = showSlash;
      if (showSlash) {
        const spinPhase = -rT * Math.PI * 2.6;
        this.rollSlashArcA.position.set(-0.34, 0.44, 0.06);
        this.rollSlashArcA.rotation.set(spinPhase, 0.18, 0.16);
        this.rollSlashArcA.scale.setScalar(0.64 + env * 0.22);

        this.rollSlashArcB.position.set(0.34, 0.44, 0.06);
        this.rollSlashArcB.rotation.set(spinPhase + 0.85, -0.18, -0.16);
        this.rollSlashArcB.scale.setScalar(0.64 + env * 0.22);

        this.rollSlashMat.color.setHex(primaryRollHex);
        this.rollSlashMat.opacity = env * (this.isDiveRoll ? 0.54 : 0.4) * vfxScale;
      }

      // Roll VFX 3: Subtle ground-hugging kinetic skid glow under the player
      this.rollSkidGlowMesh.visible = env > 0.05;
      this.rollSkidGlowMesh.position.set(0, (-heightAboveFloor + 0.045) / 1.02, 0.32 + rT * 0.18);
      this.rollSkidGlowMesh.scale.set(
        0.78 + env * 0.34,
        1,
        0.68 + env * (isSlide ? 0.72 : 0.46)
      );
      this.rollSkidGlowMat.color.setHex(isBarrel ? 0x7dd3fc : 0xfde047);
      this.rollSkidGlowMat.opacity =
        env * (isSlide ? 0.38 : this.isDiveRoll ? 0.52 : 0.32) * vfxScale;
    } else {
      if (this.spinTrailArc.visible) this.spinTrailArc.visible = false;
      if (this.rollVortexRing.visible) this.rollVortexRing.visible = false;
      if (this.rollSlashArcA.visible) this.rollSlashArcA.visible = false;
      if (this.rollSlashArcB.visible) this.rollSlashArcB.visible = false;
      if (this.rollSkidGlowMesh.visible) this.rollSkidGlowMesh.visible = false;
    }

    // FIXED: Grounded contact shadow stays strictly pinned on floorY + 0.025 (NEVER floats up during jumps!)
    const shadowXform = computeGroundShadowTransform(heightAboveFloor, 1.02);
    this.contactShadow.position.y = shadowXform.localY;
    this.contactShadow.scale.setScalar(shadowXform.scale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity =
      shadowXform.opacity;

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

    // Subtle high-speed motion trail behind player above 25 m/s (plus kinetic boost during every roll!)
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
    const rollStreakBoost =
      action === 'sliding' && !hasHoverboard ? 0.56 : 0;
    const jumpStreakBoost =
      isAirborneJump ? (hasHighJump ? 0.62 : 0.44) : 0;
    const streakIntensity = isActiveMotion
      ? THREE.MathUtils.clamp(
          speedAbove25 +
            rollStreakBoost +
            jumpStreakBoost +
            surgeNorm * 0.42 +
            (hasFlight ? 0.38 : 0) +
            (hasHoverboard ? 0.28 : 0) +
            (hasAnyPower ? 0.14 : 0),
          0,
          0.92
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
      this.focusRing.position.y = (-heightAboveFloor + 0.04) / 1.02;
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
      this.dominantAuraRing.position.y = (-heightAboveFloor + 0.05) / 1.02;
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
      hasHoverboard &&
      !hasFlight &&
      action !== 'idle' &&
      action !== 'gameover' &&
      action !== 'collision';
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
      // All 5 Stunt Roll Variants (R1..R5) around hips COM with zero ground clipping!
      const r = THREE.MathUtils.clamp(this.rollProgress, 0, 1);
      const entryFrac = MOTION_CONFIG.roll.entryS / MOTION_CONFIG.roll.totalDurationS; // ~0.123
      const exitStart = 1 - MOTION_CONFIG.roll.springUpS / MOTION_CONFIG.roll.totalDurationS; // ~0.815
      const diveT = THREE.MathUtils.clamp(r / entryFrac, 0, 1);
      const diveEase = diveT * diveT * (3 - 2 * diveT);
      const spinRaw = THREE.MathUtils.clamp(
        (r - entryFrac) / Math.max(0.2, exitStart - entryFrac),
        0,
        1
      );
      const spinEase =
        spinRaw < 0.5
          ? 2 * spinRaw * spinRaw
          : 1 - Math.pow(-2 * spinRaw + 2, 2) / 2;
      const exitT = THREE.MathUtils.clamp((r - exitStart) / (1 - exitStart), 0, 1);
      const exitEase = 1 - Math.pow(1 - exitT, 2);
      const tuckAmount =
        r < entryFrac ? diveEase : r <= exitStart ? 1 : Math.max(0, 1 - exitEase);
      const ps = this.poseSlide;

      if (this.activeRollVariant === 'R4') {
        // R4: Low Slide — athletic feet-first baseball/parkour lean-back slide for long overhead barriers
        const lowY = 0.36;
        ps.hipX = 0;
        ps.hipY =
          r < entryFrac
            ? THREE.MathUtils.lerp(0.86, lowY, diveEase)
            : r <= exitStart
            ? lowY
            : THREE.MathUtils.lerp(lowY, 0.94, exitEase);
        ps.hipRotX = 0.96 * tuckAmount; // lean back smoothly
        ps.hipRotY = 0.22 * tuckAmount;
        ps.hipRotZ = -0.14 * tuckAmount;
        ps.torsoRotX = 0.14 * tuckAmount;
        ps.torsoRotY = -0.12 * tuckAmount;
        ps.torsoRotZ = 0;
        ps.chestRotX = -0.22 * tuckAmount; // chin/chest raised looking straight down road
        ps.chestRotY = -0.1 * tuckAmount;
        ps.chestRotZ = 0;
        ps.headRotX = -0.78 * tuckAmount;
        ps.headRotY = 0;

        // Lead left leg extended forward, trailing right knee tucked beneath
        ps.lHipX = THREE.MathUtils.lerp(0.25, 0.65, tuckAmount);
        ps.lHipY = 0;
        ps.lHipZ = -0.06 * tuckAmount;
        ps.lKneeX = THREE.MathUtils.lerp(-0.22, -0.14, tuckAmount);
        ps.lAnkleX = 0.28 * tuckAmount;

        ps.rHipX = THREE.MathUtils.lerp(-0.1, 1.05, tuckAmount);
        ps.rHipY = 0;
        ps.rHipZ = 0.34 * tuckAmount;
        ps.rKneeX = THREE.MathUtils.lerp(-0.26, -1.78, tuckAmount);
        ps.rAnkleX = -0.22 * tuckAmount;

        // Balancing arms swept low to the sides
        ps.lShPosY = 0.232;
        ps.lShPosZ = 0;
        ps.lShX = -0.35 * tuckAmount;
        ps.lShY = -0.2 * tuckAmount;
        ps.lShZ = -0.82 * tuckAmount;
        ps.lElbX = 0.65 * tuckAmount;
        ps.lElbZ = 0;

        ps.rShPosY = 0.232;
        ps.rShPosZ = 0;
        ps.rShX = -0.58 * tuckAmount;
        ps.rShY = 0.22 * tuckAmount;
        ps.rShZ = 0.72 * tuckAmount;
        ps.rElbX = 0.48 * tuckAmount;
        ps.rElbZ = 0;
      } else if (this.activeRollVariant === 'R2') {
        // R2: Side Barrel Roll — 360° roll about forward (-Z) axis in lane-change direction!
        const comY = 0.56;
        const barrelAngle = this.rollBarrelDir * spinEase * Math.PI * 2;
        const pivotLift = computeRotationPivotLift(0, barrelAngle, 0.16);
        ps.hipX = 0;
        ps.hipY =
          r < entryFrac
            ? THREE.MathUtils.lerp(0.88, comY, diveEase)
            : r <= exitStart
            ? comY + pivotLift
            : THREE.MathUtils.lerp(comY, 0.94, exitEase);
        ps.hipRotX = -0.32 * tuckAmount;
        ps.hipRotY = 0;
        ps.hipRotZ = barrelAngle;
        ps.torsoRotX = -0.28 * tuckAmount;
        ps.torsoRotY = 0;
        ps.torsoRotZ = 0;
        ps.chestRotX = -0.28 * tuckAmount;
        ps.chestRotY = 0;
        ps.chestRotZ = 0;
        ps.headRotX = 0.24 * tuckAmount;
        ps.headRotY = 0;

        ps.lHipX = THREE.MathUtils.lerp(0.35, 1.32, tuckAmount);
        ps.lHipY = 0;
        ps.lHipZ = -0.05 * tuckAmount;
        ps.lKneeX = THREE.MathUtils.lerp(-0.35, -1.86, tuckAmount);
        ps.lAnkleX = -0.18 * tuckAmount;

        ps.rHipX = THREE.MathUtils.lerp(-0.1, 1.28, tuckAmount);
        ps.rHipY = 0;
        ps.rHipZ = 0.05 * tuckAmount;
        ps.rKneeX = THREE.MathUtils.lerp(-0.3, -1.82, tuckAmount);
        ps.rAnkleX = -0.16 * tuckAmount;

        ps.lShPosY = 0.232;
        ps.lShPosZ = -0.02 * tuckAmount;
        ps.lShX = THREE.MathUtils.lerp(0.4, 1.1, tuckAmount);
        ps.lShY = -0.35 * tuckAmount;
        ps.lShZ = -0.12 * tuckAmount;
        ps.lElbX = THREE.MathUtils.lerp(0.95, 1.82, tuckAmount);
        ps.lElbZ = 0.32 * tuckAmount;

        ps.rShPosY = 0.232;
        ps.rShPosZ = -0.02 * tuckAmount;
        ps.rShX = THREE.MathUtils.lerp(-0.2, 1.1, tuckAmount);
        ps.rShY = 0.35 * tuckAmount;
        ps.rShZ = 0.12 * tuckAmount;
        ps.rElbX = THREE.MathUtils.lerp(0.95, 1.82, tuckAmount);
        ps.rElbZ = -0.32 * tuckAmount;
      } else {
        // R1 (Forward Somersault with +10% H spring-up hop), R3 (Dive Shoulder Roll), R5 (Quick Roll)
        const isDive = this.activeRollVariant === 'R3';
        const springHopM =
          this.activeRollVariant === 'R1'
            ? MOTION_CONFIG.roll.r1SpringUpHopRatioH * MOTION_CONFIG.general.characterHeightM
            : this.activeRollVariant === 'R5'
            ? 0.09
            : 0.06;
        const rollHop = r > exitStart ? Math.sin(exitT * Math.PI) * springHopM : 0;
        const comY = isDive ? 0.48 : 0.52;
        const spinAngle = -spinEase * Math.PI * 2;
        const pivotLift = computeRotationPivotLift(spinAngle, 0, 0.14);

        ps.hipX = 0;
        ps.hipY =
          r < entryFrac
            ? THREE.MathUtils.lerp(0.86, comY, diveEase)
            : r <= exitStart
            ? comY + pivotLift
            : THREE.MathUtils.lerp(comY, 0.94, exitEase) + rollHop;

        ps.hipRotX = -0.34 * tuckAmount + spinAngle;
        ps.hipRotY = isDive
          ? -GAME_TUNING.roll.diagonalShoulderYawRad * Math.sin(spinEase * Math.PI)
          : 0;
        ps.hipRotZ = isDive
          ? GAME_TUNING.roll.diagonalShoulderTiltRad * Math.sin(spinEase * Math.PI)
          : 0.06 * Math.sin(spinEase * Math.PI);

        ps.torsoRotX = -0.52 * tuckAmount;
        ps.torsoRotY = 0;
        ps.torsoRotZ = 0;
        ps.chestRotX = -0.58 * tuckAmount;
        ps.chestRotY = 0;
        ps.chestRotZ = 0;
        ps.headRotX = -0.44 * tuckAmount + 0.14 * (1 - tuckAmount);
        ps.headRotY = 0;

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
    }

    if (wJump > 0.001) {
      // All 9 Stunt Jump Variants (J1..J9) around hips COM — lively, varied, always upright before landing!
      const refVy = hasHighJump ? 15.5 : 11.5;
      const phases = evaluateJumpPosePhases(playerVy, refVy);
      const airBlend = THREE.MathUtils.clamp(playerVy / refVy, -1, 1);
      const normAirT = THREE.MathUtils.clamp(
        this.jumpElapsedS / Math.max(0.45, this.predictedJumpAirtimeS),
        0,
        1
      );
      // Smooth pose envelope peaking around apex and smoothly settling upright before 86% airtime
      const stuntEnv =
        normAirT < 0.88 ? Math.sin(THREE.MathUtils.clamp(normAirT / 0.88, 0, 1) * Math.PI) : 0;
      const smoothFlipT = this.jumpFlipActive
        ? evaluateSmoothFlipProgress(this.jumpFlipProgress)
        : 0;
      const flipTuck = this.jumpFlipActive
        ? Math.pow(Math.sin(smoothFlipT * Math.PI), 0.85)
        : 0;
      const v = this.activeJumpVariant;
      const pj = this.poseJump;

      // Default J1 Standard Spread baseline (~60° wide T-pose arms, 8° forward lean)
      const spreadArmRad = THREE.MathUtils.degToRad(MOTION_CONFIG.jump.spreadArmAngleDeg); // 1.047 rad
      const spreadLeanRad = THREE.MathUtils.degToRad(MOTION_CONFIG.jump.spreadLeanDeg); // 0.14 rad
      pj.hipX = 0;
      pj.hipY = 0.98 + phases.ascent * 0.05 + phases.apex * 0.05;
      pj.hipRotX = -spreadLeanRad * (0.7 + phases.apex * 0.3);
      pj.hipRotY = 0.04 * airBlend;
      pj.hipRotZ = 0;
      pj.torsoRotX = -0.07;
      pj.torsoRotY = 0;
      pj.torsoRotZ = 0;
      pj.chestRotX = -0.08;
      pj.chestRotY = 0;
      pj.chestRotZ = 0;
      pj.headRotX = 0.2;
      pj.headRotY = THREE.MathUtils.clamp(-lateralVelocity * 0.018, -0.14, 0.14);

      pj.lHipX = 0.78 * phases.ascent + 0.86 * phases.apex + 0.28 * phases.descent;
      pj.lHipY = 0;
      pj.lHipZ = -0.08;
      pj.lKneeX = -0.78 * phases.ascent - 1.15 * phases.apex - 0.3 * phases.descent;
      pj.lAnkleX = 0.12;

      pj.rHipX = -0.22 * phases.ascent + 0.72 * phases.apex + 0.22 * phases.descent;
      pj.rHipY = 0;
      pj.rHipZ = 0.08;
      pj.rKneeX = -0.28 * phases.ascent - 1.05 * phases.apex - 0.28 * phases.descent;
      pj.rAnkleX = -0.22 * phases.ascent + 0.08 * phases.descent;

      // J1 wide T-pose arms (~60° abduction)
      pj.lShPosY = 0.244;
      pj.lShPosZ = -0.015;
      pj.lShX = 0.34 * phases.ascent + 0.16 * phases.apex - 0.18 * phases.descent;
      pj.lShY = -0.1;
      pj.lShZ = -THREE.MathUtils.lerp(0.42, spreadArmRad, Math.max(phases.ascent, phases.apex));
      pj.lElbX = 0.42;
      pj.lElbZ = 0;

      pj.rShPosY = 0.244;
      pj.rShPosZ = -0.015;
      pj.rShX = 0.3 * phases.ascent + 0.14 * phases.apex - 0.2 * phases.descent;
      pj.rShY = 0.1;
      pj.rShZ = THREE.MathUtils.lerp(0.42, spreadArmRad, Math.max(phases.ascent, phases.apex));
      pj.rElbX = 0.42;
      pj.rElbZ = 0;

      if (v === 'J2') {
        // J2: Scissor Hurdle — lead leg extended straight forward, trail leg bent back, opposite arm forward!
        pj.hipRotX = -0.24 * stuntEnv - 0.08;
        pj.hipRotY = 0.18 * stuntEnv;
        pj.lHipX = THREE.MathUtils.lerp(0.28, 1.34, stuntEnv);
        pj.lKneeX = THREE.MathUtils.lerp(-0.3, -0.14, stuntEnv);
        pj.lAnkleX = 0.28 * stuntEnv;
        pj.rHipX = THREE.MathUtils.lerp(0.22, -0.78, stuntEnv);
        pj.rKneeX = THREE.MathUtils.lerp(-0.3, -1.48, stuntEnv);
        pj.rAnkleX = -0.3 * stuntEnv;
        pj.lShX = THREE.MathUtils.lerp(0.1, -0.82, stuntEnv);
        pj.lShZ = -0.45;
        pj.lElbX = 0.65;
        pj.rShX = THREE.MathUtils.lerp(0.1, 1.38, stuntEnv);
        pj.rShZ = 0.34;
        pj.rElbX = 0.52;
      } else if (v === 'J3') {
        // J3: Star Jump — wide joyful X-pose arms & legs held ~0.15 s at apex!
        const starHold = THREE.MathUtils.clamp(stuntEnv * 1.35, 0, 1);
        pj.hipRotX = 0.06 * starHold;
        pj.torsoRotX = 0.08 * starHold;
        pj.chestRotX = 0.08 * starHold;
        pj.lHipX = 0.14 * starHold;
        pj.lHipZ = -0.58 * starHold;
        pj.lKneeX = -0.14;
        pj.rHipX = 0.14 * starHold;
        pj.rHipZ = 0.58 * starHold;
        pj.rKneeX = -0.14;
        pj.lShX = 0.2 * starHold;
        pj.lShZ = -THREE.MathUtils.lerp(0.45, 2.28, starHold);
        pj.lElbX = 0.12;
        pj.rShX = 0.2 * starHold;
        pj.rShZ = THREE.MathUtils.lerp(0.45, 2.28, starHold);
        pj.rElbX = 0.12;
      } else if (v === 'J4') {
        // J4: 360° Horizontal Spin & Salute (التفات ٣٦٠° وتحية) — spins 360° around body axis,
        // lingers briefly facing the camera at 180°, and gives a crisp right-hand salute & wave!
        const saluteEnv = evaluateSaluteArmEnvelope(this.jumpFlipProgress);
        const waveOsc =
          Math.sin(
            this.jumpFlipProgress *
              Math.PI *
              2 *
              MOTION_CONFIG.jump.saluteWaveCycles
          ) * saluteEnv;
        pj.hipRotX = -0.04 * saluteEnv;
        pj.torsoRotX = 0.06 * saluteEnv;
        pj.chestRotX = 0.08 * saluteEnv;
        pj.chestRotZ = -0.08 * saluteEnv;
        pj.headRotX = -0.07 * saluteEnv;
        pj.headRotY = -0.08 * saluteEnv;
        // Expressive airborne athletic leg tuck
        pj.lHipX = 0.44 * saluteEnv;
        pj.lKneeX = -0.82 * saluteEnv - 0.18;
        pj.rHipX = 0.2 * saluteEnv;
        pj.rKneeX = -0.46 * saluteEnv - 0.16;
        // Left arm relaxed out/low for balanced mid-air silhouette
        pj.lShX = 0.14 * saluteEnv;
        pj.lShY = -0.1 * saluteEnv;
        pj.lShZ = -THREE.MathUtils.lerp(0.42, 0.78, saluteEnv);
        pj.lElbX = THREE.MathUtils.lerp(0.42, 0.72, saluteEnv);
        pj.lElbZ = 0;
        // Right arm crisp brow-salute -> friendly greeting wave clearly visible facing the camera!
        pj.rShX = THREE.MathUtils.lerp(0.18, -0.18, saluteEnv);
        pj.rShY = THREE.MathUtils.lerp(0.1, 0.38, saluteEnv);
        pj.rShZ = THREE.MathUtils.lerp(0.42, 1.98, saluteEnv);
        pj.rElbX = THREE.MathUtils.lerp(0.42, 0.3, saluteEnv);
        pj.rElbZ = THREE.MathUtils.lerp(0, 1.72 - waveOsc * 0.28, saluteEnv);
      } else if (v === 'J5' || v === 'J6' || v === 'J9') {
        // J5 Back Flip (ends in confident T-pose), J6 Front Flip (tight tuck), J9 Corkscrew (360° yaw + 180° pitch)
        const postFlipOpen =
          v === 'J5' && !this.jumpFlipActive && normAirT > 0.45 ? 1 : 0;
        pj.torsoRotX = -0.38 * flipTuck;
        pj.chestRotX = -0.4 * flipTuck;
        pj.headRotX = (v === 'J5' ? 0.36 : -0.42) * flipTuck + 0.18 * (1 - flipTuck);
        pj.lHipX = THREE.MathUtils.lerp(0.32, 1.54, flipTuck);
        pj.lKneeX = THREE.MathUtils.lerp(-0.34, -2.02, flipTuck);
        pj.rHipX = THREE.MathUtils.lerp(0.28, 1.48, flipTuck);
        pj.rKneeX = THREE.MathUtils.lerp(-0.32, -1.96, flipTuck);
        pj.lShX = THREE.MathUtils.lerp(0.15, 1.18, flipTuck);
        pj.lShZ = postFlipOpen > 0 ? -1.35 : THREE.MathUtils.lerp(-0.85, -0.2, flipTuck);
        pj.lElbX = THREE.MathUtils.lerp(0.35, 1.72, flipTuck);
        pj.rShX = THREE.MathUtils.lerp(0.15, 1.18, flipTuck);
        pj.rShZ = postFlipOpen > 0 ? 1.35 : THREE.MathUtils.lerp(0.85, 0.2, flipTuck);
        pj.rElbX = THREE.MathUtils.lerp(0.35, 1.72, flipTuck);
      } else if (v === 'J7') {
        // J7: Superman Dive — heroic horizontal airborne flight diving forward (auto-lands into R3!)
        const diveEnv = THREE.MathUtils.clamp(stuntEnv * 1.28, 0, 1);
        pj.hipRotX = -1.26 * diveEnv;
        pj.torsoRotX = 0.12 * diveEnv;
        pj.chestRotX = 0.16 * diveEnv;
        pj.headRotX = 0.96 * diveEnv;
        pj.lHipX = -0.18 * diveEnv;
        pj.lKneeX = -0.12 * diveEnv;
        pj.lAnkleX = -0.42 * diveEnv;
        pj.rHipX = -0.06 * diveEnv;
        pj.rKneeX = -0.16 * diveEnv;
        pj.rAnkleX = -0.42 * diveEnv;
        // Both arms stretched straight forward over head like Superman!
        pj.lShX = THREE.MathUtils.lerp(0.3, 2.86, diveEnv);
        pj.lShZ = -0.14;
        pj.lElbX = 0.08;
        pj.rShX = THREE.MathUtils.lerp(0.3, 2.86, diveEnv);
        pj.rShZ = 0.14;
        pj.rElbX = 0.08;
      } else if (v === 'J8') {
        // J8: Cannonball Tuck — compact tight cannonball hug for ~0.30 s at apex, snapping open before landing!
        const tuckHold = THREE.MathUtils.clamp(
          Math.sin(THREE.MathUtils.clamp((normAirT - 0.12) / 0.68, 0, 1) * Math.PI) * 1.35,
          0,
          1
        );
        pj.hipY = 0.98 + tuckHold * 0.12;
        pj.hipRotX = -0.48 * tuckHold;
        pj.torsoRotX = -0.45 * tuckHold;
        pj.chestRotX = -0.45 * tuckHold;
        pj.headRotX = -0.36 * tuckHold + 0.2 * (1 - tuckHold);
        pj.lHipX = THREE.MathUtils.lerp(0.3, 1.76, tuckHold);
        pj.lKneeX = THREE.MathUtils.lerp(-0.32, -2.26, tuckHold);
        pj.rHipX = THREE.MathUtils.lerp(0.28, 1.72, tuckHold);
        pj.rKneeX = THREE.MathUtils.lerp(-0.3, -2.22, tuckHold);
        pj.lShX = THREE.MathUtils.lerp(0.2, 1.38, tuckHold);
        pj.lShZ = THREE.MathUtils.lerp(-0.65, -0.16, tuckHold);
        pj.lElbX = THREE.MathUtils.lerp(0.45, 1.88, tuckHold);
        pj.lElbZ = 0.28 * tuckHold;
        pj.rShX = THREE.MathUtils.lerp(0.2, 1.38, tuckHold);
        pj.rShZ = THREE.MathUtils.lerp(0.65, 0.16, tuckHold);
        pj.rElbX = THREE.MathUtils.lerp(0.45, 1.88, tuckHold);
        pj.rElbZ = -0.28 * tuckHold;
      }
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
      // Smooth C2 rotations around hips center of mass (J4 Yaw 360°, J5 Backflip -360°, J6 Frontflip +360°, J9 Corkscrew)
      const smoothFlip = evaluateSmoothFlipProgress(this.jumpFlipProgress);
      let pitchTarget = p.hipRotX;
      let yawTarget = p.hipRotY;
      let rollTarget = p.hipRotZ;

      if (this.activeJumpVariant === 'J4') {
        const saluteSpin = evaluateSaluteSpinProgress(
          this.jumpFlipProgress,
          MOTION_CONFIG.jump.saluteSpinLingerStrength
        );
        yawTarget = p.hipRotY + saluteSpin * Math.PI * 2;
      } else if (this.activeJumpVariant === 'J9') {
        // J9 Corkscrew: 360° yaw + full pitch-roll arc returning cleanly upright
        yawTarget = p.hipRotY + smoothFlip * Math.PI * 2;
        pitchTarget = p.hipRotX - Math.sin(smoothFlip * Math.PI) * Math.PI;
        rollTarget = Math.sin(smoothFlip * Math.PI) * 0.42;
      } else {
        // J5 Back Flip (direction = -1 -> +2π pitch backward) or J6 Front Flip (direction = +1 -> -2π forward)
        pitchTarget = p.hipRotX - this.jumpFlipDirection * smoothFlip * Math.PI * 2;
      }

      const pivotLift = computeRotationPivotLift(pitchTarget, rollTarget, 0.22);
      const comY = Math.max(GAME_TUNING.flips.centerOfMassY, p.hipY) + pivotLift;
      this.hips.position.y += (comY - this.hips.position.y) * jointLerp;
      this.hips.rotation.x = pitchTarget;
      this.hips.rotation.y = yawTarget;
      this.hips.rotation.z = rollTarget;
    } else if (wSlide > 0.45 && !hasHoverboard) {
      // Direct COM rotation during R1..R5 rolls without Euler lerp lag
      this.hips.position.y += (p.hipY - this.hips.position.y) * jointLerp;
      this.hips.rotation.x = p.hipRotX;
      this.hips.rotation.y += shortestAngleDelta(this.hips.rotation.y, p.hipRotY) * jointLerp;
      this.hips.rotation.z =
        this.activeRollVariant === 'R2'
          ? p.hipRotZ
          : this.hips.rotation.z +
            shortestAngleDelta(this.hips.rotation.z, p.hipRotZ) * jointLerp;
    } else {
      this.hips.position.y += (p.hipY - this.hips.position.y) * jointLerp;
      // Shortest angular path guarantees zero backward 360° unwind after flips/spins/rolls!
      this.hips.rotation.x +=
        shortestAngleDelta(this.hips.rotation.x, p.hipRotX) * jointLerp;
      this.hips.rotation.y +=
        shortestAngleDelta(this.hips.rotation.y, p.hipRotY) * jointLerp;
      this.hips.rotation.z +=
        shortestAngleDelta(this.hips.rotation.z, p.hipRotZ) * jointLerp;
    }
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

    // Secondary dynamic billowing cloth animation on the Sudanese Jalabiya skirt
    // Reacts smoothly to running stride, wind speed, jump/flight lift, roll/slide tuck & hoverboard stance!
    if (this.jalabiyaSkirtGroup.visible) {
      const strideWave = Math.sin(this.runPhase);
      const doubleWave = Math.cos(this.runPhase * 2);
      const flutter = Math.sin(elapsed * (12 + speedNorm * 6)) * (isActiveMotion ? 0.065 : 0.014);
      const compactTuck = Math.min(1, wSlide * 0.95 + wHoverboardSlide * 0.78 + (this.jumpFlipActive ? 0.82 : 0));
      const airLift = Math.min(1, wJump + wDoubleJump + wFlight * 1.15);

      // Back panel billows heroically behind the runner when sprinting/flying (matching reference silhouette!)
      const targetBackX =
        isActiveMotion
          ? (0.28 + speedNorm * 0.24 + airLift * 0.22 + doubleWave * 0.075 * wRun + flutter) *
              (1 - compactTuck * 0.65)
          : 0.06 + Math.sin(elapsed * 2.2) * 0.025;
      const targetBackZ =
        THREE.MathUtils.clamp(-lateralVelocity * 0.016, -0.18, 0.18) +
        strideWave * 0.08 * wRun * (1 - compactTuck);

      // Front panel swings gently ahead of striding knees to prevent leg clipping
      const maxFrontHip = Math.max(0, p.lHipX, p.rHipX);
      const targetFrontX =
        -Math.max(0.08, maxFrontHip * 0.42 + wHoverboard * 0.16) * (1 - compactTuck * 0.55) -
        flutter * 0.4;

      // Side panels flare softly outward along the traditional Sudanese side slits
      const sideFlare =
        (isActiveMotion ? 0.14 + speedNorm * 0.11 + airLift * 0.14 : 0.04) *
        (1 - compactTuck * 0.68);
      const sideSway = strideWave * 0.06 * wRun;

      this.jalabiyaBackFlap.rotation.x +=
        (targetBackX - this.jalabiyaBackFlap.rotation.x) * jointLerp;
      this.jalabiyaBackFlap.rotation.z +=
        (targetBackZ - this.jalabiyaBackFlap.rotation.z) * jointLerp;
      this.jalabiyaFrontFlap.rotation.x +=
        (targetFrontX - this.jalabiyaFrontFlap.rotation.x) * jointLerp;
      this.jalabiyaLeftFlap.rotation.z +=
        (-sideFlare + sideSway - this.jalabiyaLeftFlap.rotation.z) * jointLerp;
      this.jalabiyaRightFlap.rotation.z +=
        (sideFlare + sideSway - this.jalabiyaRightFlap.rotation.z) * jointLerp;

      // Slightly shorten skirt Y scale during tight ground rolls/crouch so fabric never scrapes floor
      const targetSkirtY = 1 - compactTuck * 0.28;
      this.jalabiyaSkirtGroup.scale.y +=
        (targetSkirtY - this.jalabiyaSkirtGroup.scale.y) * jointLerp;

      // Billowing Sudanese Shoulder Shal rear tail synced cleanly with sprint wind & turns
      if (this.sudaneseShalGroup.visible) {
        const shalLift =
          (isActiveMotion
            ? 0.22 + speedNorm * 0.28 + airLift * 0.24 + flutter * 1.15
            : 0.05 + Math.sin(elapsed * 2.4) * 0.025) *
          (1 - compactTuck * 0.62);
        const shalSway =
          THREE.MathUtils.clamp(-lateralVelocity * 0.018, -0.22, 0.22) +
          strideWave * 0.07 * wRun;
        this.sudaneseShalBackTail.rotation.x +=
          (shalLift - this.sudaneseShalBackTail.rotation.x) * jointLerp;
        this.sudaneseShalBackTail.rotation.z +=
          (shalSway - this.sudaneseShalBackTail.rotation.z) * jointLerp;
      }
    }

    // Secondary breezy cloth sway on the Sudanese «عالله» mid-thigh tunic hem
    if (this.alallahSkirtGroup.visible) {
      const strideWave = Math.sin(this.runPhase);
      const flutter =
        Math.sin(elapsed * (11 + speedNorm * 5)) * (isActiveMotion ? 0.05 : 0.012);
      const compactTuck = Math.min(
        1,
        wSlide * 0.9 + wHoverboardSlide * 0.72 + (this.jumpFlipActive ? 0.78 : 0)
      );
      const airLift = Math.min(1, wJump + wDoubleJump + wFlight * 1.1);
      const targetBackX = isActiveMotion
        ? (0.2 + speedNorm * 0.2 + airLift * 0.18 + flutter) * (1 - compactTuck * 0.62)
        : 0.04 + Math.sin(elapsed * 2.1) * 0.02;
      const targetBackZ =
        THREE.MathUtils.clamp(-lateralVelocity * 0.015, -0.15, 0.15) +
        strideWave * 0.06 * wRun * (1 - compactTuck);
      const maxFrontHip = Math.max(0, p.lHipX, p.rHipX);
      const targetFrontX =
        -Math.max(0.06, maxFrontHip * 0.36 + wHoverboard * 0.12) *
          (1 - compactTuck * 0.52) -
        flutter * 0.35;

      this.alallahBackFlap.rotation.x +=
        (targetBackX - this.alallahBackFlap.rotation.x) * jointLerp;
      this.alallahBackFlap.rotation.z +=
        (targetBackZ - this.alallahBackFlap.rotation.z) * jointLerp;
      this.alallahFrontFlap.rotation.x +=
        (targetFrontX - this.alallahFrontFlap.rotation.x) * jointLerp;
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
 * Restored High-Quality Creeping Ground Shadow Chaser «ظل الغفلة» (Heedlessness):
 * - Glides smoothly ON THE GROUND directly behind the runner in the player's own lane (targetX = playerX).
 * - Built with a crisp 512x512 multi-layer organic creeping shadow pool + counter-rotating smoky tendril swirl
 *   + 4 ground-hugging reaching ribbons + subtle low dark-mist wisps (polygonOffset, zero Z-fighting).
 * - Conforms cleanly to ramps & vehicle rooftops via surfaceY and surfacePitch.
 */
export class ChaserCharacter {
  public readonly root = new THREE.Group();
  private readonly shadowPoolMesh: THREE.Mesh;
  private readonly swirlPoolMesh: THREE.Mesh;
  private readonly corePoolMesh: THREE.Mesh;
  private readonly ribbons: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    baseX: number;
    phase: number;
    lengthScale: number;
  }[] = [];
  private readonly wisps: {
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
  }[] = [];

  private readonly shadowPoolTex: THREE.CanvasTexture;
  private readonly swirlTex: THREE.CanvasTexture;
  private readonly wispTex: THREE.CanvasTexture;
  private readonly labelTex: THREE.CanvasTexture;
  private readonly shadowPoolMat: THREE.MeshBasicMaterial;
  private readonly swirlPoolMat: THREE.MeshBasicMaterial;
  private readonly corePoolMat: THREE.MeshBasicMaterial;
  private readonly labelMat: THREE.SpriteMaterial;
  private readonly labelSprite: THREE.Sprite;
  private readonly geometries: THREE.BufferGeometry[] = [];

  private visibilityAlpha = 0;

  constructor() {
    this.shadowPoolTex = this.createCreepingShadowPoolTexture();
    this.swirlTex = this.createShadowTendrilSwirlTexture();
    this.wispTex = this.createSoftSmokeTexture();
    this.labelTex = this.createGhaflaLabelTexture();

    this.shadowPoolMat = new THREE.MeshBasicMaterial({
      map: this.shadowPoolTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });

    this.swirlPoolMat = new THREE.MeshBasicMaterial({
      map: this.swirlTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });

    this.corePoolMat = new THREE.MeshBasicMaterial({
      map: this.shadowPoolTex,
      color: 0x05030a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    });

    const poolRadius = GAME_TUNING.chaser.groundPoolRadius;

    // Layer 1: Primary wide organic creeping ground shadow pool
    const poolGeo = new THREE.PlaneGeometry(poolRadius * 2.15, poolRadius * 2.85);
    poolGeo.rotateX(-Math.PI / 2);
    this.geometries.push(poolGeo);
    this.shadowPoolMesh = new THREE.Mesh(poolGeo, this.shadowPoolMat);
    this.shadowPoolMesh.position.set(0, 0.022, 0);
    this.shadowPoolMesh.renderOrder = 3;
    this.root.add(this.shadowPoolMesh);

    // Layer 2: Counter-rotating wispy tendril halo on the asphalt surface
    const swirlGeo = new THREE.PlaneGeometry(poolRadius * 2.0, poolRadius * 2.35);
    swirlGeo.rotateX(-Math.PI / 2);
    this.geometries.push(swirlGeo);
    this.swirlPoolMesh = new THREE.Mesh(swirlGeo, this.swirlPoolMat);
    this.swirlPoolMesh.position.set(0, 0.028, -0.06);
    this.swirlPoolMesh.renderOrder = 4;
    this.root.add(this.swirlPoolMesh);

    // Layer 3: Deep velvety pitch-black umbra core directly behind the player's heels
    const coreGeo = new THREE.PlaneGeometry(poolRadius * 1.32, poolRadius * 1.72);
    coreGeo.rotateX(-Math.PI / 2);
    this.geometries.push(coreGeo);
    this.corePoolMesh = new THREE.Mesh(coreGeo, this.corePoolMat);
    this.corePoolMesh.position.set(0, 0.032, -0.14);
    this.corePoolMesh.renderOrder = 5;
    this.root.add(this.corePoolMesh);

    // Layer 4: 4 ground-hugging creeping shadow ribbons reaching forward toward the runner's shoes
    const ribbonGeo = new THREE.PlaneGeometry(0.42, 1.85);
    ribbonGeo.rotateX(-Math.PI / 2);
    this.geometries.push(ribbonGeo);
    const ribbonDefs = [
      { x: -0.52, phase: 0.0, len: 1.05 },
      { x: -0.18, phase: 1.4, len: 1.26 },
      { x: 0.18, phase: 2.8, len: 1.22 },
      { x: 0.52, phase: 4.3, len: 1.02 },
    ];
    for (const rd of ribbonDefs) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.wispTex,
        color: 0x090512,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      });
      const mesh = new THREE.Mesh(ribbonGeo, mat);
      mesh.position.set(rd.x, 0.034, -0.78);
      mesh.renderOrder = 5;
      this.root.add(mesh);
      this.ribbons.push({
        mesh,
        mat,
        baseX: rd.x,
        phase: rd.phase,
        lengthScale: rd.len,
      });
    }

    // Layer 5: 5 low ground-skimming dark-mist wisps rising gently off the creeping shadow
    const wispConfigs = [
      { x: -0.45, y: 0.14, z: -0.25, phase: 0.0 },
      { x: 0.45, y: 0.14, z: -0.2, phase: 1.3 },
      { x: 0.0, y: 0.16, z: -0.52, phase: 2.5 },
      { x: -0.24, y: 0.12, z: 0.32, phase: 3.8 },
      { x: 0.26, y: 0.12, z: 0.36, phase: 5.0 },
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
      sprite.scale.set(0.74, 0.42, 1);
      sprite.renderOrder = 6;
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

    // Layer 6: Smoky «الغفلة» calligraphy nestled organically inside the creeping shadow mist
    this.labelMat = new THREE.SpriteMaterial({
      map: this.labelTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: true,
    });
    this.labelSprite = new THREE.Sprite(this.labelMat);
    this.labelSprite.position.set(0, 0.38, 0.06);
    this.labelSprite.scale.set(1.56, 0.48, 1);
    this.labelSprite.renderOrder = 8;
    this.root.add(this.labelSprite);

    this.root.visible = false;
  }

  private createCreepingShadowPoolTexture(): THREE.CanvasTexture {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.52;

    // Soft outer indigo-crimson penumbra
    const outer = ctx.createRadialGradient(cx, cy, size * 0.06, cx, cy, size * 0.47);
    outer.addColorStop(0, 'rgba(3, 2, 7, 0.94)');
    outer.addColorStop(0.45, 'rgba(8, 4, 18, 0.82)');
    outer.addColorStop(0.72, 'rgba(26, 8, 36, 0.42)');
    outer.addColorStop(0.88, 'rgba(68, 12, 34, 0.14)');
    outer.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = outer;
    ctx.fillRect(0, 0, size, size);

    // Organic feathered lobe clusters creating an eerie fluid ground shadow silhouette
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const reachForward = Math.sin(ang) < 0 ? 1.24 : 0.92;
      const rx = cx + Math.cos(ang) * size * 0.2 * (0.85 + (i % 3) * 0.14);
      const ry = cy + Math.sin(ang) * size * 0.24 * reachForward;
      const r = size * (0.14 + (i % 4) * 0.025);
      const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, r);
      g.addColorStop(0, 'rgba(4, 2, 10, 0.65)');
      g.addColorStop(0.65, 'rgba(12, 5, 22, 0.25)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  private createShadowTendrilSwirlTexture(): THREE.CanvasTexture {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.5;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const g = ctx.createRadialGradient(34, 0, 2, 48, 0, 56);
      g.addColorStop(0, 'rgba(18, 6, 32, 0.52)');
      g.addColorStop(0.55, 'rgba(72, 14, 42, 0.22)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(46, 0, 54, 22, 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  private createSoftSmokeTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
    grad.addColorStop(0, 'rgba(8, 4, 18, 0.85)');
    grad.addColorStop(0.5, 'rgba(24, 10, 42, 0.48)');
    grad.addColorStop(0.82, 'rgba(88, 16, 48, 0.16)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createGhaflaLabelTexture(): THREE.CanvasTexture {
    const width = 512;
    const height = 168;
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.54;

    // Subtle organic shadow-mist veil underneath the letters (blends with ground shadow with zero hard oval edges)
    const mistLobes = [
      { ox: 0, oy: 12, rx: width * 0.34, ry: height * 0.32, a: 0.32 },
      { ox: -68, oy: 18, rx: width * 0.18, ry: height * 0.24, a: 0.22 },
      { ox: 68, oy: 16, rx: width * 0.18, ry: height * 0.24, a: 0.22 },
    ];
    for (const lobe of mistLobes) {
      const g = ctx.createRadialGradient(
        cx + lobe.ox,
        cy + lobe.oy,
        6,
        cx + lobe.ox,
        cy + lobe.oy,
        lobe.rx
      );
      g.addColorStop(0, `rgba(10, 4, 20, ${lobe.a})`);
      g.addColorStop(0.55, `rgba(38, 10, 42, ${lobe.a * 0.52})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx + lobe.ox, cy + lobe.oy, lobe.rx, lobe.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.font = '800 82px "Cairo", "Tajawal", "Noto Sans Arabic", system-ui, sans-serif';
    ctx.lineJoin = 'round';

    const labelText = 'الغفلة';

    // Deep obsidian-violet smoky halo fusing the letterform into the shadow pool
    ctx.save();
    ctx.shadowColor = 'rgba(14, 4, 24, 0.85)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = 'rgba(26, 8, 36, 0.65)';
    ctx.fillText(labelText, cx, cy + 2);
    ctx.restore();

    // Soft muted dark-rose atmospheric contour (no harsh neon sticker ring)
    ctx.save();
    ctx.shadowColor = 'rgba(136, 28, 62, 0.55)';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(18, 6, 26, 0.58)';
    ctx.lineWidth = 4.5;
    ctx.strokeText(labelText, cx, cy);
    ctx.restore();

    // Ethereal smoky fill: moonlit ash-lavender top dissolving gently into the dark shadow below
    const fillGrad = ctx.createLinearGradient(cx, cy - 38, cx, cy + 44);
    fillGrad.addColorStop(0, 'rgba(230, 218, 236, 0.88)');
    fillGrad.addColorStop(0.48, 'rgba(184, 146, 176, 0.78)');
    fillGrad.addColorStop(0.82, 'rgba(98, 44, 78, 0.56)');
    fillGrad.addColorStop(1, 'rgba(24, 8, 32, 0.2)');
    ctx.save();
    ctx.shadowColor = 'rgba(176, 62, 102, 0.42)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = fillGrad;
    ctx.fillText(labelText, cx, cy);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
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
      ? Math.max(0, 1 - THREE.MathUtils.clamp(absorbProgress * 1.12, 0, 1))
      : 1;
    const clampedIntensity = overtaking ? 1.0 : THREE.MathUtils.clamp(intensity, 0, 1);
    const targetAlpha = active
      ? overtaking
        ? Math.max(0.25, absorbRemain)
        : Math.min(1, (0.78 + clampedIntensity * 0.22) * fade)
      : 0;

    this.visibilityAlpha +=
      (targetAlpha - this.visibilityAlpha) *
      (1 - Math.exp(-(overtaking ? 10 : 7.5) * dt));

    if (this.visibilityAlpha < 0.02) {
      this.root.visible = false;
      return;
    }

    this.root.visible = true;

    // Strictly track the player's OWN lane on the ground (targetX = playerX)!
    const clampedClose = Math.max(0, Math.min(1, closeness));
    const targetX = playerX;
    const targetZ = overtaking
      ? playerZ + 0.15
      : playerZ +
        GAME_TUNING.chaser.chaseZBehind +
        (1 - clampedClose) * 1.35 +
        outrunLagZ;

    const xLerp = 1 - Math.exp(-(overtaking ? 15.0 : 12.5) * dt);
    const yLerp = 1 - Math.exp(-16.0 * dt);
    const zLerp = 1 - Math.exp(-(overtaking ? 11.0 : 7.2) * dt);
    const pitchLerp = 1 - Math.exp(-14.0 * dt);

    this.root.position.x += (targetX - this.root.position.x) * xLerp;
    this.root.position.y += (surfaceY - this.root.position.y) * yLerp;
    this.root.position.z += (targetZ - this.root.position.z) * zLerp;
    this.root.rotation.x += (surfacePitch - this.root.rotation.x) * pitchLerp;

    // Organic breathing pulse & creeping forward stretch on the asphalt
    const pulse = 1 + Math.sin(elapsed * 5.2) * 0.06;
    const overtakeExpand = overtaking ? 1.35 : 0.92 + clampedIntensity * 0.18;
    const poolScaleX = overtakeExpand * pulse;
    const poolScaleZ = overtakeExpand * (1.06 + Math.cos(elapsed * 4.1) * 0.08);

    this.shadowPoolMesh.scale.set(poolScaleX, 1, poolScaleZ);
    this.shadowPoolMat.opacity = Math.min(0.92, this.visibilityAlpha * 0.88);

    this.swirlPoolMesh.rotation.y = elapsed * (0.9 + clampedIntensity * 0.6);
    this.swirlPoolMesh.scale.set(poolScaleX * 0.96, 1, poolScaleZ * 0.96);
    this.swirlPoolMat.opacity = Math.min(0.75, this.visibilityAlpha * 0.68);

    this.corePoolMesh.rotation.y = -elapsed * 0.65;
    this.corePoolMesh.scale.set(poolScaleX * 0.9, 1, poolScaleZ * 0.92);
    this.corePoolMat.opacity = Math.min(0.96, this.visibilityAlpha * 0.94);

    // Reaching ground ribbons slither forward toward the runner's heels
    const creepRate = Math.max(4.5, speed * 0.32);
    for (let i = 0; i < this.ribbons.length; i++) {
      const rb = this.ribbons[i];
      const wave = Math.sin(elapsed * creepRate + rb.phase);
      const reach = 0.82 + (wave * 0.5 + 0.5) * 0.42;
      rb.mesh.position.set(
        rb.baseX + Math.sin(elapsed * 3.8 + rb.phase) * 0.09,
        0.034,
        -0.65 - reach * 0.34
      );
      rb.mesh.scale.set(
        0.82 + Math.cos(elapsed * 4.4 + rb.phase) * 0.14,
        1,
        rb.lengthScale * reach
      );
      rb.mat.opacity = this.visibilityAlpha * (0.58 + (wave * 0.5 + 0.5) * 0.24);
    }

    // Low dark-mist wisps hovering just above the shadow pool
    for (let i = 0; i < this.wisps.length; i++) {
      const w = this.wisps[i];
      const cycle = (elapsed * 1.9 + w.phase) % 1;
      const env = Math.sin(cycle * Math.PI);
      w.sprite.position.set(
        w.baseX + Math.sin(elapsed * 4.0 + w.phase) * 0.16,
        w.baseY + cycle * 0.22,
        w.baseZ + cycle * 0.52
      );
      const ws = (0.52 + env * 0.36) * (0.85 + clampedIntensity * 0.2);
      w.sprite.scale.set(ws * 1.25, ws * 0.62, 1);
      w.mat.opacity = this.visibilityAlpha * env * 0.44;
    }

    // Smoky «الغفلة» phrase emerging smoothly out of the creeping ground shadow mist
    const labelBob = Math.sin(elapsed * 3.2) * 0.035;
    const labelDriftX = Math.sin(elapsed * 2.1) * 0.04;
    const labelScale =
      (overtaking ? 1.12 : 0.92 + clampedIntensity * 0.14) *
      (1 + Math.sin(elapsed * 4.4) * 0.025);
    this.labelSprite.position.set(labelDriftX, 0.38 + labelBob, 0.06);
    this.labelSprite.scale.set(1.56 * labelScale, 0.48 * labelScale, 1);
    this.labelMat.opacity = Math.min(0.84, this.visibilityAlpha * 0.86);
  }

  public dispose(): void {
    this.shadowPoolTex.dispose();
    this.swirlTex.dispose();
    this.wispTex.dispose();
    this.labelTex.dispose();
    this.shadowPoolMat.dispose();
    this.swirlPoolMat.dispose();
    this.corePoolMat.dispose();
    this.labelMat.dispose();
    for (const rb of this.ribbons) {
      rb.mat.dispose();
    }
    for (const w of this.wisps) {
      w.mat.dispose();
    }
    for (const g of this.geometries) {
      g.dispose();
    }
  }
}
