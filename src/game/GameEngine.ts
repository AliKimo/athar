import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BASE_START_SPEED,
  CRASH_SEQUENCE_DURATION_S,
  ENVIRONMENTS,
  FAIRNESS_CONFIG,
  GAME_TUNING,
  GHAFLA_OUTRUN_DURATION_S,
  HEADSTART_BASE_DURATION_S,
  HEADSTART_WINDOW_S,
  LANE_WIDTH,
  MAX_REVIVES_PER_RUN,
  MAX_TICKET_REVIVES_PER_RUN,
  MOTION_CONFIG,
  NEAR_MISS_BONUS_VALUES,
  OBSTACLE_SPECS,
  PLAYER_PHYSICS,
  POSITIVE_MORAL_VALUES,
  POST_FLIGHT_OBSTACLE_DELAY_S,
  POWERUP_DEFS,
  SECOND_CHANCE_DURATION_S,
  SECOND_CHANCE_VALUES_COST,
  SHADOW_LOSS_SEQUENCE_DURATION_S,
  SHIELD_CLEAR_RANGE,
  STUMBLE_WINDOW_S,
  SUPERPOWER_MORAL_VALUES,
} from './config';
import {
  FairnessDirector,
  computeReactionTime,
  createSeededRng,
  generateRunSeed,
  runFairnessSelfTest,
  type ValidatorRow,
} from './FairnessValidator';
import {
  TrafficManager,
  type ManagedVehicle,
  type MovingVehicleKind,
  type StaticLaneSpan,
} from './TrafficManager';
import {
  applyAirborneFastDrop,
  applyChaserPositiveRecovery,
  applyMoralChoice,
  canSpawnPowerUpNow,
  clampLane,
  classifyObstacleCollision,
  computeAnimeSpeedLinesIntensity,
  computeChaserCloseness,
  computeChaserSurface,
  computeCoinLineCount,
  computeCoinPickupValue,
  computeEffectiveMultiplier,
  computeFlightCameraBlend,
  computeGhaflaOutrunState,
  computeGhaflaShadowIntensity,
  computeInterPatternGap,
  computeMaxCoinGapMeters,
  computeNextPowerUpSpacing,
  computePowerSurgeFov,
  computeRunningSpeed,
  computeSafeLandingZone,
  computeSpeedRatio,
  computeSupportFloorY,
  evaluateAchievements,
  evaluateEnvironmentUnlocks,
  evaluateMissions,
  evaluateSideCollisionEscalation,
  generateMoralDecisionSet,
  getActiveMissions,
  getCustomizeCameraFraming,
  getDoubleCharityCoinOffsets,
  getPowerUpForMoralValue,
  getStageForDistance,
  getUpgradedPowerUpDuration,
  getZoneForDistance,
  isJumpToRollWindow,
  isNearMissPass,
  isSlideOnlyObstacle,
  isSpringJumpCancelWindow,
  isStyleBonusJumpVariant,
  isWithinShieldClearRange,
  laneToX,
  overlapsSafeLandingZone,
  pickSuggestedMoralValue,
  predictJumpAirtime,
  resolveOverheadCameraClearance,
  selectJumpVariant,
  selectLaneSweepCoins,
  selectRollVariant,
  shiftLane,
  shouldMagnetAttract,
  stepVerticalJumpPhysics,
  trackBestMultiplier,
  tryConsumeJump,
  updateDailyChallenges,
  type JumpVariantContext,
  type SafeLandingZone,
} from './rules';
import { AudioManager } from './AudioManager';
import { ChaserCharacter, PlayerCharacter } from './PlayerCharacter';
import { ProceduralTextures } from './ProceduralTextures';
import { SaveManager } from './SaveManager';
import {
  EnvironmentSegmentPool,
  InstancedCoinRenderer,
  ObstaclePool,
  ParticlePool,
  SEGMENT_LENGTH,
  WorldBuilder,
  type InstancedCoinRecord,
} from './WorldBuilder';
import type { ObstaclePattern, PatternPrimaryAction } from './patterns';
import type {
  ActivePowerUp,
  CharacterCustomization,
  CrashCauseKey,
  CustomizePreviewAngle,
  DebugTelemetry,
  EnvironmentDef,
  EnvironmentId,
  FairnessCounters,
  FairnessSelfTestResult,
  FloatingNearMissPopup,
  GameSettings,
  GameState,
  HUDState,
  JumpVariant,
  LaneIndex,
  MoralCategory,
  MoralFeedbackEvent,
  MoralValueDef,
  ObstacleKind,
  PlayerActionState,
  PowerUpType,
  RollVariant,
  RunSummary,
  SaveData,
  StreakCelebrationEvent,
  TutorialStep,
  VehicleWarning,
} from './types';

interface ActiveObstacle {
  id: number;
  kind: ObstacleKind;
  lane: LaneIndex;
  x: number;
  z: number;
  mesh: THREE.Group;
  passed: boolean;
  hit: boolean;
  sideGrazed?: boolean;
  warned?: boolean;
  nearMissed?: boolean;
  managedByTraffic?: boolean;
  trafficVehicleId?: number;
}

interface FloatingX2Popup {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
}

interface ActiveMoralItem {
  id: number;
  groupId: number;
  lane: LaneIndex;
  x: number;
  z: number;
  value: MoralValueDef;
  style: 'orb' | 'gate';
  mesh: THREE.Group;
  collected: boolean;
  avoidedCounted: boolean;
}

interface ActivePowerUpItem {
  id: number;
  type: PowerUpType;
  lane: LaneIndex;
  x: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
}

interface ActiveQuadPoint extends InstancedCoinRecord {
  id: number;
  lane: LaneIndex;
  baseY: number;
  collected: boolean;
  collecting?: boolean;
  collectTimer?: number;
  isSky?: boolean;
  doubled?: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HUDState) => void;
  onRunComplete: (summary: RunSummary, updatedSave: SaveData) => void;
  onStateChange: (state: GameState) => void;
  onSaveUpdated?: (updatedSave: SaveData) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function isInteractiveUiTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, select, textarea, [role="button"], [role="dialog"], [data-ui-interactive="true"]'
    )
  );
}

const _lookTarget = new THREE.Vector3();
const _targetSkyColor = new THREE.Color();
const _targetFogColor = new THREE.Color();
const _targetSunColor = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _projVec = new THREE.Vector3();

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private saveData: SaveData;
  public readonly audio: AudioManager;

  private readonly isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextures;
  private builder: WorldBuilder;
  private obstaclePool: ObstaclePool;
  private coinRenderer: InstancedCoinRenderer;
  private segmentPool: EnvironmentSegmentPool;
  private playerChar: PlayerCharacter;
  private chaser: ChaserCharacter;
  private particles: ParticlePool;

  // Lighting rig & procedural gradient sky dome
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyDome: THREE.Mesh;
  private skyDomeMat: THREE.ShaderMaterial;
  private khartoumHorizon: THREE.Group;

  // World pools & active entities
  private envGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private segments: THREE.Group[] = [];
  private segmentCounter = 0;
  private activeObstacles: ActiveObstacle[] = [];
  private activeMorals: ActiveMoralItem[] = [];
  private activePowerUpItems: ActivePowerUpItem[] = [];
  private activeQuadPoints: ActiveQuadPoint[] = [];
  private quadCombo = 0;
  private quadComboTimer = 0;
  private nextEntityId = 1;
  private nextMoralGroupId = 1;
  private nextPowerUpDistance = 195;
  private lastSuperpowerId: MoralCategory | null = null;
  private startingEnvironment: EnvironmentId;
  private currentEnvironment: EnvironmentId;
  private currentZoneDef: EnvironmentDef;

  // Game state & timing
  private gameState: GameState = 'title';
  private isCustomizeCamera = false;
  private customizePreviewAngle: CustomizePreviewAngle = 'front';
  private countdownTimer = 0;
  private lastCountdownInt = 3;
  private crashTimer = 0;
  private secondChanceTimer = 0;
  private revivesUsed = 0;
  private secondChancePaused = false;
  private lastCrashCause: CrashCauseKey | null = null;
  private joltedObstacle: { mesh: THREE.Group; baseX: number; baseZ: number; timer: number } | null =
    null;
  private lastCrashedObstacle: ActiveObstacle | null = null;
  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private hudEmitAccum = 0;
  private lastHudEmitTime = -Infinity;
  private lastEmittedGameState: GameState | null = null;
  private lastEmittedCountdownInt = -1;
  private lastEmittedFeedbackId = -1;
  private lastEmittedStreakCelebId = -1;
  private lastEmittedMultToastId = -1;
  private lastEmittedStyleToastId = -1;
  private lastEmittedCrashCause: CrashCauseKey | null = null;
  private lastEmittedStumble = false;
  private lastEmittedSideHitStage = 0;
  private lastEmittedTutorialStep: TutorialStep = 'done';
  private lastEmittedWarningCount = 0;
  private lastEmittedHeadstartReady = false;
  private headstartUsedThisRun = false;

  // Interactive skippable tutorial
  private tutorialActive = false;
  private tutorialStep: TutorialStep = 'done';

  // Player kinematics
  private targetLane: LaneIndex = 0;
  private previousLane: LaneIndex = 0;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 0;
  private currentFloorY = 0;
  private playerVy = 0;
  private lateralVel = 0;
  private laneBufferDir: -1 | 0 | 1 = 0;
  private laneBufferTimer = 0;
  private isSliding = false;
  private slideTimer = 0;
  private slideVfxAccum = 0;
  private jumpTrailAccum = 0;
  private coyoteTimer = 0;
  private jumpsUsed = 0;
  private jumpBufferTimer = 0;
  private slideBufferTimer = 0;
  private queuedSlide = false;
  private apexHangRemaining = 0;
  private landingTimer = 0;
  private invulnTimer = 0;
  private hitstopTimer = 0;
  private stumbleTimer = 0;
  private stumbleSlowTimer = 0;
  private playerAction: PlayerActionState = 'idle';

  // Symbolic chaser «الغفلة» (visible at run start & on stumbles; 2nd stumble while close = defeat)
  private chaserActive = false;
  private chaserIntroTimer = 0;
  private chaserPositiveCounter = 0;
  private chaserOutrunTimer = 0;
  private sideHitStage = 0;
  private shadowConsumedCrash = false;
  private chaserLabelShown = false;
  private chaserLabelTimer = 0;

  // Camera rig (strictly rear-view ONLY!)
  private camPos = new THREE.Vector3(0, 2.65, 5.25);
  private camLook = new THREE.Vector3(0, 0.95, -12);
  private camTrauma = 0;
  private camShakeTimer = 0;
  private camRoll = 0;
  private camLandDip = 0;
  private currentFov = 57;
  private launchSeqTimer = 0;
  private lastJumpWasFlip = false;
  private styleFlipToast: {
    id: number;
    isBackflip: boolean;
    timestamp: number;
    labelAr?: string;
    bonusValues?: number;
    variant?: JumpVariant;
  } | null = null;

  // Stunt Jump & Roll procedural state (MOTION_CONFIG)
  private lastJumpVariant: JumpVariant | null = null;
  private jumpVariantStreak = 0;
  private activeJumpVariant: JumpVariant = 'J1';
  private activeJumpWasSuper = false;
  private stuntBonusAwardedForJump = false;
  private jumpFovBoost = 0;
  private lastRollVariant: RollVariant | null = null;
  private rollVariantStreak = 0;
  private activeRollVariant: RollVariant = 'R1';
  private rollDurationS: number = MOTION_CONFIG.roll.totalDurationS;
  private rollElapsedS = 0;
  private rollCamDip = 0;
  private rollCamPullBack = 0;
  private timeSinceLaneChangeS = 10;
  private lastLaneChangeDir: -1 | 1 = 1;
  private pendingSpringJump = false;
  private pendingJumpToRollNoSquash = false;

  // Authoritative TrafficManager, FairnessDirector, Deterministic Seeding & QA Tools (FAIRNESS_CONFIG)
  private runSeed: number = generateRunSeed();
  private customSeedOverride: number | null = null;
  private runRng: () => number = createSeededRng(this.runSeed);
  private fairnessCounters: FairnessCounters = {
    OVERLAP_RESOLVED: 0,
    SPAWN_REJECTED: 0,
    UNFAIR_PATTERN_REJECTED: 0,
    CHUNK_RETRIES: 0,
  };
  private trafficManager!: TrafficManager<ActiveObstacle>;
  private fairnessDirector!: FairnessDirector;
  private gracePeriodRemainingS = 0;
  private plannedBotSteps: {
    worldDist: number;
    lane: LaneIndex;
    action: 'none' | 'jump' | 'roll';
  }[] = [];
  private autoplayBotEnabled = false;
  private autoplaySpeedMult: number = FAIRNESS_CONFIG.qa.autoplayDefaultSpeedMult;
  private autoplayElapsedS = 0;
  private autoplayNearMisses = 0;
  private debugOverlayEnabled = false;
  private debugOverlayGroup = new THREE.Group();
  private debugVehicleBoxes: THREE.LineSegments[] = [];
  private debugGapLines: THREE.Line[] = [];

  private powerSurgeTimer = 0;
  private powerTrailAccum = 0;
  private sledSparkAccum = 0;
  private jetpackTrailAccum = 0;
  private superShoeTrailAccum = 0;
  private nearMissCooldown = 0;
  private postFlightTouchdownTimer = 0;
  private x2PopupTex: THREE.CanvasTexture | null = null;
  private x2CoinPopups: FloatingX2Popup[] = [];
  private x2PopupCursor = 0;
  private lastVehicleWarningS = -999;
  private activeVehicleWarning: VehicleWarning | null = null;
  private activeVehicleWarningTimer = 0;
  private lastElevatedCoinDist = 0;
  private lastSpawnedRowObstacles: { lane: LaneIndex; kind: ObstacleKind }[] = [];
  private lastSpawnedRowZ = 999;
  private coinSweepQueue: {
    qp: ActiveQuadPoint;
    delay: number;
    elapsed: number;
    startX: number;
    startY: number;
    startZ: number;
    launched: boolean;
    comboIndex: number;
  }[] = [];
  private safeLandingZone: SafeLandingZone | null = null;
  private flightDescentTimer = 0;
  private flightDescentStartY = 0;
  private readonly flightDescentDuration = 0.78;

  // Unified Run telemetry & «رصيد القيم» scoring (ZERO Gems!)
  private distance = 0;
  private runElapsedS = 0;
  private lastPowerUpEndS = -999;
  private lastCoinDist = 0;
  private recentPatternActions: PatternPrimaryAction[] = [];
  private coinPulseId = 0;
  private lastEffectiveMult = 1.0;
  private multiplierToast: { id: number; value: number; timestamp: number } | null =
    null;
  private multiplierIntroTimer = 0;
  private noCollisionDistance = 0;
  private currentSpeed: number = BASE_START_SPEED;
  private spawnZCursor = -54;
  private lastPatternId: string | null = null;
  private patternsSinceMoral = 0;
  private moralState = {
    valuesScore: 0,
    streak: 0,
    longestStreak: 0,
    bestMultiplier: 1.0,
    positiveCollected: 0,
    negativeCollected: 0,
    baseMultiplier: 1.0,
  };
  private obstaclesAvoided = 0;
  private negativeAvoided = 0;
  private collisions = 0;
  private runHonesty = 0;
  private runTrustworthiness = 0;
  private runKindness = 0;
  private runCharity = 0;
  private runQuizzesCorrect = 0;
  private negativeSpeechHit = false;
  private recentRunValues: MoralCategory[] = [];
  private positiveCountsById = new Map<
    MoralCategory,
    { val: MoralValueDef; count: number }
  >();
  private hitNegativeValues: MoralValueDef[] = [];
  private activePowerUps = new Map<PowerUpType, ActivePowerUp>();
  private recentFeedback: MoralFeedbackEvent | null = null;
  private streakCelebration: StreakCelebrationEvent | null = null;
  private vehicleWarnings: VehicleWarning[] = [];
  private nearMissPopups: FloatingNearMissPopup[] = [];
  private feedbackCounter = 1;

  // Full-screen mobile swipe & double-tap hoverboard gesture tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;
  private touchMoved = false;
  private lastTapTime = 0;

  // Bound listeners for clean teardown
  private resizeObserver: ResizeObserver;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundVisibilityChange: () => void;
  private boundTouchStart: (e: TouchEvent) => void;
  private boundTouchMove: (e: TouchEvent) => void;
  private boundTouchEnd: () => void;
  private boundDblClick: (e: MouseEvent) => void;

  constructor(
    container: HTMLElement,
    initialSave: SaveData,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.saveData = initialSave;
    this.callbacks = callbacks;
    this.startingEnvironment = initialSave.selectedEnvironment;
    this.currentEnvironment = initialSave.selectedEnvironment;
    this.currentZoneDef =
      ENVIRONMENTS.find((e) => e.id === initialSave.selectedEnvironment) ??
      ENVIRONMENTS[0];
    this.audio = new AudioManager(initialSave.settings);
    this.isSoftwareGl = detectSoftwareGl();

    // Renderer configured per Three.js studio PBR & software-WebGL standards
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.applyGraphicsQuality(initialSave.settings.graphicsQuality);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    // Scene + RoomEnvironment studio PBR reflections
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const initialFov = width < height ? 68 : 58;
    this.currentFov = initialFov;
    this.camera = new THREE.PerspectiveCamera(initialFov, width / height, 0.2, 220);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // 3-point warm/cool outdoor lighting rig (1 tight directional shadow caster)
    this.hemiLight = new THREE.HemisphereLight(0x9ec5e8, 0x4b4742, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff0d4, 2.35);
    this.keyLight.position.set(16, 28, 14);
    // Disabled real-time shadow maps for steady 60 FPS on mobile; crisp Blob Shadows ground every entity
    this.keyLight.castShadow = false;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x9ecbff, 0.55);
    this.rimLight.position.set(-14, 12, -24);
    this.scene.add(this.rimLight);

    // Procedural Gradient Sky Dome (smooth zenith -> mid-sky -> warm sunlit horizon + soft drifting wisps)
    this.skyDomeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x1e6091) },
        uHorizonColor: { value: new THREE.Color(0xbce0f7) },
        uSunColor: { value: new THREE.Color(0xfff4d6) },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform float uTime;
        varying vec3 vWorldDir;

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          // Smooth atmospheric sky gradient from horizon haze up to deep zenith
          float skyCurve = pow(h, 0.58);
          vec3 col = mix(uHorizonColor, uTopColor, skyCurve);

          // Soft sunlit glow ahead along the road horizon (-Z)
          vec3 sunDir = normalize(vec3(0.22, 0.24, -0.94));
          float sunDot = max(dot(dir, sunDir), 0.0);
          float sunHalo = pow(sunDot, 7.0) * 0.34 + pow(sunDot, 42.0) * 0.42;
          col = mix(col, uSunColor, clamp(sunHalo, 0.0, 0.65));

          // Stylized sunlit Khartoum cumulus cloud puffs high above the horizon
          float cloudBand = smoothstep(0.08, 0.3, h) * (1.0 - smoothstep(0.48, 0.82, h));
          float wispA = sin(dir.x * 5.6 + uTime * 0.05) * cos(dir.z * 4.1 - uTime * 0.035);
          float wispB = sin(dir.x * 11.4 - dir.z * 7.8 + uTime * 0.03) * 0.5;
          float cloudMask = smoothstep(0.18, 0.78, (wispA + wispB) * 0.5 + 0.5) * cloudBand * 0.28;
          col = mix(col, mix(uHorizonColor, vec3(1.0, 0.99, 0.96), 0.76), cloudMask);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(165, 20, 14),
      this.skyDomeMat
    );
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    // Textures, world builder, pre-warmed object pools, player, chaser, mobile-capped particles
    const isMobileDevice =
      typeof window !== 'undefined' &&
      (window.innerWidth < 768 || (navigator.maxTouchPoints ?? 0) > 0);
    this.textures = new ProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.builder = new WorldBuilder(this.textures);
    this.obstaclePool = new ObstaclePool(this.builder);
    this.coinRenderer = new InstancedCoinRenderer(this.builder, 320);
    this.segmentPool = new EnvironmentSegmentPool(this.builder);
    this.obstaclePool.warmup();
    this.playerChar = new PlayerCharacter(
      this.textures,
      initialSave.customization
    );
    this.chaser = new ChaserCharacter();
    this.particles = new ParticlePool(
      isMobileDevice
        ? GAME_TUNING.vfx.mobileParticleCap
        : GAME_TUNING.vfx.desktopParticleCap
    );

    this.trafficManager = new TrafficManager<ActiveObstacle>(
      this.fairnessCounters,
      this.runRng
    );
    this.fairnessDirector = new FairnessDirector(
      this.fairnessCounters,
      this.runRng
    );

    this.khartoumHorizon = this.builder.createKhartoumHorizonDiorama();
    this.khartoumHorizon.position.set(0, -0.1, -132);
    this.khartoumHorizon.scale.setScalar(1.16);
    this.scene.add(this.khartoumHorizon);

    this.scene.add(this.envGroup);
    this.scene.add(this.entityGroup);
    this.scene.add(this.coinRenderer.group);
    this.scene.add(this.playerChar.root);
    this.scene.add(this.chaser.root);
    this.scene.add(this.particles.mesh);
    this.initDebugOverlay();
    this.scene.add(this.debugOverlayGroup);
    this.initX2CoinPopupPool();

    this.buildEnvironment(this.currentEnvironment);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind full-screen input & resize handlers
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundBlur = () => {
      this.touchActive = false;
    };
    this.boundVisibilityChange = () => {
      if (document.hidden) {
        this.pause();
        this.audio.setVisibilityMuted(true);
      } else {
        this.audio.setVisibilityMuted(false);
      }
    };
    this.boundTouchStart = (e) => this.handleTouchStart(e);
    this.boundTouchMove = (e) => this.handleTouchMove(e);
    this.boundTouchEnd = () => this.handleTouchEnd();
    this.boundDblClick = (e) => {
      if (!isInteractiveUiTarget(e.target)) {
        this.activateHoverboard();
      }
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('visibilitychange', this.boundVisibilityChange);
    window.addEventListener('touchstart', this.boundTouchStart, {
      passive: false,
    });
    window.addEventListener('touchmove', this.boundTouchMove, {
      passive: false,
    });
    window.addEventListener('touchend', this.boundTouchEnd);
    this.renderer.domElement.addEventListener('dblclick', this.boundDblClick);

    this.syncBodyState('title');
    this.emitHud();

    // Render initial frame immediately so first paint is never black
    this.renderer.render(this.scene, this.camera);

    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private applyGraphicsQuality(quality: GameSettings['graphicsQuality']): void {
    // Cap pixel ratio <= 1.5 and disable real-time shadow maps for locked 60 FPS mobile performance
    this.renderer.shadowMap.enabled = false;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'balanced') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.25));
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    const baseFov = width < height ? 68 : 58;
    this.currentFov = baseFov;
    this.camera.fov = baseFov;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.render(this.scene, this.camera);
  }

  private buildEnvironment(envId: EnvironmentId): void {
    this.currentEnvironment = envId;
    const def = ENVIRONMENTS.find((e) => e.id === envId) ?? ENVIRONMENTS[0];
    this.currentZoneDef = def;

    this.scene.background = new THREE.Color(def.skyColor);
    this.scene.fog = new THREE.Fog(def.fogColor, def.fogNear, def.fogFar);

    this.skyDomeMat.uniforms.uTopColor.value
      .setHex(def.skyColor)
      .multiplyScalar(0.76);
    this.skyDomeMat.uniforms.uHorizonColor.value.setHex(def.fogColor);
    this.skyDomeMat.uniforms.uSunColor.value.setHex(def.sunColor);

    this.keyLight.color.setHex(def.sunColor);
    this.keyLight.intensity = def.sunIntensity;
    this.hemiLight.color.setHex(def.hemiSky);
    this.hemiLight.groundColor.setHex(def.hemiGround);
    this.hemiLight.intensity = def.hemiIntensity;
    this.khartoumHorizon.visible = envId !== 'desert_road';

    for (const oldSeg of this.segments) {
      this.envGroup.remove(oldSeg);
      this.segmentPool.release(oldSeg);
    }
    this.segments = [];
    this.segmentCounter = 0;

    for (let i = 0; i < 6; i++) {
      const seg = this.segmentPool.acquire(envId);
      this.segmentCounter++;
      seg.position.z = 20 - i * SEGMENT_LENGTH;
      this.envGroup.add(seg);
      this.segments.push(seg);
    }
  }

  public setEnvironment(envId: EnvironmentId): void {
    this.startingEnvironment = envId;
    if (this.currentEnvironment === envId) return;
    this.buildEnvironment(envId);
  }

  public updateCustomization(c: CharacterCustomization): void {
    this.playerChar.applyCustomization(c);
    if (this.gameState === 'title') {
      if (this.isCustomizeCamera) {
        this.playerChar.root.rotation.y = this.getCustomizeTurntableYaw(
          this.customizePreviewAngle
        );
      }
      this.renderer.render(this.scene, this.camera);
    }
  }

  public updateSettings(s: GameSettings): void {
    this.saveData = { ...this.saveData, settings: s };
    this.audio.updateSettings(s);
    this.applyGraphicsQuality(s.graphicsQuality);
  }

  private getCustomizeTurntableYaw(angle: CustomizePreviewAngle): number {
    if (angle === 'front') return Math.PI;
    if (angle === 'side') return Math.PI * 0.5;
    return 0;
  }

  public setCustomizeCamera(active: boolean): void {
    this.isCustomizeCamera = active;
    if (active) {
      const isPortrait = this.camera.aspect < 0.85;
      const frame = getCustomizeCameraFraming(isPortrait);
      this.customizePreviewAngle = 'front';
      this.camPos.set(0, frame.posY, frame.posZ);
      this.camLook.set(0, frame.lookY, 0);
      this.playerChar.root.rotation.y = this.getCustomizeTurntableYaw('front');
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.renderer.render(this.scene, this.camera);
    } else {
      this.playerChar.root.rotation.y = 0;
    }
  }

  public setCustomizePreviewAngle(angle: CustomizePreviewAngle): void {
    this.customizePreviewAngle = angle;
  }

  public updateSaveData(data: SaveData): void {
    this.saveData = data;
    this.playerChar.applyCustomization(data.customization);
    this.audio.updateSettings(data.settings);
    this.applyGraphicsQuality(data.settings.graphicsQuality);
    if (
      data.selectedEnvironment !== this.startingEnvironment &&
      this.gameState === 'title'
    ) {
      this.startingEnvironment = data.selectedEnvironment;
      this.buildEnvironment(data.selectedEnvironment);
    }
    this.emitHud();
  }

  private emitVfx(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    spread = 3.5,
    upBias = 3.2,
    size = 1.0
  ): void {
    const damp = this.activePowerUps.size >= 2 ? 0.45 : 1.0;
    const finalCount = Math.max(1, Math.round(count * damp));
    this.particles.emitBurst(x, y, z, colorHex, finalCount, spread, upBias, size);
  }

  private vibrateDevice(pattern: number | number[]): void {
    try {
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function'
      ) {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore unsupported vibration environments
    }
  }

  private syncBodyState(state: GameState): void {
    this.gameState = state;
    const attrState =
      state === 'countdown' || state === 'recovering' ? 'playing' : state;
    document.body.dataset.state = attrState;
    this.callbacks.onStateChange(state);
  }

  private clearRunEntities(): void {
    this.trafficManager.reset();
    for (const o of this.activeObstacles) {
      this.entityGroup.remove(o.mesh);
      this.obstaclePool.release(o.kind, o.mesh);
    }
    for (const m of this.activeMorals) this.entityGroup.remove(m.mesh);
    for (const p of this.activePowerUpItems) this.entityGroup.remove(p.mesh);
    this.activeObstacles = [];
    this.activeMorals = [];
    this.activePowerUpItems = [];
    this.activeQuadPoints = [];
    this.plannedBotSteps = [];
    this.coinRenderer.clear();
    this.nearMissPopups = [];
    this.quadCombo = 0;
    this.quadComboTimer = 0;
    this.joltedObstacle = null;
    this.lastCrashedObstacle = null;
    for (const p of this.x2CoinPopups) {
      p.active = false;
      p.life = 0;
      p.sprite.visible = false;
    }
  }

  private initX2CoinPopupPool(): void {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
    grad.addColorStop(0.55, 'rgba(245, 158, 11, 0.75)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 72px "Cairo", "Segoe UI", system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#78350f';
    ctx.strokeText('×2', 64, 68);
    ctx.fillStyle = '#fffef0';
    ctx.fillText('×2', 64, 68);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.x2PopupTex = tex;

    for (let i = 0; i < 10; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.scale.set(0.75, 0.75, 1);
      this.scene.add(sprite);
      this.x2CoinPopups.push({
        sprite,
        mat,
        active: false,
        life: 0,
        maxLife: 0.38,
        x: 0,
        y: -100,
        z: 0,
      });
    }
  }

  private spawnX2CoinPopup(x: number, y: number, z: number): void {
    // Strictly show at most ONE «×2» token near the player at a time:
    // While the player's floating ×2 badge is visible, pulse it instead of stacking extra sprites.
    if (this.activePowerUps.has('score_multiplier')) {
      this.playerChar.pulseMultiplierBadge();
      return;
    }
    if (this.x2CoinPopups.length === 0) return;
    // Deactivate any other active popup so strictly <= maxSimultaneousX2Tokens (1) is visible
    for (let i = 0; i < this.x2CoinPopups.length; i++) {
      this.x2CoinPopups[i].active = false;
      this.x2CoinPopups[i].sprite.visible = false;
    }
    const slot = this.x2CoinPopups[0];
    this.x2PopupCursor = 0;
    slot.active = true;
    slot.life = slot.maxLife;
    slot.x = x;
    slot.y = y + 0.35;
    slot.z = z;
    slot.sprite.position.set(slot.x, slot.y, slot.z);
    slot.sprite.scale.set(0.58, 0.58, 1);
    slot.mat.opacity = 1;
    slot.sprite.visible = true;
  }

  /** Emits a crisp circular dust ring on ground landings, dive-rolls, and roll starts/exits. */
  private emitDustRing(
    x: number,
    y: number,
    z: number,
    radius = 0.85,
    count = 10,
    colorHex = 0xd8d3c8
  ): void {
    const isMobileBudget = this.camera.aspect < 0.85;
    const safeCount = isMobileBudget ? Math.max(5, Math.floor(count * 0.65)) : count;
    for (let i = 0; i < safeCount; i++) {
      const ang = (i / safeCount) * Math.PI * 2;
      const ox = Math.cos(ang) * radius * 0.45;
      const oz = Math.sin(ang) * radius * 0.45;
      this.emitVfx(x + ox, y, z + oz, colorHex, 1, radius * 2.4, 0.75, 0.46);
    }
  }

  private updateX2CoinPopups(dt: number): void {
    for (const p of this.x2CoinPopups) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const prog = 1 - p.life / p.maxLife;
      p.y += 2.6 * dt;
      p.sprite.position.set(p.x, p.y, p.z);
      const scale =
        prog < 0.25
          ? 0.58 + (prog / 0.25) * 0.42
          : 1.0 - ((prog - 0.25) / 0.75) * 0.22;
      p.sprite.scale.set(scale, scale, 1);
      p.mat.opacity = prog < 0.55 ? 1 : Math.max(0, 1 - (prog - 0.55) / 0.45);
    }
  }

  private resetRunValues(forceTutorial = false): void {
    this.clearRunEntities();

    // C2: Deterministic seeded PRNG per run, logged to console
    this.runSeed =
      this.customSeedOverride !== null
        ? this.customSeedOverride >>> 0
        : generateRunSeed();
    this.runRng = createSeededRng(this.runSeed);
    this.fairnessCounters.OVERLAP_RESOLVED = 0;
    this.fairnessCounters.SPAWN_REJECTED = 0;
    this.fairnessCounters.UNFAIR_PATTERN_REJECTED = 0;
    this.fairnessCounters.CHUNK_RETRIES = 0;
    this.trafficManager.setRng(this.runRng);
    this.trafficManager.reset();
    this.fairnessDirector.setRng(this.runRng);
    this.fairnessDirector.reset();
    this.gracePeriodRemainingS = FAIRNESS_CONFIG.grace.runStartGraceS;
    this.autoplayElapsedS = 0;
    this.autoplayNearMisses = 0;
    if (typeof console !== 'undefined') {
      console.info(`[ATHAR] Run Seed: ${this.runSeed}`);
    }

    this.startingEnvironment = this.saveData.selectedEnvironment;
    if (this.currentEnvironment !== this.startingEnvironment) {
      this.buildEnvironment(this.startingEnvironment);
    }

    const urlParamsInit =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;
    const isPreviewMode = Boolean(
      urlParamsInit?.get('previewPower') ||
        urlParamsInit?.get('previewIcon') ||
        urlParamsInit?.get('previewChaser') ||
        urlParamsInit?.get('previewShadowLoss') ||
        urlParamsInit?.get('previewShadowAbsorb')
    );
    this.tutorialActive =
      !isPreviewMode && (forceTutorial || !this.saveData.tutorialCompleted);
    this.tutorialStep = this.tutorialActive ? 'lane' : 'done';

    this.targetLane = 0;
    this.previousLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 0;
    this.currentFloorY = 0;
    this.playerVy = 0;
    this.lateralVel = 0;
    this.laneBufferDir = 0;
    this.laneBufferTimer = 0;
    this.isSliding = false;
    this.slideTimer = 0;
    this.slideVfxAccum = 0;
    this.coyoteTimer = 0;
    this.jumpsUsed = 0;
    this.jumpBufferTimer = 0;
    this.slideBufferTimer = 0;
    this.queuedSlide = false;
    this.apexHangRemaining = 0;
    this.landingTimer = 0;
    this.invulnTimer = 0;
    this.hitstopTimer = 0;
    this.stumbleTimer = 0;
    this.stumbleSlowTimer = 0;
    this.crashTimer = 0;
    this.secondChanceTimer = 0;
    this.revivesUsed = 0;
    this.secondChancePaused = false;
    this.headstartUsedThisRun = false;
    this.lastEmittedHeadstartReady = false;
    this.lastCrashCause = null;
    this.joltedObstacle = null;
    this.lastCrashedObstacle = null;

    // Reset MOTION_CONFIG stunt state
    this.lastJumpVariant = null;
    this.jumpVariantStreak = 0;
    this.activeJumpVariant = 'J1';
    this.activeJumpWasSuper = false;
    this.stuntBonusAwardedForJump = false;
    this.jumpFovBoost = 0;
    this.lastRollVariant = null;
    this.rollVariantStreak = 0;
    this.activeRollVariant = 'R1';
    this.rollDurationS = MOTION_CONFIG.roll.totalDurationS;
    this.rollElapsedS = 0;
    this.rollCamDip = 0;
    this.rollCamPullBack = 0;
    this.timeSinceLaneChangeS = 10;
    this.lastLaneChangeDir = 1;
    this.pendingSpringJump = false;
    this.pendingJumpToRollNoSquash = false;

    const searchParams =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;
    const previewChaserParam = searchParams?.get('previewChaser');
    if (previewChaserParam === '2') {
      this.sideHitStage = 2;
      this.chaserActive = true;
    } else if (previewChaserParam === '1') {
      this.sideHitStage = 1;
      this.chaserActive = true;
    } else {
      this.sideHitStage = 0;
      this.chaserActive = false;
    }
    this.chaserIntroTimer = 0;
    this.shadowConsumedCrash = false;
    this.chaserPositiveCounter = 0;
    this.chaserOutrunTimer = 0;
    this.chaserLabelShown = false;
    this.chaserLabelTimer = 0;
    this.nearMissPopups = [];
    this.camTrauma = 0;
    this.camShakeTimer = 0;
    this.camRoll = 0;
    this.camLandDip = 0;
    this.launchSeqTimer = 0;
    this.lastJumpWasFlip = false;
    this.styleFlipToast = null;
    this.powerSurgeTimer = 0;
    this.powerTrailAccum = 0;
    this.sledSparkAccum = 0;
    this.jetpackTrailAccum = 0;
    this.superShoeTrailAccum = 0;
    this.nearMissCooldown = 0;
    this.postFlightTouchdownTimer = 0;
    this.lastVehicleWarningS = -999;
    this.activeVehicleWarning = null;
    this.activeVehicleWarningTimer = 0;
    this.lastElevatedCoinDist = 0;
    this.lastSpawnedRowObstacles = [];
    this.lastSpawnedRowZ = 999;
    this.coinSweepQueue = [];
    this.safeLandingZone = null;
    this.flightDescentTimer = 0;
    this.flightDescentStartY = 0;
    this.playerChar.clearTransientEffects();
    this.distance = 0;
    this.runElapsedS = 0;
    this.lastPowerUpEndS = -999;
    this.lastCoinDist = 0;
    this.recentPatternActions = [];
    this.coinPulseId = 0;
    this.noCollisionDistance = 0;
    this.currentSpeed = BASE_START_SPEED;
    // B5: Welcoming 3.0s grace runway before first obstacles arrive
    const graceRunwayM = Math.ceil(
      BASE_START_SPEED * FAIRNESS_CONFIG.grace.runStartGraceS + 6
    );
    this.spawnZCursor = this.tutorialActive
      ? -Math.max(68, graceRunwayM)
      : -Math.max(58, graceRunwayM);
    this.lastPatternId = null;
    this.patternsSinceMoral = 0;
    this.lastSuperpowerId = null;
    // Gate first power-up strictly past 15-20s of normal running (~285m+)
    this.nextPowerUpDistance = Math.round(
      GAME_TUNING.speed.baseStartSpeed * GAME_TUNING.powerUps.firstSpawnMinTimeS + 15
    );
    const permMult = this.saveData.permanentMultiplier || 1.0;
    this.lastEffectiveMult = permMult;
    this.multiplierToast = null;
    this.multiplierIntroTimer = this.saveData.stats.totalRuns === 0 ? 7.0 : 0;
    this.moralState = {
      valuesScore: 0,
      streak: 0,
      longestStreak: 0,
      bestMultiplier: permMult,
      positiveCollected: 0,
      negativeCollected: 0,
      baseMultiplier: 1.0,
    };
    this.obstaclesAvoided = 0;
    this.negativeAvoided = 0;
    this.collisions = 0;
    this.runHonesty = 0;
    this.runTrustworthiness = 0;
    this.runKindness = 0;
    this.runCharity = 0;
    this.runQuizzesCorrect = 0;
    this.negativeSpeechHit = false;
    this.recentRunValues = [];
    this.positiveCountsById.clear();
    this.hitNegativeValues = [];
    this.activePowerUps.clear();
    this.recentFeedback = null;
    this.streakCelebration = null;
    this.vehicleWarnings = [];
    this.playerChar.root.position.set(0, 0, 0);
    this.chaser.root.visible = false;
    this.audio.setMusicDucked(false);

    this.spawnInitialHorizon();
  }

  private spawnQuadPoint(
    lane: LaneIndex,
    y: number,
    z: number,
    isSky = false
  ): void {
    const centerX = laneToX(lane);
    const hasDoubleCharity = this.activePowerUps.has('score_multiplier');
    const offsets = getDoubleCharityCoinOffsets(hasDoubleCharity);
    const hiddenByFlight = this.activePowerUps.has('flight') && !isSky;
    for (let k = 0; k < offsets.length; k++) {
      const id = this.nextEntityId++;
      this.activeQuadPoints.push({
        id,
        lane,
        x: centerX + offsets[k],
        y,
        baseY: y,
        z,
        rotY: (id * 0.45) % (Math.PI * 2),
        scale: 1,
        visible: !hiddenByFlight,
        showShadow: !isSky && y < 1.85,
        shadowY: 0,
        collected: false,
        isSky,
        doubled: hasDoubleCharity,
      });
    }
  }

  /**
   * Immediately converts all uncollected single coins ahead on the road into
   * parallel left & right pairs inside their same lane when «دبل الصدقة» activates.
   */
  private doubleExistingCoinsAhead(): void {
    const offsetX = GAME_TUNING.coins.doubleCharityOffsetX;
    const existingCount = this.activeQuadPoints.length;
    let sparklesEmitted = 0;

    for (let i = 0; i < existingCount; i++) {
      const qp = this.activeQuadPoints[i];
      if (qp.collected || qp.collecting || qp.doubled || qp.z > 1.2) continue;

      const centerX = laneToX(qp.lane);
      qp.x = centerX - offsetX;
      qp.doubled = true;

      const twinId = this.nextEntityId++;
      this.activeQuadPoints.push({
        id: twinId,
        lane: qp.lane,
        x: centerX + offsetX,
        y: qp.y,
        baseY: qp.baseY,
        z: qp.z,
        rotY: (twinId * 0.45) % (Math.PI * 2),
        scale: qp.scale,
        visible: qp.visible,
        showShadow: qp.showShadow,
        shadowY: qp.shadowY,
        collected: false,
        isSky: qp.isSky,
        doubled: true,
      });

      if (sparklesEmitted < 8 && qp.visible && qp.z > -42 && qp.z < -1.5) {
        sparklesEmitted++;
        this.emitVfx(centerX, qp.y, qp.z, 0xfacc15, 2, 1.4, 1.2, 0.36);
      }
    }

    this.coinRenderer.sync(this.activeQuadPoints);
  }

  private spawnSkyQuadTrail(startZ = -14): void {
    // Rich, sweeping high-altitude ribbon of gleaming golden coins for Jetpack Flight («طيران الإخلاص»)
    // Stops cleanly BEFORE the reserved Safe Landing Zone so the landing runway stays 100% clear!
    const lanes: LaneIndex[] = [-1, 0, 1];
    const startIdx = Math.max(0, lanes.indexOf(this.targetLane));
    const skyY = PLAYER_PHYSICS.flightAltitude + 0.55;
    const sequence: LaneIndex[] = [
      lanes[startIdx],
      lanes[(startIdx + 1) % 3],
      lanes[(startIdx + 2) % 3],
      lanes[(startIdx + 1) % 3],
      lanes[startIdx],
    ];
    let z = startZ;
    for (let seg = 0; seg < sequence.length; seg++) {
      const lane = sequence[seg];
      for (let k = 0; k < 6; k++) {
        const distAtCoin = this.distance + Math.abs(z);
        if (
          this.safeLandingZone &&
          distAtCoin >= this.safeLandingZone.startDistance - 10
        ) {
          return;
        }
        this.spawnQuadPoint(lane, skyY, z, true);
        z -= 3.5;
      }
    }
  }

  /**
   * Proactively sweeps any distant pre-spawned obstacles, coins, or moral emblems
   * that overlap the reserved Flight Safe Landing Zone so touchdown is 100% obstruction-free.
   */
  private clearEntitiesInSafeLandingZone(): void {
    if (!this.safeLandingZone) return;
    const zone = this.safeLandingZone;

    const minClearS = Math.max(0, zone.startDistance - this.distance - 6);
    const maxClearS = Math.max(0, zone.endDistance - this.distance + 6);
    this.trafficManager.clearRange(minClearS, maxClearS, (v) => {
      if (v.visualRef) this.releaseActiveObstacle(v.visualRef);
    });

    for (let i = this.activeObstacles.length - 1; i >= 0; i--) {
      const obs = this.activeObstacles[i];
      if (obs.managedByTraffic || obs.z >= -4) continue;
      const spec = OBSTACLE_SPECS[obs.kind];
      const obsDist = this.distance + Math.abs(obs.z);
      if (
        overlapsSafeLandingZone(
          obsDist - spec.length * 0.5 - 4,
          obsDist + spec.length * 0.5 + 4,
          zone
        )
      ) {
        this.entityGroup.remove(obs.mesh);
        this.obstaclePool.release(obs.kind, obs.mesh);
        this.activeObstacles.splice(i, 1);
      }
    }

    for (let i = this.activeQuadPoints.length - 1; i >= 0; i--) {
      const qp = this.activeQuadPoints[i];
      if (qp.collecting || qp.z >= -4) continue;
      const qpDist = this.distance + Math.abs(qp.z);
      if (overlapsSafeLandingZone(qpDist - 2, qpDist + 2, zone)) {
        this.activeQuadPoints.splice(i, 1);
      }
    }

    for (let i = this.activeMorals.length - 1; i >= 0; i--) {
      const m = this.activeMorals[i];
      if (m.z >= -4) continue;
      const mDist = this.distance + Math.abs(m.z);
      if (overlapsSafeLandingZone(mDist - 3, mDist + 3, zone)) {
        this.entityGroup.remove(m.mesh);
        this.activeMorals.splice(i, 1);
      }
    }
  }

  private spawnPatternQuadPoints(pattern: ObstaclePattern, baseZ: number): void {
    const hasHighJump = this.activePowerUps.has('high_jump');
    const spacing = GAME_TUNING.coins.spacingM;
    const lineCount = computeCoinLineCount();
    let farthestZ = baseZ;

    // 1. Rooftop coin trail + parabolic jump exit arc on bus_with_ramp
    const rampBus = pattern.obstacles.find((o) => o.kind === 'bus_with_ramp');
    if (rampBus) {
      const rampCount = Math.max(6, lineCount);
      for (let i = 0; i < rampCount; i++) {
        const cz = baseZ + rampBus.zOffset + 2.2 - i * 2.1;
        const cy = i === 0 ? 1.85 : i === 1 ? 2.95 : 3.62;
        this.spawnQuadPoint(rampBus.lane, cy, cz);
        if (cz < farthestZ) farthestZ = cz;
      }
      // Parabolic jump arc exiting off the back of the bus roof
      const roofExitZ = baseZ + rampBus.zOffset - 7.8;
      const exitArc = [
        { dz: -1.4, y: 3.95 },
        { dz: -3.4, y: 3.75 },
        { dz: -5.4, y: 2.95 },
        { dz: -7.4, y: 1.75 },
      ];
      for (const pt of exitArc) {
        const cz = roofExitZ + pt.dz;
        this.spawnQuadPoint(rampBus.lane, pt.y, cz);
        if (cz < farthestZ) farthestZ = cz;
      }
      this.lastCoinDist = Math.max(
        this.lastCoinDist,
        this.distance + Math.abs(farthestZ)
      );
      return;
    }

    // 2. Parabolic jump arc (5-7 coins) over low jumpable obstacle or pit
    const jumpObs = pattern.obstacles.find(
      (o) =>
        o.kind === 'low_barrier' ||
        o.kind === 'wooden_crates' ||
        o.kind === 'construction_barrier' ||
        o.kind === 'road_gap'
    );
    if (jumpObs) {
      const arcOffsets = hasHighJump
        ? [
            { dz: 5.0, y: 1.35 },
            { dz: 3.0, y: 2.35 },
            { dz: 1.0, y: 3.15 },
            { dz: -1.0, y: 3.15 },
            { dz: -3.0, y: 2.35 },
            { dz: -5.0, y: 1.35 },
          ]
        : [
            { dz: 5.2, y: 1.05 },
            { dz: 3.1, y: 1.65 },
            { dz: 1.2, y: 2.25 },
            { dz: 0.0, y: 2.45 },
            { dz: -1.2, y: 2.25 },
            { dz: -3.1, y: 1.65 },
            { dz: -5.2, y: 1.05 },
          ];
      for (const pt of arcOffsets) {
        const cz = baseZ + jumpObs.zOffset + pt.dz;
        this.spawnQuadPoint(jumpObs.lane, pt.y, cz);
        if (cz < farthestZ) farthestZ = cz;
      }
      this.lastCoinDist = Math.max(
        this.lastCoinDist,
        this.distance + Math.abs(farthestZ)
      );
      return;
    }

    // 3. Low slide trail (5-6 coins) guiding cleanly underneath overhead barrier or tunnel
    const slideObs = pattern.obstacles.find(
      (o) => o.kind === 'overhead_barrier' || o.kind === 'low_tunnel'
    );
    if (slideObs) {
      const slideCount = Math.min(6, Math.max(5, lineCount));
      const startOffset = ((slideCount - 1) * 0.5) * 2.05;
      for (let i = 0; i < slideCount; i++) {
        const cz = baseZ + slideObs.zOffset + startOffset - i * 2.05;
        this.spawnQuadPoint(slideObs.lane, 0.52, cz);
        if (cz < farthestZ) farthestZ = cz;
      }
      this.lastCoinDist = Math.max(
        this.lastCoinDist,
        this.distance + Math.abs(farthestZ)
      );
      return;
    }

    // 4. Clean safe-lane guiding coin stream (5-8 coins)
    const solidKinds: ObstacleKind[] = [
      'parked_vehicle',
      'moving_vehicle',
      'parked_bus',
      'moving_bus',
      'parked_truck',
      'moving_truck',
    ];
    const blockedLanes = new Set<LaneIndex>(
      pattern.obstacles
        .filter((o) => solidKinds.includes(o.kind))
        .map((o) => o.lane)
    );
    const openLanes = ([-1, 0, 1] as LaneIndex[]).filter(
      (l) => !blockedLanes.has(l)
    );
    const chosenLane =
      openLanes.length > 0
        ? openLanes[Math.floor(Math.random() * openLanes.length)]
        : 0;
    for (let i = 0; i < lineCount; i++) {
      const cz = baseZ - 3.5 - i * spacing;
      this.spawnQuadPoint(chosenLane, 1.05, cz);
      if (cz < farthestZ) farthestZ = cz;
    }
    this.lastCoinDist = Math.max(
      this.lastCoinDist,
      this.distance + Math.abs(farthestZ)
    );
  }

  /** Spawns a clean 5-7 coin breather line along a safe lane whenever the inter-pattern gap would exceed ~2.6s. */
  private spawnBridgeCoinLine(startZ: number, preferredLane: LaneIndex = 0): void {
    const count = Math.min(7, computeCoinLineCount());
    let farthestZ = startZ;
    for (let i = 0; i < count; i++) {
      const cz = startZ - i * GAME_TUNING.coins.spacingM;
      this.spawnQuadPoint(preferredLane, 1.05, cz);
      if (cz < farthestZ) farthestZ = cz;
    }
    this.lastCoinDist = Math.max(
      this.lastCoinDist,
      this.distance + Math.abs(farthestZ)
    );
  }

  private spawnInitialHorizon(): void {
    // Rhythmic welcoming coin streams right from second 1 (7 coins center + 6 coins guide)
    for (let i = 0; i < 7; i++) {
      this.spawnQuadPoint(0, 1.05, -10 - i * GAME_TUNING.coins.spacingM);
    }
    for (let i = 0; i < 6; i++) {
      this.spawnQuadPoint(0, 1.05, -34 - i * GAME_TUNING.coins.spacingM);
    }
    this.lastCoinDist = 47;

    // Only spawn an immediate preview superpower when explicitly requested via ?previewIcon=...
    // Normal runs strictly keep the first 15-20 seconds pure base running with NO early power-ups!
    const previewIconParam =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('previewIcon')
        : null;
    const matchedPreview = previewIconParam
      ? SUPERPOWER_MORAL_VALUES.find((v) => v.powerUp === previewIconParam)
      : undefined;
    if (matchedPreview) {
      const groupId = this.nextMoralGroupId++;
      const welcomeZ = -14;
      const lane: LaneIndex = 0;
      const mesh = this.builder.createMoralChoiceMesh(matchedPreview, 'orb');
      const x = laneToX(lane);
      mesh.position.set(x, 0, welcomeZ);
      this.entityGroup.add(mesh);
      this.activeMorals.push({
        id: this.nextEntityId++,
        groupId,
        lane,
        x,
        z: welcomeZ,
        value: matchedPreview,
        style: 'orb',
        mesh,
        collected: false,
        avoidedCounted: false,
      });
      this.recordRunValue(matchedPreview.id);
      this.lastSuperpowerId = matchedPreview.id;
    }

    // Populate subsequent fair patterns down to z = -195m
    while (this.spawnZCursor > -195) {
      this.spawnNextPattern();
    }
    this.updateMoralSignVisibility();
  }

  private recordRunValue(id: MoralCategory): void {
    if (!this.recentRunValues.includes(id)) {
      this.recentRunValues.push(id);
      if (this.recentRunValues.length > 10) {
        this.recentRunValues.shift();
      }
    }
  }

  private releaseActiveObstacle(obs: ActiveObstacle): void {
    this.entityGroup.remove(obs.mesh);
    this.obstaclePool.release(obs.kind, obs.mesh);
    const idx = this.activeObstacles.indexOf(obs);
    if (idx >= 0) {
      this.activeObstacles.splice(idx, 1);
    }
  }

  private getCameraFarOrFogEnd(): number {
    const fogFar =
      this.scene.fog instanceof THREE.Fog ? this.scene.fog.far : this.camera.far;
    return Math.max(this.camera.far, fogFar);
  }

  private spawnCoinsForValidatedRow(row: ValidatorRow, isFlying: boolean): void {
    if (isFlying) return;
    const lanes: LaneIndex[] = [-1, 0, 1];
    const rowZ = -row.s;
    const hasHighJump = this.activePowerUps.has('high_jump');
    let farthestZ = rowZ;

    // 1. Rooftop + exit arc for bus_with_ramp
    const rampLane = lanes.find((l) => row.obstacleKinds[l] === 'bus_with_ramp');
    if (rampLane !== undefined) {
      for (let i = 0; i < 6; i++) {
        const cz = rowZ + 2.2 - i * 2.1;
        const cy = i === 0 ? 1.85 : i === 1 ? 2.95 : 3.62;
        this.spawnQuadPoint(rampLane, cy, cz);
        if (cz < farthestZ) farthestZ = cz;
      }
      this.lastCoinDist = Math.max(
        this.lastCoinDist,
        this.distance + Math.abs(farthestZ)
      );
      return;
    }

    // 2. Parabolic jump arc over low jumpable obstacle or pit
    const lowLane = lanes.find(
      (l) => row.cells[l] === 'low' || row.cells[l] === 'pit'
    );
    if (lowLane !== undefined) {
      const arc = hasHighJump
        ? [
            { dz: 4.5, y: 1.35 },
            { dz: 2.3, y: 2.35 },
            { dz: 0, y: 3.1 },
            { dz: -2.3, y: 2.35 },
            { dz: -4.5, y: 1.35 },
          ]
        : [
            { dz: 4.6, y: 1.05 },
            { dz: 2.3, y: 1.75 },
            { dz: 0, y: 2.35 },
            { dz: -2.3, y: 1.75 },
            { dz: -4.6, y: 1.05 },
          ];
      for (const pt of arc) {
        const cz = rowZ + pt.dz;
        this.spawnQuadPoint(lowLane, pt.y, cz);
        if (cz < farthestZ) farthestZ = cz;
      }
      this.lastCoinDist = Math.max(
        this.lastCoinDist,
        this.distance + Math.abs(farthestZ)
      );
      return;
    }

    // 3. Low slide trail under overhead barrier / tunnel
    const overheadLane = lanes.find((l) => row.cells[l] === 'overhead');
    if (overheadLane !== undefined) {
      for (let i = 0; i < 5; i++) {
        const cz = rowZ + 4.1 - i * 2.05;
        this.spawnQuadPoint(overheadLane, 0.52, cz);
        if (cz < farthestZ) farthestZ = cz;
      }
      this.lastCoinDist = Math.max(
        this.lastCoinDist,
        this.distance + Math.abs(farthestZ)
      );
      return;
    }

    // 4. Breather / safe-lane guiding coin stream
    const coinLane =
      lanes.find((l) => row.cells[l] === 'coin') ??
      lanes.find((l) => row.cells[l] === 'empty') ??
      0;
    const count = row.isBreather ? 6 : 5;
    for (let i = 0; i < count; i++) {
      const cz = rowZ + 3.0 - i * GAME_TUNING.coins.spacingM;
      this.spawnQuadPoint(coinLane, 1.05, cz);
      if (cz < farthestZ) farthestZ = cz;
    }
    this.lastCoinDist = Math.max(
      this.lastCoinDist,
      this.distance + Math.abs(farthestZ)
    );
  }

  private spawnNextPattern(): void {
    const distAhead = this.distance + Math.abs(this.spawnZCursor);

    // Proactively leave the entire Flight Safe Landing Zone 100% clear of obstacles, coins, and emblems!
    if (overlapsSafeLandingZone(distAhead - 4, distAhead + 36, this.safeLandingZone)) {
      this.spawnZCursor -= 20;
      return;
    }

    const isFlying = this.activePowerUps.has('flight');
    const hasHighJump = this.activePowerUps.has('high_jump');
    const startS = Math.max(24, -this.spawnZCursor);
    const trafficAllowed =
      FAIRNESS_CONFIG.traffic.movingVehiclesEnabled &&
      !this.tutorialActive &&
      this.gracePeriodRemainingS <= 0 &&
      distAhead >= 115 &&
      !isFlying;

    // A6 + B1..B4: Generate a BFS-validated, guaranteed-solvable chunk aware of live TrafficManager vehicles
    const chunk = this.fairnessDirector.generateValidatedChunk({
      startS,
      rowCount: 4,
      playerSpeed: this.currentSpeed,
      distanceM: this.distance,
      startState: {
        lane: this.targetLane,
        lastAction: 'none',
        lockoutUntilS: 0,
        lastLaneChangeT: -10,
        lastLaneChangeDir: 0,
      },
      dynamicVehicles: this.trafficManager.getVehicles(),
      trafficEnabled: trafficAllowed,
    });

    const lanes: LaneIndex[] = [-1, 0, 1];

    // 1. Spawn static obstacles from validated rows (NEVER moving vehicles here — A1!)
    for (const row of chunk.rows) {
      const rowZ = -row.s;
      for (const lane of lanes) {
        const kind = row.obstacleKinds[lane];
        if (!kind) continue;
        // Skip slide-only overhead during active high_jump shoes if desired
        if (
          hasHighJump &&
          (kind === 'overhead_barrier' || kind === 'low_tunnel')
        ) {
          continue;
        }
        const mesh = this.obstaclePool.acquire(kind);
        const x = laneToX(lane);
        mesh.position.set(x, 0, rowZ);
        this.entityGroup.add(mesh);
        this.activeObstacles.push({
          id: this.nextEntityId++,
          kind,
          lane,
          x,
          z: rowZ,
          mesh,
          passed: false,
          hit: false,
          sideGrazed: false,
          warned: false,
          managedByTraffic: false,
        });
      }

      this.spawnCoinsForValidatedRow(row, isFlying);
    }

    // Record validated path waypoints for the Autoplay Bot (C4)
    for (const step of chunk.path) {
      this.plannedBotSteps.push({
        worldDist: this.distance + step.s,
        lane: step.lane,
        action: step.action,
      });
    }
    if (this.plannedBotSteps.length > 48) {
      this.plannedBotSteps.splice(0, this.plannedBotSteps.length - 48);
    }

    // Elevated aerial coin arcs during «قفزات التواضع» (high_jump)
    if (
      !isFlying &&
      hasHighJump &&
      distAhead - this.lastElevatedCoinDist >=
        GAME_TUNING.jumpShoes.elevatedCoinLineSpacingM
    ) {
      this.lastElevatedCoinDist = distAhead;
      const arcLane: LaneIndex = lanes[Math.floor(this.runRng() * 3)];
      const peakY = GAME_TUNING.jumpShoes.elevatedCoinArcHeight;
      const count = 6;
      for (let k = 0; k < count; k++) {
        const frac = k / (count - 1);
        const yArc = 1.55 + Math.sin(frac * Math.PI) * (peakY - 1.55);
        this.spawnQuadPoint(arcLane, yArc, -startS - 3 - k * 2.5);
      }
    }

    // A1 + A4 + A6: Spawn moving vehicles EXCLUSIVELY via TrafficManager on designated 'traffic' lanes
    // strictly beyond camera far / fog end + 20 units, checking clearance vs all vehicles & static spans!
    if (trafficAllowed) {
      const trafficLane = lanes.find((l) => chunk.laneModes[l] === 'traffic');
      if (trafficLane !== undefined && this.runRng() < 0.68) {
        const movingKinds: MovingVehicleKind[] = [
          'moving_vehicle',
          'moving_bus',
          'moving_truck',
        ];
        const kind = movingKinds[Math.floor(this.runRng() * movingKinds.length)];
        const staticSpans: StaticLaneSpan[] = this.activeObstacles
          .filter((o) => !o.managedByTraffic && o.lane === trafficLane && o.z < 0)
          .map((o) => ({
            lane: trafficLane,
            s: -o.z,
            length: OBSTACLE_SPECS[o.kind].length,
          }));

        const spawnRes = this.trafficManager.trySpawnVehicle({
          lane: trafficLane,
          kind,
          cameraFarOrFogEnd: this.getCameraFarOrFogEnd(),
          extraFarOffset: this.runRng() * 12,
          staticSpansInLane: staticSpans,
        });

        if (spawnRes.spawned && spawnRes.vehicle) {
          const v = spawnRes.vehicle;
          const mesh = this.obstaclePool.acquire(v.kind);
          const x = laneToX(v.lane);
          const z = -v.s;
          mesh.position.set(x, 0, z);
          this.entityGroup.add(mesh);
          const activeObs: ActiveObstacle = {
            id: this.nextEntityId++,
            kind: v.kind,
            lane: v.lane,
            x,
            z,
            mesh,
            passed: false,
            hit: false,
            sideGrazed: false,
            warned: false,
            managedByTraffic: true,
            trafficVehicleId: v.id,
          };
          v.visualRef = activeObs;
          this.activeObstacles.push(activeObs);
        }
      }
    }

    // Advance cursor past validated chunk
    const reactionDist = this.currentSpeed * computeReactionTime(this.currentSpeed);
    this.spawnZCursor = -(chunk.endS + reactionDist);
    this.patternsSinceMoral++;

    // 3. Rebalanced superpower spawns: NEVER before 17s elapsed, NEVER overlapping active power-ups,
    // and >= 12s cooldown after previous power-up expiry (~25-30% max uptime)
    const interPatternGap = computeInterPatternGap(distAhead, this.currentSpeed);
    const moralZ = this.spawnZCursor - 6;
    const moralDistAhead = this.distance + Math.abs(moralZ);
    const hasPendingPowerUpOnTrack = this.activeMorals.some(
      (m) => !m.collected && Boolean(m.value.powerUp) && m.z < 2
    );
    const allowSuperpower =
      !isFlying &&
      this.patternsSinceMoral >= 2 &&
      canSpawnPowerUpNow({
        runElapsedS: this.runElapsedS,
        lastPowerUpEndS: this.lastPowerUpEndS,
        hasActivePowerUp: this.activePowerUps.size > 0,
        hasPendingPowerUpOnTrack,
        distAhead: moralDistAhead,
        nextAllowedPowerUpDist: this.nextPowerUpDistance,
      });

    if (allowSuperpower) {
      this.patternsSinceMoral = 0;
      const morals = generateMoralDecisionSet(moralDistAhead, this.runRng, {
        allowSuperpower: true,
        lastSuperpowerId: this.lastSuperpowerId,
      });
      if (morals.length > 0) {
        const primaryGroupId = this.nextMoralGroupId++;
        const chainGroupId = this.nextMoralGroupId++;
        let farthestMoralZ = moralZ;
        let spawnedSuperId: MoralCategory | null = null;
        for (const m of morals) {
          const mesh = this.builder.createMoralChoiceMesh(m.value, m.style);
          const x = laneToX(m.lane);
          const z = moralZ + m.zOffset;
          if (z < farthestMoralZ) farthestMoralZ = z;
          mesh.position.set(x, 0, z);
          this.entityGroup.add(mesh);
          this.activeMorals.push({
            id: this.nextEntityId++,
            groupId: m.zOffset < -5 ? chainGroupId : primaryGroupId,
            lane: m.lane,
            x,
            z,
            value: m.value,
            style: m.style,
            mesh,
            collected: false,
            avoidedCounted: false,
          });
          if (m.value.isPositive) {
            this.recordRunValue(m.value.id);
          }
          if (m.value.powerUp) {
            spawnedSuperId = m.value.id;
          }
        }

        if (spawnedSuperId) {
          this.lastSuperpowerId = spawnedSuperId;
          this.nextPowerUpDistance =
            moralDistAhead + computeNextPowerUpSpacing(moralDistAhead, this.runRng);
        }

        // Leave clear space AFTER superpower emblems before the next obstacle
        this.spawnZCursor = farthestMoralZ - Math.max(13.5, interPatternGap + 1.5);
        return;
      }
    }

    // Guarantee continuous coin rhythm
    const cursorDistAfterGap = this.distance + Math.abs(this.spawnZCursor);
    const maxCoinGapM = computeMaxCoinGapMeters(this.currentSpeed);
    if (!isFlying && cursorDistAfterGap - this.lastCoinDist >= maxCoinGapM * 0.72) {
      const bridgeLane: LaneIndex = lanes[Math.floor(this.runRng() * 3)];
      this.spawnBridgeCoinLine(this.spawnZCursor + 6, bridgeLane);
    }
  }

  /**
   * Only reveal the Arabic text plaque for the SINGLE front-most unpassed moral gate set.
   */
  private updateMoralSignVisibility(): void {
    let frontGroupId: number | null = null;
    let closestZ = -Infinity;

    for (const item of this.activeMorals) {
      if (item.collected || item.z > 1.0) continue;
      if (item.z > closestZ) {
        closestZ = item.z;
        frontGroupId = item.groupId;
      }
    }

    for (const item of this.activeMorals) {
      const sign = item.mesh.getObjectByName('moralSign');
      if (sign) {
        sign.visible =
          frontGroupId !== null &&
          item.groupId === frontGroupId &&
          item.z > -95;
      }
    }
  }

  private advanceTutorial(action: 'lane' | 'jump' | 'slide' | 'gate'): void {
    if (!this.tutorialActive) return;
    if (this.tutorialStep === 'lane' && action === 'lane') {
      this.tutorialStep = 'jump';
      this.emitHud();
    } else if (this.tutorialStep === 'jump' && action === 'jump') {
      this.tutorialStep = 'slide';
      this.emitHud();
    } else if (this.tutorialStep === 'slide' && action === 'slide') {
      this.tutorialStep = 'gate';
      // Ensure a clear positive value gate is visible soon if none is close
      const hasUpcomingPos = this.activeMorals.some(
        (m) => !m.collected && m.value.isPositive && m.z < -8 && m.z > -65
      );
      if (!hasUpcomingPos && !this.activePowerUps.has('flight')) {
        const val = SUPERPOWER_MORAL_VALUES[0] ?? POSITIVE_MORAL_VALUES[0];
        const mesh = this.builder.createMoralChoiceMesh(val, 'orb');
        mesh.position.set(0, 0, -32);
        this.entityGroup.add(mesh);
        this.activeMorals.push({
          id: this.nextEntityId++,
          groupId: this.nextMoralGroupId++,
          lane: 0,
          x: 0,
          z: -32,
          value: val,
          style: 'orb',
          mesh,
          collected: false,
          avoidedCounted: false,
        });
        this.updateMoralSignVisibility();
      }
      this.emitHud();
    } else if (this.tutorialStep === 'gate' && action === 'gate') {
      this.completeTutorial();
    }
  }

  private completeTutorial(): void {
    this.tutorialActive = false;
    this.tutorialStep = 'done';
    if (!this.saveData.tutorialCompleted) {
      const updated = SaveManager.markTutorialCompleted(this.saveData);
      this.saveData = updated;
      this.callbacks.onSaveUpdated?.(updated);
    }
    this.emitHud();
  }

  public skipTutorial(): void {
    this.audio.playClick();
    this.completeTutorial();
  }

  public startRun(skipCountdown = false, forceTutorial = false): void {
    if (!skipCountdown) {
      this.audio.markUserGesture();
    }
    this.isCustomizeCamera = false;
    this.playerChar.root.rotation.y = 0;
    this.resetRunValues(forceTutorial);

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    // Immediate Anime Action Sprint-Launch (NO countdown timer!):
    // Instant full player control + explosive burst + sweeping rear camera ease-in
    this.playerAction = 'running';
    this.launchSeqTimer = 0.95;
    this.playerChar.triggerLaunchBurst();
    this.audio.playCountdown(true);
    this.audio.startAmbient();
    this.emitVfx(0, 0.25, 0.4, 0x2dd4bf, 14, 3.8, 2.2, 0.88);
    this.emitVfx(0, 0.18, 0.5, 0xfef08a, 10, 3.2, 1.8, 0.72);
    // Prime camera closer/lower so it sweeps cinematically into rear chase framing
    this.camPos.set(0, 2.75, 4.7);
    this.currentFov = (this.camera.aspect < 0.85 ? 68 : 58) + 8.5;
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();
    this.syncBodyState('playing');
    const urlParams =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;
    if (
      urlParams?.get('previewShadowLoss') === '1' ||
      urlParams?.get('previewShadowAbsorb') === '1'
    ) {
      const isMidAbsorb = urlParams.get('previewShadowAbsorb') === '1';
      this.sideHitStage = 2;
      this.chaserActive = true;
      this.shadowConsumedCrash = true;
      this.currentSpeed = 0;
      this.lastCrashCause = 'stumble';
      this.crashTimer = 8.0;
      this.playerAction = 'collision';
      this.playerChar.triggerShadowConsumption(
        !isMidAbsorb,
        isMidAbsorb ? 0.44 : undefined
      );
      this.chaser.update({
        dt: 0.016,
        elapsed: this.elapsedTime,
        active: true,
        playerX: this.playerX,
        playerY: this.playerY,
        playerZ: this.playerZ,
        surfaceY: this.currentFloorY,
        surfacePitch: 0,
        speed: 0,
        closeness: 1.35,
        intensity: 1.0,
        absorbProgress: this.playerChar.getShadowConsumeProgress(),
        overtaking: true,
      });
      this.syncBodyState('crashing');
    } else if (!this.chaserActive && !urlParams?.get('previewPower')) {
      // Subway Surfers run-start chase intro: «الغفلة» stalks behind at start then recedes smoothly
      this.chaserIntroTimer = 4.2;
    }

    const previewPower = urlParams?.get('previewPower') as PowerUpType | null;
    if (
      previewPower &&
      (previewPower === 'flight' ||
        previewPower === 'high_jump' ||
        previewPower === 'hoverboard' ||
        previewPower === 'score_multiplier' ||
        previewPower === 'magnet' ||
        previewPower === 'shield')
    ) {
      const pDef = POWERUP_DEFS[previewPower];
      this.activePowerUps.set(previewPower, {
        type: previewPower,
        remaining: pDef.duration,
        duration: pDef.duration,
      });
      if (previewPower === 'flight') {
        this.playerY = PLAYER_PHYSICS.flightAltitude;
        this.safeLandingZone = computeSafeLandingZone({
          currentDistance: this.distance,
          flightRemaining: pDef.duration,
          flightSpeed: Math.max(this.currentSpeed, BASE_START_SPEED * 1.15),
        });
        this.clearEntitiesInSafeLandingZone();
        for (const qp of this.activeQuadPoints) {
          if (!qp.isSky) qp.visible = false;
        }
        for (const m of this.activeMorals) m.mesh.visible = false;
        this.spawnSkyQuadTrail(-14);
        this.camPos.set(0, 4.95 + this.playerY * 0.78, 6.65);
        this.camLook.set(0, 1.65 + this.playerY * 0.74, -18);
      }
      // Pre-step simulation by 0.65s so mid-stride / mid-flight / hoverboard / x2 poses settle immediately
      this.launchSeqTimer = 0;
      for (let k = 0; k < 13; k++) {
        this.stepSimulation(0.05);
        this.updateCamera(0.05);
      }
    } else if (urlParams?.get('previewIcon')) {
      this.launchSeqTimer = 0;
      for (let k = 0; k < 10; k++) {
        this.stepSimulation(0.05);
        this.updateCamera(0.05);
      }
    }
    this.coinRenderer.sync(this.activeQuadPoints);
    this.emitHud();
  }

  public pause(): void {
    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;
    this.audio.stopAmbient();
    this.syncBodyState('paused');
    this.emitHud();
  }

  public resume(): void {
    if (this.gameState !== 'paused') return;
    this.audio.startAmbient();
    this.lastTimestamp = performance.now();
    this.syncBodyState('playing');
    this.emitHud();
  }

  public returnToMenu(): void {
    this.audio.setMusicDucked(false);
    this.audio.stopAmbient();
    this.clearRunEntities();
    this.activePowerUps.clear();
    this.safeLandingZone = null;
    this.flightDescentTimer = 0;
    this.postFlightTouchdownTimer = 0;
    this.nearMissCooldown = 0;
    this.launchSeqTimer = 0;
    this.playerChar.clearTransientEffects();
    this.playerAction = 'idle';
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 0;
    this.targetLane = 0;
    this.previousLane = 0;
    this.laneBufferDir = 0;
    this.laneBufferTimer = 0;
    this.isSliding = false;
    this.queuedSlide = false;
    this.slideVfxAccum = 0;
    this.jumpsUsed = 0;
    this.tutorialActive = false;
    this.tutorialStep = 'done';
    this.chaserActive = false;
    this.chaserIntroTimer = 0;
    this.chaserPositiveCounter = 0;
    this.chaserOutrunTimer = 0;
    this.sideHitStage = 0;
    this.shadowConsumedCrash = false;
    this.nearMissPopups = [];
    this.chaser.root.visible = false;
    this.playerChar.root.position.set(0, 0, 0);
    if (this.currentEnvironment !== this.saveData.selectedEnvironment) {
      this.buildEnvironment(this.saveData.selectedEnvironment);
    }
    this.syncBodyState('title');
    this.emitHud();
  }

  public activateHoverboard(): void {
    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;
    if (
      this.activePowerUps.has('hoverboard') ||
      this.activePowerUps.has('flight')
    ) {
      return;
    }
    if (this.saveData.hoverboardCharges <= 0) return;

    const updatedSave: SaveData = {
      ...this.saveData,
      hoverboardCharges: Math.max(0, this.saveData.hoverboardCharges - 1),
    };
    this.saveData = updatedSave;
    SaveManager.save(updatedSave);
    this.callbacks.onSaveUpdated?.(updatedSave);

    const def = POWERUP_DEFS.hoverboard;
    const hoverDur = getUpgradedPowerUpDuration(
      'hoverboard',
      this.saveData.skillUpgrades
    );
    this.activePowerUps.set('hoverboard', {
      type: 'hoverboard',
      remaining: hoverDur,
      duration: hoverDur,
    });
    this.audio.playHoverboard();
    this.vibrateDevice(25);
    this.powerSurgeTimer = 0.65;
    this.playerChar.triggerPowerActivationVfx(def.hex);
    this.emitVfx(
      this.playerX,
      this.playerY + 0.25,
      0,
      def.hex,
      16,
      3.6,
      2.2,
      0.9
    );
    this.emitVfx(
      this.playerX,
      this.playerY + 0.4,
      0,
      0xfef08a,
      8,
      2.8,
      2.8,
      0.7
    );
    this.emitHud();
  }

  private isHeadstartReady(): boolean {
    return (
      (this.gameState === 'playing' || this.gameState === 'recovering') &&
      !this.tutorialActive &&
      !this.headstartUsedThisRun &&
      this.runElapsedS <= HEADSTART_WINDOW_S &&
      this.distance < 110 &&
      this.saveData.headstartCharges > 0 &&
      !this.activePowerUps.has('flight')
    );
  }

  public activateHeadstart(): void {
    if (!this.isHeadstartReady()) return;
    const consumed = SaveManager.consumeHeadstart(this.saveData);
    if (!consumed.ok) return;

    this.saveData = consumed.next;
    this.callbacks.onSaveUpdated?.(consumed.next);
    this.headstartUsedThisRun = true;

    const flightLevel = this.saveData.skillUpgrades?.flight ?? 0;
    const headstartDuration = HEADSTART_BASE_DURATION_S + flightLevel * 0.75;
    const pDef = POWERUP_DEFS.flight;

    this.activePowerUps.set('flight', {
      type: 'flight',
      remaining: headstartDuration,
      duration: headstartDuration,
    });
    this.isSliding = false;
    this.slideTimer = 0;
    this.rollElapsedS = 0;
    this.rollCamDip = 0;
    this.rollCamPullBack = 0;
    this.queuedSlide = false;
    this.flightDescentTimer = 0;
    this.powerSurgeTimer = 0.65;

    this.safeLandingZone = computeSafeLandingZone({
      currentDistance: this.distance,
      flightRemaining: headstartDuration,
      flightSpeed: Math.max(this.currentSpeed, BASE_START_SPEED * 1.2),
    });
    this.clearEntitiesInSafeLandingZone();
    for (const qp of this.activeQuadPoints) {
      if (!qp.isSky) qp.visible = false;
    }
    for (const m of this.activeMorals) {
      m.mesh.visible = false;
    }
    this.spawnSkyQuadTrail(-14);

    this.playerChar.triggerPowerActivationVfx(pDef.hex);
    this.audio.playFlight();
    this.vibrateDevice(30);
    this.emitVfx(this.playerX, this.playerY + 0.9, 0, pDef.hex, 20, 4.8, 4.4, 1.05);
    this.emitVfx(this.playerX, this.playerY + 1.1, 0, 0xfbbf24, 14, 4.2, 4.8, 0.9);
    this.emitHud(true);
  }

  /**
   * Pauses the Second Chance countdown & automatically ducks background music
   * whenever the Values Question screen is displayed.
   */
  public setSecondChanceQuizOpen(open: boolean): void {
    this.secondChancePaused = open;
    this.audio.setMusicDucked(open);
    if (open && this.secondChanceTimer < 10) {
      this.secondChanceTimer = 12;
    }
  }

  /**
   * Multi-option revive:
   * - Stage 1 (revivesUsed === 0): Answer a Values Question correctly
   * - Stage 2 (revivesUsed === 1): Spend 25 from unified «رصيد القيم»
   * - Store Revive Ticket (up to MAX_TICKET_REVIVES_PER_RUN): Instant ticket revive
   * Resumes from the exact loss position, removes ONLY the immediate collided obstacle,
   * and activates «درع التوكل» (shield) for 8 seconds.
   */
  public reviveWithSecondChance(
    method: 'quiz' | 'values' | 'ticket' = 'quiz'
  ): void {
    if (this.gameState !== 'second_chance') return;
    if (method === 'ticket') {
      if (
        this.revivesUsed >= MAX_TICKET_REVIVES_PER_RUN ||
        this.saveData.reviveTickets <= 0
      ) {
        this.finalizeRun();
        return;
      }
      const consumed = SaveManager.consumeReviveTicket(this.saveData);
      if (!consumed.ok) {
        this.finalizeRun();
        return;
      }
      this.saveData = consumed.next;
      this.callbacks.onSaveUpdated?.(consumed.next);
    } else if (this.revivesUsed >= MAX_REVIVES_PER_RUN) {
      this.finalizeRun();
      return;
    }

    this.revivesUsed += 1;
    if (method === 'quiz') {
      this.runQuizzesCorrect += 1;
    }
    this.secondChancePaused = false;
    this.secondChanceTimer = 0;
    this.lastCrashCause = null;
    this.audio.setMusicDucked(false);

    // Clear ONLY any moving vehicle literally overlapping the player's body on revive
    this.trafficManager.clearAheadOnRevive(
      FAIRNESS_CONFIG.grace.reviveClearVehiclesAheadM,
      (v) => {
        if (v.visualRef) this.releaseActiveObstacle(v.visualRef);
      }
    );

    // Remove ONLY the exact collided obstacle (and any static obstacle directly intersecting the player's body)
    // so the runner continues right from the exact spot where they lost!
    const immediateMargin = FAIRNESS_CONFIG.grace.reviveImmediateClearMarginM;
    const crashedRef = this.lastCrashedObstacle;
    this.lastCrashedObstacle = null;
    this.joltedObstacle = null;
    for (let i = this.activeObstacles.length - 1; i >= 0; i--) {
      const obs = this.activeObstacles[i];
      if (obs.managedByTraffic) continue;
      const spec = OBSTACLE_SPECS[obs.kind];
      const halfLen = spec.length * 0.5;
      const sameLaneAsPlayer = Math.abs(obs.x - this.playerX) < LANE_WIDTH * 0.65;
      const overlapsPlayerSpot =
        sameLaneAsPlayer && Math.abs(obs.z) <= halfLen + immediateMargin;
      if (obs === crashedRef || overlapsPlayerSpot) {
        this.entityGroup.remove(obs.mesh);
        this.obstaclePool.release(obs.kind, obs.mesh);
        this.activeObstacles.splice(i, 1);
      }
    }
    this.gracePeriodRemainingS = FAIRNESS_CONFIG.grace.reviveGraceS;

    // Grant «درع التوكل» (Tawakkul Shield) for 8 seconds upon revive
    const shieldDuration = FAIRNESS_CONFIG.grace.reviveShieldDurationS;
    this.activePowerUps.set('shield', {
      type: 'shield',
      remaining: shieldDuration,
      duration: shieldDuration,
    });

    this.playerZ = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.currentFloorY = 0;
    this.isSliding = false;
    this.slideTimer = 0;
    this.rollElapsedS = 0;
    this.queuedSlide = false;
    this.jumpsUsed = 0;
    this.stumbleTimer = 0;
    this.stumbleSlowTimer = 0;
    this.chaserActive = false;
    this.chaserIntroTimer = 0;
    this.chaserPositiveCounter = 0;
    this.chaserOutrunTimer = 0;
    this.sideHitStage = 0;
    this.shadowConsumedCrash = false;
    this.playerChar.clearTransientEffects();
    // Brief settling invulnerability so runner resumes smoothly without losing the new 8s shield on frame 1
    this.invulnTimer = 0.75;
    this.playerAction = 'recovering';
    this.playerChar.root.position.set(this.playerX, 0, 0);

    this.audio.playRevive();
    this.audio.startAmbient();
    this.emitVfx(this.playerX, 1.1, 0, 0x2dd4bf, 22, 4.6, 4.2, 1.05);
    this.emitVfx(this.playerX, 1.15, 0, 0x38bdf8, 12, 3.8, 3.2, 0.9);
    this.lastTimestamp = performance.now();
    this.syncBodyState('recovering');
    this.emitHud(true);
  }

  public declineSecondChance(): void {
    if (this.gameState !== 'second_chance') return;
    this.secondChancePaused = false;
    this.audio.setMusicDucked(false);
    this.finalizeRun();
  }

  private performLaneShift(dir: -1 | 1): boolean {
    const next = shiftLane(this.targetLane, dir);
    if (next === this.targetLane) return false;

    this.previousLane = this.targetLane;
    this.targetLane = next;
    this.timeSinceLaneChangeS = 0;
    this.lastLaneChangeDir = dir;
    this.audio.playLaneSwitch();
    this.playerChar.triggerLaneCutVfx(dir);
    this.emitVfx(
      this.playerX - dir * 0.25,
      Math.max(0.1, this.playerY + 0.1),
      0.18,
      0xd8d3c8,
      5,
      2.4,
      1.1,
      0.58
    );
    this.advanceTutorial('lane');
    return true;
  }

  public inputMoveLeft(): void {
    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;
    // If still in the first half of a lane switch, queue smoothly so 1 swipe = 1 exact lane!
    const distToTarget = Math.abs(laneToX(this.targetLane) - this.playerX);
    if (distToTarget > 0.85) {
      this.laneBufferDir = -1;
      this.laneBufferTimer = MOTION_CONFIG.general.inputBufferS;
      return;
    }
    this.laneBufferDir = 0;
    this.laneBufferTimer = 0;
    this.performLaneShift(-1);
  }

  public inputMoveRight(): void {
    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;
    const distToTarget = Math.abs(laneToX(this.targetLane) - this.playerX);
    if (distToTarget > 0.85) {
      this.laneBufferDir = 1;
      this.laneBufferTimer = MOTION_CONFIG.general.inputBufferS;
      return;
    }
    this.laneBufferDir = 0;
    this.laneBufferTimer = 0;
    this.performLaneShift(1);
  }

  public inputJump(): void {
    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;
    if (this.activePowerUps.has('flight')) return;
    // B4: Roll -> Jump chaining within last 30% of roll triggers +10% Spring Jump (J1 or J3)!
    if (this.isSliding) {
      if (isSpringJumpCancelWindow(this.rollElapsedS, this.rollDurationS)) {
        this.pendingSpringJump = true;
      }
      this.isSliding = false;
      this.slideTimer = 0;
      this.rollElapsedS = 0;
      this.slideVfxAccum = 0;
      this.queuedSlide = false;
      this.slideBufferTimer = 0;
    }
    this.jumpBufferTimer = MOTION_CONFIG.general.inputBufferS;
  }

  private getUpcomingOverheadBarrierTravelS(): number {
    const safeSpeed = Math.max(8, this.currentSpeed);
    let maxTravelS = 0;
    for (const obs of this.activeObstacles) {
      if (obs.hit || obs.lane !== this.targetLane) continue;
      if (obs.kind !== 'overhead_barrier' && obs.kind !== 'low_tunnel') continue;
      if (obs.z > -18 && obs.z < 3.5) {
        const len = OBSTACLE_SPECS[obs.kind].length;
        const travelS = len / safeSpeed;
        // Treat low_tunnel (long overhead passage) as triggering R4 Low Slide
        const effectiveTravel =
          obs.kind === 'low_tunnel'
            ? Math.max(travelS, MOTION_CONFIG.roll.r4OverheadBarrierMinTravelS + 0.15)
            : travelS;
        if (effectiveTravel > maxTravelS) maxTravelS = effectiveTravel;
      }
    }
    return maxTravelS;
  }

  private startRoll(
    variant: RollVariant,
    durationS: number,
    isDiveRoll = false
  ): void {
    const hasHoverboard = this.activePowerUps.has('hoverboard');
    this.isSliding = true;
    this.activeRollVariant = variant;
    this.rollDurationS = durationS;
    this.slideTimer = durationS;
    this.rollElapsedS = 0;
    this.queuedSlide = false;
    this.slideBufferTimer = 0;

    // B1: Camera dip (-5% H, or -7% H for R3 dive) + pullback so >=85% model stays in frame
    const H = MOTION_CONFIG.general.characterHeightM;
    const dipRatio =
      variant === 'R3' || isDiveRoll
        ? MOTION_CONFIG.roll.diveCameraDipRatioH
        : MOTION_CONFIG.roll.cameraDipRatioH;
    this.rollCamDip = Math.max(this.rollCamDip, dipRatio * H);
    this.rollCamPullBack = MOTION_CONFIG.roll.cameraPullBackM;

    this.playerChar.triggerSlideSquash(
      isDiveRoll || variant === 'R3',
      durationS,
      variant,
      this.lastLaneChangeDir
    );
    if (hasHoverboard || variant === 'R4') {
      this.audio.playSlide();
    } else {
      this.audio.playRoll(isDiveRoll || variant === 'R3');
    }
    const isClassicSlide = variant === 'R4';
    const rollDustColor =
      variant === 'R3' ? 0xfde68a : variant === 'R2' ? 0xbae6fd : 0xd6d1c4;
    this.emitDustRing(
      this.playerX,
      this.playerY + 0.09,
      0.24,
      variant === 'R3' ? 1.2 : isClassicSlide ? 0.72 : 0.85,
      variant === 'R3' ? 8 : isClassicSlide ? 4 : 6,
      rollDustColor
    );
    if (!isClassicSlide) {
      this.emitVfx(
        this.playerX,
        this.playerY + 0.24,
        0.18,
        variant === 'R3' ? 0xfbbf24 : variant === 'R2' ? 0x38bdf8 : 0xf8fafc,
        variant === 'R3' ? 5 : 3,
        2.2,
        1.35,
        0.38
      );
    }
    this.advanceTutorial('slide');
  }

  private executeStuntJump(
    forcedVariant?: JumpVariant,
    overrideSuper = false
  ): void {
    const hasHighJump = overrideSuper || this.activePowerUps.has('high_jump');
    const isSpring = !forcedVariant && this.pendingSpringJump;
    this.pendingSpringJump = false;

    const baseVy = hasHighJump
      ? PLAYER_PHYSICS.highJumpVelocity
      : PLAYER_PHYSICS.jumpVelocity;
    const springMult = isSpring
      ? Math.sqrt(1 + MOTION_CONFIG.chaining.springJumpHeightBoostRatio)
      : 1;
    const vy = baseVy * springMult;

    this.playerVy = vy;
    this.jumpsUsed = 1;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.apexHangRemaining = MOTION_CONFIG.jump.apexHangS;
    this.isSliding = false;
    this.slideTimer = 0;
    this.rollElapsedS = 0;
    this.slideBufferTimer = 0;
    this.queuedSlide = false;
    this.pendingJumpToRollNoSquash = false;

    const gravUp = hasHighJump
      ? PLAYER_PHYSICS.highJumpGravity
      : PLAYER_PHYSICS.gravity;
    const gravDown = hasHighJump
      ? PLAYER_PHYSICS.highJumpGravityDown
      : PLAYER_PHYSICS.gravityDown;
    const predictedAirtime = predictJumpAirtime(
      vy,
      gravUp,
      gravDown,
      MOTION_CONFIG.jump.apexHangS
    );

    const clearingLowObstacle = this.activeObstacles.some(
      (o) =>
        !o.hit &&
        o.lane === this.targetLane &&
        o.z < 1.0 &&
        o.z > -GAME_TUNING.flips.obstacleClearLookaheadM &&
        (o.kind === 'low_barrier' ||
          o.kind === 'construction_barrier' ||
          o.kind === 'wooden_crates' ||
          o.kind === 'stone_block' ||
          o.kind === 'road_gap')
    );

    let chosenVariant: JumpVariant;
    if (forcedVariant) {
      chosenVariant = forcedVariant;
      this.lastJumpVariant = forcedVariant;
      this.jumpVariantStreak = 1;
    } else {
      const context: JumpVariantContext = isSpring
        ? 'spring'
        : hasHighJump
        ? 'super'
        : clearingLowObstacle
        ? 'low_obstacle'
        : 'normal';
      const pick = selectJumpVariant({
        context,
        predictedAirtimeS: predictedAirtime,
        lastVariant: this.lastJumpVariant,
        consecutiveCount: this.jumpVariantStreak,
        rng: this.runRng,
      });
      chosenVariant = pick.variant;
      this.lastJumpVariant = pick.variant;
      this.jumpVariantStreak = pick.nextConsecutiveCount;
    }

    this.activeJumpVariant = chosenVariant;
    this.activeJumpWasSuper = hasHighJump;
    this.stuntBonusAwardedForJump = false;
    this.jumpFovBoost = MOTION_CONFIG.jump.takeoffFovBoostDeg;

    const isFlipVariant = isStyleBonusJumpVariant(chosenVariant);
    const flipDir: 1 | -1 =
      chosenVariant === 'J5' || chosenVariant === 'J9' ? -1 : 1;
    const flipDur =
      chosenVariant === 'J5'
        ? MOTION_CONFIG.jump.backflipDurationS
        : Math.max(0.42, predictedAirtime * MOTION_CONFIG.jump.flipFinishFraction);

    this.lastJumpWasFlip = isFlipVariant;
    this.playerChar.triggerJumpSquash(
      isFlipVariant,
      hasHighJump,
      flipDir,
      flipDur,
      chosenVariant,
      predictedAirtime,
      isSpring
    );

    if (isSpring) {
      this.audio.playSpringPop(true);
      this.emitDustRing(this.playerX, this.playerY + 0.08, 0.06, 1.15, 11, 0x6ee7b7);
      this.emitVfx(this.playerX, this.playerY + 0.2, 0.1, 0xffd466, 12, 3.2, 3.2, 0.8);
    } else if (isFlipVariant) {
      this.audio.playFlipWhoosh(flipDir < 0);
      this.emitDustRing(this.playerX, this.playerY + 0.08, 0.06, 1.05, 10, 0xbae6fd);
      this.emitVfx(this.playerX, this.playerY + 0.22, 0.08, 0x7dd3fc, 9, 2.8, 3.0, 0.68);
      this.emitVfx(this.playerX, this.playerY + 0.18, 0.08, 0xfef08a, 5, 2.3, 2.5, 0.56);
    } else {
      // Crisp energetic takeoff dust ring + rising golden/sky air sparks on every normal & super jump
      this.emitDustRing(
        this.playerX,
        this.playerY + 0.07,
        0.08,
        hasHighJump ? 1.25 : 0.92,
        hasHighJump ? 12 : 8,
        hasHighJump ? 0xd8b4fe : 0xe7e2d4
      );
      this.emitVfx(
        this.playerX,
        this.playerY + 0.2,
        0.08,
        hasHighJump ? 0xc084fc : 0xfef08a,
        hasHighJump ? 10 : 6,
        hasHighJump ? 3.1 : 2.3,
        hasHighJump ? 3.4 : 2.4,
        hasHighJump ? 0.72 : 0.52
      );
    }
    this.jumpTrailAccum = 0;

    if (hasHighJump) {
      // «قفزات التواضع» Super-Jump Lane Coin Sweep
      const sweepSpanZ = Math.min(
        GAME_TUNING.jumpShoes.sweepMaxRangeM,
        predictedAirtime * this.currentSpeed +
          GAME_TUNING.jumpShoes.sweepAheadMarginM
      );
      const laneCoins = selectLaneSweepCoins(
        this.activeQuadPoints,
        this.targetLane,
        -sweepSpanZ,
        1.8
      );
      for (let ci = 0; ci < laneCoins.length; ci++) {
        const qp = laneCoins[ci];
        qp.collected = true;
        qp.showShadow = false;
        this.coinSweepQueue.push({
          qp,
          delay: ci * GAME_TUNING.jumpShoes.sweepStaggerDelayS,
          elapsed: 0,
          startX: qp.x,
          startY: qp.y,
          startZ: qp.z,
          launched: false,
          comboIndex: Math.min(12, ci),
        });
      }
      this.audio.playHighJump();
      this.emitVfx(this.playerX, this.playerY + 0.18, 0.1, 0xa855f7, 12, 3.2, 3.2, 0.85);
    } else {
      this.audio.playJump();
      this.emitVfx(
        this.playerX,
        this.playerY + 0.12,
        0.1,
        isFlipVariant ? 0xffd466 : 0xd8d3c8,
        isFlipVariant ? 8 : 6,
        2.4,
        2.0,
        0.7
      );
    }
    this.advanceTutorial('jump');
  }

  private awardStuntStyleBonus(variant: JumpVariant): void {
    if (
      this.stuntBonusAwardedForJump ||
      !MOTION_CONFIG.jump.styleBonusEnabled ||
      !isStyleBonusJumpVariant(variant)
    ) {
      return;
    }
    this.stuntBonusAwardedForJump = true;
    const bonus = MOTION_CONFIG.jump.styleBonusValues;
    this.moralState.valuesScore += bonus;
    this.coinPulseId += 1;
    this.audio.playStuntSparkle();
    this.styleFlipToast = {
      id: this.feedbackCounter++,
      isBackflip: variant === 'J5' || variant === 'J9',
      timestamp: performance.now(),
      labelAr: MOTION_CONFIG.jump.styleBonusLabelAr,
      bonusValues: bonus,
      variant,
    };
  }

  public inputSlide(): void {
    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;
    if (this.activePowerUps.has('flight')) return;

    const heightAboveFloor = this.playerY - this.currentFloorY;
    const gravDown = this.activePowerUps.has('high_jump')
      ? PLAYER_PHYSICS.highJumpGravityDown
      : PLAYER_PHYSICS.gravityDown;

    // B4: Jump -> Roll within last 0.15 s of descent cancels landing squash straight into R3 Dive Roll
    if (
      heightAboveFloor > 0.08 &&
      isJumpToRollWindow(this.playerVy, heightAboveFloor, gravDown)
    ) {
      this.pendingJumpToRollNoSquash = true;
    }

    // R3 Dive Roll fast-drop when airborne (2.5x fast-fall gravity + instant R3 on impact)
    const drop = applyAirborneFastDrop({
      playerY: this.playerY,
      floorY: this.currentFloorY,
      playerVy: this.playerVy,
    });
    if (drop.fastDropped) {
      this.playerVy = drop.vy;
      this.queuedSlide = drop.queuedSlide;
      this.slideBufferTimer = 0.52;
      this.jumpBufferTimer = 0;
      this.emitVfx(
        this.playerX,
        this.playerY + 0.35,
        0.1,
        0x38bdf8,
        5,
        2.0,
        -2.2,
        0.55
      );
      return;
    }

    // Immediate contextual Roll/Slide when grounded (R1..R5)
    if (heightAboveFloor <= 0.08) {
      const overheadTravelS = this.getUpcomingOverheadBarrierTravelS();
      const pick = selectRollVariant({
        isAirborne: false,
        timeSinceLaneChangeS: this.timeSinceLaneChangeS,
        overheadBarrierTravelS: overheadTravelS,
        bufferedAtLanding: false,
        lastVariant: this.lastRollVariant,
        consecutiveCount: this.rollVariantStreak,
        rng: this.runRng,
      });
      this.lastRollVariant = pick.variant;
      this.rollVariantStreak = pick.nextConsecutiveCount;
      this.startRoll(pick.variant, pick.durationS, false);
      return;
    }

    this.slideBufferTimer = MOTION_CONFIG.general.inputBufferS;
    this.queuedSlide = true;
  }

  // ============================================================================
  // HIDDEN QA DEBUG & SELF-TEST API (Long-Press Pause 1.5s)
  // ============================================================================

  public forceJumpVariant(variant: JumpVariant): void {
    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;
    if (this.activePowerUps.has('flight')) return;
    const needsSuperBoost = variant === 'J9' || variant === 'J7';
    if (this.playerY > this.currentFloorY + 0.25) {
      this.playerY = this.currentFloorY;
    }
    this.executeStuntJump(variant, needsSuperBoost);
    this.emitHud();
  }

  public forceRollVariant(variant: RollVariant): void {
    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;
    if (this.activePowerUps.has('flight')) return;
    const cfg = MOTION_CONFIG.roll;
    if (variant === 'R3') {
      // Lift slightly so the airborne dive into R3 Dive Roll is immediately visible
      if (this.playerY <= this.currentFloorY + 0.4) {
        this.playerY = this.currentFloorY + 1.15;
        this.playerVy = -14;
      }
      this.queuedSlide = true;
      this.pendingJumpToRollNoSquash = true;
      this.slideBufferTimer = 0.55;
      this.emitHud();
      return;
    }
    this.playerY = this.currentFloorY;
    this.playerVy = 0;
    const dur =
      variant === 'R4'
        ? cfg.r4DurationS
        : variant === 'R5'
        ? cfg.r5DurationS
        : cfg.totalDurationS;
    this.lastRollVariant = variant;
    this.rollVariantStreak = 1;
    this.startRoll(variant, dur, false);
    this.emitHud();
  }

  public setSeedAndRestart(seed: number): void {
    const cleanSeed = Number.isFinite(seed) && seed > 0 ? seed >>> 0 : generateRunSeed();
    this.customSeedOverride = cleanSeed;
    this.startRun(true, false);
  }

  public setDebugOverlayEnabled(enabled: boolean): void {
    this.debugOverlayEnabled = enabled;
    this.debugOverlayGroup.visible = enabled;
    if (enabled) {
      this.updateDebugOverlay();
    }
    this.emitHud();
  }

  public runFairnessSelfTestNow(): FairnessSelfTestResult {
    return runFairnessSelfTest(FAIRNESS_CONFIG.qa.selfTestRows, this.runSeed, true);
  }

  public setAutoplayBot(
    enabled: boolean,
    speedMult: number = FAIRNESS_CONFIG.qa.autoplayDefaultSpeedMult
  ): void {
    this.autoplayBotEnabled = enabled;
    this.autoplaySpeedMult = Math.max(1, Math.min(6, Math.round(speedMult)));
    if (enabled) {
      this.autoplayElapsedS = 0;
      this.autoplayNearMisses = 0;
    }
    this.emitHud();
  }

  private initDebugOverlay(): void {
    this.debugOverlayGroup.visible = false;
    this.debugOverlayGroup.name = 'fairnessDebugOverlay';

    // 3-lane reference rails extending ahead to -150m
    const railMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.7,
    });
    const lanes: LaneIndex[] = [-1, 0, 1];
    for (const lane of lanes) {
      const x = laneToX(lane);
      const pts = [new THREE.Vector3(x, 0.08, 12), new THREE.Vector3(x, 0.08, -150)];
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      this.debugOverlayGroup.add(new THREE.Line(geom, railMat));
    }

    // Pool of 16 reusable wireframe boxes for moving vehicles & static hazards
    const unitBoxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const boxMat = new THREE.LineBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 16; i++) {
      const seg = new THREE.LineSegments(unitBoxEdges, boxMat);
      seg.visible = false;
      this.debugOverlayGroup.add(seg);
      this.debugVehicleBoxes.push(seg);
    }

    // Pool of 12 inter-vehicle headway gap bars (green >= minGap, red < minGap)
    for (let i = 0; i < 12; i++) {
      const geom = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.25, 0),
        new THREE.Vector3(0, 0.25, -1),
      ]);
      const mat = new THREE.LineBasicMaterial({ color: 0x22c55e });
      const line = new THREE.Line(geom, mat);
      line.visible = false;
      this.debugOverlayGroup.add(line);
      this.debugGapLines.push(line);
    }
  }

  private updateDebugOverlay(): void {
    if (!this.debugOverlayEnabled) return;
    const vehicles = this.trafficManager.getVehicles();
    let boxIdx = 0;

    for (const v of vehicles) {
      if (boxIdx >= this.debugVehicleBoxes.length) break;
      const box = this.debugVehicleBoxes[boxIdx++];
      const spec = OBSTACLE_SPECS[v.kind];
      box.visible = true;
      box.scale.set(v.width, spec.height, v.length);
      box.position.set(laneToX(v.lane), spec.height * 0.5, -v.s);
    }
    for (let i = boxIdx; i < this.debugVehicleBoxes.length; i++) {
      this.debugVehicleBoxes[i].visible = false;
    }

    // Draw headway gap lines between consecutive vehicles per lane
    let lineIdx = 0;
    const lanes: LaneIndex[] = [-1, 0, 1];
    for (const lane of lanes) {
      const laneVehs = vehicles
        .filter((v) => v.lane === lane)
        .sort((a, b) => a.s - b.s);
      for (let i = 0; i < laneVehs.length - 1; i++) {
        if (lineIdx >= this.debugGapLines.length) break;
        const leader = laneVehs[i];
        const follower = laneVehs[i + 1];
        const gap =
          follower.s - follower.length * 0.5 - (leader.s + leader.length * 0.5);
        const line = this.debugGapLines[lineIdx++];
        line.visible = true;
        const pos = line.geometry.attributes.position as THREE.BufferAttribute;
        const x = laneToX(lane);
        pos.setXYZ(0, x, 0.35, -(leader.s + leader.length * 0.5));
        pos.setXYZ(1, x, 0.35, -(follower.s - follower.length * 0.5));
        pos.needsUpdate = true;
        (line.material as THREE.LineBasicMaterial).color.setHex(
          gap >= FAIRNESS_CONFIG.traffic.minGap ? 0x22c55e : 0xef4444
        );
      }
    }
    for (let i = lineIdx; i < this.debugGapLines.length; i++) {
      this.debugGapLines[i].visible = false;
    }
  }

  /**
   * C4: Automated validator-aware Autoplay Bot that reads upcoming hazards & TrafficManager
   * vehicles, shifts to open lanes, jumps low barriers/pits, and rolls under overheads.
   */
  private stepAutoplayBot(dt: number): void {
    if (!this.autoplayBotEnabled) return;
    this.autoplayElapsedS += dt;

    // Look ahead up to 1.05s of road travel for immediate hazards
    const lookAheadM = Math.max(12, this.currentSpeed * 0.82);
    const lanes: LaneIndex[] = [-1, 0, 1];

    const scoreLane = (lane: LaneIndex): { safe: boolean; action: 'none' | 'jump' | 'roll'; dist: number } => {
      let closestDist = Infinity;
      let needed: 'none' | 'jump' | 'roll' = 'none';
      for (const obs of this.activeObstacles) {
        if (obs.hit || obs.lane !== lane) continue;
        const spec = OBSTACLE_SPECS[obs.kind];
        const frontDist = -obs.z - spec.length * 0.5;
        const backDist = -obs.z + spec.length * 0.5;
        if (backDist < -0.5 || frontDist > lookAheadM) continue;
        if (obs.kind === 'bus_with_ramp') continue;
        if (
          obs.kind === 'low_barrier' ||
          obs.kind === 'construction_barrier' ||
          obs.kind === 'wooden_crates' ||
          obs.kind === 'stone_block' ||
          obs.kind === 'road_gap'
        ) {
          if (frontDist < closestDist) {
            closestDist = frontDist;
            needed = 'jump';
          }
        } else if (obs.kind === 'overhead_barrier' || obs.kind === 'low_tunnel') {
          if (frontDist < closestDist) {
            closestDist = frontDist;
            needed = 'roll';
          }
        } else {
          return { safe: false, action: 'none', dist: Math.max(0, frontDist) };
        }
      }
      return { safe: true, action: needed, dist: closestDist };
    };

    const currentEval = scoreLane(this.targetLane);
    if (!currentEval.safe) {
      // Pick the safest reachable lane (prefer adjacent lane with largest clearance)
      const candidates = lanes
        .filter((l) => l !== this.targetLane)
        .map((l) => ({ lane: l, eval: scoreLane(l), step: Math.abs(l - this.targetLane) }))
        .filter((c) => c.eval.safe)
        .sort((a, b) => a.step - b.step || b.eval.dist - a.eval.dist);

      if (candidates.length > 0) {
        const dest = candidates[0].lane;
        if (dest < this.targetLane) this.inputMoveLeft();
        else if (dest > this.targetLane) this.inputMoveRight();
      }
    } else if (currentEval.action === 'jump' && currentEval.dist < this.currentSpeed * 0.34) {
      if (this.playerY <= this.currentFloorY + 0.08) {
        this.inputJump();
      }
    } else if (currentEval.action === 'roll' && currentEval.dist < this.currentSpeed * 0.36) {
      if (!this.isSliding) {
        this.inputSlide();
      }
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.repeat) return;
    this.audio.markUserGesture();

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.gameState === 'playing' || this.gameState === 'recovering') {
        e.preventDefault();
        this.pause();
      } else if (this.gameState === 'paused') {
        e.preventDefault();
        this.resume();
      }
      return;
    }

    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;

    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        this.inputMoveLeft();
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        this.inputMoveRight();
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        e.preventDefault();
        this.inputJump();
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        this.inputSlide();
        break;
      case 'KeyH':
      case 'ShiftLeft':
      case 'ShiftRight':
        e.preventDefault();
        this.activateHoverboard();
        break;
      case 'KeyR':
        e.preventDefault();
        this.activateHeadstart();
        break;
    }
  }

  private handleTouchStart(e: TouchEvent): void {
    if (this.gameState !== 'playing' && this.gameState !== 'recovering') return;
    if (e.touches.length === 0) return;
    // Allow HUD buttons (Pause, Mute, Skip Tutorial) to work cleanly without interception
    if (isInteractiveUiTarget(e.target)) return;
    e.preventDefault();
    this.audio.markUserGesture();
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
    this.touchActive = true;
    this.touchMoved = false;
  }

  private handleTouchMove(e: TouchEvent): void {
    if (!this.touchActive || e.touches.length === 0) return;
    e.preventDefault();
    const dx = e.touches[0].clientX - this.touchStartX;
    const dy = e.touches[0].clientY - this.touchStartY;
    // Responsive 24px swipe threshold — ignores accidental micro-taps while feeling instant
    const threshold = 24;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    this.touchActive = false;
    this.touchMoved = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) this.inputMoveLeft();
      else this.inputMoveRight();
    } else {
      if (dy < 0) this.inputJump();
      else this.inputSlide();
    }
  }

  private handleTouchEnd(): void {
    if (
      !this.touchMoved &&
      (this.gameState === 'playing' || this.gameState === 'recovering')
    ) {
      const now = performance.now();
      if (now - this.lastTapTime <= 300) {
        this.lastTapTime = 0;
        this.activateHoverboard();
      } else {
        this.lastTapTime = now;
      }
    }
    this.touchActive = false;
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTimestamp) / 1000);
    this.lastTimestamp = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsedTime += dt;

    // Subtle impact jolt animation on collided obstacle
    if (this.joltedObstacle) {
      this.joltedObstacle.timer -= dt;
      if (this.joltedObstacle.timer <= 0) {
        this.joltedObstacle.mesh.position.x = this.joltedObstacle.baseX;
        this.joltedObstacle.mesh.position.z = this.joltedObstacle.baseZ;
        this.joltedObstacle = null;
      } else {
        const k = this.joltedObstacle.timer / 0.25;
        this.joltedObstacle.mesh.position.x =
          this.joltedObstacle.baseX + Math.sin(this.elapsedTime * 55) * 0.08 * k;
        this.joltedObstacle.mesh.position.z =
          this.joltedObstacle.baseZ - 0.14 * k;
      }
    }

    if (this.gameState === 'countdown') {
      this.countdownTimer -= dt;
      const cInt = Math.ceil(this.countdownTimer / 0.8);
      if (cInt !== this.lastCountdownInt && cInt > 0) {
        this.lastCountdownInt = cInt;
        this.audio.playCountdown(false);
        this.emitHud();
      }
      if (this.countdownTimer <= 0) {
        this.audio.playCountdown(true);
        this.audio.startAmbient();
        this.playerAction = 'running';
        this.syncBodyState('playing');
        this.emitHud();
      }
      this.updatePlayerVisuals(dt, 0);
      this.updateCamera(dt);
    } else if (
      this.gameState === 'playing' ||
      this.gameState === 'recovering'
    ) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else if (this.autoplayBotEnabled) {
        const subSteps = Math.max(1, this.autoplaySpeedMult);
        for (let s = 0; s < subSteps; s++) {
          if (this.gameState !== 'playing' && this.gameState !== 'recovering') break;
          this.stepAutoplayBot(dt);
          this.stepSimulation(dt);
        }
      } else {
        this.stepSimulation(dt);
      }
      this.updateDebugOverlay();
      this.particles.update(dt);
      this.updateCamera(dt);
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 1 / 12) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    } else if (this.gameState === 'crashing') {
      // Clear crash recoil & fall before Second Chance or Summary
      this.crashTimer -= dt;
      if (this.playerY > 0) {
        this.playerVy -= PLAYER_PHYSICS.gravity * dt;
        this.playerY = Math.max(0, this.playerY + this.playerVy * dt);
        this.playerChar.root.position.y = this.playerY;
      }
      this.particles.update(dt);
      this.updatePlayerVisuals(dt, 0);
      const crashSurface = computeChaserSurface(
        { x: this.chaser.root.position.x, z: this.chaser.root.position.z },
        this.currentFloorY,
        this.activeObstacles
      );
      this.chaser.update({
        dt,
        elapsed: this.elapsedTime,
        active: this.chaserActive,
        playerX: this.playerX,
        playerY: this.playerY,
        playerZ: this.playerZ,
        surfaceY: crashSurface.y,
        surfacePitch: crashSurface.pitch,
        speed: 0,
        closeness: computeChaserCloseness(
          this.sideHitStage,
          this.chaserPositiveCounter
        ),
        intensity: computeGhaflaShadowIntensity(
          this.sideHitStage,
          this.chaserPositiveCounter
        ),
        absorbProgress: this.playerChar.getShadowConsumeProgress(),
        overtaking: this.shadowConsumedCrash,
      });
      this.updateCamera(dt);
      if (this.crashTimer <= 0) {
        if (this.shadowConsumedCrash) {
          // After the full blackout halt & slow dramatic fall pause, open the final run summary directly
          this.finalizeRun();
        } else {
          const canOfferQuizRevive = this.revivesUsed === 0;
          const canOfferValuesRevive =
            this.revivesUsed === 1 &&
            this.saveData.valuesBalance >= SECOND_CHANCE_VALUES_COST;
          const canOfferTicketRevive =
            this.saveData.reviveTickets > 0 &&
            this.revivesUsed < MAX_TICKET_REVIVES_PER_RUN;

          if (
            canOfferQuizRevive ||
            canOfferValuesRevive ||
            canOfferTicketRevive
          ) {
            this.secondChanceTimer = SECOND_CHANCE_DURATION_S;
            this.secondChancePaused = false;
            this.syncBodyState('second_chance');
            this.emitHud();
          } else {
            this.finalizeRun();
          }
        }
      }
    } else if (this.gameState === 'second_chance') {
      if (!this.secondChancePaused) {
        this.secondChanceTimer -= dt;
        if (this.secondChanceTimer <= 0) {
          this.finalizeRun();
        }
      }
      this.particles.update(dt);
      this.updatePlayerVisuals(dt, 0);
      const scSurface = computeChaserSurface(
        { x: this.chaser.root.position.x, z: this.chaser.root.position.z },
        this.currentFloorY,
        this.activeObstacles
      );
      this.chaser.update({
        dt,
        elapsed: this.elapsedTime,
        active: this.chaserActive,
        playerX: this.playerX,
        playerY: this.playerY,
        playerZ: this.playerZ,
        surfaceY: scSurface.y,
        surfacePitch: scSurface.pitch,
        speed: 0,
        closeness: computeChaserCloseness(
          this.sideHitStage,
          this.chaserPositiveCounter
        ),
        intensity: computeGhaflaShadowIntensity(
          this.sideHitStage,
          this.chaserPositiveCounter
        ),
        absorbProgress: this.playerChar.getShadowConsumeProgress(),
        overtaking: this.shadowConsumedCrash,
      });
      this.updateCamera(dt);
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.1) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    } else if (this.gameState === 'gameover') {
      this.particles.update(dt);
      this.updatePlayerVisuals(dt, 0);
      const goSurface = computeChaserSurface(
        { x: this.chaser.root.position.x, z: this.chaser.root.position.z },
        this.currentFloorY,
        this.activeObstacles
      );
      this.chaser.update({
        dt,
        elapsed: this.elapsedTime,
        active: this.chaserActive,
        playerX: this.playerX,
        playerY: this.playerY,
        playerZ: this.playerZ,
        surfaceY: goSurface.y,
        surfacePitch: goSurface.pitch,
        speed: 0,
        closeness: computeChaserCloseness(
          this.sideHitStage,
          this.chaserPositiveCounter
        ),
        intensity: computeGhaflaShadowIntensity(
          this.sideHitStage,
          this.chaserPositiveCounter
        ),
        absorbProgress: this.playerChar.getShadowConsumeProgress(),
        overtaking: this.shadowConsumedCrash,
      });
      this.updateCamera(dt);
    } else {
      if (this.gameState === 'title') {
        this.updatePlayerVisuals(dt, 0);
        for (const seg of this.segments) {
          const sways = seg.userData.swayMeshes as THREE.Object3D[] | undefined;
          if (sways && sways.length > 0) {
            for (let k = 0; k < sways.length; k++) {
              const obj = sways[k];
              const phase = (obj.userData.swayPhase as number) || 0;
              obj.rotation.z = Math.sin(this.elapsedTime * 1.45 + phase) * 0.028;
              obj.rotation.x = Math.cos(this.elapsedTime * 1.1 + phase * 0.7) * 0.014;
            }
          }
        }
      }
      this.updateCamera(dt);
    }

    this.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.skyDomeMat.uniforms.uTime.value = this.elapsedTime;
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private stepSimulation(dt: number): void {
    this.runElapsedS += dt;
    this.timeSinceLaneChangeS += dt;
    if (this.gracePeriodRemainingS > 0) {
      this.gracePeriodRemainingS = Math.max(0, this.gracePeriodRemainingS - dt);
    }
    if (this.multiplierIntroTimer > 0) {
      this.multiplierIntroTimer = Math.max(0, this.multiplierIntroTimer - dt);
    }

    // 1. Update active power-ups & detect expiry to start >=12s cooldown
    const wasFlying = this.activePowerUps.has('flight');
    const activeSet = new Set<PowerUpType>();
    for (const [type, entry] of this.activePowerUps.entries()) {
      entry.remaining -= dt;
      if (entry.remaining <= 0) {
        this.activePowerUps.delete(type);
        this.lastPowerUpEndS = this.runElapsedS;
      } else {
        activeSet.add(type);
      }
    }
    const isFlying = activeSet.has('flight');
    const hasHoverboard = activeSet.has('hoverboard');
    const hasHighJump = activeSet.has('high_jump');

    // Keep Flight Safe Landing Zone continuously calibrated & obstacle-free while flying
    const activeFlightEntry = this.activePowerUps.get('flight');
    if (isFlying && activeFlightEntry) {
      this.safeLandingZone = computeSafeLandingZone({
        currentDistance: this.distance,
        flightRemaining: activeFlightEntry.remaining,
        flightSpeed: this.currentSpeed,
      });
      this.clearEntitiesInSafeLandingZone();
    } else if (
      this.safeLandingZone &&
      this.distance > this.safeLandingZone.endDistance
    ) {
      this.safeLandingZone = null;
    }

    if (wasFlying && !isFlying) {
      // Smooth Jetpack-assisted descent into the pre-cleared Safe Landing Zone
      this.flightDescentTimer = this.flightDescentDuration;
      this.flightDescentStartY = Math.max(this.playerY, 0.5);
      this.invulnTimer = Math.max(
        this.invulnTimer,
        this.flightDescentDuration + POST_FLIGHT_OBSTACLE_DELAY_S
      );
      this.playerVy = 0;
      // Clear leftover high-altitude sky coins and restore upcoming non-safe-zone ground items
      for (let i = this.activeQuadPoints.length - 1; i >= 0; i--) {
        const qp = this.activeQuadPoints[i];
        if (qp.isSky && !qp.collecting) {
          this.activeQuadPoints.splice(i, 1);
        } else if (!qp.isSky && qp.z < -8) {
          qp.visible = true;
        }
      }
      for (const m of this.activeMorals) {
        if (m.z < -8) m.mesh.visible = true;
      }
    }

    if (this.postFlightTouchdownTimer > 0) {
      this.postFlightTouchdownTimer = Math.max(
        0,
        this.postFlightTouchdownTimer - dt
      );
    }
    if (this.nearMissCooldown > 0) {
      this.nearMissCooldown = Math.max(0, this.nearMissCooldown - dt);
    }
    this.updateX2CoinPopups(dt);

    if (this.launchSeqTimer > 0) {
      this.launchSeqTimer = Math.max(0, this.launchSeqTimer - dt);
    }

    if (this.powerSurgeTimer > 0) {
      this.powerSurgeTimer = Math.max(0, this.powerSurgeTimer - dt);
    }

    // Fiery Red / Orange / Golden-Yellow Jetpack exhaust trails shooting strictly from the REAR nozzles!
    if (isFlying || this.flightDescentTimer > 0) {
      this.jetpackTrailAccum += dt;
      if (this.jetpackTrailAccum >= 0.036) {
        this.jetpackTrailAccum = 0;
        const thrustScale = isFlying
          ? 0.85
          : 0.35 + (this.flightDescentTimer / this.flightDescentDuration) * 0.48;
        this.emitVfx(
          this.playerX - 0.14,
          this.playerY + 0.92,
          0.62,
          0xef4444,
          1,
          0.65,
          -1.4,
          thrustScale
        );
        this.emitVfx(
          this.playerX + 0.14,
          this.playerY + 0.92,
          0.62,
          0xf97316,
          1,
          0.65,
          -1.4,
          thrustScale * 0.95
        );
        this.emitVfx(
          this.playerX + (Math.random() - 0.5) * 0.22,
          this.playerY + 0.96,
          0.56,
          0xfef08a,
          1,
          0.45,
          -0.9,
          thrustScale * 0.72
        );
        // Subtle trailing smoke wisps behind rear thruster flame
        if (Math.random() < 0.55) {
          this.emitVfx(
            this.playerX + (Math.random() - 0.5) * 0.28,
            this.playerY + 0.88,
            0.88,
            0xdbe4ee,
            1,
            0.7,
            -0.35,
            thrustScale * 0.65
          );
        }
      }
    } else {
      this.jetpackTrailAccum = 0;
    }

    // Glowing footstep / aerial jump energy trail for «التواضع» Giant Super-Sneakers
    if (hasHighJump && !isFlying) {
      this.superShoeTrailAccum += dt;
      if (this.superShoeTrailAccum >= 0.065) {
        this.superShoeTrailAccum = 0;
        const trailHex = this.playerY > this.currentFloorY + 0.2 ? 0xfef08a : 0xa855f7;
        this.emitVfx(
          this.playerX + (Math.random() - 0.5) * 0.26,
          this.playerY + 0.12,
          0.32,
          trailHex,
          1,
          0.85,
          0.75,
          0.58
        );
      }
    } else {
      this.superShoeTrailAccum = 0;
    }

    // Continuous subtle empowerment energy sparkles while any superpower is active
    const primaryPowerHex = this.getPrimaryActivePowerHex();
    if (primaryPowerHex !== null) {
      this.powerTrailAccum += dt;
      if (this.powerTrailAccum >= 0.085) {
        this.powerTrailAccum = 0;
        this.emitVfx(
          this.playerX + (Math.random() - 0.5) * 0.45,
          this.playerY + (isFlying ? 0.9 : 0.45),
          0.38,
          primaryPowerHex,
          2,
          1.4,
          1.2,
          0.55
        );
      }
    } else {
      this.powerTrailAccum = 0;
    }

    if (this.stumbleTimer > 0) {
      this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    }
    if (this.stumbleSlowTimer > 0) {
      this.stumbleSlowTimer = Math.max(0, this.stumbleSlowTimer - dt);
    }

    // 2. Smooth gradual speed curve (respects optional Slow Training Speed accessibility toggle)
    const slowSpeed =
      this.saveData.settings.slowTrainingSpeed || this.tutorialActive;
    this.currentSpeed = computeRunningSpeed(
      this.distance,
      activeSet,
      this.stumbleSlowTimer > 0,
      slowSpeed
    );
    const forwardDelta = this.currentSpeed * dt;
    this.distance += forwardDelta;
    if (this.collisions === 0) {
      this.noCollisionDistance = this.distance;
    }

    // Smooth 3-5 second Zone transitions (sky, fog, directional sun & hemisphere fill)
    const targetZone = getZoneForDistance(
      this.distance,
      this.startingEnvironment
    );
    this.currentZoneDef = targetZone;
    const zoneBlendRate = 3.0 / GAME_TUNING.readability.zoneTransitionDurationS; // ~4.0s to 95% blend
    const envBlend = 1 - Math.exp(-zoneBlendRate * dt);
    if (this.scene.background instanceof THREE.Color) {
      _targetSkyColor.setHex(targetZone.skyColor);
      this.scene.background.lerp(_targetSkyColor, envBlend);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      _targetFogColor.setHex(targetZone.fogColor);
      this.scene.fog.color.lerp(_targetFogColor, envBlend);
      this.scene.fog.near += (targetZone.fogNear - this.scene.fog.near) * envBlend;
      this.scene.fog.far += (targetZone.fogFar - this.scene.fog.far) * envBlend;
    }
    // Smoothly blend procedural gradient sky dome across zone transitions
    _targetSkyColor.setHex(targetZone.skyColor).multiplyScalar(0.76);
    this.skyDomeMat.uniforms.uTopColor.value.lerp(_targetSkyColor, envBlend);
    _targetFogColor.setHex(targetZone.fogColor);
    this.skyDomeMat.uniforms.uHorizonColor.value.lerp(_targetFogColor, envBlend);
    _targetSunColor.setHex(targetZone.sunColor);
    this.skyDomeMat.uniforms.uSunColor.value.lerp(_targetSunColor, envBlend);
    this.skyDomeMat.uniforms.uTime.value = this.elapsedTime;
    this.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.khartoumHorizon.visible = targetZone.id !== 'desert_road';
    const nileTex = this.textures.getNileWaterTexture();
    nileTex.offset.y = (nileTex.offset.y + dt * 0.12) % 1;

    this.keyLight.color.lerp(_targetSunColor, envBlend);
    this.keyLight.intensity +=
      (targetZone.sunIntensity - this.keyLight.intensity) * envBlend;
    _targetHemiSky.setHex(targetZone.hemiSky);
    _targetHemiGround.setHex(targetZone.hemiGround);
    this.hemiLight.color.lerp(_targetHemiSky, envBlend);
    this.hemiLight.groundColor.lerp(_targetHemiGround, envBlend);
    this.hemiLight.intensity +=
      (targetZone.hemiIntensity - this.hemiLight.intensity) * envBlend;

    // Keep directional key light & shadow frustum centered on the player
    this.keyLight.position.set(this.playerX + 16, 28, this.playerZ + 14);
    this.keyLight.target.position.set(this.playerX, 0, this.playerZ - 6);
    this.keyLight.target.updateMatrixWorld();

    // 3. Recovery invulnerability timer
    if (this.invulnTimer > 0) {
      this.invulnTimer -= dt;
      if (this.invulnTimer <= 0 && this.gameState === 'recovering') {
        this.syncBodyState('playing');
      }
    }

    // 4. Snappy smooth Lerp lane switching (identical agility on ground & mid-air, extra crisp on hoverboard)
    const desiredX = laneToX(this.targetLane);
    const lerpRate = hasHoverboard
      ? PLAYER_PHYSICS.hoverboardLerpRate
      : PLAYER_PHYSICS.laneSwitchLerpRate;
    const prevX = this.playerX;
    const laneAlpha = 1 - Math.exp(-lerpRate * dt);
    this.playerX = THREE.MathUtils.clamp(
      prevX + (desiredX - prevX) * laneAlpha,
      -3.4,
      3.4
    );
    if (Math.abs(desiredX - this.playerX) < 0.006) {
      this.playerX = desiredX;
      this.lateralVel = 0;
    } else {
      // Analytical FPS-independent lateral velocity so body banking stays identical at any framerate
      this.lateralVel = (desiredX - this.playerX) * lerpRate;
    }

    if (this.laneBufferTimer > 0 && this.laneBufferDir !== 0) {
      this.laneBufferTimer = Math.max(0, this.laneBufferTimer - dt);
      if (Math.abs(desiredX - this.playerX) <= 0.65) {
        const buffered = this.laneBufferDir;
        this.laneBufferDir = 0;
        this.laneBufferTimer = 0;
        this.performLaneShift(buffered);
      }
    }

    // Hoverboard dynamic carving sparks when banking hard across lanes
    if (
      hasHoverboard &&
      !isFlying &&
      this.playerY <= this.currentFloorY + 0.16 &&
      Math.abs(this.lateralVel) > 2.4
    ) {
      this.sledSparkAccum += dt;
      if (this.sledSparkAccum >= 0.045) {
        this.sledSparkAccum = 0;
        const sparkSide = this.lateralVel > 0 ? -0.26 : 0.26;
        this.emitVfx(
          this.playerX + sparkSide,
          this.playerY + 0.08,
          0.42,
          0x2dd4bf,
          2,
          1.9,
          1.2,
          0.52
        );
        this.emitVfx(
          this.playerX + sparkSide,
          this.playerY + 0.08,
          0.46,
          0xfef08a,
          1,
          1.5,
          1.0,
          0.44
        );
      }
    } else {
      this.sledSparkAccum = 0;
    }

    // 5. Compute walkable floor height (ground, bus ramp, or bus/truck rooftop)
    this.currentFloorY =
      isFlying || this.flightDescentTimer > 0
        ? 0
        : computeSupportFloorY(
            { x: this.playerX, y: this.playerY, z: 0 },
            this.activeObstacles
          );

    // 6. Jetpack Flight, Smooth Jetpack Descent, OR Crisp Dynamic Jump & Slide physics
    if (isFlying) {
      const targetAlt = PLAYER_PHYSICS.flightAltitude;
      const prevY = this.playerY;
      this.playerY += (targetAlt - this.playerY) * (1 - Math.exp(-6.8 * dt));
      this.playerVy = (this.playerY - prevY) / Math.max(dt, 0.001);
      this.isSliding = false;
      this.slideTimer = 0;
      this.jumpsUsed = 0;
      this.flightDescentTimer = 0;
    } else if (this.flightDescentTimer > 0) {
      // Silky smooth ease-in-out Jetpack descent onto the Safe Landing Zone
      this.flightDescentTimer = Math.max(0, this.flightDescentTimer - dt);
      const t = 1 - this.flightDescentTimer / this.flightDescentDuration;
      const smoothT = t * t * (3 - 2 * t);
      const prevY = this.playerY;
      this.playerY =
        this.flightDescentStartY * (1 - smoothT) + this.currentFloorY * smoothT;
      this.playerVy = (this.playerY - prevY) / Math.max(dt, 0.001);
      this.isSliding = false;
      this.slideTimer = 0;
      this.jumpsUsed = 0;
      if (this.flightDescentTimer <= 0) {
        this.playerY = this.currentFloorY;
        this.playerVy = 0;
        this.landingTimer = 0.16;
        this.camLandDip = Math.min(0.24, this.camLandDip + 0.18);
        this.playerChar.triggerLandSquash();
        this.audio.playLand();
        // Exact 0.75-second post-touchdown obstacle delay: sweep any obstacle closer than 0.75s runway
        this.postFlightTouchdownTimer = POST_FLIGHT_OBSTACLE_DELAY_S;
        this.invulnTimer = Math.max(this.invulnTimer, POST_FLIGHT_OBSTACLE_DELAY_S);
        const exactSafeDist = this.currentSpeed * POST_FLIGHT_OBSTACLE_DELAY_S + 2.0;
        for (let oi = this.activeObstacles.length - 1; oi >= 0; oi--) {
          const obs = this.activeObstacles[oi];
          if (obs.z < 2 && obs.z > -exactSafeDist) {
            this.entityGroup.remove(obs.mesh);
            this.obstaclePool.release(obs.kind, obs.mesh);
            this.activeObstacles.splice(oi, 1);
          }
        }
        this.emitVfx(
          this.playerX,
          this.playerY + 0.1,
          0.1,
          0xfde68a,
          10,
          3.1,
          1.8,
          0.74
        );
      }
    } else {
      const heightAboveFloor = this.playerY - this.currentFloorY;
      if (heightAboveFloor <= 0.05 && this.playerVy <= 0.5) {
        this.playerY = this.currentFloorY;
        this.playerVy = 0;
        this.coyoteTimer = MOTION_CONFIG.general.coyoteTimeS;
        this.jumpsUsed = 0;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        const jumpRes = tryConsumeJump({
          playerY: this.playerY,
          floorY: this.currentFloorY,
          coyoteTimer: this.coyoteTimer,
          jumpsUsed: this.jumpsUsed,
          highJumpActive: hasHighJump,
          hoverboardActive: hasHoverboard,
        });
        if (jumpRes.jumped) {
          this.executeStuntJump();
        }
      }

      if (this.slideBufferTimer > 0) {
        this.slideBufferTimer = Math.max(0, this.slideBufferTimer - dt);
        if (this.playerY <= this.currentFloorY + 0.08) {
          const overheadTravelS = this.getUpcomingOverheadBarrierTravelS();
          const pick = selectRollVariant({
            isAirborne: false,
            timeSinceLaneChangeS: this.timeSinceLaneChangeS,
            overheadBarrierTravelS: overheadTravelS,
            bufferedAtLanding: true,
            lastVariant: this.lastRollVariant,
            consecutiveCount: this.rollVariantStreak,
            rng: this.runRng,
          });
          this.lastRollVariant = pick.variant;
          this.rollVariantStreak = pick.nextConsecutiveCount;
          this.startRoll(pick.variant, pick.durationS, false);
        }
      }

      if (this.isSliding) {
        this.slideTimer -= dt;
        this.rollElapsedS += dt;
        this.slideVfxAccum += dt;
        if (this.slideVfxAccum >= 0.075) {
          this.slideVfxAccum = 0;
          const isClassicSlide = this.activeRollVariant === 'R4';
          const rollColor =
            this.activeRollVariant === 'R3'
              ? 0xfde68a
              : this.activeRollVariant === 'R2'
              ? 0xbae6fd
              : 0xd8d3c8;
          this.emitVfx(
            this.playerX + (Math.random() - 0.5) * 0.36,
            this.playerY + 0.1,
            0.34,
            rollColor,
            isClassicSlide ? 1 : 2,
            1.8,
            0.95,
            0.38
          );
          if (Math.random() < (isClassicSlide ? 0.12 : 0.22)) {
            this.emitVfx(
              this.playerX + (Math.random() - 0.5) * 0.28,
              this.playerY + 0.14,
              0.28,
              this.activeRollVariant === 'R2' ? 0x7dd3fc : 0xfef08a,
              1,
              2.1,
              1.15,
              0.28
            );
          }
        }
        if (this.slideTimer <= 0) {
          const endedClassicSlide = this.activeRollVariant === 'R4';
          this.isSliding = false;
          this.rollElapsedS = 0;
          this.slideVfxAccum = 0;
          // Subtle end-of-roll dust puff as runner springs back into stride
          if (!hasHoverboard) {
            this.emitDustRing(
              this.playerX,
              this.playerY + 0.08,
              0.12,
              endedClassicSlide ? 0.65 : 0.78,
              endedClassicSlide ? 3 : 5,
              0xe2ddd2
            );
            if (!endedClassicSlide) {
              this.emitVfx(this.playerX, this.playerY + 0.24, 0.12, 0xfef08a, 2, 1.8, 1.2, 0.3);
            }
          }
        }
      }

      const wasAirborne = this.playerY > this.currentFloorY + 0.02;
      if (wasAirborne || this.playerVy > 0) {
        // FPS-independent fixed-substep midpoint jump physics with R3 2.5x fast-fall gravity
        const isFastDrop =
          this.queuedSlide || this.slideBufferTimer > 0 || this.playerVy < -16;
        const gravUp = this.activeJumpWasSuper
          ? PLAYER_PHYSICS.highJumpGravity
          : PLAYER_PHYSICS.gravity;
        const gravDown = this.activeJumpWasSuper
          ? PLAYER_PHYSICS.highJumpGravityDown
          : PLAYER_PHYSICS.gravityDown;
        const r3FastFallGrav = Math.max(
          PLAYER_PHYSICS.fastFallGravity,
          gravUp * MOTION_CONFIG.roll.r3FastFallGravityMult
        );

        const jumpStep = stepVerticalJumpPhysics(
          { y: this.playerY, vy: this.playerVy },
          dt,
          {
            floorY: this.currentFloorY,
            gravityUp: gravUp,
            gravityDown: gravDown,
            isFastDrop,
            fastFallGravity: r3FastFallGrav,
            apexTransitionBandVy: GAME_TUNING.physics.apexTransitionBandVy,
            apexGravityFactor: MOTION_CONFIG.jump.apexGravityScale,
          }
        );

        this.playerY = jumpStep.y;
        this.playerVy = jumpStep.vy;

        // Subtle crisp mid-air sparkle / wind trail during jump ascent & apex
        if (!jumpStep.landed && this.playerY > this.currentFloorY + 0.35 && this.playerVy > -3.5) {
          this.jumpTrailAccum += dt;
          if (this.jumpTrailAccum >= 0.055) {
            this.jumpTrailAccum = 0;
            const trailHex = this.activeJumpWasSuper
              ? 0xc084fc
              : this.lastJumpWasFlip
              ? 0x7dd3fc
              : 0xfef08a;
            this.emitVfx(
              this.playerX + (Math.random() - 0.5) * 0.44,
              this.playerY + 0.25,
              0.24,
              trailHex,
              2,
              1.6,
              1.1,
              0.38
            );
          }
        }

        if (jumpStep.landed) {
          this.jumpTrailAccum = 0;
          this.jumpsUsed = 0;
          this.apexHangRemaining = 0;
          const fromSupermanDive = this.activeJumpVariant === 'J7';
          const isDiveRollLanding =
            fromSupermanDive || this.queuedSlide || this.slideBufferTimer > 0;
          const skipLandingSquash =
            this.pendingJumpToRollNoSquash || fromSupermanDive;
          this.pendingJumpToRollNoSquash = false;

          // Award «أداء مميز» +5 Values upon clean completion of J4/J5/J6/J9 if not yet awarded at apex
          if (isStyleBonusJumpVariant(this.activeJumpVariant)) {
            this.awardStuntStyleBonus(this.activeJumpVariant);
          }

          const H = MOTION_CONFIG.general.characterHeightM;
          this.landingTimer = skipLandingSquash
            ? 0
            : MOTION_CONFIG.jump.landingSquashS;
          const dipTarget = isDiveRollLanding
            ? MOTION_CONFIG.roll.diveCameraDipRatioH * H
            : MOTION_CONFIG.jump.landingCameraDipRatioH * H;
          this.camLandDip = Math.max(this.camLandDip, dipTarget);
          this.audio.playLand();
          this.emitDustRing(
            this.playerX,
            this.playerY + 0.09,
            0,
            isDiveRollLanding ? 1.42 : 1.12,
            isDiveRollLanding ? 15 : 12,
            isDiveRollLanding ? 0xe7e2d4 : 0xe2ddd2
          );
          this.emitVfx(
            this.playerX,
            this.playerY + 0.16,
            0.06,
            this.activeJumpWasSuper ? 0xd8b4fe : 0xfef08a,
            isDiveRollLanding ? 8 : 6,
            2.6,
            1.8,
            0.44
          );

          // B4 & A3: Auto-dive into R3 on J7 Superman Dive or Jump->Roll chaining
          if (isDiveRollLanding) {
            const pick = selectRollVariant({
              isAirborne: true,
              fromSupermanDive,
              timeSinceLaneChangeS: this.timeSinceLaneChangeS,
              overheadBarrierTravelS: 0,
              bufferedAtLanding: false,
              lastVariant: this.lastRollVariant,
              consecutiveCount: this.rollVariantStreak,
              rng: this.runRng,
            });
            this.lastRollVariant = pick.variant;
            this.rollVariantStreak = pick.nextConsecutiveCount;
            this.startRoll(pick.variant, pick.durationS, true);
          } else {
            this.playerChar.triggerLandSquash(jumpStep.impactSpeed);
          }
          this.activeJumpWasSuper = false;
        }
      }
    }

    if (this.landingTimer > 0) {
      this.landingTimer = Math.max(0, this.landingTimer - dt);
    }

    // Derive PlayerActionState
    if (isFlying || this.flightDescentTimer > 0.12) {
      this.playerAction = 'flying';
    } else if (this.playerY > this.currentFloorY + 0.08) {
      this.playerAction = this.playerVy > 0 ? 'jumping' : 'falling';
    } else if (this.isSliding) {
      this.playerAction = 'sliding';
    } else if (hasHoverboard) {
      this.playerAction = 'hoverboard';
    } else if (this.landingTimer > 0) {
      this.playerAction = 'landing';
    } else if (Math.abs(this.lateralVel) > 2.2) {
      this.playerAction = 'lane_changing';
    } else if (this.invulnTimer > 0) {
      this.playerAction = 'recovering';
    } else {
      this.playerAction = 'running';
    }

    this.playerChar.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.updatePlayerVisuals(dt, this.currentSpeed);

    // Update 3D Stalking Chaser «الغفلة»:
    // - Appears stalking behind player at run start & on stumbles, receding cleanly off-screen during clean running
    if (this.chaserIntroTimer > 0) {
      this.chaserIntroTimer = Math.max(0, this.chaserIntroTimer - dt);
    }
    if (this.chaserActive && !this.shadowConsumedCrash && !isFlying) {
      this.chaserOutrunTimer += dt;
      const outrunCheck = computeGhaflaOutrunState(
        this.chaserOutrunTimer,
        GHAFLA_OUTRUN_DURATION_S
      );
      if (outrunCheck.cleared) {
        this.sideHitStage = 0;
        this.chaserActive = false;
        this.chaserPositiveCounter = 0;
        this.chaserOutrunTimer = 0;
      }
    }
    const isIntroChase = !this.chaserActive && this.chaserIntroTimer > 0 && !isFlying;
    const introProgress = isIntroChase ? 1 - this.chaserIntroTimer / 4.2 : 0;
    const outrunState = computeGhaflaOutrunState(
      this.chaserOutrunTimer,
      GHAFLA_OUTRUN_DURATION_S
    );
    const chaserCloseness = isIntroChase
      ? 0.72
      : computeChaserCloseness(this.sideHitStage, this.chaserPositiveCounter);
    const chaserIntensity = isIntroChase
      ? 0.52
      : computeGhaflaShadowIntensity(this.sideHitStage, this.chaserPositiveCounter);
    const chaserSurface = computeChaserSurface(
      { x: this.chaser.root.position.x, z: this.chaser.root.position.z },
      this.currentFloorY,
      this.activeObstacles
    );
    const chaserVisibleNow = (this.chaserActive || isIntroChase) && !isFlying;
    if (chaserVisibleNow && !this.chaserLabelShown) {
      this.chaserLabelShown = true;
      this.chaserLabelTimer = GAME_TUNING.chaser.firstAppearanceLabelS;
    }
    if (this.chaserLabelTimer > 0) {
      this.chaserLabelTimer = Math.max(0, this.chaserLabelTimer - dt);
    }
    this.chaser.update({
      dt,
      elapsed: this.elapsedTime,
      active: chaserVisibleNow,
      playerX: this.playerX,
      playerY: this.playerY,
      playerZ: this.playerZ,
      surfaceY: chaserSurface.y,
      surfacePitch: chaserSurface.pitch,
      speed: this.currentSpeed,
      closeness: chaserCloseness,
      intensity: chaserIntensity,
      outrunLagZ: isIntroChase ? introProgress * 5.2 : outrunState.extraLagZ,
      outrunFade: isIntroChase
        ? Math.min(1, this.chaserIntroTimer / 1.35)
        : outrunState.fadeFactor,
      absorbProgress: this.playerChar.getShadowConsumeProgress(),
      overtaking: this.shadowConsumedCrash || this.sideHitStage >= 2,
    });

    // 7. Scroll & recycle pooled boulevard segments for 500m zone transitions (zero mid-run allocations!)
    let minSegZ = Infinity;
    for (const seg of this.segments) {
      seg.position.z += forwardDelta;
      if (seg.position.z < minSegZ) minSegZ = seg.position.z;
      const sways = seg.userData.swayMeshes as THREE.Object3D[] | undefined;
      if (sways && sways.length > 0) {
        for (let k = 0; k < sways.length; k++) {
          const obj = sways[k];
          const phase = (obj.userData.swayPhase as number) || 0;
          obj.rotation.z = Math.sin(this.elapsedTime * 1.65 + phase) * 0.032;
          obj.rotation.x = Math.cos(this.elapsedTime * 1.25 + phase * 0.7) * 0.018;
        }
      }
    }
    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      if (seg.position.z > SEGMENT_LENGTH + 18) {
        const nextZ = minSegZ - SEGMENT_LENGTH;
        if (seg.userData.envId !== targetZone.id) {
          this.envGroup.remove(seg);
          this.segmentPool.release(seg);
          const fresh = this.segmentPool.acquire(targetZone.id);
          this.segmentCounter++;
          fresh.position.z = nextZ;
          this.envGroup.add(fresh);
          this.segments[i] = fresh;
        } else {
          seg.position.z = nextZ;
        }
        minSegZ = nextZ;
      }
    }

    // 8. Advance spawn cursor & populate fair patterns ahead
    this.spawnZCursor += forwardDelta;
    while (this.spawnZCursor > -195) {
      this.spawnNextPattern();
    }

    // 9. Update TrafficManager (sole owner of moving vehicles — A1..A8) & Static Obstacles
    const hasShield = activeSet.has('shield');
    const hasSpeedBoost = activeSet.has('speed_boost');
    const hasSecondChancePU = activeSet.has('second_chance');

    this.trafficManager.update(dt, this.currentSpeed, {
      onDespawn: (v: ManagedVehicle<ActiveObstacle>) => {
        if (v.visualRef) {
          this.releaseActiveObstacle(v.visualRef);
        }
      },
    });

    // Sync TrafficManager vehicle positions & pulse oncoming headlights
    const headlightPulse = 1.6 + Math.sin(this.elapsedTime * 18) * 1.4;
    for (const v of this.trafficManager.getVehicles()) {
      const obs = v.visualRef;
      if (!obs) continue;
      obs.z = -v.s;
      obs.mesh.position.z = obs.z;
      if (v.s > 6 && v.s < 85) {
        obs.mesh.traverse((child) => {
          if (child.name === 'warningHeadlight' && child instanceof THREE.Mesh) {
            const mat = child.material as THREE.MeshStandardMaterial;
            if (mat && 'emissiveIntensity' in mat) {
              mat.emissiveIntensity = headlightPulse;
            }
          }
        });
      }
    }

    // Advance static obstacle positions FIRST so ramp/rooftop support is 100% synchronized before collision checks
    for (let i = 0; i < this.activeObstacles.length; i++) {
      const obs = this.activeObstacles[i];
      if (!obs.managedByTraffic) {
        obs.z += this.currentSpeed * dt;
        obs.mesh.position.z = obs.z;
      }
    }

    // Re-sync walkable ramp/vehicle roof elevation AFTER advancing obstacle Z (eliminates 1-frame ramp/roof desync!)
    if (!isFlying && this.flightDescentTimer <= 0) {
      const syncedFloorY = computeSupportFloorY(
        { x: this.playerX, y: this.playerY, z: 0 },
        this.activeObstacles
      );
      if (syncedFloorY > this.currentFloorY) {
        this.currentFloorY = syncedFloorY;
        if (this.playerY < syncedFloorY && this.playerVy <= 2.5) {
          this.playerY = syncedFloorY;
          if (this.playerVy < 0) this.playerVy = 0;
          this.playerChar.root.position.y = this.playerY;
        }
      }
    }

    for (let i = this.activeObstacles.length - 1; i >= 0; i--) {
      const obs = this.activeObstacles[i];
      const spec = OBSTACLE_SPECS[obs.kind];

      if (!obs.passed && obs.z > spec.length * 0.5 + 2.0) {
        obs.passed = true;
        if (!obs.hit) this.obstaclesAvoided += 1;
      }

      // Near-Miss skill bonus (+3 «رصيد القيم» + crisp chime when dodging swiftly right beside an obstacle)
      if (
        !isFlying &&
        !obs.hit &&
        !obs.sideGrazed &&
        !obs.nearMissed &&
        this.nearMissCooldown <= 0 &&
        isNearMissPass({
          playerX: this.playerX,
          playerY: this.playerY,
          obstacleX: obs.x,
          obstacleZ: obs.z,
          obstacleLength: spec.length,
          lateralSpeed: this.lateralVel,
          hit: obs.hit,
          sideGrazed: Boolean(obs.sideGrazed),
        })
      ) {
        obs.nearMissed = true;
        if (this.autoplayBotEnabled) this.autoplayNearMisses += 1;
        this.nearMissCooldown = 0.55;
        this.moralState.valuesScore += NEAR_MISS_BONUS_VALUES;
        this.coinPulseId += 1;
        this.audio.playNearMiss();
        this.emitVfx(
          (this.playerX + obs.x) * 0.5,
          this.playerY + 0.85,
          0.1,
          0xfacc15,
          6,
          2.2,
          2.1,
          0.62
        );
        // Project small floating "+3" right above the runner (zero center/horizon banner!)
        _projVec.set(this.playerX, this.playerY + 1.9, 0).project(this.camera);
        const screenX = THREE.MathUtils.clamp((_projVec.x + 1) * 0.5, 0.14, 0.86);
        const screenY = THREE.MathUtils.clamp((1 - _projVec.y) * 0.5, 0.2, 0.78);
        this.nearMissPopups.push({
          id: this.feedbackCounter++,
          amount: NEAR_MISS_BONUS_VALUES,
          screenX,
          screenY,
          timestamp: performance.now(),
        });
        if (this.nearMissPopups.length > 5) {
          this.nearMissPopups.shift();
        }
      }

      if (
        !isFlying &&
        !obs.hit &&
        this.invulnTimer <= 0 &&
        Math.abs(obs.z) < spec.length * 0.5 + 1.35
      ) {
        const colKind = classifyObstacleCollision(
          {
            x: this.playerX,
            y: this.playerY,
            z: 0,
            isSliding: this.isSliding,
            lateralVelocity: this.lateralVel,
            targetX: laneToX(this.targetLane),
          },
          { kind: obs.kind, x: obs.x, z: obs.z }
        );

        if (colKind === 'side') {
          if (!obs.sideGrazed) {
            obs.sideGrazed = true;
            const esc = evaluateSideCollisionEscalation(this.sideHitStage);
            if (!esc.fatal) {
              this.sideHitStage = esc.nextStage;
              this.stumbleTimer = STUMBLE_WINDOW_S;
              this.stumbleSlowTimer = esc.nextStage >= 2 ? 1.05 : 0.85;
              this.activateChaser(esc.nextStage);

              const pushDir = this.playerX <= obs.x ? -1 : 1;
              const safeLane =
                this.previousLane !== obs.lane
                  ? this.previousLane
                  : clampLane(obs.lane + pushDir);
              this.targetLane = safeLane;
              this.lateralVel = pushDir * 7.5;
              this.camTrauma = Math.min(
                1,
                this.camTrauma + (esc.nextStage >= 2 ? 0.46 : 0.32)
              );
              this.playerChar.triggerSideBrush(pushDir);
              this.playerChar.triggerDizzy(esc.nextStage >= 2 ? 2.6 : 2.1);
              this.audio.playStumble();
              this.vibrateDevice(esc.nextStage >= 2 ? [45, 25, 55] : 40);
              this.emitVfx(
                (this.playerX + obs.x) * 0.5,
                Math.max(0.45, this.playerY + 0.65),
                0.08,
                esc.nextStage >= 2 ? 0xef4444 : 0xfef08a,
                esc.nextStage >= 2 ? 11 : 8,
                2.6,
                1.9,
                0.65
              );
              this.emitVfx(
                (this.playerX + obs.x) * 0.5,
                Math.max(0.45, this.playerY + 0.55),
                0.08,
                esc.nextStage >= 2 ? 0x160a1e : 0xe2dfd5,
                esc.nextStage >= 2 ? 9 : 5,
                2.4,
                1.4,
                0.62
              );
              this.emitHud();
            } else {
              obs.hit = true;
              const isProtected =
                hasSpeedBoost || hasHoverboard || hasShield || hasSecondChancePU;
              if (!isProtected) {
                this.sideHitStage = esc.nextStage; // 2 — «الغفلة» overtakes!
                this.chaserActive = true;
                this.shadowConsumedCrash = true;
                this.playerChar.triggerShadowConsumption();
              }
              this.handleCollision(
                obs,
                'stumble',
                hasShield,
                hasHoverboard,
                hasSpeedBoost,
                hasSecondChancePU,
                !isProtected
              );
              if (
                this.gameState === 'crashing' ||
                this.gameState === 'gameover'
              ) {
                return;
              }
            }
          }
        } else if (colKind === 'frontal') {
          obs.hit = true;
          this.handleCollision(
            obs,
            spec.crashCause,
            hasShield,
            hasHoverboard,
            hasSpeedBoost,
            hasSecondChancePU
          );
          if (this.gameState === 'crashing' || this.gameState === 'gameover') {
            return;
          }
        }
      }

      // Only despawn static obstacles here; TrafficManager despawns moving vehicles at >= 30m behind player (A7)!
      if (!obs.managedByTraffic && obs.z > spec.length * 0.5 + 16) {
        this.entityGroup.remove(obs.mesh);
        this.obstaclePool.release(obs.kind, obs.mesh);
        this.activeObstacles.splice(i, 1);
      }
    }

    // A8: Real-vehicle warnings ONLY from TrafficManager strictly within 1.2–3.0 s predicted contact time (zero ghosts!)
    const warnings = this.trafficManager.getRealVehicleWarnings(this.currentSpeed);
    if (this.activeVehicleWarningTimer > 0) {
      this.activeVehicleWarningTimer = Math.max(0, this.activeVehicleWarningTimer - dt);
      if (this.activeVehicleWarningTimer <= 0) {
        this.activeVehicleWarning = null;
      }
    }
    if (warnings.length > 0) {
      warnings.sort((a, b) => a.distance - b.distance);
      const nearest = warnings[0];
      if (
        this.activeVehicleWarning === null &&
        this.elapsedTime - this.lastVehicleWarningS >=
          GAME_TUNING.readability.vehicleWarningCooldownS
      ) {
        this.activeVehicleWarning = {
          lane: nearest.lane,
          distance: Math.round(nearest.distance),
        };
        this.activeVehicleWarningTimer =
          GAME_TUNING.readability.vehicleWarningDurationS;
        this.lastVehicleWarningS = this.elapsedTime;
        this.audio.playVehicleWarning();
      } else if (
        this.activeVehicleWarning !== null &&
        this.activeVehicleWarning.lane === nearest.lane
      ) {
        this.activeVehicleWarning = {
          lane: nearest.lane,
          distance: Math.round(nearest.distance),
        };
      }
    } else if (this.activeVehicleWarning !== null) {
      // Immediately drop warning once no real TrafficManager vehicle is inside [1.2s, 3.0s]
      this.activeVehicleWarning = null;
      this.activeVehicleWarningTimer = 0;
    }
    this.vehicleWarnings = this.activeVehicleWarning
      ? [this.activeVehicleWarning]
      : [];
    this.updateProximityReadabilityFade(dt);

    // 10. Update Sculptural Moral Value Emblems (Hidden completely below during Flight!)
    const hasMagnet = activeSet.has('magnet');
    const hasFocus = activeSet.has('focus_mode');
    const hasMultiplier = activeSet.has('score_multiplier');

    for (let i = this.activeMorals.length - 1; i >= 0; i--) {
      const item = this.activeMorals[i];
      item.z += forwardDelta;

      if (isFlying) {
        item.mesh.visible = false;
      } else {
        item.mesh.visible = true;
        const core = item.mesh.getObjectByName('spinCore');
        const halo = item.mesh.getObjectByName('spinHalo');
        if (core) {
          core.rotation.y += dt * 2.1;
          core.position.y = 1.28 + Math.sin(this.elapsedTime * 3.2 + item.id) * 0.12;
        }
        if (halo) {
          halo.rotation.z += dt * 1.6;
          halo.rotation.y -= dt * 0.9;
        }
      }

      if (
        !isFlying &&
        !item.collected &&
        shouldMagnetAttract(item.value.isPositive, hasMagnet) &&
        item.z > -16 &&
        item.z < 1.8
      ) {
        const pull = 1 - Math.exp(-11 * dt);
        item.x += (this.playerX - item.x) * pull;
        item.mesh.position.x = item.x;
      }
      item.mesh.position.z = item.z;

      const pickupHalfX =
        item.value.isPositive && (hasFocus || hasHoverboard) ? 1.48 : 1.15;
      if (
        !item.collected &&
        !isFlying &&
        Math.abs(item.z) < 1.38 &&
        Math.abs(item.x - this.playerX) < pickupHalfX &&
        this.playerY < 3.15
      ) {
        item.collected = true;
        this.collectMoralChoice(item, hasMultiplier);
        this.entityGroup.remove(item.mesh);
        this.activeMorals.splice(i, 1);
        continue;
      }

      if (item.z > 16) {
        this.entityGroup.remove(item.mesh);
        this.activeMorals.splice(i, 1);
      }
    }
    this.updateMoralSignVisibility();

    // 11. Update 4-Sided Quad Collectible Points (+1 «رصيد القيم» each, +2 with «الصدقة», magnetized by «الصاحب الصالح»)
    // During Flight, hide ALL ground quad points and keep spawning rich aerial sky ribbons!
    if (this.quadComboTimer > 0) {
      this.quadComboTimer = Math.max(0, this.quadComboTimer - dt);
      if (this.quadComboTimer <= 0) {
        this.quadCombo = 0;
      }
    }

    const quadPickupHalfX = hasHoverboard ? 1.45 : isFlying ? 1.32 : 1.24;
    const playerCenterY = this.playerY + (this.isSliding ? 0.42 : 0.92);
    let farthestSkyZ = 0;

    for (let i = this.activeQuadPoints.length - 1; i >= 0; i--) {
      const qp = this.activeQuadPoints[i];

      // Crisp coin pickup pop-and-shrink into instanced batch
      if (qp.collecting) {
        qp.collectTimer = Math.max(0, (qp.collectTimer ?? 0) - dt);
        const progress = 1 - qp.collectTimer / 0.12;
        qp.y += 2.6 * dt;
        qp.z += forwardDelta * 0.12;
        qp.rotY += dt * 14;
        qp.scale =
          progress < 0.35
            ? 1 + (progress / 0.35) * 0.18
            : Math.max(0.03, 1.18 * (1 - (progress - 0.35) / 0.65));
        qp.showShadow = false;
        if (qp.collectTimer <= 0) {
          this.activeQuadPoints.splice(i, 1);
        }
        continue;
      }

      qp.z += forwardDelta;

      if (isFlying && !qp.isSky) {
        qp.visible = false;
        if (qp.z > 12) {
          this.activeQuadPoints.splice(i, 1);
        }
        continue;
      }

      qp.visible = true;
      qp.scale = 1;
      qp.rotY += dt * 3.4;
      if (qp.isSky && qp.z < farthestSkyZ) {
        farthestSkyZ = qp.z;
      }

      // Active «الصاحب الصالح» magnet OR subtle passive magnetic pickup assist near the runner
      if (hasMagnet && qp.z > -26 && qp.z < 2.4) {
        const pull = 1 - Math.exp(-13.5 * dt);
        qp.x += (this.playerX - qp.x) * pull;
        qp.y += (this.playerY + 1.0 - qp.y) * pull;
        if (qp.z < 0) {
          qp.z += Math.min(Math.abs(qp.z), 14 * dt);
        }
        if (Math.random() < 0.08) {
          this.emitVfx(qp.x, qp.y, qp.z, 0x2dd4bf, 1, 0.6, 0.7, 0.25);
        }
      } else if (
        Math.abs(qp.z) < 2.35 &&
        Math.abs(qp.x - this.playerX) < 1.85 &&
        Math.abs(qp.y - playerCenterY) < 1.75
      ) {
        // Subtle passive magnetic assist for responsive Subway Surfers coin pickups
        const softPull = 1 - Math.exp(-10.5 * dt);
        qp.x += (this.playerX - qp.x) * softPull;
        qp.y += (playerCenterY - qp.y) * softPull;
      } else {
        qp.y = qp.baseY + Math.sin(this.elapsedTime * 4.2 + qp.id * 0.65) * 0.1;
      }

      qp.showShadow = !qp.isSky && qp.y < 1.9;

      if (
        !qp.collected &&
        Math.abs(qp.z) < 1.42 &&
        Math.abs(qp.x - this.playerX) < quadPickupHalfX &&
        Math.abs(qp.y - playerCenterY) < 1.52
      ) {
        qp.collected = true;
        qp.collecting = true;
        qp.collectTimer = 0.12;
        qp.showShadow = false;
        this.moralState.valuesScore += computeCoinPickupValue(
          hasMultiplier,
          Boolean(qp.doubled)
        );
        this.coinPulseId += 1;
        this.audio.playQuadPoint(this.quadCombo);
        this.quadCombo = Math.min(12, this.quadCombo + 1);
        this.quadComboTimer = 0.85;
        if (hasMultiplier || qp.doubled) {
          this.spawnX2CoinPopup(qp.x, qp.y, qp.z);
          this.emitVfx(qp.x, qp.y, 0, 0xfacc15, 3, 1.7, 1.8, 0.52);
        } else {
          this.emitVfx(qp.x, qp.y, 0, 0xfff59d, 2, 1.4, 1.3, 0.42);
        }
        continue;
      }

      if (qp.z > 12) {
        this.activeQuadPoints.splice(i, 1);
      }
    }

    // Process «قفزات التواضع» sequential lane coin sweep queue (staggered curved arc into runner)
    const sweepFlyDur = GAME_TUNING.jumpShoes.sweepFlyDurationS;
    for (let si = this.coinSweepQueue.length - 1; si >= 0; si--) {
      const sw = this.coinSweepQueue[si];
      const qp = sw.qp;
      if (!sw.launched) {
        qp.z += forwardDelta;
        sw.delay -= dt;
        if (sw.delay <= 0) {
          sw.launched = true;
          sw.elapsed = 0;
          sw.startX = qp.x;
          sw.startY = qp.y;
          sw.startZ = qp.z;
          // Pop coin reward sequentially with rising pitch + sparkle + HUD pulse
          this.moralState.valuesScore += computeCoinPickupValue(
            hasMultiplier,
            Boolean(qp.doubled)
          );
          this.coinPulseId += 1;
          this.audio.playQuadPoint(sw.comboIndex);
          if (hasMultiplier || qp.doubled) {
            this.spawnX2CoinPopup(qp.x, qp.y, qp.z);
          }
          this.emitVfx(qp.x, qp.y, qp.z, 0xc084fc, 3, 1.8, 1.8, 0.45);
          this.emitVfx(qp.x, qp.y + 0.1, qp.z, 0xfef08a, 2, 1.4, 1.6, 0.38);
        }
        continue;
      }

      sw.elapsed += dt;
      const t = Math.min(1, sw.elapsed / sweepFlyDur);
      const ease = 1 - Math.pow(1 - t, 2);
      const targetX = this.playerX;
      const targetY = this.playerY + 1.05;
      const targetZ = 0;
      const arcLift = Math.sin(t * Math.PI) * 1.15;
      qp.x = THREE.MathUtils.lerp(sw.startX, targetX, ease);
      qp.y = THREE.MathUtils.lerp(sw.startY, targetY, ease) + arcLift;
      qp.z = THREE.MathUtils.lerp(sw.startZ, targetZ, ease);
      qp.rotY += dt * 16;
      qp.scale = t < 0.3 ? 1 + t * 0.6 : Math.max(0.08, 1.18 * (1 - (t - 0.3) / 0.7));
      qp.visible = true;
      qp.showShadow = false;

      if (t >= 1) {
        const idxInActive = this.activeQuadPoints.indexOf(qp);
        if (idxInActive >= 0) {
          this.activeQuadPoints.splice(idxInActive, 1);
        }
        this.coinSweepQueue.splice(si, 1);
      }
    }

    // Upload all visible coins & ground Blob Shadows to GPU in 3 instanced draw calls
    this.coinRenderer.sync(this.activeQuadPoints);

    // Replenish aerial sky coins while flight still has runway BEFORE the Safe Landing Zone
    const flightEntry = this.activePowerUps.get('flight');
    if (isFlying && flightEntry && flightEntry.remaining > 2.2 && farthestSkyZ > -86) {
      this.spawnSkyQuadTrail(Math.min(-90, farthestSkyZ - 4));
    }
  }

  /**
   * Readability Fade Pass:
   * - All vehicles and obstacles remain 100% solid and opaque at all distances
   *   (never fading or becoming transparent when approaching or passing beside the camera).
   * - Overhead pedestrian bridges & archways fade softly when passing directly in front of the camera.
   */
  private updateProximityReadabilityFade(dt: number): void {
    const fadeBlend = 1 - Math.exp(-14 * dt);
    const camZ = this.camera.position.z;
    const nearFadeDist = MOTION_CONFIG.cameraAndVfx.nearPlaneFadeDistanceM;

    // 1. Keep all vehicles & road obstacles 100% solid and opaque at every distance
    for (let i = 0; i < this.activeObstacles.length; i++) {
      const obs = this.activeObstacles[i];
      if (!obs.mesh.userData?.fadeMats) continue;
      const curr = (obs.mesh.userData.currentFadeOpacity as number | undefined) ?? 1.0;
      if (curr < 0.999) {
        obs.mesh.userData.currentFadeOpacity = 1.0;
        const mats = obs.mesh.userData.fadeMats as THREE.Material[];
        for (let m = 0; m < mats.length; m++) {
          const mat = mats[m];
          mat.transparent = Boolean(mat.userData?.baseTransparent);
          mat.depthWrite = mat.userData?.baseDepthWrite ?? true;
          mat.opacity = 1.0;
        }
      }
    }

    // 2. Fade overhead bridges/archways gently within 3.0m of camera near plane or readability window
    const isFlying =
      this.activePowerUps.has('flight') || this.flightDescentTimer > 0;
    const bStartZ = isFlying
      ? Math.min(GAME_TUNING.readability.bridgeFadeStartZ, -12)
      : GAME_TUNING.readability.bridgeFadeStartZ;
    const bEndZ = isFlying
      ? Math.max(GAME_TUNING.readability.bridgeFadeEndZ, 14)
      : GAME_TUNING.readability.bridgeFadeEndZ;
    const bOpacity = GAME_TUNING.readability.bridgeFadeOpacity;
    for (let s = 0; s < this.segments.length; s++) {
      const seg = this.segments[s];
      const segZ = seg.position.z;
      const nearCamera =
        (segZ > bStartZ && segZ < bEndZ) || Math.abs(camZ - segZ) <= nearFadeDist + 1.5;
      for (let c = 0; c < seg.children.length; c++) {
        const child = seg.children[c];
        if (!child.userData?.isOverheadDecor || !child.userData.fadeMats) continue;
        const goal = nearCamera ? bOpacity : 1.0;
        const curr = (child.userData.currentFadeOpacity as number | undefined) ?? 1.0;
        if (Math.abs(curr - goal) < 0.01) continue;
        const next = curr + (goal - curr) * fadeBlend;
        const finalOp = Math.abs(next - goal) < 0.015 ? goal : next;
        child.userData.currentFadeOpacity = finalOp;
        const mats = child.userData.fadeMats as THREE.Material[];
        for (let m = 0; m < mats.length; m++) {
          mats[m].transparent = finalOp < 0.99;
          mats[m].depthWrite = finalOp >= 0.99;
          mats[m].opacity = finalOp;
        }
      }
    }
  }

  private activateChaser(stage = 1): void {
    this.sideHitStage = Math.max(this.sideHitStage, stage);
    this.chaserActive = true;
    this.chaserPositiveCounter = 0;
    this.chaserOutrunTimer = 0;
  }

  private collectMoralChoice(
    item: ActiveMoralItem,
    hasMultiplier: boolean
  ): void {
    const permMult = this.saveData.permanentMultiplier || 1.0;
    const res = applyMoralChoice(
      this.moralState,
      item.value,
      hasMultiplier,
      permMult
    );
    this.moralState = res.next;

    if (item.value.isPositive) {
      this.recordRunValue(item.value.id);
      if (item.value.id === 'honesty') this.runHonesty += 1;
      if (item.value.id === 'trustworthiness') this.runTrustworthiness += 1;
      if (item.value.id === 'charity') this.runCharity += 1;
      if (item.value.isKindnessRelated) this.runKindness += 1;
      const prev = this.positiveCountsById.get(item.value.id);
      this.positiveCountsById.set(item.value.id, {
        val: item.value,
        count: (prev?.count ?? 0) + 1,
      });

      if (this.chaserActive || this.sideHitStage > 0) {
        const rec = applyChaserPositiveRecovery(
          Math.max(1, this.sideHitStage),
          this.chaserPositiveCounter
        );
        this.sideHitStage = rec.nextStage;
        this.chaserPositiveCounter = rec.nextCounter;
        this.chaserActive = rec.chaserActive;
      }

      this.audio.playPositiveMoral(this.moralState.streak);
      this.emitVfx(item.x, 1.35, 0, 0x14b8a6, 12, 3.6, 3.8, 0.9);
      this.emitVfx(item.x, 1.5, 0, 0xd4af37, 5, 2.8, 4.4, 0.75);
      this.advanceTutorial('gate');

      // Activate mapped Superpower directly from the Moral Value with smooth empowerment VFX!
      const triggeredPower =
        item.value.powerUp ?? getPowerUpForMoralValue(item.value.id);
      if (triggeredPower) {
        const pDef = POWERUP_DEFS[triggeredPower];
        const powerDur = getUpgradedPowerUpDuration(
          triggeredPower,
          this.saveData.skillUpgrades
        );
        this.activePowerUps.set(triggeredPower, {
          type: triggeredPower,
          remaining: powerDur,
          duration: powerDur,
        });
        this.powerSurgeTimer = 0.65;
        this.playerChar.triggerPowerActivationVfx(pDef.hex);

        if (triggeredPower === 'flight') {
          this.flightDescentTimer = 0;
          this.isSliding = false;
          this.slideTimer = 0;
          this.rollElapsedS = 0;
          this.rollCamDip = 0;
          this.rollCamPullBack = 0;
          // Proactively reserve a 100% obstacle/coin-free Safe Landing Zone ahead before flight expires!
          this.safeLandingZone = computeSafeLandingZone({
            currentDistance: this.distance,
            flightRemaining: powerDur,
            flightSpeed: Math.max(this.currentSpeed, BASE_START_SPEED * 1.15),
          });
          this.clearEntitiesInSafeLandingZone();
          // Immediately hide ALL ground coins & ground moral/superpower collectibles below!
          for (const qp of this.activeQuadPoints) {
            if (!qp.isSky) qp.visible = false;
          }
          for (const m of this.activeMorals) {
            m.mesh.visible = false;
          }
          this.spawnSkyQuadTrail(-14);
          this.audio.playFlight();
        } else if (triggeredPower === 'high_jump') {
          // Immediately convert any upcoming slide-only obstacles into jumpable low barriers with high quad arcs!
          for (const obs of this.activeObstacles) {
            if (obs.z < -2 && isSlideOnlyObstacle(obs.kind)) {
              this.entityGroup.remove(obs.mesh);
              this.obstaclePool.release(obs.kind, obs.mesh);
              const replacement = this.obstaclePool.acquire('low_barrier');
              replacement.position.set(obs.x, 0, obs.z);
              this.entityGroup.add(replacement);
              obs.kind = 'low_barrier';
              obs.mesh = replacement;
              const highArc = [
                { dz: 4.0, y: 1.55 },
                { dz: 2.0, y: 2.65 },
                { dz: 0.0, y: 3.35 },
                { dz: -2.0, y: 2.65 },
                { dz: -4.0, y: 1.55 },
              ];
              for (const pt of highArc) {
                this.spawnQuadPoint(obs.lane, pt.y, obs.z + pt.dz);
              }
            }
          }
          this.audio.playPowerUp();
        } else if (triggeredPower === 'hoverboard') {
          this.audio.playHoverboard();
        } else if (triggeredPower === 'score_multiplier') {
          // Immediately split existing ahead golden coins into side-by-side left/right pairs in the same lane
          this.doubleExistingCoinsAhead();
          this.audio.playPowerUp();
        } else {
          this.audio.playPowerUp();
        }

        this.emitVfx(
          this.playerX,
          this.playerY + 1.15,
          0,
          pDef.hex,
          18,
          4.6,
          4.0,
          1.05
        );
        this.emitVfx(
          this.playerX,
          this.playerY + 1.3,
          0,
          0xfef08a,
          10,
          3.4,
          4.4,
          0.78
        );
      }

      if (
        this.moralState.streak === 3 ||
        this.moralState.streak === 5 ||
        this.moralState.streak === 10 ||
        this.moralState.streak === 20
      ) {
        this.streakCelebration = {
          id: this.feedbackCounter++,
          milestone: this.moralState.streak as 3 | 5 | 10 | 20,
          timestamp: performance.now(),
        };
        this.audio.playStreakCelebration();
      }
    } else {
      if (item.value.isSpeechRelated) this.negativeSpeechHit = true;
      this.hitNegativeValues.push(item.value);
      this.activateChaser(1);
      this.audio.playNegativeMoral();
      this.camTrauma = Math.min(1, this.camTrauma + 0.18);
      this.emitVfx(item.x, 1.2, 0, 0xf59e0b, 10, 3.0, 2.2, 0.85);
    }

    // Track true peak multiplier AFTER any score_multiplier power-up activation so Round Summary matches HUD!
    const nextMult = computeEffectiveMultiplier(
      this.moralState.streak,
      this.activePowerUps.has('score_multiplier'),
      permMult
    );
    this.moralState.bestMultiplier = trackBestMultiplier(
      this.moralState.bestMultiplier,
      nextMult
    );
    if (nextMult > this.lastEffectiveMult + 0.05) {
      this.multiplierToast = {
        id: this.feedbackCounter++,
        value: nextMult,
        timestamp: performance.now(),
      };
    }
    this.lastEffectiveMult = nextMult;

    // Single clear floating notification (replaces any previous one immediately — never stacks)
    this.recentFeedback = {
      id: this.feedbackCounter++,
      ar: item.value.ar,
      en: item.value.en,
      delta: res.delta,
      isPositive: item.value.isPositive,
      streakBonus: res.streakBonus > 0 ? res.streakBonus : undefined,
      powerAr: item.value.powerLabelAr,
      powerEn: item.value.powerLabelEn,
      timestamp: performance.now(),
    };
    this.emitHud();
  }

  private handleCollision(
    obs: ActiveObstacle,
    cause: CrashCauseKey,
    hasShield: boolean,
    hasHoverboard: boolean,
    hasSpeedBoost: boolean,
    hasSecondChancePU: boolean,
    isShadowConsumed = false
  ): void {
    if (hasSpeedBoost) {
      this.sideHitStage = 0;
      this.chaserActive = false;
      this.chaserPositiveCounter = 0;
      this.chaserOutrunTimer = 0;
      this.audio.playShieldBreak();
      this.camTrauma = Math.min(1, this.camTrauma + 0.35);
      this.emitVfx(obs.x, 1.0, 0, 0xf59e0b, 16, 4.8, 4.0, 1.1);
      this.entityGroup.remove(obs.mesh);
      return;
    }

    if (hasHoverboard) {
      this.activePowerUps.delete('hoverboard');
      this.lastPowerUpEndS = this.runElapsedS;
      this.stumbleTimer = 0;
      this.sideHitStage = 0;
      this.chaserActive = false;
      this.chaserPositiveCounter = 0;
      this.chaserOutrunTimer = 0;
      this.invulnTimer = 2.0;
      this.hitstopTimer = PLAYER_PHYSICS.hitstopDuration;
      this.camTrauma = Math.min(1, this.camTrauma + 0.42);
      this.audio.playShieldBreak();
      this.vibrateDevice(55);
      this.playerChar.triggerHitFlash();
      this.emitVfx(this.playerX, 0.9, 0, 0x2dd4bf, 18, 4.8, 3.8, 1.0);
      // Subway-Surfers-style shockwave clears immediate obstacles & nearby TrafficManager vehicles
      this.trafficManager.clearRange(-6, 24, (v) => {
        if (v.visualRef) this.releaseActiveObstacle(v.visualRef);
      });
      for (let j = this.activeObstacles.length - 1; j >= 0; j--) {
        const nearby = this.activeObstacles[j];
        if (!nearby.managedByTraffic && nearby.z > -24 && nearby.z < 6) {
          this.entityGroup.remove(nearby.mesh);
          this.obstaclePool.release(nearby.kind, nearby.mesh);
          this.activeObstacles.splice(j, 1);
        }
      }
      this.syncBodyState('recovering');
      this.emitHud();
      return;
    }

    if (hasShield) {
      // «حماية التوكل»: consume immediately with bright flash, shockwave particles, camera shake,
      // and clear ALL obstacles within 25 units ahead!
      this.activePowerUps.delete('shield');
      this.lastPowerUpEndS = this.runElapsedS;
      this.stumbleTimer = 0;
      this.sideHitStage = 0;
      this.chaserActive = false;
      this.chaserPositiveCounter = 0;
      this.chaserOutrunTimer = 0;
      this.invulnTimer = 2.0;
      this.hitstopTimer = PLAYER_PHYSICS.hitstopDuration;
      this.camTrauma = Math.min(1, this.camTrauma + 0.52);
      this.audio.playShieldBreak();
      this.vibrateDevice(55);
      this.playerChar.triggerHitFlash();
      this.emitVfx(this.playerX, this.playerY + 1.1, 0, 0x38bdf8, 22, 5.2, 4.2, 1.15);
      this.emitVfx(this.playerX, this.playerY + 1.15, 0, 0xfef08a, 12, 4.4, 3.6, 0.95);
      this.trafficManager.clearRange(-6, SHIELD_CLEAR_RANGE, (v) => {
        if (v.visualRef) {
          this.emitVfx(v.visualRef.x, 1.1, v.visualRef.z, 0x38bdf8, 6, 3.2, 2.8, 0.78);
          this.releaseActiveObstacle(v.visualRef);
        }
      });
      for (let j = this.activeObstacles.length - 1; j >= 0; j--) {
        const nearby = this.activeObstacles[j];
        if (!nearby.managedByTraffic && isWithinShieldClearRange(nearby.z, SHIELD_CLEAR_RANGE)) {
          this.emitVfx(nearby.x, 1.1, nearby.z, 0x38bdf8, 6, 3.2, 2.8, 0.78);
          this.entityGroup.remove(nearby.mesh);
          this.obstaclePool.release(nearby.kind, nearby.mesh);
          this.activeObstacles.splice(j, 1);
        }
      }
      this.syncBodyState('recovering');
      this.emitHud();
      return;
    }

    if (hasSecondChancePU) {
      this.activePowerUps.delete('second_chance');
      this.lastPowerUpEndS = this.runElapsedS;
      this.collisions += 1;
      this.stumbleTimer = 0;
      this.sideHitStage = 0;
      this.chaserActive = false;
      this.chaserPositiveCounter = 0;
      this.chaserOutrunTimer = 0;
      this.invulnTimer = PLAYER_PHYSICS.recoveryInvulnDuration;
      this.hitstopTimer = PLAYER_PHYSICS.hitstopDuration;
      this.camTrauma = Math.min(1, this.camTrauma + 0.48);
      this.audio.playShieldBreak();
      this.playerChar.triggerHitFlash();
      this.emitVfx(this.playerX, 1.1, 0, 0xec4899, 18, 4.8, 4.2, 1.05);
      this.syncBodyState('recovering');
      this.emitHud();
      return;
    }

    // Real collision: push runner cleanly out in front of obstacle (never inside mesh!),
    // reset «سلسلة القيم» WITHOUT deducting earned «رصيد القيم»!
    const spec = OBSTACLE_SPECS[obs.kind];
    const safeFrontZ = Math.max(0.32, obs.z + spec.length * 0.5 + 0.56);
    this.playerZ = Math.min(safeFrontZ, 2.15);
    this.playerChar.root.position.set(this.playerX, this.playerY, this.playerZ);

    // Clear any coins immediately around the crash site so NO stacked coins cover the player
    for (let qi = this.activeQuadPoints.length - 1; qi >= 0; qi--) {
      const qp = this.activeQuadPoints[qi];
      if (
        Math.abs(qp.z - this.playerZ) < 4.2 &&
        Math.abs(qp.x - this.playerX) < 2.2
      ) {
        this.activeQuadPoints.splice(qi, 1);
      }
    }
    this.coinRenderer.sync(this.activeQuadPoints);

    // Track exact struck obstacle so revive removes ONLY this obstacle and resumes in place
    this.lastCrashedObstacle = obs;

    // Subtle physical jolt on the struck obstacle
    this.joltedObstacle = {
      mesh: obs.mesh,
      baseX: obs.mesh.position.x,
      baseZ: obs.mesh.position.z,
      timer: 0.25,
    };

    // Reset streak gently on impact without deducting valuesScore
    this.moralState.streak = 0;
    this.moralState.baseMultiplier = 1.0;
    this.lastEffectiveMult = this.saveData.permanentMultiplier || 1.0;

    this.lastCrashCause = cause;
    this.collisions += 1;
    this.currentSpeed = 0;
    this.lateralVel = 0;
    this.laneBufferDir = 0;
    this.laneBufferTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideBufferTimer = 0;
    this.queuedSlide = false;
    this.isSliding = false;
    this.camTrauma = isShadowConsumed ? 0.58 : 0.65;
    this.camShakeTimer = isShadowConsumed ? 0.2 : 0.24;
    this.crashTimer = isShadowConsumed
      ? SHADOW_LOSS_SEQUENCE_DURATION_S
      : CRASH_SEQUENCE_DURATION_S;
    this.playerAction = 'collision';

    if (isShadowConsumed) {
      // Complete halt + full pitch-black consumption + slow dramatic fall pause before final summary
      this.joltedObstacle = null;
      this.playerVy = Math.min(0, this.playerVy);
      this.shadowConsumedCrash = true;
      this.sideHitStage = 2;
      this.chaserActive = true;
      this.playerChar.triggerShadowConsumption();
    } else {
      this.shadowConsumedCrash = false;
      this.playerChar.triggerHitFlash();
    }

    this.audio.playCollision(cause);
    this.audio.stopAmbient();
    this.vibrateDevice([75, 35, 110]);

    if (isShadowConsumed) {
      this.particles.emitRadialBurst(
        this.playerX,
        Math.max(0.55, this.playerY + 0.55),
        this.playerZ,
        0x140821,
        14,
        3.6,
        0.95
      );
      this.particles.emitRadialBurst(
        this.playerX,
        Math.max(0.65, this.playerY + 0.7),
        this.playerZ,
        0x7f1d1d,
        8,
        2.8,
        0.72
      );
    } else {
      const impactColor =
        cause === 'crate'
          ? 0xb48452
          : cause === 'vehicle'
          ? 0xfbbf24
          : 0xd4c9b8;
      // Clean small radial impact burst (never obscures the player with clutter or stacked coins)
      this.particles.emitRadialBurst(
        this.playerX,
        Math.max(0.75, this.playerY + 0.55),
        this.playerZ,
        impactColor,
        14,
        4.1,
        0.82
      );
    }

    this.syncBodyState('crashing');
    this.emitHud();
  }

  private finalizeRun(): void {
    this.audio.setMusicDucked(false);
    const dist = Math.floor(this.distance);
    const valuesEarned = this.moralState.valuesScore;
    const cleanSpeechRun = dist >= 300 && !this.negativeSpeechHit;

    const runMetrics = {
      positiveCollected: this.moralState.positiveCollected,
      negativeAvoided: this.negativeAvoided,
      distance: dist,
      honestyCollected: this.runHonesty,
      trustworthinessCollected: this.runTrustworthiness,
      charityCollected: this.runCharity,
      noCollisionDistance: this.noCollisionDistance,
      longestStreak: this.moralState.longestStreak,
      valuesEarned,
      quizzesCorrect: this.runQuizzesCorrect,
    };

    const missionEval = evaluateMissions(
      this.saveData.missionProgress,
      this.saveData.completedMissions,
      runMetrics
    );

    const todayKey = SaveManager.getTodayDateKey();
    const updatedDailyChallenges = updateDailyChallenges(
      this.saveData.dailyChallenges,
      todayKey,
      runMetrics
    );

    const permMult = missionEval.permanentMultiplier;
    const prevStats = this.saveData.stats;
    const isNewBest = valuesEarned > prevStats.bestValuesRun;

    const nextStats = {
      bestDistance: Math.max(prevStats.bestDistance, dist),
      bestValuesRun: Math.max(prevStats.bestValuesRun, valuesEarned),
      bestMultiplier: Math.max(
        prevStats.bestMultiplier,
        this.moralState.bestMultiplier
      ),
      bestStreak: Math.max(prevStats.bestStreak, this.moralState.longestStreak),
      totalRuns: prevStats.totalRuns + 1,
      totalDistance: prevStats.totalDistance + dist,
      totalPositiveChoices:
        prevStats.totalPositiveChoices + this.moralState.positiveCollected,
      totalNegativeChoices:
        prevStats.totalNegativeChoices + this.moralState.negativeCollected,
      totalObstaclesAvoided:
        prevStats.totalObstaclesAvoided + this.obstaclesAvoided,
      totalHonesty: prevStats.totalHonesty + this.runHonesty,
      totalTrustworthiness:
        prevStats.totalTrustworthiness + this.runTrustworthiness,
      totalKindness: prevStats.totalKindness + this.runKindness,
      totalCharity: prevStats.totalCharity + this.runCharity,
      cleanSpeechRuns: prevStats.cleanSpeechRuns + (cleanSpeechRun ? 1 : 0),
      totalQuizzesCorrect:
        prevStats.totalQuizzesCorrect + this.runQuizzesCorrect,
    };

    const achEval = evaluateAchievements(
      nextStats,
      this.saveData.unlockedAchievements
    );
    const envEval = evaluateEnvironmentUnlocks(
      nextStats.totalDistance,
      this.saveData.unlockedEnvironments
    );

    if (achEval.newlyUnlocked.length > 0) {
      this.audio.playAchievement();
    }

    const updatedSave: SaveData = {
      ...this.saveData,
      valuesBalance:
        this.saveData.valuesBalance + valuesEarned + missionEval.bonusValues,
      permanentMultiplier: permMult,
      dailyChallenges: updatedDailyChallenges,
      stats: nextStats,
      missionProgress: missionEval.updatedProgress,
      completedMissions: missionEval.allCompletedIds,
      unlockedAchievements: achEval.allUnlockedIds,
      unlockedEnvironments: envEval.allUnlockedIds,
    };
    this.saveData = updatedSave;
    SaveManager.save(updatedSave);

    let topVal: MoralValueDef | null = null;
    let topCount = 0;
    const collectedIds = new Set<MoralCategory>();
    this.positiveCountsById.forEach((entry, id) => {
      collectedIds.add(id);
      if (entry.count > topCount) {
        topCount = entry.count;
        topVal = entry.val;
      }
    });
    const suggested = pickSuggestedMoralValue(
      collectedIds,
      this.hitNegativeValues
    );

    const summary: RunSummary = {
      distance: dist,
      valuesEarned,
      bestMultiplier: this.moralState.bestMultiplier,
      permanentMultiplier: permMult,
      positiveCollected: this.moralState.positiveCollected,
      negativeCollected: this.moralState.negativeCollected,
      obstaclesAvoided: this.obstaclesAvoided,
      collisions: this.collisions,
      longestStreak: this.moralState.longestStreak,
      bestValuesRun: nextStats.bestValuesRun,
      isNewBest,
      crashCause: this.lastCrashCause,
      stageReached: getStageForDistance(dist),
      newlyCompletedAchievements: achEval.newlyUnlocked,
      newlyCompletedMissions: missionEval.newlyCompleted,
      newlyUnlockedEnvironments: envEval.newlyUnlocked,
      cleanSpeechRun,
      topMoralValueAr: topVal ? (topVal as MoralValueDef).ar : null,
      topMoralValueEn: topVal ? (topVal as MoralValueDef).en : null,
      suggestedValueAr: suggested.ar,
      suggestedValueEn: suggested.en,
    };

    this.playerAction = 'gameover';
    this.syncBodyState('gameover');
    this.emitHud();
    this.callbacks.onRunComplete(summary, updatedSave);
  }

  private getPrimaryActivePowerHex(): number | null {
    const priority: PowerUpType[] = [
      'flight',
      'high_jump',
      'hoverboard',
      'shield',
      'magnet',
      'score_multiplier',
      'speed_boost',
      'focus_mode',
    ];
    for (const key of priority) {
      if (this.activePowerUps.has(key)) {
        return POWERUP_DEFS[key].hex;
      }
    }
    return null;
  }

  private updatePlayerVisuals(dt: number, speed: number): void {
    const isMenuTitle = this.gameState === 'title';
    const speedRatio = computeSpeedRatio(this.distance);
    const isFlying = !isMenuTitle && this.activePowerUps.has('flight');
    const jetpackThrust = isMenuTitle
      ? 0
      : isFlying
      ? 1.0
      : this.flightDescentTimer > 0
      ? 0.2 + (this.flightDescentTimer / this.flightDescentDuration) * 0.65
      : 0;
    this.playerChar.update({
      dt,
      elapsed: this.elapsedTime,
      action: isMenuTitle ? 'idle' : this.playerAction,
      isDoubleJumping: false,
      speed,
      speedRatio,
      playerY: this.playerY,
      floorY: this.currentFloorY,
      playerVy: this.playerVy,
      gravityUp:
        !isMenuTitle && this.activePowerUps.has('high_jump')
          ? PLAYER_PHYSICS.highJumpGravity
          : PLAYER_PHYSICS.gravity,
      gravityDown:
        !isMenuTitle && this.activePowerUps.has('high_jump')
          ? PLAYER_PHYSICS.highJumpGravityDown
          : PLAYER_PHYSICS.gravityDown,
      lateralVelocity: this.lateralVel,
      hasShield:
        !isMenuTitle &&
        (this.activePowerUps.has('shield') ||
          this.activePowerUps.has('speed_boost')),
      hasMagnet: !isMenuTitle && this.activePowerUps.has('magnet'),
      hasFocus: !isMenuTitle && this.activePowerUps.has('focus_mode'),
      hasFlight: !isMenuTitle && (isFlying || this.flightDescentTimer > 0.12),
      jetpackThrust,
      hasHoverboard: !isMenuTitle && this.activePowerUps.has('hoverboard'),
      hasHighJump: !isMenuTitle && this.activePowerUps.has('high_jump'),
      hasMultiplier: !isMenuTitle && this.activePowerUps.has('score_multiplier'),
      activePowerHex: isMenuTitle ? null : this.getPrimaryActivePowerHex(),
      isInvulnerable: !isMenuTitle && this.invulnTimer > 0,
      onFootstep: () => {
        if (this.gameState === 'playing' || this.gameState === 'recovering') {
          this.audio.playFootstep();
          this.emitVfx(
            this.playerX,
            this.playerY + 0.08,
            0.25,
            0xbab5a8,
            2,
            0.8,
            0.6,
            0.42
          );
        }
      },
      onFlipApex: () => {
        // Celebratory sparkle burst + «أداء مميز» +5 Values toast at the apex of flip/spin variants
        this.emitVfx(
          this.playerX,
          this.playerY + 1.05,
          0,
          this.activeJumpVariant === 'J5' ? 0xf9a8d4 : 0xfef08a,
          7,
          2.4,
          2.2,
          0.56
        );
        this.awardStuntStyleBonus(this.activeJumpVariant);
      },
      onRollDust: () => {
        // Layered roll ground dust ring + trailing kinetic sparks during tumble checkpoints
        const isDive = this.activeRollVariant === 'R3';
        const isBarrel = this.activeRollVariant === 'R2';
        this.emitDustRing(
          this.playerX,
          this.playerY + 0.08,
          0.16,
          isDive ? 0.98 : 0.78,
          isDive ? 8 : 6,
          isDive ? 0xfef3c7 : isBarrel ? 0xbae6fd : 0xe2ddd2
        );
        this.emitVfx(
          this.playerX,
          this.playerY + 0.2,
          0.22,
          isBarrel ? 0x7dd3fc : 0xfde047,
          3,
          2.2,
          1.4,
          0.38
        );
      },
      onSlideSpark: () => {
        // Crisp friction sparks + ground dust streak during slides & rapid rolls
        this.emitVfx(this.playerX, this.playerY + 0.09, 0.28, 0xfde047, 3, 2.3, 1.35, 0.4);
        this.emitVfx(this.playerX, this.playerY + 0.07, 0.34, 0xf8fafc, 2, 1.6, 0.9, 0.32);
      },
      onRollSpringPop: () => {
        // B2 R1 spring-up pop audio cue at roll completion
        this.audio.playSpringPop(false);
      },
    });
  }

  /**
   * Smooth, jitter-free Rear-View Camera with MOTION_CONFIG Jump/Roll responses:
   * - Camera Z is ALWAYS >= 2.9m behind the runner (runner's face never appears).
   * - Normal jump: 0% camera Y follow of jump arc (tracks floor/rooftops cleanly);
   *   Super jump: 60% camera Y follow.
   * - Jump takeoff: +2° FOV boost returning smoothly at landing.
   * - Landing dip: -4% H recovering in 0.15s.
   * - Roll dip: -5% H (-7% H for R3 Dive Roll) + pullback 0.48m (>=85% model visible) + ±3° tilt.
   * - Overhead barrier/tunnel ceiling clamp keeps camera cleanly below overhead geometry.
   */
  private updateCamera(dt: number): void {
    const isPortrait = this.camera.aspect < 0.85;
    const isFlying = this.activePowerUps.has('flight') || this.flightDescentTimer > 0;
    const flightBlend = computeFlightCameraBlend(
      isFlying,
      this.playerY,
      PLAYER_PHYSICS.flightAltitude
    );
    const reduceShake = this.saveData.settings.reduceCameraShake;
    const camCfg = GAME_TUNING.camera;
    const parkOffsetY =
      this.currentZoneDef.id === 'green_park' ? camCfg.parkLookYOffset : 0;

    // 0.15s smooth camera dip & pullback recovery (A1 & B1)
    const dipRecoverRate = 3.0 / Math.max(0.05, MOTION_CONFIG.jump.landingCameraRecoverS);
    this.camLandDip *= Math.exp(-dipRecoverRate * dt);
    const rollRecoverRate = 3.0 / Math.max(0.05, MOTION_CONFIG.roll.cameraRecoverS);
    if (!this.isSliding || isFlying) {
      this.rollCamDip *= Math.exp(-rollRecoverRate * dt);
      this.rollCamPullBack *= Math.exp(-rollRecoverRate * dt);
    }
    const isAirborne = this.playerY > this.currentFloorY + 0.08 && !isFlying;
    if (!isAirborne) {
      this.jumpFovBoost *= Math.exp(-12.0 * dt);
    }

    const launchFrac = this.launchSeqTimer > 0 ? this.launchSeqTimer / 0.95 : 0;
    const launchEase = launchFrac * launchFrac;
    const landDipOffset =
      (reduceShake ? this.camLandDip * 0.25 : this.camLandDip) * (1 - flightBlend);
    const activeRollDip =
      (reduceShake ? this.rollCamDip * 0.35 : this.rollCamDip) * (1 - flightBlend);
    const activeRollPullBack = this.rollCamPullBack * (1 - flightBlend);

    // A2: Normal jump follows 0% of jump height above floor; Super jump follows 60%
    const jumpHeightAboveFloor = Math.max(0, this.playerY - this.currentFloorY);
    const jumpFollowFactor = this.activeJumpWasSuper
      ? MOTION_CONFIG.jump.superCameraFollowY
      : MOTION_CONFIG.jump.normalCameraFollowY;
    const groundTrackY =
      this.currentFloorY * camCfg.roofFollowFactorY +
      jumpHeightAboveFloor * jumpFollowFactor;
    const flightTrackY = this.playerY * 0.72;
    const camTrackY = THREE.MathUtils.lerp(
      groundTrackY,
      flightTrackY,
      flightBlend
    );

    let targetX = this.playerX * camCfg.laneSwayFactor;
    let targetY =
      THREE.MathUtils.lerp(camCfg.baseHeight, camCfg.flightHeight, flightBlend) +
      camTrackY -
      activeRollDip -
      landDipOffset -
      launchEase * 0.45;
    let targetZ =
      (isPortrait ? camCfg.baseDistancePortrait : camCfg.baseDistanceDesktop) +
      0.65 * flightBlend +
      activeRollPullBack -
      launchEase * 0.8;
    let lookX = this.playerX * 0.44;
    const groundSightBoost =
      this.currentFloorY * 0.48 +
      jumpHeightAboveFloor * (this.activeJumpWasSuper ? 0.45 : 0.14);
    const flightSightBoost = this.playerY * 0.78;
    const elevatedSightBoost = THREE.MathUtils.lerp(
      groundSightBoost,
      flightSightBoost,
      flightBlend
    );
    let lookY =
      THREE.MathUtils.lerp(camCfg.lookY + parkOffsetY, 1.35, flightBlend) +
      elevatedSightBoost -
      activeRollDip * 0.65 -
      landDipOffset * 0.4;
    let lookZ: number =
      camCfg.lookZ -
      (1 - flightBlend) *
        (this.currentFloorY > 0.35 ? Math.min(4.2, this.currentFloorY * 1.35) : 0);

    if (this.gameState === 'title') {
      if (this.isCustomizeCamera) {
        const frame = getCustomizeCameraFraming(isPortrait);
        const sway = Math.sin(this.elapsedTime * 0.65) * 0.032;
        const targetYaw = this.getCustomizeTurntableYaw(this.customizePreviewAngle) + sway;
        const yawLerp = 1 - Math.exp(-11 * dt);
        this.playerChar.root.rotation.y +=
          (targetYaw - this.playerChar.root.rotation.y) * yawLerp;
        targetX = 0;
        targetY = frame.posY;
        targetZ = frame.posZ;
        lookX = 0;
        lookY = frame.lookY;
        lookZ = 0;
      } else {
        this.playerChar.root.rotation.y = 0;
        targetX = Math.sin(this.elapsedTime * 0.35) * 0.35;
        targetY = 2.88;
        targetZ = isPortrait ? 6.6 : 5.55;
        lookX = 0;
        lookY = 1.02;
        lookZ = -12;
      }
    } else if (
      this.gameState === 'crashing' ||
      this.gameState === 'second_chance' ||
      this.gameState === 'gameover'
    ) {
      if (this.shadowConsumedCrash) {
        targetX = this.playerX * 0.78 + 0.42;
        targetY = 2.35;
        targetZ = Math.max(
          this.playerZ + 3.8,
          isPortrait ? camCfg.crashZoomDistancePortrait : camCfg.crashZoomDistanceDesktop
        );
        lookX = this.playerX;
        lookY = 0.65;
        lookZ = this.playerZ - 0.15;
      } else {
        targetX = this.playerX * 0.72 + 0.55;
        targetY = camCfg.crashZoomHeight;
        targetZ = Math.max(
          this.playerZ + 3.85,
          isPortrait ? camCfg.crashZoomDistancePortrait : camCfg.crashZoomDistanceDesktop
        );
        lookX = this.playerX;
        lookY = 0.85;
        lookZ = this.playerZ - 0.6;
      }
    }

    // Safe overhead geometry clearance: keeps camera cleanly above low overhead bars/tunnels
    // without ever plunging an elevated chase or flight camera downward into the road!
    if (this.gameState === 'playing' || this.gameState === 'recovering') {
      targetY = resolveOverheadCameraClearance({
        targetY,
        targetX,
        camZ: this.camPos.z,
        flightBlend,
        margin: MOTION_CONFIG.cameraAndVfx.overheadClearanceMarginM,
        obstacles: this.activeObstacles,
      });
    }

    const isCrashCam =
      this.gameState === 'crashing' ||
      this.gameState === 'second_chance' ||
      this.gameState === 'gameover';
    const posDampX = 1 - Math.exp(-(isCrashCam ? 4.2 : 8.5) * dt);
    const posDampY = 1 - Math.exp(-(isCrashCam ? 4.2 : isFlying ? 7.8 : 9.5) * dt);
    const lookDamp = 1 - Math.exp(-(isCrashCam ? 5.2 : isFlying ? 8.5 : 11.0) * dt);

    this.camPos.x += (targetX - this.camPos.x) * posDampX;
    this.camPos.y += (targetY - this.camPos.y) * posDampY;
    this.camPos.z += (targetZ - this.camPos.z) * posDampY;

    this.camLook.x += (lookX - this.camLook.x) * lookDamp;
    this.camLook.y += (lookY - this.camLook.y) * lookDamp;
    this.camLook.z += (lookZ - this.camLook.z) * lookDamp;

    // Impact-only shake (heavily attenuated if reduceCameraShake is enabled)
    if (this.camShakeTimer > 0) {
      this.camShakeTimer = Math.max(0, this.camShakeTimer - dt);
      this.camTrauma = Math.max(
        this.camTrauma,
        (this.camShakeTimer / 0.24) * 0.65
      );
    } else {
      this.camTrauma = Math.max(0, this.camTrauma - dt * 2.8);
    }
    const shakeScale = reduceShake ? 0.16 : 1.0;
    const shake = this.camTrauma * this.camTrauma * shakeScale;
    const shakeX = shake * (Math.random() * 2 - 1) * 0.28;
    const shakeY = shake * (Math.random() * 2 - 1) * 0.18;

    // Dynamic FOV: speed widening + power-up surge + A2 jump takeoff +2° boost
    const baseFov = isPortrait ? camCfg.fovPortrait : camCfg.fovDesktop;
    const speedRatio =
      this.gameState === 'playing' || this.gameState === 'recovering'
        ? computeSpeedRatio(this.distance)
        : 0;
    const speedFovBoost = speedRatio * camCfg.speedFovBoostMax;
    const powerFovBoost =
      this.activePowerUps.has('flight') || this.activePowerUps.has('speed_boost')
        ? 4.2 * (this.activePowerUps.has('flight') ? Math.max(0.35, flightBlend) : 1)
        : this.activePowerUps.has('high_jump') || this.activePowerUps.has('hoverboard')
        ? 2.2
        : this.activePowerUps.has('focus_mode')
        ? -2.0
        : 0;
    const powerSurgeFov = computePowerSurgeFov(
      this.powerSurgeTimer,
      camCfg.powerUpFovKick,
      0.65
    );
    const launchFovBoost = launchEase * 3.8;
    const targetFov =
      baseFov +
      speedFovBoost +
      powerFovBoost +
      powerSurgeFov +
      launchFovBoost +
      this.jumpFovBoost;
    if (Math.abs(this.currentFov - targetFov) > 0.05) {
      this.currentFov +=
        (targetFov - this.currentFov) * (1 - Math.exp(-7.5 * dt));
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Subtle smooth camera banking tilt on lane switches + gentle side-barrel-roll (R2) bank only
    const isSideBarrelRoll =
      this.isSliding &&
      this.activeRollVariant === 'R2' &&
      !this.activePowerUps.has('hoverboard') &&
      !isFlying;
    const rollTiltMaxRad = THREE.MathUtils.degToRad(
      Math.min(1.6, MOTION_CONFIG.roll.cameraTiltDeg)
    );
    const rollPhaseTilt = isSideBarrelRoll
      ? Math.sin(
          THREE.MathUtils.clamp(
            this.rollElapsedS / Math.max(0.05, this.rollDurationS),
            0,
            1
          ) * Math.PI
        ) *
        (reduceShake ? rollTiltMaxRad * 0.25 : rollTiltMaxRad) *
        this.lastLaneChangeDir
      : 0;
    const targetRoll =
      this.gameState === 'playing' || this.gameState === 'recovering'
        ? THREE.MathUtils.clamp(
            -this.lateralVel * (reduceShake ? 0.0012 : 0.003) + rollPhaseTilt,
            -(camCfg.laneRollMaxRad + rollTiltMaxRad),
            camCfg.laneRollMaxRad + rollTiltMaxRad
          )
        : 0;
    this.camRoll += (targetRoll - this.camRoll) * (1 - Math.exp(-10.5 * dt));

    this.camera.position.set(
      this.camPos.x + shakeX,
      this.camPos.y + shakeY,
      Math.max(2.9, this.camPos.z)
    );
    _lookTarget.copy(this.camLook);
    this.camera.lookAt(_lookTarget);
    if (Math.abs(this.camRoll) > 0.0001) {
      this.camera.rotateZ(this.camRoll);
    }
  }

  private getActiveMissionsHud(): HUDState['activeMissions'] {
    const activeDefs = getActiveMissions(this.saveData.completedMissions, 3);
    return activeDefs.map((def) => {
      const saved = this.saveData.missionProgress[def.id] ?? 0;
      let live = saved;
      switch (def.metric) {
        case 'positive_collected':
          live = saved + this.moralState.positiveCollected;
          break;
        case 'negative_avoided':
          live = saved + this.negativeAvoided;
          break;
        case 'distance':
          live = saved + Math.floor(this.distance);
          break;
        case 'honesty_collected':
          live = saved + this.runHonesty;
          break;
        case 'trustworthiness_collected':
          live = saved + this.runTrustworthiness;
          break;
        case 'charity_collected':
          live = saved + this.runCharity;
          break;
        case 'no_collision_distance':
          live = Math.max(saved, Math.floor(this.noCollisionDistance));
          break;
        case 'streak_reached':
          live = Math.max(saved, this.moralState.longestStreak);
          break;
        case 'values_earned':
          live = saved + this.moralState.valuesScore;
          break;
        case 'quiz_correct':
          live = saved + this.runQuizzesCorrect;
          break;
      }
      return {
        def,
        current: Math.min(def.target, live),
      };
    });
  }

  private emitHud(force = false): void {
    const nowMs = performance.now();
    const permMult = this.saveData.permanentMultiplier || 1.0;
    const mult = computeEffectiveMultiplier(
      this.moralState.streak,
      this.activePowerUps.has('score_multiplier'),
      permMult
    );
    const isPlayingActive =
      this.gameState === 'playing' || this.gameState === 'recovering';

    // Keep true peak multiplier strictly synchronized with the live HUD multiplier
    if (isPlayingActive) {
      this.moralState.bestMultiplier = trackBestMultiplier(
        this.moralState.bestMultiplier,
        mult
      );
    }

    if (
      this.recentFeedback &&
      nowMs - this.recentFeedback.timestamp > 1250
    ) {
      this.recentFeedback = null;
    }

    if (
      this.streakCelebration &&
      nowMs - this.streakCelebration.timestamp > 1650
    ) {
      this.streakCelebration = null;
    }

    if (
      this.multiplierToast &&
      nowMs - this.multiplierToast.timestamp > 2100
    ) {
      this.multiplierToast = null;
    }

    if (
      this.styleFlipToast &&
      nowMs - this.styleFlipToast.timestamp > 1050
    ) {
      this.styleFlipToast = null;
    }

    const countdownValue = Math.max(1, Math.ceil(this.countdownTimer / 0.8));
    const feedbackId = this.recentFeedback?.id ?? -1;
    const streakCelebId = this.streakCelebration?.id ?? -1;
    const multToastId = this.multiplierToast?.id ?? -1;
    const styleToastId = this.styleFlipToast?.id ?? -1;
    const stumbleActive = this.stumbleTimer > 0;
    const headstartReady = this.isHeadstartReady();

    const isCritical =
      force ||
      this.gameState !== this.lastEmittedGameState ||
      (this.gameState === 'countdown' &&
        countdownValue !== this.lastEmittedCountdownInt) ||
      this.lastCrashCause !== this.lastEmittedCrashCause ||
      stumbleActive !== this.lastEmittedStumble ||
      this.sideHitStage !== this.lastEmittedSideHitStage ||
      this.tutorialStep !== this.lastEmittedTutorialStep ||
      this.vehicleWarnings.length !== this.lastEmittedWarningCount ||
      headstartReady !== this.lastEmittedHeadstartReady ||
      feedbackId !== this.lastEmittedFeedbackId ||
      streakCelebId !== this.lastEmittedStreakCelebId ||
      multToastId !== this.lastEmittedMultToastId ||
      styleToastId !== this.lastEmittedStyleToastId;

    // Throttle regular gameplay HUD pushes to ~12 Hz without allocating the hud object
    if (
      !isCritical &&
      isPlayingActive &&
      nowMs - this.lastHudEmitTime < 1000 / 12
    ) {
      return;
    }

    this.lastHudEmitTime = nowMs;
    this.lastEmittedGameState = this.gameState;
    this.lastEmittedCountdownInt = countdownValue;
    this.lastEmittedFeedbackId = feedbackId;
    this.lastEmittedStreakCelebId = streakCelebId;
    this.lastEmittedMultToastId = multToastId;
    this.lastEmittedStyleToastId = styleToastId;
    this.lastEmittedCrashCause = this.lastCrashCause;
    this.lastEmittedStumble = stumbleActive;
    this.lastEmittedSideHitStage = this.sideHitStage;
    this.lastEmittedTutorialStep = this.tutorialStep;
    this.lastEmittedWarningCount = this.vehicleWarnings.length;
    this.lastEmittedHeadstartReady = headstartReady;

    const dist = Math.floor(this.distance);
    const activeMissions = this.getActiveMissionsHud();

    const speedRatio = computeSpeedRatio(this.distance);
    const speedLinesIntensity = computeAnimeSpeedLinesIntensity({
      isPlaying: isPlayingActive,
      speedRatio,
      launchProgress: this.launchSeqTimer > 0 ? this.launchSeqTimer / 0.95 : 0,
      isFlying: this.activePowerUps.has('flight'),
      isHoverboard: this.activePowerUps.has('hoverboard'),
      laneCutPulse: Math.min(1, Math.abs(this.lateralVel) / 14),
      powerSurgeNorm: this.powerSurgeTimer > 0 ? this.powerSurgeTimer / 0.65 : 0,
    });

    if (this.nearMissPopups.length > 0) {
      this.nearMissPopups = this.nearMissPopups.filter(
        (p) => nowMs - p.timestamp <= 520
      );
    }

    const hud: HUDState = {
      gameState: this.gameState,
      countdownValue,
      valuesScore: this.moralState.valuesScore,
      distance: dist,
      multiplier: mult,
      permanentMultiplier: permMult,
      streak: this.moralState.streak,
      speed: Math.round(this.currentSpeed * 3.6),
      speedRatio,
      speedLinesIntensity,
      stage: getStageForDistance(dist),
      currentZone: this.currentZoneDef,
      activePowerUps: Array.from(this.activePowerUps.values()).map((p) => ({
        ...p,
      })),
      activeMissions,
      activeMission: activeMissions[0] ?? null,
      recentFeedback: this.recentFeedback,
      streakCelebration: this.streakCelebration,
      vehicleWarnings: this.vehicleWarnings,
      nearMissPopups: this.nearMissPopups.map((p) => ({ ...p })),
      stumbleActive,
      chaserActive: this.chaserActive,
      chaserStage: this.sideHitStage,
      chaserOutrunAlpha: this.chaserActive
        ? this.shadowConsumedCrash
          ? 1
          : computeGhaflaOutrunState(
              this.chaserOutrunTimer,
              GHAFLA_OUTRUN_DURATION_S
            ).fadeFactor
        : 0,
      chaserPositivesRemaining: Math.max(0, 3 - this.chaserPositiveCounter),
      hoverboardReady:
        this.saveData.hoverboardCharges > 0 &&
        !this.activePowerUps.has('hoverboard') &&
        !this.activePowerUps.has('flight'),
      hoverboardActive: this.activePowerUps.has('hoverboard'),
      hoverboardCharges: this.saveData.hoverboardCharges,
      headstartReady,
      headstartCharges: this.saveData.headstartCharges,
      headstartTimeLeft: headstartReady
        ? Math.max(0, HEADSTART_WINDOW_S - this.runElapsedS)
        : 0,
      reviveTickets: this.saveData.reviveTickets,
      revivesUsed: this.revivesUsed,
      secondChanceTimeLeft: Math.max(0, this.secondChanceTimer),
      crashCause: this.lastCrashCause,
      recentRunValues: [...this.recentRunValues],
      tutorialActive: this.tutorialActive,
      tutorialStep: this.tutorialStep,
      playerLane: this.targetLane,
      playerAction: this.playerAction,
      hasShield: this.activePowerUps.has('shield'),
      hasSecondChance: this.activePowerUps.has('second_chance'),
      coinPulseId: this.coinPulseId,
      multiplierToast: this.multiplierToast,
      showMultiplierIntroHint:
        this.multiplierIntroTimer > 0 && isPlayingActive && !this.tutorialActive,
      showChaserLabel: this.chaserLabelTimer > 0 && isPlayingActive,
      styleFlipToast: this.styleFlipToast,
      debugTelemetry: {
        seed: this.runSeed,
        activeJumpVariant: this.playerChar.getActiveJumpVariant(),
        activeRollVariant: this.playerChar.getActiveRollVariant(),
        reactionTimeS: Number(computeReactionTime(this.currentSpeed).toFixed(2)),
        activeMovingVehicles: this.trafficManager.getActiveCount(),
        minVehicleGap: this.trafficManager.getCurrentMinGap(),
        counters: { ...this.fairnessCounters },
        overlayEnabled: this.debugOverlayEnabled,
        autoplayEnabled: this.autoplayBotEnabled,
        autoplaySpeedMult: this.autoplaySpeedMult,
        autoplayElapsedS: Number(this.autoplayElapsedS.toFixed(1)),
        autoplayNearMisses: this.autoplayNearMisses,
      } satisfies DebugTelemetry,
    };
    this.callbacks.onHudUpdate(hud);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('blur', this.boundBlur);
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);
    window.removeEventListener('touchstart', this.boundTouchStart);
    window.removeEventListener('touchmove', this.boundTouchMove);
    window.removeEventListener('touchend', this.boundTouchEnd);
    this.renderer.domElement.removeEventListener('dblclick', this.boundDblClick);
    for (const p of this.x2CoinPopups) {
      this.scene.remove(p.sprite);
      p.mat.dispose();
    }
    this.x2PopupTex?.dispose();
    this.x2PopupTex = null;
    this.x2CoinPopups = [];
    this.debugOverlayGroup.traverse((obj) => {
      if (obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.scene.remove(this.debugOverlayGroup);
    this.khartoumHorizon.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.scene.remove(this.khartoumHorizon);
    this.skyDome.geometry.dispose();
    this.skyDomeMat.dispose();
    this.audio.dispose();
    this.chaser.dispose();
    this.textures.dispose();
    this.builder.dispose();
    this.particles.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
