import * as THREE from 'three';
import { LANE_WIDTH, POWERUP_DEFS } from './config';
import type {
  EnvironmentId,
  MoralValueDef,
  ObstacleKind,
  PowerUpType,
} from './types';
import type { ProceduralTextures } from './ProceduralTextures';

export const SEGMENT_LENGTH = 40;
export const ROAD_WIDTH = LANE_WIDTH * 3 + 1.4; // 10.4m road bed

const CAR_COLORS = [
  0x1d70f5, // Vibrant sapphire blue
  0xef233c, // Bright cherry red
  0x10b981, // Vivid emerald green
  0xf59e0b, // Sunny amber taxi gold
  0x8b5cf6, // Electric violet
  0x06b6d4, // Crisp aqua cyan
  0xf8fafc, // Bright pearl white
];

/**
 * Factory for composite multi-part realistic 3D environment segments, obstacles,
 * Arabic moral choice gates/orbs, power-ups, and zero-GC InstancedMesh particles.
 */
export class WorldBuilder {
  private textures: ProceduralTextures;
  private sharedMaterials: THREE.Material[] = [];

  // Shared core materials
  private readonly concreteMat: THREE.MeshStandardMaterial;
  private readonly darkSteelMat: THREE.MeshStandardMaterial;
  private readonly chromeMat: THREE.MeshStandardMaterial;
  private readonly tireMat: THREE.MeshStandardMaterial;
  private readonly glassMat: THREE.MeshStandardMaterial;
  private readonly taillightMat: THREE.MeshStandardMaterial;
  private readonly headlightMat: THREE.MeshStandardMaterial;
  private readonly amberBeaconMat: THREE.MeshStandardMaterial;
  private readonly woodMat: THREE.MeshStandardMaterial;
  private readonly hazardMat: THREE.MeshStandardMaterial;
  private readonly foliageMatA: THREE.MeshStandardMaterial;
  private readonly foliageMatB: THREE.MeshStandardMaterial;
  private readonly trunkMat: THREE.MeshStandardMaterial;
  private readonly emeraldGlowMat: THREE.MeshStandardMaterial;
  private readonly goldTrimMat: THREE.MeshStandardMaterial;
  private readonly crimsonGlowMat: THREE.MeshStandardMaterial;
  private readonly darkCrimsonFrameMat: THREE.MeshStandardMaterial;
  private readonly coinDiscGeo: THREE.CylinderGeometry;
  private readonly coinRimGeo: THREE.TorusGeometry;
  private readonly coinEmblemGeo: THREE.BoxGeometry;
  private readonly coinGlintGeo: THREE.ShapeGeometry;
  private readonly coinFlashRingGeo: THREE.RingGeometry;
  private readonly coinFaceTex: THREE.CanvasTexture;
  private readonly coinBumpTex: THREE.CanvasTexture;
  private readonly coinGoldMat: THREE.MeshPhysicalMaterial;
  private readonly coinEdgeMat: THREE.MeshStandardMaterial;
  private readonly coinRimMat: THREE.MeshStandardMaterial;
  private readonly coinEmblemMat: THREE.MeshStandardMaterial;
  private readonly coinGlintMat: THREE.MeshBasicMaterial;
  private readonly coinFlashMat: THREE.MeshBasicMaterial;
  private readonly quadShadowGeo: THREE.CircleGeometry;
  private readonly quadShadowMat: THREE.MeshBasicMaterial;
  private readonly coinHaloGeo: THREE.RingGeometry;
  private readonly coinHaloMat: THREE.MeshBasicMaterial;
  private readonly obstacleShadowGeo: THREE.PlaneGeometry;
  private readonly obstacleShadowTex: THREE.CanvasTexture;
  private readonly obstacleShadowMat: THREE.MeshBasicMaterial;
  private readonly slideClearanceMat: THREE.MeshStandardMaterial;
  private readonly skylineMat: THREE.MeshStandardMaterial;
  private x2BadgeTex: THREE.CanvasTexture | null = null;

  constructor(textures: ProceduralTextures) {
    this.textures = textures;
    const stoneBump = textures.getStoneBumpTexture();

    this.concreteMat = new THREE.MeshStandardMaterial({
      color: 0xb8b5ae,
      roughness: 0.88,
      metalness: 0.04,
      bumpMap: stoneBump,
      bumpScale: 0.04,
    });
    this.darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x2b3138,
      roughness: 0.42,
      metalness: 0.72,
    });
    this.chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd9dee3,
      roughness: 0.18,
      metalness: 0.9,
    });
    this.tireMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c1e,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.glassMat = new THREE.MeshStandardMaterial({
      color: 0x1c2c3a,
      roughness: 0.12,
      metalness: 0.65,
    });
    this.taillightMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xb91c1c,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe4a0,
      emissiveIntensity: 1.6,
      roughness: 0.15,
    });
    this.amberBeaconMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    });
    this.woodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getWoodCrateTexture(),
      roughness: 0.82,
      metalness: 0.02,
    });
    this.hazardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getHazardStripeTexture(),
      roughness: 0.55,
      metalness: 0.08,
    });
    this.foliageMatA = new THREE.MeshStandardMaterial({
      color: 0x1ea849,
      roughness: 0.72,
      metalness: 0.02,
    });
    this.foliageMatB = new THREE.MeshStandardMaterial({
      color: 0x38d465,
      roughness: 0.68,
      metalness: 0.02,
    });
    this.trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c4632,
      roughness: 0.92,
      metalness: 0.01,
    });
    this.emeraldGlowMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.45,
    });
    this.goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      emissive: 0x5c4608,
      emissiveIntensity: 0.35,
      roughness: 0.24,
      metalness: 0.85,
    });
    this.crimsonGlowMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 1.15,
      roughness: 0.28,
      metalness: 0.35,
    });
    this.darkCrimsonFrameMat = new THREE.MeshStandardMaterial({
      color: 0x3b1217,
      roughness: 0.52,
      metalness: 0.5,
    });

    // Shared gleaming 3D Real-Gold Coin collectible («رصيد القيم»)
    this.coinDiscGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.088, 28);
    this.coinDiscGeo.rotateX(Math.PI / 2);

    this.coinRimGeo = new THREE.TorusGeometry(0.352, 0.042, 10, 28);
    this.coinEmblemGeo = new THREE.BoxGeometry(0.22, 0.22, 0.106);

    // Crisp 4-point anime star glint shape
    const starShape = new THREE.Shape();
    const outerR = 0.135;
    const innerR = 0.026;
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? outerR : innerR;
      const sx = Math.cos(ang) * r;
      const sy = Math.sin(ang) * r;
      if (i === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();
    this.coinGlintGeo = new THREE.ShapeGeometry(starShape);
    this.coinFlashRingGeo = new THREE.RingGeometry(0.28, 0.44, 24);

    // Procedural Vibrant Sunny-Yellow face + crisp recessed groove bump map
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 256;
    faceCanvas.height = 256;
    const fctx = faceCanvas.getContext('2d')!;
    const fcx = 128;
    const fcy = 128;

    const baseGrad = fctx.createLinearGradient(28, 18, 228, 238);
    baseGrad.addColorStop(0, '#fffde0');
    baseGrad.addColorStop(0.26, '#fff176');
    baseGrad.addColorStop(0.55, '#fde047');
    baseGrad.addColorStop(0.82, '#facc15');
    baseGrad.addColorStop(1, '#fef08a');
    fctx.fillStyle = baseGrad;
    fctx.fillRect(0, 0, 256, 256);

    // Subtle radial sunny sheen rays
    fctx.save();
    fctx.translate(fcx, fcy);
    for (let i = 0; i < 36; i++) {
      fctx.rotate((Math.PI * 2) / 36);
      fctx.fillStyle =
        i % 2 === 0 ? 'rgba(255, 254, 235, 0.16)' : 'rgba(202, 138, 4, 0.08)';
      fctx.beginPath();
      fctx.moveTo(0, 0);
      fctx.lineTo(126, -7);
      fctx.lineTo(126, 7);
      fctx.closePath();
      fctx.fill();
    }
    fctx.restore();

    // Soft warm-yellow recessed ring groove for crisp face-to-rim definition
    fctx.strokeStyle = 'rgba(202, 138, 4, 0.52)';
    fctx.lineWidth = 9;
    fctx.beginPath();
    fctx.arc(fcx, fcy, 100, 0, Math.PI * 2);
    fctx.stroke();

    // Bright pale-yellow inner chamfer highlight ring
    fctx.strokeStyle = 'rgba(255, 253, 219, 0.88)';
    fctx.lineWidth = 4;
    fctx.beginPath();
    fctx.arc(fcx, fcy, 92, 0, Math.PI * 2);
    fctx.stroke();

    // Soft diagonal sheen sweep across the yellow face
    const sheenGrad = fctx.createLinearGradient(44, 22, 186, 174);
    sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
    sheenGrad.addColorStop(0.45, 'rgba(255,254,230,0.32)');
    sheenGrad.addColorStop(0.55, 'rgba(255,255,255,0.48)');
    sheenGrad.addColorStop(0.66, 'rgba(255,254,230,0.14)');
    sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
    fctx.fillStyle = sheenGrad;
    fctx.fillRect(0, 0, 256, 256);

    this.coinFaceTex = new THREE.CanvasTexture(faceCanvas);
    this.coinFaceTex.colorSpace = THREE.SRGBColorSpace;
    this.coinFaceTex.anisotropy = 4;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 128;
    bumpCanvas.height = 128;
    const bctx = bumpCanvas.getContext('2d')!;
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 128, 128);
    bctx.strokeStyle = '#303030';
    bctx.lineWidth = 6;
    bctx.beginPath();
    bctx.arc(64, 64, 50, 0, Math.PI * 2);
    bctx.stroke();
    bctx.strokeStyle = '#e5e5e5';
    bctx.lineWidth = 4;
    bctx.beginPath();
    bctx.arc(64, 64, 44, 0, Math.PI * 2);
    bctx.stroke();
    this.coinBumpTex = new THREE.CanvasTexture(bumpCanvas);

    this.coinGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff05a,
      map: this.coinFaceTex,
      bumpMap: this.coinBumpTex,
      bumpScale: 0.026,
      emissive: 0xca9a04,
      emissiveIntensity: 0.28,
      roughness: 0.24,
      metalness: 0.34,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
    });
    this.coinEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xa16207,
      emissiveIntensity: 0.18,
      roughness: 0.3,
      metalness: 0.32,
    });
    this.coinRimMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0x854d0e,
      emissiveIntensity: 0.14,
      roughness: 0.32,
      metalness: 0.32,
    });
    this.coinEmblemMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef9c3,
      emissive: 0xeab308,
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.28,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
    });
    this.coinGlintMat = new THREE.MeshBasicMaterial({
      color: 0xfffde7,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.coinFlashMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.quadShadowGeo = new THREE.CircleGeometry(0.35, 14);
    this.quadShadowGeo.rotateX(-Math.PI / 2);
    this.quadShadowMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });

    // Subtle pooled golden outer halo ring around 3D coins for clear distance visibility
    this.coinHaloGeo = new THREE.RingGeometry(0.37, 0.47, 24);
    this.coinHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Feathered elliptical contact shadow for grounding obstacles cleanly onto the asphalt
    this.obstacleShadowGeo = new THREE.PlaneGeometry(1, 1);
    this.obstacleShadowGeo.rotateX(-Math.PI / 2);
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 64;
    shCanvas.height = 64;
    const shCtx = shCanvas.getContext('2d')!;
    const shGrad = shCtx.createRadialGradient(32, 32, 6, 32, 32, 30);
    shGrad.addColorStop(0, 'rgba(6, 12, 22, 0.56)');
    shGrad.addColorStop(0.55, 'rgba(6, 12, 22, 0.30)');
    shGrad.addColorStop(1, 'rgba(6, 12, 22, 0)');
    shCtx.fillStyle = shGrad;
    shCtx.fillRect(0, 0, 64, 64);
    this.obstacleShadowTex = new THREE.CanvasTexture(shCanvas);
    this.obstacleShadowMat = new THREE.MeshBasicMaterial({
      map: this.obstacleShadowTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });

    // Distinct turquoise-white clearance light strip for slide-under obstacles
    this.slideClearanceMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.05,
      roughness: 0.22,
      metalness: 0.15,
    });

    // Atmospheric low-detail distant skyline silhouette material (3rd depth layer)
    this.skylineMat = new THREE.MeshStandardMaterial({
      color: 0x6f8fa8,
      roughness: 0.92,
      metalness: 0.05,
    });

    this.sharedMaterials.push(
      this.concreteMat,
      this.darkSteelMat,
      this.chromeMat,
      this.tireMat,
      this.glassMat,
      this.taillightMat,
      this.headlightMat,
      this.amberBeaconMat,
      this.woodMat,
      this.hazardMat,
      this.foliageMatA,
      this.foliageMatB,
      this.trunkMat,
      this.emeraldGlowMat,
      this.goldTrimMat,
      this.crimsonGlowMat,
      this.darkCrimsonFrameMat,
      this.coinGoldMat,
      this.coinEdgeMat,
      this.coinRimMat,
      this.coinEmblemMat,
      this.coinGlintMat,
      this.coinFlashMat,
      this.quadShadowMat,
      this.coinHaloMat,
      this.obstacleShadowMat,
      this.slideClearanceMat,
      this.skylineMat
    );
  }

  private addContactShadow(
    group: THREE.Group,
    width: number,
    length: number,
    zOffset = 0
  ): void {
    const sh = new THREE.Mesh(this.obstacleShadowGeo, this.obstacleShadowMat);
    sh.scale.set(width, 1, length);
    sh.position.set(0, 0.015, zOffset);
    group.add(sh);
  }

  /**
   * Clones shared materials on a pooled vehicle mesh once at creation time so individual
   * side vehicles can smoothly fade to ~35% opacity without affecting other vehicles.
   */
  private attachInstanceFadeMaterials(group: THREE.Group): void {
    const clonedByOrig = new Map<THREE.Material, THREE.Material>();
    const fadeMats: THREE.Material[] = [];

    group.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      // Leave the ground contact shadow untouched
      if (child.material === this.obstacleShadowMat) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const nextMats = mats.map((m) => {
        const existing = clonedByOrig.get(m);
        if (existing) return existing;
        const inst = m.clone();
        inst.userData = {
          ...(inst.userData || {}),
          baseTransparent: inst.transparent,
          baseDepthWrite: inst.depthWrite,
        };
        clonedByOrig.set(m, inst);
        fadeMats.push(inst);
        return inst;
      });
      child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
    });

    group.userData.fadeMats = fadeMats;
    group.userData.isLargeVehicle = true;
    group.userData.currentFadeOpacity = 1;
  }

  public createEnvironmentSegment(
    env: EnvironmentId,
    segmentIdx: number
  ): THREE.Group {
    const group = new THREE.Group();
    group.userData.envId = env;
    const roadTex = this.textures.getRoadTextures(env);

    // 1. Wide surrounding ground plane extending far beyond the boulevard so nothing floats in a void
    const groundColors: Record<EnvironmentId, number> = {
      modern_urban: 0x5a6875,
      traditional_souq: 0xc2986b,
      green_park: 0x2f7539,
      school_campus: 0x6f9468,
      night_city: 0x101c2b,
      desert_road: 0xd6ab76,
      old_city: 0xb29977,
      future_city: 0x121b26,
    };
    const wideGround = new THREE.Mesh(
      new THREE.PlaneGeometry(160, SEGMENT_LENGTH + 0.2),
      new THREE.MeshStandardMaterial({
        color: groundColors[env],
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    wideGround.rotation.x = -Math.PI / 2;
    wideGround.position.y = -0.04;
    wideGround.receiveShadow = true;
    group.add(wideGround);

    // 2. Main 3-lane boulevard road surface (offset Y = 0 to avoid Z-fighting)
    const roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH, SEGMENT_LENGTH + 0.08),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: roadTex.map,
        bumpMap: roadTex.bumpMap,
        bumpScale: 0.03,
        roughness: env === 'future_city' ? 0.52 : 0.82,
        metalness: env === 'future_city' ? 0.2 : 0.04,
      })
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.y = 0;
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    // 3. Raised sidewalks & curbs flanking both sides
    const sidewalkColor =
      env === 'desert_road'
        ? 0xc49c6c
        : env === 'traditional_souq'
        ? 0xd4b48a
        : env === 'old_city'
        ? 0xc5ad8a
        : env === 'green_park'
        ? 0x899482
        : env === 'school_campus'
        ? 0xd6cfc2
        : env === 'night_city' || env === 'future_city'
        ? 0x243447
        : 0xb0aea8;

    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: sidewalkColor,
      roughness: 0.86,
      metalness: 0.05,
      bumpMap: this.textures.getStoneBumpTexture(),
      bumpScale: 0.025,
    });

    [-1, 1].forEach((side) => {
      const sw = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.22, SEGMENT_LENGTH + 0.08),
        sidewalkMat
      );
      sw.position.set(side * (ROAD_WIDTH / 2 + 1.8), 0.11, 0);
      sw.receiveShadow = true;
      group.add(sw);

      // Curb stone bevel
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.26, SEGMENT_LENGTH + 0.08),
        this.concreteMat
      );
      curb.position.set(side * (ROAD_WIDTH / 2 + 0.12), 0.13, 0);
      curb.receiveShadow = true;
      group.add(curb);
    });

    // 4. Environment-specific realistic architecture, foliage, streetlamps & landmarks
    if (env === 'modern_urban') {
      this.populateModernUrban(group, segmentIdx);
    } else if (env === 'traditional_souq') {
      this.populateTraditionalSouq(group, segmentIdx);
    } else if (env === 'green_park') {
      this.populateGreenPark(group, segmentIdx);
    } else if (env === 'school_campus') {
      this.populateSchoolCampus(group, segmentIdx);
    } else if (env === 'night_city') {
      this.populateNightCity(group, segmentIdx);
    } else if (env === 'desert_road') {
      this.populateDesertRoad(group, segmentIdx);
    } else if (env === 'old_city') {
      this.populateOldCity(group, segmentIdx);
    } else {
      this.populateFutureCity(group, segmentIdx);
    }

    // 4.5. InstancedMesh road-edge cat's-eye reflector studs (1 draw call per segment, zero lane-line doubling!)
    const studGeo = new THREE.BoxGeometry(0.14, 0.035, 0.34);
    const studMat = new THREE.MeshBasicMaterial({
      color: env === 'night_city' || env === 'future_city' ? 0x38bdf8 : 0xfef08a,
    });
    const studRows = 10;
    const studInst = new THREE.InstancedMesh(studGeo, studMat, studRows * 2);
    const dDummy = new THREE.Object3D();
    let dIdx = 0;
    for (let r = 0; r < studRows; r++) {
      const dz = -SEGMENT_LENGTH * 0.46 + r * (SEGMENT_LENGTH / studRows);
      for (const lx of [-4.45, 4.45]) {
        dDummy.position.set(lx, 0.02, dz);
        dDummy.rotation.set(0, 0, 0);
        dDummy.scale.set(1, 1, 1);
        dDummy.updateMatrix();
        studInst.setMatrixAt(dIdx++, dDummy.matrix);
      }
    }
    studInst.instanceMatrix.needsUpdate = true;
    studInst.frustumCulled = false;
    group.add(studInst);

    // 5. Cache gently swaying foliage crowns & disable real-time shadow-map overhead (Blob Shadows used instead)
    const swayMeshes: THREE.Object3D[] = [];
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
      if (obj.userData && obj.userData.swayTarget) {
        swayMeshes.push(obj);
      }
    });
    group.userData.swayMeshes = swayMeshes;

    return group;
  }

  private createStreetLamp(side: number, future = false): THREE.Group {
    const lamp = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 6.2, 8),
      this.darkSteelMat
    );
    pole.position.y = 3.1;
    lamp.add(pole);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 0.5, 8),
      this.concreteMat
    );
    base.position.y = 0.25;
    lamp.add(base);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.09, 0.09),
      this.darkSteelMat
    );
    arm.position.set(-side * 0.72, 6.1, 0);
    lamp.add(arm);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.1, 0.24),
      this.darkSteelMat
    );
    head.position.set(-side * 1.38, 6.04, 0);
    lamp.add(head);

    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.05, 0.18),
      future ? this.amberBeaconMat : this.headlightMat
    );
    lens.position.set(-side * 1.38, 5.98, 0);
    lamp.add(lens);

    return lamp;
  }

  private createRealisticTree(
    type: 'urban' | 'palm' | 'cypress',
    variant = 0
  ): THREE.Group {
    const tree = new THREE.Group();
    const scaleVar = 0.88 + ((variant * 37) % 5) * 0.065; // 0.88 .. 1.14 natural variety
    if (type === 'palm') {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.24, 5.4, 8),
        this.trunkMat
      );
      trunk.position.y = 2.7;
      trunk.castShadow = true;
      tree.add(trunk);

      const crownGroup = new THREE.Group();
      crownGroup.position.y = 5.25;
      crownGroup.userData.swayTarget = true;
      crownGroup.userData.swayPhase = variant * 1.17 + 0.4;
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + (variant % 3) * 0.2;
        const frond = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.08, 2.2),
          i % 2 === 0 ? this.foliageMatA : this.foliageMatB
        );
        frond.position.set(
          Math.sin(angle) * 0.95,
          0.05,
          Math.cos(angle) * 0.95
        );
        frond.rotation.y = angle;
        frond.rotation.x = 0.38;
        crownGroup.add(frond);
      }
      tree.add(crownGroup);
    } else if (type === 'cypress') {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 1.4, 7),
        this.trunkMat
      );
      trunk.position.y = 0.7;
      tree.add(trunk);
      const crownGroup = new THREE.Group();
      crownGroup.position.y = 1.4;
      crownGroup.userData.swayTarget = true;
      crownGroup.userData.swayPhase = variant * 1.31 + 1.2;
      const crown1 = new THREE.Mesh(
        new THREE.ConeGeometry(1.05, 4.8, 10),
        variant % 2 === 0 ? this.foliageMatA : this.foliageMatB
      );
      crown1.position.y = 2.2;
      crown1.castShadow = true;
      crownGroup.add(crown1);
      const crown2 = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 2.8, 10),
        variant % 2 === 0 ? this.foliageMatB : this.foliageMatA
      );
      crown2.position.y = 4.0;
      crownGroup.add(crown2);
      tree.add(crownGroup);
    } else {
      // Realistic broadleaf boulevard tree in dressed stone planter with multi-layer foliage
      const planter = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.34, 1.65),
        this.concreteMat
      );
      planter.position.y = 0.17;
      tree.add(planter);

      const soil = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.08, 1.38),
        this.trunkMat
      );
      soil.position.y = 0.35;
      tree.add(soil);

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.21, 2.5, 9),
        this.trunkMat
      );
      trunk.position.y = 1.45;
      trunk.castShadow = true;
      tree.add(trunk);

      // Primary limbs
      [
        [-0.32, 2.35, 0.12, 0.45],
        [0.34, 2.42, -0.14, -0.42],
      ].forEach(([bx, by, bz, rz]) => {
        const limb = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.09, 1.1, 7),
          this.trunkMat
        );
        limb.position.set(bx, by, bz);
        limb.rotation.z = rz;
        tree.add(limb);
      });

      const crownGroup = new THREE.Group();
      crownGroup.position.y = 2.6;
      crownGroup.userData.swayTarget = true;
      crownGroup.userData.swayPhase = variant * 0.93 + 2.1;

      const clusters: [number, number, number, number][] = [
        [0, 0.75, 0, 1.15],
        [-0.72, 0.35, 0.38, 0.84],
        [0.74, 0.45, -0.32, 0.88],
        [-0.38, 0.95, -0.52, 0.78],
        [0.42, 1.02, 0.46, 0.76],
        [0.05, 1.45, -0.05, 0.72],
      ];
      clusters.forEach(([x, y, z, r], idx) => {
        const canopy = new THREE.Mesh(
          new THREE.IcosahedronGeometry(r, 1),
          (idx + variant) % 2 === 0 ? this.foliageMatA : this.foliageMatB
        );
        canopy.position.set(x, y, z);
        canopy.rotation.set(idx * 0.7 + variant * 0.3, idx * 1.1, 0);
        canopy.castShadow = true;
        crownGroup.add(canopy);
      });
      tree.add(crownGroup);
    }
    tree.scale.set(scaleVar, scaleVar * (0.94 + (variant % 3) * 0.06), scaleVar);
    return tree;
  }

  /**
   * Reusable Arabic architectural Mashrabiya lattice window panel & pointed-arch accent
   * to give Zone 1 (modern_urban) and Zone 3 (green_park) cohesive cultural identity with Zone 2.
   */
  private createMashrabiyaBay(
    width: number,
    height: number,
    depth: number,
    accentHex = 0x9a6b3e
  ): THREE.Group {
    const bay = new THREE.Group();
    const latticeMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.72,
      metalness: 0.14,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.42,
      metalness: 0.22,
    });

    // Recessed lattice box
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(depth, height, width),
      latticeMat
    );
    bay.add(body);

    // Subtle horizontal geometric slats & gold cornice band
    for (let i = -1; i <= 1; i++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(depth + 0.06, 0.09, width + 0.08),
        trimMat
      );
      slat.position.y = i * (height * 0.32);
      bay.add(slat);
    }

    // Stepped geometric Islamic cornice above mashrabiya bay
    const crownLower = new THREE.Mesh(
      new THREE.BoxGeometry(depth + 0.14, 0.14, width + 0.22),
      trimMat
    );
    crownLower.position.y = height * 0.5 + 0.08;
    bay.add(crownLower);

    const crownUpper = new THREE.Mesh(
      new THREE.BoxGeometry(depth + 0.06, 0.12, width * 0.72),
      latticeMat
    );
    crownUpper.position.y = height * 0.5 + 0.21;
    bay.add(crownUpper);

    return bay;
  }

  private createArchitecturalBuilding(
    style: 'glass_modern' | 'limestone_modern' | 'heritage_stone' | 'future_tower',
    width: number,
    height: number,
    depth: number,
    variant: number,
    arabicSide: -1 | 0 | 1 = 0
  ): THREE.Group {
    const b = new THREE.Group();
    const facadeTex = this.textures.getBuildingFacade(style, variant);

    // Subtle color tints per variant so neighboring buildings never look cloned
    const tintPalette =
      style === 'glass_modern'
        ? [0xffffff, 0xe8f3fa, 0xf2f7f5, 0xf7f2e8]
        : style === 'limestone_modern'
        ? [0xfff8ec, 0xf5ebd8, 0xf2e4cc, 0xede2cf]
        : [0xffffff, 0xf7eee0, 0xf2e5d2, 0xfaf3e8];
    const tintHex = tintPalette[variant % tintPalette.length];

    // Ground plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.3, 2.4, depth + 0.3),
      this.concreteMat
    );
    plinth.position.y = 1.2;
    b.add(plinth);

    // Main shaft with architectural facade texture
    const shaftMat = new THREE.MeshStandardMaterial({
      color: tintHex,
      map: facadeTex,
      roughness: style === 'glass_modern' || style === 'future_tower' ? 0.28 : 0.76,
      metalness: style === 'glass_modern' || style === 'future_tower' ? 0.25 : 0.05,
    });
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      shaftMat
    );
    shaft.position.y = 2.4 + height / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    b.add(shaft);

    // Roof cornice / parapet
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.45, 0.55, depth + 0.45),
      style === 'future_tower' ? this.darkSteelMat : this.concreteMat
    );
    cornice.position.y = 2.4 + height + 0.25;
    b.add(cornice);

    // Rooftop silhouette variety (stepped Arabic merlon parapet / ground arcade / Mashrabiya bay)
    if (arabicSide !== 0) {
      const roadFaceX = -arabicSide * (width * 0.5 + 0.16);
      const sandTrimMat = new THREE.MeshStandardMaterial({
        color: variant % 2 === 0 ? 0xd9c3a3 : 0x0f766e,
        roughness: 0.65,
        metalness: 0.1,
      });
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        roughness: 0.42,
        metalness: 0.22,
      });
      const alcoveMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.85,
        metalness: 0.08,
      });

      // Stepped geometric merlon crenellations along the road-facing roofline
      for (let mz = -depth * 0.38; mz <= depth * 0.38; mz += 2.6) {
        const merlon = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.78, 0.92),
          sandTrimMat
        );
        merlon.position.set(roadFaceX, 2.4 + height + 0.78, mz);
        b.add(merlon);
      }

      // Ground-floor Arabic arched arcade flush with the road-facing plinth
      const archGeo = new THREE.TorusGeometry(0.92, 0.13, 6, 12, Math.PI);
      for (let az = -depth * 0.3; az <= depth * 0.3; az += depth * 0.3) {
        // Dark recessed archway interior
        const alcove = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.95, 1.84),
          alcoveMat
        );
        alcove.position.set(roadFaceX + arabicSide * 0.04, 1.0, az);
        b.add(alcove);

        // Left & right pilasters
        const archPillarL = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 2.35, 0.34),
          sandTrimMat
        );
        archPillarL.position.set(roadFaceX, 1.18, az - 1.05);
        b.add(archPillarL);

        const archPillarR = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 2.35, 0.34),
          sandTrimMat
        );
        archPillarR.position.set(roadFaceX, 1.18, az + 1.05);
        b.add(archPillarR);

        // Genuine upward-curving half-circle arch facing the street
        const archCurve = new THREE.Mesh(archGeo, sandTrimMat);
        archCurve.rotation.y = Math.PI / 2;
        archCurve.position.set(roadFaceX, 1.38, az);
        b.add(archCurve);

        // Crisp upper cornice bar with subtle brass strip
        const header = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.26, 2.45),
          sandTrimMat
        );
        header.position.set(roadFaceX, 2.42, az);
        b.add(header);

        const brassLine = new THREE.Mesh(
          new THREE.BoxGeometry(0.35, 0.07, 2.5),
          goldTrimMat
        );
        brassLine.position.set(roadFaceX, 2.57, az);
        b.add(brassLine);
      }

      // Carved projecting Mashrabiya bay window on upper facade
      const mash = this.createMashrabiyaBay(
        3.2,
        2.9,
        0.52,
        variant % 2 === 0 ? 0x8b5a2b : 0x0f766e
      );
      mash.position.set(roadFaceX, 2.4 + Math.min(height * 0.48, 6.2), 0);
      b.add(mash);
    }

    // Varied rooftop mechanical / dome / pergola props
    if (variant % 3 === 0) {
      const mech = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.48, 1.8, depth * 0.48),
        this.darkSteelMat
      );
      mech.position.y = 2.4 + height + 1.3;
      b.add(mech);
    } else if (variant % 3 === 1) {
      // Subtle modern architectural dome / lantern penthouse
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(width * 0.24, width * 0.28, 1.2, 12),
        this.concreteMat
      );
      drum.position.y = 2.4 + height + 0.95;
      b.add(drum);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(width * 0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({
          color: 0xd4af37,
          roughness: 0.42,
          metalness: 0.22,
        })
      );
      cap.position.y = 2.4 + height + 1.5;
      b.add(cap);
    } else {
      // Paired rooftop water-tank / HVAC silhouette
      [-2.1, 2.1].forEach((tz) => {
        const unit = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.26, 1.3, 2.2),
          this.concreteMat
        );
        unit.position.set(0, 2.4 + height + 1.0, tz);
        b.add(unit);
      });
    }

    return b;
  }

  private populateModernUrban(group: THREE.Group, segIdx: number): void {
    const brassTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.45,
      metalness: 0.22,
    });

    [-1, 1].forEach((side) => {
      // Streetlamps every 20m with subtle Arabic brass finial lantern accent
      [-10, 10].forEach((z) => {
        const lamp = this.createStreetLamp(side, false);
        lamp.position.set(side * (ROAD_WIDTH / 2 + 0.85), 0.2, z);
        const finial = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.18, 0),
          brassTrimMat
        );
        finial.position.set(-side * 1.38, 6.26, 0);
        lamp.add(finial);
        group.add(lamp);

        // Realistic sidewalk safety bollards near curb
        const bollard = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.09, 0.85, 8),
          this.darkSteelMat
        );
        bollard.position.set(side * (ROAD_WIDTH / 2 + 0.45), 0.62, z + 5);
        group.add(bollard);
      });

      // Varied urban trees (palm, broadleaf, cypress) spaced along sidewalk
      const treeKind: 'urban' | 'palm' | 'cypress' =
        (segIdx + (side > 0 ? 1 : 0)) % 3 === 0
          ? 'palm'
          : (segIdx + (side > 0 ? 2 : 0)) % 4 === 0
          ? 'cypress'
          : 'urban';
      const tree = this.createRealisticTree(treeKind, segIdx + (side > 0 ? 3 : 1));
      tree.position.set(side * (ROAD_WIDTH / 2 + 2.3), 0.2, 0);
      group.add(tree);

      // 2 multi-story buildings per side per 40m segment with varied heights & Arabic architectural bays
      [-10.5, 10.5].forEach((z, bi) => {
        const v = Math.abs(segIdx * 3 + bi + (side > 0 ? 2 : 0));
        const style = v % 3 === 0 ? 'glass_modern' : 'limestone_modern';
        const h = 11.5 + ((v * 5) % 5) * 4.2;
        const depth = 15.2 + (v % 3) * 1.2;
        const b = this.createArchitecturalBuilding(
          style,
          10.5,
          h,
          depth,
          v,
          side as -1 | 1
        );
        b.position.set(side * (ROAD_WIDTH / 2 + 9.2), 0, z);
        group.add(b);
      });

      // Layer 3: Distant architectural skyline silhouettes behind foreground buildings for spatial depth
      const skySeed = Math.abs(segIdx * 5 + (side > 0 ? 7 : 2));
      const skyH = 26 + (skySeed % 4) * 8.5;
      const skyW = 11 + (skySeed % 3) * 3.2;
      const skyTower = new THREE.Mesh(
        new THREE.BoxGeometry(skyW, skyH, 16),
        this.skylineMat
      );
      skyTower.position.set(
        side * (ROAD_WIDTH / 2 + 26.5),
        skyH / 2,
        side > 0 ? -6 : 6
      );
      group.add(skyTower);
      if (skySeed % 2 === 0) {
        const crown = new THREE.Mesh(
          new THREE.BoxGeometry(skyW * 0.56, 4.2, 9.5),
          this.skylineMat
        );
        crown.position.set(
          side * (ROAD_WIDTH / 2 + 26.5),
          skyH + 2.1,
          side > 0 ? -6 : 6
        );
        group.add(crown);
      }
    });

    // Architectural pedestrian skybridge: raised well above player (12.4m) + tagged for smooth near-camera fade
    if (segIdx % 7 === 3) {
      const bridge = new THREE.Group();
      bridge.userData.isOverheadDecor = true;
      const bridgeConcrete = this.concreteMat.clone();
      const bridgeGlass = this.glassMat.clone();
      const bridgeSteel = this.darkSteelMat.clone();

      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 8, 0.85, 3.0),
        bridgeConcrete
      );
      deck.position.y = 12.4;
      bridge.add(deck);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 8.2, 0.34, 3.2),
        bridgeConcrete
      );
      roof.position.y = 14.5;
      bridge.add(roof);
      const glassWall = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 7.4, 1.55, 2.4),
        bridgeGlass
      );
      glassWall.position.y = 13.55;
      bridge.add(glassWall);
      for (let mx = -7; mx <= 7; mx += 2.33) {
        const mullion = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.7, 2.65),
          bridgeSteel
        );
        mullion.position.set(mx, 13.55, 0);
        bridge.add(mullion);
      }
      [-1, 1].forEach((side) => {
        const pier = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 12.4, 2.0),
          bridgeConcrete
        );
        pier.position.set(side * (ROAD_WIDTH / 2 + 3.5), 6.2, 0);
        bridge.add(pier);
      });
      bridge.userData.fadeMats = [bridgeConcrete, bridgeGlass, bridgeSteel];
      group.add(bridge);
    }
  }

  private populateTraditionalSouq(group: THREE.Group, segIdx: number): void {
    const awningColors = [0xc2410c, 0x0f766e, 0xb45309, 0x991b1b, 0x1d4ed8];
    const warmPlasterMat = new THREE.MeshStandardMaterial({
      color: 0xdec29b,
      roughness: 0.88,
      bumpMap: this.textures.getStoneBumpTexture(),
      bumpScale: 0.04,
    });

    [-1, 1].forEach((side) => {
      // Rich sandstone souq buildings with colorful fabric shop awnings
      [-10, 10].forEach((z, bi) => {
        const v = Math.abs(segIdx * 3 + bi + (side > 0 ? 2 : 0));
        const h = 7.5 + (v % 3) * 2.8;
        const b = this.createArchitecturalBuilding('heritage_stone', 9.2, h, 17.5, v);
        b.position.set(side * (ROAD_WIDTH / 2 + 8.3), 0, z);
        group.add(b);

        // Colorful slanted fabric market awning facing the road
        const awningMat = new THREE.MeshStandardMaterial({
          color: awningColors[v % awningColors.length],
          roughness: 0.82,
        });
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.14, 6.2),
          awningMat
        );
        awning.position.set(side * (ROAD_WIDTH / 2 + 2.55), 3.25, z);
        awning.rotation.z = side * 0.24;
        group.add(awning);

        // Display crates & spice stalls beneath awning
        const stall = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 0.95, 4.4),
          this.woodMat
        );
        stall.position.set(side * (ROAD_WIDTH / 2 + 2.85), 0.65, z);
        group.add(stall);
      });

      // Warm brass lanterns mounted on sandstone pillars
      [-12, 0, 12].forEach((lz) => {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.16, 4.4, 8),
          warmPlasterMat
        );
        post.position.set(side * (ROAD_WIDTH / 2 + 1.15), 2.2, lz);
        group.add(post);

        const lantern = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.28, 0),
          this.amberBeaconMat
        );
        lantern.position.set(side * (ROAD_WIDTH / 2 + 0.9), 4.55, lz);
        group.add(lantern);
      });
    });

    // High decorative souq lantern garland high above camera (y = 11.4m)
    if (segIdx % 2 === 0) {
      for (let gx = -5.5; gx <= 5.5; gx += 2.2) {
        const drop = Math.cos((gx / 6) * Math.PI * 0.5) * 0.8;
        const globe = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 8, 8),
          this.amberBeaconMat
        );
        globe.position.set(gx, 11.4 - drop, 0);
        group.add(globe);
      }
    }
  }

  private populateSchoolCampus(group: THREE.Group, segIdx: number): void {
    const sandstoneMat = new THREE.MeshStandardMaterial({
      color: 0xe3d6c2,
      roughness: 0.82,
      metalness: 0.04,
      bumpMap: this.textures.getStoneBumpTexture(),
      bumpScale: 0.025,
    });
    const tealAccentMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.45,
      metalness: 0.18,
    });
    const benchWoodMat = new THREE.MeshStandardMaterial({
      color: 0x8b5e3c,
      roughness: 0.84,
    });

    [-1, 1].forEach((side) => {
      // Bright contemporary academic halls with warm limestone facades & teal trim
      [-10.5, 10.5].forEach((z, bi) => {
        const v = Math.abs(segIdx * 2 + bi + (side > 0 ? 1 : 0));
        const h = 8.5 + (v % 2) * 2.5;
        const b = this.createArchitecturalBuilding('limestone_modern', 10.2, h, 16.2, v);
        b.position.set(side * (ROAD_WIDTH / 2 + 9.4), 0, z);
        group.add(b);

        // Contemporary geometric frieze band along roof parapet
        const frieze = new THREE.Mesh(
          new THREE.BoxGeometry(10.5, 0.45, 16.5),
          tealAccentMat
        );
        frieze.position.set(side * (ROAD_WIDTH / 2 + 9.4), h + 2.35, z);
        group.add(frieze);
      });

      // Shaded courtyard benches & low campus planters along promenade
      [-8, 8].forEach((bz) => {
        const bench = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.45, 2.2),
          benchWoodMat
        );
        bench.position.set(side * (ROAD_WIDTH / 2 + 2.5), 0.44, bz);
        group.add(bench);

        const planterWall = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.55, 4.6),
          sandstoneMat
        );
        planterWall.position.set(side * (ROAD_WIDTH / 2 + 3.4), 0.35, bz);
        group.add(planterWall);
      });

      // Courtyard shade trees & campus lamps
      const tree = this.createRealisticTree('urban');
      tree.position.set(side * (ROAD_WIDTH / 2 + 2.25), 0.2, 0);
      group.add(tree);

      const lamp = this.createStreetLamp(side, false);
      lamp.position.set(side * (ROAD_WIDTH / 2 + 0.9), 0.2, -12 * side);
      group.add(lamp);
    });

    // High architectural campus welcome lintel (clearance 12.4m + fadeable near camera)
    if (segIdx % 6 === 2) {
      const lintelGroup = new THREE.Group();
      lintelGroup.userData.isOverheadDecor = true;
      const fadeSand = sandstoneMat.clone();
      const fadeTeal = tealAccentMat.clone();

      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 6.4, 0.72, 1.4),
        fadeSand
      );
      lintel.position.y = 12.4;
      lintelGroup.add(lintel);

      const accentStrip = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 6.5, 0.18, 1.48),
        fadeTeal
      );
      accentStrip.position.y = 12.02;
      lintelGroup.add(accentStrip);

      [-1, 1].forEach((side) => {
        const pier = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 12.4, 1.4),
          fadeSand
        );
        pier.position.set(side * (ROAD_WIDTH / 2 + 2.8), 6.2, 0);
        lintelGroup.add(pier);
      });
      lintelGroup.userData.fadeMats = [fadeSand, fadeTeal];
      group.add(lintelGroup);
    }
  }

  private populateNightCity(group: THREE.Group, segIdx: number): void {
    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const goldGlowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    [-1, 1].forEach((side) => {
      [-10.5, 10.5].forEach((z, bi) => {
        const v = Math.abs(segIdx * 3 + bi + (side > 0 ? 1 : 0));
        const h = 16 + (v % 4) * 6.5;
        const b = this.createArchitecturalBuilding('future_tower', 10.8, h, 16.5, v);
        b.position.set(side * (ROAD_WIDTH / 2 + 9.2), 0, z);
        group.add(b);

        // Glowing architectural skyline trim band
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(11.0, 0.35, 16.7),
          v % 2 === 0 ? goldGlowMat : cyanGlowMat
        );
        band.position.set(side * (ROAD_WIDTH / 2 + 9.2), h + 2.1, z);
        group.add(band);
      });

      [-10, 10].forEach((lz) => {
        const lamp = this.createStreetLamp(side, true);
        lamp.position.set(side * (ROAD_WIDTH / 2 + 0.88), 0.2, lz);
        group.add(lamp);
      });
    });
  }

  private populateDesertRoad(group: THREE.Group, segIdx: number): void {
    const sandRockMat = new THREE.MeshStandardMaterial({
      color: 0xb68657,
      roughness: 0.92,
      metalness: 0.02,
      bumpMap: this.textures.getStoneBumpTexture(),
      bumpScale: 0.08,
    });
    const duneMat = new THREE.MeshStandardMaterial({
      color: 0xd9b382,
      roughness: 0.96,
      metalness: 0.0,
    });

    [-1, 1].forEach((side) => {
      // Highway guardrails
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.32, SEGMENT_LENGTH),
        this.chromeMat
      );
      rail.position.set(side * (ROAD_WIDTH / 2 + 0.55), 0.72, 0);
      group.add(rail);

      for (let z = -16; z <= 16; z += 8) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.85, 0.14),
          this.darkSteelMat
        );
        post.position.set(side * (ROAD_WIDTH / 2 + 0.55), 0.42, z);
        group.add(post);
      }

      // Sculpted sand dunes & layered sandstone rock mesas
      const dune = new THREE.Mesh(
        new THREE.SphereGeometry(16, 14, 10),
        duneMat
      );
      dune.scale.set(1.4, 0.34, 1.6);
      dune.position.set(side * 24, -1.8, (segIdx % 2 === 0 ? -4 : 5));
      group.add(dune);

      const mesa = new THREE.Mesh(
        new THREE.CylinderGeometry(4.5, 8.5, 9 + (segIdx % 3) * 4, 7),
        sandRockMat
      );
      mesa.position.set(side * 34, 4, side * 7);
      group.add(mesa);

      if (segIdx % 2 === 0) {
        const palm = this.createRealisticTree('palm');
        palm.position.set(side * (ROAD_WIDTH / 2 + 3.2), 0.1, -6 * side);
        group.add(palm);
      }
    });
  }

  private populateOldCity(group: THREE.Group, segIdx: number): void {
    [-1, 1].forEach((side) => {
      [-10, 10].forEach((z, bi) => {
        const v = Math.abs(segIdx * 2 + bi + (side > 0 ? 1 : 0));
        const h = 8.5 + (v % 3) * 3.0;
        const b = this.createArchitecturalBuilding('heritage_stone', 9.5, h, 18.2, v);
        b.position.set(side * (ROAD_WIDTH / 2 + 8.4), 0, z);
        group.add(b);
      });

      // Warm traditional street lantern
      const lamp = this.createStreetLamp(side, false);
      lamp.position.set(side * (ROAD_WIDTH / 2 + 0.9), 0.2, 0);
      group.add(lamp);

      // Layer 3: Distant heritage dome & tower silhouette for warm skyline depth
      const farSeed = Math.abs(segIdx * 3 + (side > 0 ? 4 : 1));
      const farH = 17 + (farSeed % 3) * 5.5;
      const farBlock = new THREE.Mesh(
        new THREE.BoxGeometry(10, farH, 14),
        this.skylineMat
      );
      farBlock.position.set(side * (ROAD_WIDTH / 2 + 24.5), farH / 2, side > 0 ? 5 : -5);
      group.add(farBlock);
    });

    // High decorative sandstone archway spanning the avenue (raised to 12.4m & fadeable near camera)
    if (segIdx % 6 === 3) {
      const archGroup = new THREE.Group();
      archGroup.userData.isOverheadDecor = true;
      const archMat = new THREE.MeshStandardMaterial({
        color: 0xc8b292,
        roughness: 0.86,
        bumpMap: this.textures.getStoneBumpTexture(),
        bumpScale: 0.05,
      });
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 6.5, 1.5, 2.0),
        archMat
      );
      beam.position.y = 12.4;
      archGroup.add(beam);
      [-1, 1].forEach((side) => {
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 12.4, 2.0),
          archMat
        );
        col.position.set(side * (ROAD_WIDTH / 2 + 2.6), 6.2, 0);
        archGroup.add(col);
      });
      archGroup.userData.fadeMats = [archMat];
      group.add(archGroup);
    }
  }

  private populateGreenPark(group: THREE.Group, segIdx: number): void {
    const stoneWallMat = new THREE.MeshStandardMaterial({
      color: 0xe2d2b5,
      roughness: 0.82,
      bumpMap: this.textures.getStoneBumpTexture(),
      bumpScale: 0.03,
    });
    const tealTileMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.45,
      metalness: 0.14,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.42,
      metalness: 0.22,
    });
    const blossomPalette = [0xf43f5e, 0xf59e0b, 0xa855f7, 0xec4899];

    [-1, 1].forEach((side) => {
      // Geometric Arabic garden stone parapet with turquoise mosaic coping strip
      const lowWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.78, SEGMENT_LENGTH),
        stoneWallMat
      );
      lowWall.position.set(side * (ROAD_WIDTH / 2 + 3.4), 0.39, 0);
      group.add(lowWall);

      const mosaicBand = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.14, SEGMENT_LENGTH),
        tealTileMat
      );
      mosaicBand.position.set(side * (ROAD_WIDTH / 2 + 3.4), 0.82, 0);
      group.add(mosaicBand);

      // Ornate sandstone piers + brass garden lanterns along the promenade
      for (let z = -15; z <= 15; z += 10) {
        const pier = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 1.35, 0.54),
          stoneWallMat
        );
        pier.position.set(side * (ROAD_WIDTH / 2 + 3.4), 0.68, z);
        group.add(pier);

        const lantern = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.2, 0),
          this.amberBeaconMat
        );
        lantern.position.set(side * (ROAD_WIDTH / 2 + 3.4), 1.56, z);
        group.add(lantern);

        const treeKinds: ('cypress' | 'urban' | 'palm')[] = ['cypress', 'urban', 'palm'];
        const treeKind = treeKinds[Math.abs(segIdx * 3 + Math.round(z) + (side > 0 ? 1 : 0)) % 3];
        const tree = this.createRealisticTree(treeKind, segIdx * 5 + Math.abs(z));
        tree.position.set(side * (ROAD_WIDTH / 2 + 6.0 + (Math.abs(z) % 4)), 0, z);
        group.add(tree);
      }

      // Sunlit Arabic garden pavilion (pointed arches + dome + mashrabiya lattice) on alternating segments
      if ((segIdx + (side > 0 ? 1 : 0)) % 2 === 0) {
        const pavilion = new THREE.Group();
        const pavX = side * (ROAD_WIDTH / 2 + 8.6);
        const pavZ = side > 0 ? -4 : 4;
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(4.6, 0.45, 5.4),
          stoneWallMat
        );
        base.position.y = 0.22;
        pavilion.add(base);

        // 4 corner columns framing pointed arches
        [-1.9, 1.9].forEach((cx) => {
          [-2.2, 2.2].forEach((cz) => {
            const col = new THREE.Mesh(
              new THREE.CylinderGeometry(0.18, 0.22, 3.6, 8),
              stoneWallMat
            );
            col.position.set(cx, 2.2, cz);
            pavilion.add(col);
          });
        });

        // Roof cornice + turquoise tiled dome with brass finial
        const canopyRoof = new THREE.Mesh(
          new THREE.BoxGeometry(4.8, 0.45, 5.6),
          stoneWallMat
        );
        canopyRoof.position.y = 4.15;
        pavilion.add(canopyRoof);

        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.65, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
          tealTileMat
        );
        dome.position.y = 4.32;
        pavilion.add(dome);

        const finial = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.65, 6),
          brassMat
        );
        finial.position.y = 6.2;
        pavilion.add(finial);

        // Decorative Mashrabiya lattice back screen
        const screen = this.createMashrabiyaBay(3.4, 2.6, 0.22, 0x8b5a2b);
        screen.position.set(side * 2.05, 2.0, 0);
        pavilion.add(screen);

        pavilion.position.set(pavX, 0, pavZ);
        group.add(pavilion);
      }

      // Vibrant flowerbed clusters along park promenade
      const blossomMat = new THREE.MeshStandardMaterial({
        color: blossomPalette[Math.abs(segIdx + (side > 0 ? 2 : 0)) % blossomPalette.length],
        roughness: 0.7,
      });
      [-8, 8].forEach((fz) => {
        const bush = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 10, 8),
          this.foliageMatB
        );
        bush.scale.set(1.2, 0.7, 1.8);
        bush.position.set(side * (ROAD_WIDTH / 2 + 2.1), 0.48, fz);
        group.add(bush);

        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 8, 6),
          blossomMat
        );
        bloom.position.set(side * (ROAD_WIDTH / 2 + 2.05), 0.88, fz);
        group.add(bloom);
      });

      // Park lamp with brass finial
      const lamp = this.createStreetLamp(side, false);
      lamp.position.set(side * (ROAD_WIDTH / 2 + 1.0), 0.2, 6 * side);
      group.add(lamp);

      // Varied distant woodland grove for horizon depth
      const grove = this.createRealisticTree(
        segIdx % 2 === 0 ? 'urban' : 'palm',
        segIdx + (side > 0 ? 4 : 0)
      );
      grove.scale.multiplyScalar(1.55);
      grove.position.set(side * 21, 0, -5 * side);
      group.add(grove);
    });
  }

  private populateFutureCity(group: THREE.Group, segIdx: number): void {
    [-1, 1].forEach((side) => {
      [-10, 10].forEach((z, bi) => {
        const v = Math.abs(segIdx * 3 + bi + (side > 0 ? 1 : 0));
        const h = 18 + (v % 4) * 7;
        const b = this.createArchitecturalBuilding('future_tower', 11, h, 17, v);
        b.position.set(side * (ROAD_WIDTH / 2 + 9.5), 0, z);
        group.add(b);
      });

      const lamp = this.createStreetLamp(side, true);
      lamp.position.set(side * (ROAD_WIDTH / 2 + 0.9), 0.2, -10);
      group.add(lamp);
    });

    // Sleek overhead architectural light rib (high clearance & lower frequency)
    if (segIdx % 5 === 2) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(ROAD_WIDTH * 0.92, 0.24, 8, 28, Math.PI),
        this.darkSteelMat
      );
      arch.position.y = 3.2;
      group.add(arch);
    }
  }

  public createObstacleMesh(kind: ObstacleKind, variant = 0): THREE.Group {
    const group = new THREE.Group();

    if (kind === 'low_barrier') {
      // Sculpted concrete Jersey road barrier (jumpable)
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.34, 0.85),
        this.concreteMat
      );
      base.position.y = 0.17;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(2.32, 0.62, 0.44),
        this.concreteMat
      );
      upper.position.y = 0.64;
      upper.castShadow = true;
      group.add(upper);

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(2.26, 0.16, 0.47),
        this.hazardMat
      );
      strip.position.y = 0.82;
      group.add(strip);
      this.addContactShadow(group, 2.75, 1.35);
      return group;
    }

    if (kind === 'construction_barrier') {
      // A-frame steel construction sawhorse with hazard chevron boards & amber lights
      [-1.05, 1.05].forEach((lx) => {
        const legFront = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 1.08, 0.1),
          this.darkSteelMat
        );
        legFront.position.set(lx, 0.52, 0.18);
        legFront.rotation.x = -0.22;
        legFront.castShadow = true;
        group.add(legFront);

        const legBack = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 1.08, 0.1),
          this.darkSteelMat
        );
        legBack.position.set(lx, 0.52, -0.18);
        legBack.rotation.x = 0.22;
        group.add(legBack);

        const beacon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.09, 0.14, 10),
          this.amberBeaconMat
        );
        beacon.position.set(lx, 1.12, 0);
        group.add(beacon);
      });

      const topBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, 0.28, 0.08),
        this.hazardMat
      );
      topBoard.position.set(0, 0.84, 0.06);
      topBoard.castShadow = true;
      group.add(topBoard);

      const lowBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.2, 0.07),
        this.hazardMat
      );
      lowBoard.position.set(0, 0.46, 0.12);
      group.add(lowBoard);
      this.addContactShadow(group, 2.75, 1.15);
      return group;
    }

    if (kind === 'wooden_crates') {
      // Cluster of 3 realistic braced wooden shipping crates (jumpable)
      const c1 = new THREE.Mesh(
        new THREE.BoxGeometry(1.02, 0.98, 1.02),
        this.woodMat
      );
      c1.position.set(-0.46, 0.49, 0.06);
      c1.rotation.y = 0.06;
      c1.castShadow = true;
      group.add(c1);

      const c2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.88, 0.92),
        this.woodMat
      );
      c2.position.set(0.52, 0.44, -0.05);
      c2.rotation.y = -0.1;
      c2.castShadow = true;
      group.add(c2);

      const palette = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.1, 1.25),
        this.trunkMat
      );
      palette.position.y = 0.05;
      group.add(palette);
      this.addContactShadow(group, 2.55, 1.65);
      return group;
    }

    if (kind === 'stone_block') {
      // Carved architectural stone block with stepped base & top trim
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.22, 1.3),
        this.concreteMat
      );
      plinth.position.y = 0.11;
      group.add(plinth);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.98, 0.72, 1.08),
        this.concreteMat
      );
      body.position.y = 0.58;
      body.castShadow = true;
      group.add(body);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.12, 1.18),
        this.darkSteelMat
      );
      cap.position.y = 0.98;
      group.add(cap);
      this.addContactShadow(group, 2.55, 1.65);
      return group;
    }

    if (kind === 'parked_vehicle' || kind === 'moving_vehicle') {
      const isMoving = kind === 'moving_vehicle';
      const paintHex = CAR_COLORS[variant % CAR_COLORS.length];
      const paintMat = new THREE.MeshPhysicalMaterial({
        color: paintHex,
        roughness: 0.26,
        metalness: 0.55,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      });

      // Lower sculpted body
      const bodyLen = isMoving ? 4.7 : 4.35;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.04, 0.72, bodyLen),
        paintMat
      );
      body.position.y = 0.66;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      // Upper cabin (van vs sedan)
      const cabinLen = isMoving ? 3.2 : 2.25;
      const cabinH = isMoving ? 0.95 : 0.66;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.82, cabinH, cabinLen),
        paintMat
      );
      cabin.position.set(0, 1.02 + cabinH / 2 - 0.04, isMoving ? 0.3 : 0.15);
      cabin.castShadow = true;
      group.add(cabin);

      // Front & rear tinted windshields + side glass
      const glassBand = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, cabinH * 0.72, cabinLen * 0.92),
        this.glassMat
      );
      glassBand.position.copy(cabin.position);
      glassBand.position.y += 0.03;
      group.add(glassBand);

      // Bumpers
      [-bodyLen / 2, bodyLen / 2].forEach((bz) => {
        const bumper = new THREE.Mesh(
          new THREE.BoxGeometry(2.08, 0.24, 0.2),
          this.darkSteelMat
        );
        bumper.position.set(0, 0.38, bz);
        group.add(bumper);
      });

      // Lights: facing +Z (towards player) -> if moving vehicle approaches player (+Z), headlights face +Z
      const frontFacingMat = isMoving
        ? this.headlightMat.clone()
        : this.taillightMat;
      const rearFacingMat = isMoving ? this.taillightMat : this.headlightMat;
      [-0.72, 0.72].forEach((lx) => {
        const lightNear = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.16, 0.08),
          frontFacingMat
        );
        lightNear.position.set(lx, 0.74, bodyLen / 2 + 0.02);
        if (isMoving) lightNear.name = 'warningHeadlight';
        group.add(lightNear);

        const lightFar = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.16, 0.08),
          rearFacingMat
        );
        lightFar.position.set(lx, 0.74, -bodyLen / 2 - 0.02);
        group.add(lightFar);
      });

      // 4 wheels with tires & alloy hubs
      const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10);
      hubGeo.rotateZ(Math.PI / 2);
      [
        [-0.98, 1.38],
        [0.98, 1.38],
        [-0.98, -1.38],
        [0.98, -1.38],
      ].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, this.tireMat);
        w.position.set(wx, 0.35, wz);
        group.add(w);
        const hub = new THREE.Mesh(hubGeo, this.chromeMat);
        hub.position.set(wx, 0.35, wz);
        group.add(hub);
      });

      this.addContactShadow(group, 2.65, bodyLen + 0.8);
      this.attachInstanceFadeMaterials(group);
      return group;
    }

    if (
      kind === 'parked_bus' ||
      kind === 'moving_bus' ||
      kind === 'bus_with_ramp'
    ) {
      const isMoving = kind === 'moving_bus';
      const hasRamp = kind === 'bus_with_ramp';
      const busLen = hasRamp ? 10.0 : 10.6;
      const busCenterZ = hasRamp ? -2.6 : 0; // Matches OBSTACLE_SPECS.bus_with_ramp (total 15.2m: ramp +7.6..+2.4, bus +2.4..-7.6)

      const busColors = [0x155e75, 0x0f766e, 0x1d4ed8, 0xb45309];
      const busPaint = new THREE.MeshPhysicalMaterial({
        color: busColors[variant % busColors.length],
        roughness: 0.3,
        metalness: 0.35,
        clearcoat: 0.65,
      });
      const roofDeckMat = new THREE.MeshStandardMaterial({
        color: 0xd6d3cb,
        roughness: 0.72,
        metalness: 0.15,
      });

      // Main transit bus chassis (roof surface cleanly at y = 2.68m)
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(2.44, 2.26, busLen),
        busPaint
      );
      hull.position.set(0, 1.48, busCenterZ);
      hull.castShadow = true;
      hull.receiveShadow = true;
      group.add(hull);

      // Walkable flat rooftop deck with non-slip center runner strip
      const roofDeck = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.12, busLen - 0.16),
        roofDeckMat
      );
      roofDeck.position.set(0, 2.62, busCenterZ);
      roofDeck.receiveShadow = true;
      group.add(roofDeck);

      const roofRunner = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.04, busLen - 0.5),
        this.darkSteelMat
      );
      roofRunner.position.set(0, 2.68, busCenterZ);
      group.add(roofRunner);

      // Tinted panoramic side & front windows
      const sideGlass = new THREE.Mesh(
        new THREE.BoxGeometry(2.48, 0.88, busLen * 0.84),
        this.glassMat
      );
      sideGlass.position.set(0, 1.84, busCenterZ);
      group.add(sideGlass);

      const windshield = new THREE.Mesh(
        new THREE.BoxGeometry(2.18, 1.0, 0.08),
        this.glassMat
      );
      windshield.position.set(0, 1.84, busCenterZ + busLen / 2 + 0.01);
      group.add(windshield);

      // Glowing stripe accent along side
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.48, 0.14, busLen - 0.2),
        this.goldTrimMat
      );
      stripe.position.set(0, 1.24, busCenterZ);
      group.add(stripe);

      // Headlights / taillights
      const frontMat = isMoving
        ? this.headlightMat.clone()
        : this.taillightMat;
      [-0.84, 0.84].forEach((lx) => {
        const lNear = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.22, 0.1),
          frontMat
        );
        lNear.position.set(lx, 0.72, busCenterZ + busLen / 2 + 0.03);
        if (isMoving) lNear.name = 'warningHeadlight';
        group.add(lNear);
      });

      if (isMoving) {
        // Roof amber warning beacons on oncoming bus
        [-0.78, 0.78].forEach((bx) => {
          const beacon = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.14, 0.16, 10),
            this.amberBeaconMat
          );
          beacon.position.set(bx, 2.76, busCenterZ + busLen / 2 - 0.45);
          beacon.name = 'warningHeadlight';
          group.add(beacon);
        });
      }

      // 4 heavy transit bus wheels
      const wheelGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.28, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      [
        [-1.16, busCenterZ + 3.1],
        [1.16, busCenterZ + 3.1],
        [-1.16, busCenterZ - 3.1],
        [1.16, busCenterZ - 3.1],
      ].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, this.tireMat);
        w.position.set(wx, 0.44, wz);
        group.add(w);
      });

      // Inclined steel/hazard access ramp for bus_with_ramp (+7.6m -> +2.4m, height 0 -> 2.68m)
      if (hasRamp) {
        const rampLen = 5.2;
        const rampH = 2.68;
        const slopeLen = Math.hypot(rampLen, rampH);
        const slopeAngle = Math.atan2(rampH, rampLen);

        const rampDeck = new THREE.Mesh(
          new THREE.BoxGeometry(2.38, 0.16, slopeLen),
          this.hazardMat
        );
        rampDeck.position.set(0, rampH * 0.5 - 0.04, 2.4 + rampLen * 0.5);
        rampDeck.rotation.x = slopeAngle;
        rampDeck.castShadow = true;
        rampDeck.receiveShadow = true;
        group.add(rampDeck);

        // Side guardrails on ramp
        [-1.18, 1.18].forEach((rx) => {
          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.24, slopeLen),
            this.goldTrimMat
          );
          rail.position.set(rx, rampH * 0.5 + 0.1, 2.4 + rampLen * 0.5);
          rail.rotation.x = slopeAngle;
          group.add(rail);
        });

        // Under-ramp structural steel support legs
        const support = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, rampH * 0.88, 0.35),
          this.darkSteelMat
        );
        support.position.set(0, rampH * 0.44, 2.65);
        group.add(support);
      }

      this.addContactShadow(group, 3.05, busLen + 1.0, busCenterZ);
      this.attachInstanceFadeMaterials(group);
      return group;
    }

    if (kind === 'parked_truck' || kind === 'moving_truck') {
      const isMoving = kind === 'moving_truck';
      const cabColors = [0x991b1b, 0x1e3a5f, 0x374151, 0x92400e];
      const cabMat = new THREE.MeshPhysicalMaterial({
        color: cabColors[variant % cabColors.length],
        roughness: 0.32,
        metalness: 0.45,
        clearcoat: 0.6,
      });
      const cargoMat = new THREE.MeshStandardMaterial({
        color: 0xe5e3dc,
        roughness: 0.68,
        metalness: 0.12,
      });

      // Cab sits at +Z when oncoming (moving_truck), or -Z when parked facing away
      const cabZ = isMoving ? 3.3 : -3.3;
      const boxZ = isMoving ? -1.1 : 1.1;

      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 2.15, 2.5),
        cabMat
      );
      cab.position.set(0, 1.48, cabZ);
      cab.castShadow = true;
      group.add(cab);

      const cabGlass = new THREE.Mesh(
        new THREE.BoxGeometry(2.34, 0.78, 1.4),
        this.glassMat
      );
      cabGlass.position.set(0, 1.92, cabZ + (isMoving ? 0.35 : -0.35));
      group.add(cabGlass);

      // Long cargo box (walkable rooftop at y = 2.62m)
      const cargo = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, 2.15, 6.7),
        cargoMat
      );
      cargo.position.set(0, 1.54, boxZ);
      cargo.castShadow = true;
      cargo.receiveShadow = true;
      group.add(cargo);

      const frontMat = isMoving
        ? this.headlightMat.clone()
        : this.taillightMat;
      [-0.82, 0.82].forEach((lx) => {
        const lNear = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.2, 0.1),
          frontMat
        );
        lNear.position.set(lx, 0.78, 4.6);
        if (isMoving) lNear.name = 'warningHeadlight';
        group.add(lNear);
      });

      const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.28, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      [
        [-1.14, 3.1],
        [1.14, 3.1],
        [-1.14, -2.5],
        [1.14, -2.5],
      ].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, this.tireMat);
        w.position.set(wx, 0.45, wz);
        group.add(w);
      });

      this.addContactShadow(group, 3.0, 9.8, 0.4);
      this.attachInstanceFadeMaterials(group);
      return group;
    }

    if (kind === 'overhead_barrier') {
      // Steel overhead clearance gantry with clear slide opening beneath y = 1.25m
      [-1.26, 1.26].forEach((px) => {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 2.85, 0.22),
          this.darkSteelMat
        );
        post.position.set(px, 1.425, 0);
        post.castShadow = true;
        group.add(post);

        const foot = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.16, 0.55),
          this.concreteMat
        );
        foot.position.set(px, 0.08, 0);
        group.add(foot);
      });

      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(2.68, 0.92, 0.42),
        this.darkSteelMat
      );
      beam.position.y = 2.08;
      beam.castShadow = true;
      group.add(beam);

      const stripeBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.54, 0.36, 0.46),
        this.hazardMat
      );
      stripeBoard.position.y = 1.48;
      group.add(stripeBoard);

      // Luminous turquoise slide-under clearance bar along bottom edge (distinct from jump-over barriers)
      const slideCue = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, 0.08, 0.48),
        this.slideClearanceMat
      );
      slideCue.position.y = 1.29;
      group.add(slideCue);

      [-0.9, 0.9].forEach((bx) => {
        const beacon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.1, 0.16, 10),
          this.amberBeaconMat
        );
        beacon.position.set(bx, 2.62, 0);
        group.add(beacon);
      });
      this.addContactShadow(group, 2.95, 1.1);
      return group;
    }

    if (kind === 'low_tunnel') {
      // Realistic concrete & steel low construction tunnel/overpass (slide underneath)
      [-1.28, 1.28].forEach((px) => {
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 2.8, 3.8),
          this.concreteMat
        );
        wall.position.set(px, 1.4, 0);
        wall.castShadow = true;
        group.add(wall);
      });
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(2.78, 1.38, 3.86),
        this.concreteMat
      );
      roof.position.y = 2.1;
      roof.castShadow = true;
      group.add(roof);

      const frontWarning = new THREE.Mesh(
        new THREE.BoxGeometry(2.62, 0.32, 0.1),
        this.hazardMat
      );
      frontWarning.position.set(0, 1.44, 1.94);
      group.add(frontWarning);

      // Turquoise slide-under clearance light strip along portal soffit
      const portalCue = new THREE.Mesh(
        new THREE.BoxGeometry(2.44, 0.075, 0.12),
        this.slideClearanceMat
      );
      portalCue.position.set(0, 1.27, 1.95);
      group.add(portalCue);
      this.addContactShadow(group, 2.95, 4.1);
      return group;
    }

    // road_gap: recessed excavation pit with cones & hazard curb
    const pitMat = new THREE.MeshStandardMaterial({
      color: 0x090c10,
      roughness: 0.98,
    });
    const pit = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.12, 2.55), pitMat);
    pit.position.y = -0.02;
    group.add(pit);

    const frontEdge = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.1, 0.24),
      this.hazardMat
    );
    frontEdge.position.set(0, 0.05, 1.32);
    group.add(frontEdge);

    const backEdge = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.1, 0.24),
      this.hazardMat
    );
    backEdge.position.set(0, 0.05, -1.32);
    group.add(backEdge);

    // 4 traffic cones on corners
    const coneGeo = new THREE.ConeGeometry(0.14, 0.44, 10);
    [
      [-1.15, 1.28],
      [1.15, 1.28],
      [-1.15, -1.28],
      [1.15, -1.28],
    ].forEach(([cx, cz]) => {
      const cone = new THREE.Mesh(coneGeo, this.hazardMat);
      cone.position.set(cx, 0.24, cz);
      group.add(cone);
    });
    return group;
  }

  private createX2BadgeTexture(): THREE.CanvasTexture {
    if (this.x2BadgeTex) return this.x2BadgeTex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const cx = 128;
    const cy = 128;

    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 122);
    grad.addColorStop(0, '#fffde0');
    grad.addColorStop(0.42, '#fde047');
    grad.addColorStop(0.78, '#f59e0b');
    grad.addColorStop(1, '#b45309');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 122, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 124px "Cairo", "Segoe UI", system-ui, sans-serif';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#78350f';
    ctx.strokeText('×2', cx, cy + 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('×2', cx, cy + 6);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.x2BadgeTex = tex;
    return tex;
  }

  public createMoralChoiceMesh(
    val: MoralValueDef,
    _style: 'orb' | 'gate' = 'orb'
  ): THREE.Group {
    const group = new THREE.Group();
    const signTex = this.textures.getMoralSignTexture(val);
    const accentHex = val.powerUp ? POWERUP_DEFS[val.powerUp].hex : 0x14b8a6;

    const accentMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.92,
      roughness: 0.18,
      metalness: 0.45,
    });
    const whiteGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.35,
    });

    // Levitating 3D sculptural power-up icon container (rotates & bobs cleanly in GameEngine)
    const coreGroup = new THREE.Group();
    coreGroup.position.y = 1.32;
    coreGroup.name = 'spinCore';

    if (val.powerUp === 'high_jump') {
      // التواضع -> Giant Glowing 3D Stylized Super Sneaker (Conan-inspired high-jump shoe!)
      const sneaker = new THREE.Group();
      sneaker.rotation.set(0.14, -0.42, 0.12);

      const upperMat = new THREE.MeshStandardMaterial({
        color: 0x9333ea,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.72,
        roughness: 0.22,
        metalness: 0.35,
      });
      const soleGlowMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.15,
        roughness: 0.16,
        metalness: 0.25,
      });
      const stripeCyanMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.0,
        roughness: 0.18,
        metalness: 0.3,
      });

      // Thick luminous platform sole
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.96), soleGlowMat);
      sole.position.set(0, -0.18, 0);
      sneaker.add(sole);

      // Sculpted chunky sneaker midfoot & collar
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.56), upperMat);
      body.position.set(0, 0.04, 0.08);
      sneaker.add(body);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.22, 0.26, 14),
        upperMat
      );
      collar.position.set(0, 0.22, 0.22);
      sneaker.add(collar);

      // Rounded playful oversized cartoon toe cap
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), whiteGlowMat);
      toe.scale.set(1.0, 0.76, 1.32);
      toe.position.set(0, -0.02, -0.32);
      sneaker.add(toe);

      // Glowing power-bolt side stripes on both sides
      [-0.22, 0.22].forEach((sx) => {
        const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.52), stripeCyanMat);
        bolt.position.set(sx, 0.04, -0.02);
        bolt.rotation.x = -0.18;
        sneaker.add(bolt);
      });

      coreGroup.add(sneaker);
    } else if (val.powerUp === 'flight') {
      // الإخلاص -> Mini Glowing 3D Twin-Thruster Jetpack with Blazing Red-Orange-Yellow Rear Flames!
      const miniJet = new THREE.Group();
      miniJet.rotation.set(0.22, 0.25, 0);

      const jetShellMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.65,
      });
      const redFlameMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.92,
      });
      const yellowFlameMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.96,
      });

      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.2), jetShellMat);
      miniJet.add(hub);

      const coreGem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12),
        whiteGlowMat
      );
      coreGem.rotation.x = Math.PI / 2;
      coreGem.position.set(0, 0.04, 0.11);
      miniJet.add(coreGem);

      const flameOuterGeo = new THREE.ConeGeometry(0.11, 0.42, 10);
      flameOuterGeo.rotateX(Math.PI);
      flameOuterGeo.translate(0, -0.21, 0);
      const flameCoreGeo = new THREE.ConeGeometry(0.06, 0.26, 8);
      flameCoreGeo.rotateX(Math.PI);
      flameCoreGeo.translate(0, -0.13, 0);

      [-0.22, 0.22].forEach((tx, idx) => {
        const tank = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.12, 0.56, 12),
          jetShellMat
        );
        tank.position.set(tx, 0.04, 0);
        miniJet.add(tank);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), this.goldTrimMat);
        cap.position.set(tx, 0.32, 0);
        miniJet.add(cap);

        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.14), this.goldTrimMat);
        wing.position.set(tx + (idx === 0 ? -0.18 : 0.18), 0.1, 0);
        wing.rotation.z = idx === 0 ? 0.34 : -0.34;
        miniJet.add(wing);

        const nozzle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.12, 0.14, 10),
          this.darkSteelMat
        );
        nozzle.position.set(tx, -0.28, 0);
        miniJet.add(nozzle);

        const flameO = new THREE.Mesh(flameOuterGeo, redFlameMat);
        flameO.position.set(tx, -0.33, 0);
        miniJet.add(flameO);

        const flameI = new THREE.Mesh(flameCoreGeo, yellowFlameMat);
        flameI.position.set(tx, -0.33, 0);
        miniJet.add(flameI);
      });

      coreGroup.add(miniJet);
    } else if (val.powerUp === 'shield') {
      // التوكل -> Sculpted Glowing 3D Geometric Energy Shield Emblem
      const shieldBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.44, 0.18, 6),
        accentMat
      );
      shieldBody.rotation.x = Math.PI / 2;
      coreGroup.add(shieldBody);

      const shieldRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.068, 10, 6),
        this.goldTrimMat
      );
      coreGroup.add(shieldRim);

      const shieldHeart = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        whiteGlowMat
      );
      shieldHeart.scale.set(1, 1.3, 0.72);
      coreGroup.add(shieldHeart);

      const outerAura = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.028, 8, 28),
        whiteGlowMat
      );
      coreGroup.add(outerAura);
    } else if (val.powerUp === 'score_multiplier') {
      // الصدقة -> Giant Radiant Golden Coin Medallion with Bold Luminous «×2» Emblem!
      const x2Tex = this.createX2BadgeTexture();
      const x2FaceMat = new THREE.MeshBasicMaterial({
        map: x2Tex,
        side: THREE.DoubleSide,
      });

      const coinBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.54, 0.14, 28),
        this.goldTrimMat
      );
      coinBody.rotation.x = Math.PI / 2;
      coreGroup.add(coinBody);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.065, 10, 28),
        whiteGlowMat
      );
      coreGroup.add(rim);

      // Front & Back crisp glowing ×2 discs
      [0.08, -0.08].forEach((fz) => {
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), x2FaceMat);
        face.position.z = fz;
        if (fz < 0) face.rotation.y = Math.PI;
        coreGroup.add(face);
      });
    } else if (val.powerUp === 'hoverboard') {
      // بر الوالدين -> Detailed Glowing 3D Hoverboard with Sculpted Deck & Twin Thruster Pods
      const miniBoard = new THREE.Group();
      miniBoard.rotation.set(0.36, 0.48, -0.2);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 1.24), accentMat);
      const nose = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.09, 14),
        this.goldTrimMat
      );
      nose.position.z = -0.62;
      const tail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.23, 0.09, 14),
        this.goldTrimMat
      );
      tail.position.z = 0.62;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.11, 1.04),
        whiteGlowMat
      );
      miniBoard.add(deck, nose, tail, stripe);

      // Twin glowing underside hover-thruster pods
      [-0.36, 0.36].forEach((pz) => {
        const pod = new THREE.Mesh(
          new THREE.TorusGeometry(0.14, 0.036, 8, 16),
          whiteGlowMat
        );
        pod.rotation.x = Math.PI / 2;
        pod.position.set(0, -0.08, pz);
        miniBoard.add(pod);
      });
      coreGroup.add(miniBoard);
    } else if (val.powerUp === 'magnet') {
      // الصاحب الصالح -> Iconic Glowing 3D Horseshoe Magnet with Red/Emerald Arch, Silver Tips & Field Arc!
      const magnetBodyMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.8,
        roughness: 0.2,
        metalness: 0.45,
      });
      const silverTipMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.72,
        roughness: 0.15,
        metalness: 0.75,
      });

      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.13, 12, 24, Math.PI),
        magnetBodyMat
      );
      arch.position.y = 0.08;
      coreGroup.add(arch);

      [-0.38, 0.38].forEach((mx) => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.13, 0.34, 12),
          magnetBodyMat
        );
        leg.position.set(mx, -0.09, 0);
        coreGroup.add(leg);

        const tip = new THREE.Mesh(
          new THREE.CylinderGeometry(0.138, 0.138, 0.2, 12),
          silverTipMat
        );
        tip.position.set(mx, -0.34, 0);
        coreGroup.add(tip);
      });

      // Glowing magnetic energy wave pulsing between the two tips
      const fieldArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.028, 8, 18, Math.PI),
        accentMat
      );
      fieldArc.rotation.z = Math.PI;
      fieldArc.position.y = -0.36;
      coreGroup.add(fieldArc);
    } else {
      // Fallback noble crystal prism
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.44, 0),
        accentMat
      );
      crystal.scale.set(0.88, 1.38, 0.88);
      coreGroup.add(crystal);
    }

    group.add(coreGroup);

    // Sleek orbiting energy ring around the sculptural 3D power-up icon
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(val.powerUp ? 0.84 : 0.68, 0.04, 8, 28),
      val.powerUp ? accentMat : this.goldTrimMat
    );
    halo.position.y = 1.32;
    halo.rotation.x = Math.PI * 0.36;
    halo.name = 'spinHalo';
    group.add(halo);

    // Luminous floor pedestal ring beneath the floating 3D icon
    const floorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.88, 24),
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: val.powerUp ? 0.62 : 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.045;
    group.add(floorRing);

    // Glowing ground guide strip ahead of superpower values for clear long-range readability
    if (val.powerUp) {
      const floorGuide = new THREE.Mesh(
        new THREE.PlaneGeometry(1.24, 3.8),
        new THREE.MeshBasicMaterial({
          color: accentHex,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      floorGuide.rotation.x = -Math.PI / 2;
      floorGuide.position.set(0, 0.035, 1.9);
      group.add(floorGuide);
    }

    // Crisp floating Arabic value + superpower label hovering cleanly above the 3D sculptural icon
    const plaqueMat = new THREE.MeshBasicMaterial({
      map: signTex,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(val.powerUp ? 2.68 : 2.34, val.powerUp ? 1.24 : 1.06),
      plaqueMat
    );
    sign.position.set(0, 2.66, 0.08);
    sign.name = 'moralSign';
    group.add(sign);

    return group;
  }

  public createPowerUpMesh(type: PowerUpType): THREE.Group {
    const def = POWERUP_DEFS[type];
    const group = new THREE.Group();

    const mat = new THREE.MeshStandardMaterial({
      color: def.hex,
      emissive: def.hex,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.55,
    });

    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), mat);
    core.position.y = 1.25;
    core.name = 'spinCore';
    group.add(core);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.055, 8, 24),
      this.goldTrimMat
    );
    outerRing.position.y = 1.25;
    outerRing.name = 'spinHalo';
    group.add(outerRing);

    const baseGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 20),
      new THREE.MeshBasicMaterial({
        color: def.hex,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      })
    );
    baseGlow.rotation.x = -Math.PI / 2;
    baseGlow.position.y = 0.04;
    group.add(baseGlow);

    return group;
  }

  /**
   * Gleaming 3D Metallic Real-Gold Coin («عملة ذهبية لامعة») worth 1 Values Balance unit.
   * Features brushed 24k gold PBR faces, darker bronze-gold rim contrast, dual intermittent
   * 4-point anime star glints, and a pooled golden collect flash ring (zero runtime GC).
   */
  public createQuadPointMesh(): THREE.Group {
    const group = new THREE.Group();

    const spinner = new THREE.Group();
    spinner.name = 'quadSpin';

    // Milled bronze-gold side wall + brushed 24k gold faces
    const disc = new THREE.Mesh(this.coinDiscGeo, [
      this.coinEdgeMat,
      this.coinGoldMat,
      this.coinGoldMat,
    ]);
    disc.castShadow = false;
    spinner.add(disc);

    // Darker beveled bronze-gold torus rim for unmistakable silhouette & depth during spin
    const rim = new THREE.Mesh(this.coinRimGeo, this.coinRimMat);
    spinner.add(rim);

    // Embossed 8-point geometric Islamic star relief on both faces
    const emblemA = new THREE.Mesh(this.coinEmblemGeo, this.coinEmblemMat);
    spinner.add(emblemA);

    const emblemB = new THREE.Mesh(this.coinEmblemGeo, this.coinEmblemMat);
    emblemB.rotation.z = Math.PI / 4;
    spinner.add(emblemB);

    // Dual intermittent 4-point specular star glints perched on opposite rim edges
    const sparkleA = new THREE.Mesh(this.coinGlintGeo, this.coinGlintMat);
    sparkleA.position.set(0.25, 0.25, 0.068);
    sparkleA.name = 'coinGlint';
    spinner.add(sparkleA);

    const sparkleB = new THREE.Mesh(this.coinGlintGeo, this.coinGlintMat);
    sparkleB.position.set(-0.23, -0.22, -0.068);
    sparkleB.scale.setScalar(0.75);
    sparkleB.name = 'coinGlintB';
    spinner.add(sparkleB);

    // Soft pooled golden outer halo ring for distance readability
    const coinHalo = new THREE.Mesh(this.coinHaloGeo, this.coinHaloMat);
    coinHalo.name = 'coinHalo';
    spinner.add(coinHalo);

    group.add(spinner);

    // Pooled expanding golden flash ring triggered cleanly on pickup (hidden while floating)
    const flashRing = new THREE.Mesh(this.coinFlashRingGeo, this.coinFlashMat);
    flashRing.name = 'coinFlashRing';
    flashRing.visible = false;
    group.add(flashRing);

    const glint = new THREE.Mesh(this.quadShadowGeo, this.quadShadowMat);
    glint.position.y = -0.78;
    glint.name = 'quadGlint';
    group.add(glint);

    return group;
  }

  public getCoinInstancedAssets(): {
    discGeo: THREE.BufferGeometry;
    rimGeo: THREE.BufferGeometry;
    shadowGeo: THREE.BufferGeometry;
    discMat: THREE.Material;
    rimMat: THREE.Material;
    shadowMat: THREE.Material;
  } {
    return {
      discGeo: this.coinDiscGeo,
      rimGeo: this.coinRimGeo,
      shadowGeo: this.quadShadowGeo,
      discMat: this.coinGoldMat,
      rimMat: this.coinRimMat,
      shadowMat: this.quadShadowMat,
    };
  }

  public dispose(): void {
    this.coinDiscGeo.dispose();
    this.coinRimGeo.dispose();
    this.coinEmblemGeo.dispose();
    this.coinGlintGeo.dispose();
    this.coinFlashRingGeo.dispose();
    this.coinHaloGeo.dispose();
    this.obstacleShadowGeo.dispose();
    this.obstacleShadowTex.dispose();
    this.quadShadowGeo.dispose();
    this.coinFaceTex.dispose();
    this.coinBumpTex.dispose();
    this.x2BadgeTex?.dispose();
    this.x2BadgeTex = null;
    this.sharedMaterials.forEach((m) => m.dispose());
  }
}

/**
 * Zero-GC pooled InstancedMesh particle ring buffer for footsteps,
 * emerald moral sparkles, crimson warning bursts, and shield shatters.
 */
interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

const _dummyObj = new THREE.Object3D();
const _tempColor = new THREE.Color();

export class ParticlePool {
  public readonly mesh: THREE.InstancedMesh;
  private readonly slots: ParticleSlot[] = [];
  private cursor = 0;
  private readonly capacity: number;

  constructor(capacity = 140) {
    this.capacity = capacity;
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < capacity; i++) {
      this.slots.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
      });
      _dummyObj.position.set(0, -100, 0);
      _dummyObj.scale.setScalar(0.001);
      _dummyObj.updateMatrix();
      this.mesh.setMatrixAt(i, _dummyObj.matrix);
      this.mesh.setColorAt(i, _tempColor.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public emitBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    spread = 3.5,
    upBias = 3.2,
    size = 1.0
  ): void {
    const cappedCount = Math.min(count, Math.max(2, Math.floor(this.capacity * 0.28)));
    _tempColor.setHex(colorHex);
    for (let i = 0; i < cappedCount; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.capacity;
      const p = this.slots[idx];
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.4;
      p.y = y + (Math.random() - 0.5) * 0.35;
      p.z = z + (Math.random() - 0.5) * 0.4;
      p.vx = (Math.random() - 0.5) * spread * 2;
      p.vy = Math.random() * upBias + 0.8;
      p.vz = (Math.random() - 0.5) * spread * 2;
      p.maxLife = 0.35 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.scale = size * (0.65 + Math.random() * 0.7);
      this.mesh.setColorAt(idx, _tempColor);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /**
   * Clean radial particle burst for crash impacts — expands outward cleanly
   * without stacking clutter in front of the player.
   */
  public emitRadialBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count = 14,
    radiusSpeed = 4.2,
    size = 0.85
  ): void {
    const capped = Math.min(count, Math.max(4, Math.floor(this.capacity * 0.22)));
    _tempColor.setHex(colorHex);
    for (let i = 0; i < capped; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.capacity;
      const p = this.slots[idx];
      const angle = (i / capped) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      const spd = radiusSpeed * (0.72 + Math.random() * 0.45);
      p.active = true;
      p.x = x + Math.cos(angle) * 0.22;
      p.y = y + (Math.random() - 0.5) * 0.22;
      p.z = z + Math.sin(angle) * 0.22;
      p.vx = Math.cos(angle) * spd;
      p.vy = 1.6 + Math.random() * 2.2;
      p.vz = Math.sin(angle) * spd;
      p.maxLife = 0.38 + Math.random() * 0.24;
      p.life = p.maxLife;
      p.scale = size * (0.62 + Math.random() * 0.48);
      this.mesh.setColorAt(idx, _tempColor);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.capacity; i++) {
      const p = this.slots[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummyObj.position.set(0, -100, 0);
        _dummyObj.scale.setScalar(0.001);
        _dummyObj.updateMatrix();
        this.mesh.setMatrixAt(i, _dummyObj.matrix);
        continue;
      }
      p.vy -= 9.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = p.life / p.maxLife;
      _dummyObj.position.set(p.x, p.y, p.z);
      _dummyObj.rotation.set(t * 6, t * 4, 0);
      _dummyObj.scale.setScalar(p.scale * t);
      _dummyObj.updateMatrix();
      this.mesh.setMatrixAt(i, _dummyObj.matrix);
    }
    if (anyChanged) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

/**
 * Reusable Object Pool for 3D Obstacle meshes keyed by ObstacleKind.
 * Prevents runtime GC spikes and geometry/material reallocations on mobile.
 */
export class ObstaclePool {
  private readonly pools = new Map<ObstacleKind, THREE.Group[]>();
  private readonly builder: WorldBuilder;
  private variantCounter = 0;

  constructor(builder: WorldBuilder) {
    this.builder = builder;
  }

  /** Pre-allocate common obstacle meshes during startup to eliminate mid-run frame hitches. */
  public warmup(): void {
    const prewarmKinds: [ObstacleKind, number][] = [
      ['low_barrier', 4],
      ['construction_barrier', 3],
      ['wooden_crates', 3],
      ['overhead_barrier', 3],
      ['low_tunnel', 2],
      ['road_gap', 2],
      ['parked_vehicle', 4],
      ['moving_vehicle', 2],
      ['parked_bus', 3],
      ['moving_bus', 2],
      ['parked_truck', 2],
      ['moving_truck', 2],
      ['bus_with_ramp', 2],
    ];
    for (const [kind, count] of prewarmKinds) {
      const bucket: THREE.Group[] = [];
      for (let i = 0; i < count; i++) {
        this.variantCounter++;
        const mesh = this.builder.createObstacleMesh(kind, this.variantCounter);
        mesh.visible = false;
        bucket.push(mesh);
      }
      this.pools.set(kind, bucket);
    }
  }

  public acquire(kind: ObstacleKind): THREE.Group {
    const bucket = this.pools.get(kind);
    if (bucket && bucket.length > 0) {
      const reused = bucket.pop()!;
      reused.visible = true;
      reused.rotation.set(0, 0, 0);
      this.restoreOpacity(reused);
      return reused;
    }
    this.variantCounter++;
    return this.builder.createObstacleMesh(kind, this.variantCounter);
  }

  public release(kind: ObstacleKind, mesh: THREE.Group): void {
    this.restoreOpacity(mesh);
    mesh.visible = false;
    let bucket = this.pools.get(kind);
    if (!bucket) {
      bucket = [];
      this.pools.set(kind, bucket);
    }
    if (bucket.length < 14) {
      bucket.push(mesh);
    }
  }

  private restoreOpacity(mesh: THREE.Group): void {
    const fadeMats = mesh.userData.fadeMats as THREE.Material[] | undefined;
    if (!fadeMats) return;
    for (let i = 0; i < fadeMats.length; i++) {
      const mat = fadeMats[i];
      if (mat.opacity !== 1) {
        mat.opacity = 1;
        mat.transparent = Boolean(mat.userData?.baseTransparent);
        mat.depthWrite = mat.userData?.baseDepthWrite ?? true;
      }
    }
    mesh.userData.currentFadeOpacity = 1;
  }
}

/**
 * Reusable Object Pool for 3D 4-sided Quad Collectible Points.
 */
export class QuadPointPool {
  private readonly pool: THREE.Group[] = [];
  private readonly builder: WorldBuilder;

  constructor(builder: WorldBuilder) {
    this.builder = builder;
  }

  /** Pre-allocate coin meshes before the first run starts. */
  public warmup(count = 48): void {
    for (let i = 0; i < count; i++) {
      const mesh = this.builder.createQuadPointMesh();
      mesh.visible = false;
      this.pool.push(mesh);
    }
  }

  public acquire(): THREE.Group {
    if (this.pool.length > 0) {
      const reused = this.pool.pop()!;
      reused.visible = true;
      reused.scale.setScalar(1);
      const spin = reused.getObjectByName('quadSpin');
      if (spin) {
        spin.scale.setScalar(1);
        spin.position.set(0, 0, 0);
        spin.rotation.set(0, 0, 0);
      }
      const flashRing = reused.getObjectByName('coinFlashRing');
      if (flashRing) {
        flashRing.visible = false;
        flashRing.scale.setScalar(1);
      }
      return reused;
    }
    return this.builder.createQuadPointMesh();
  }

  public release(mesh: THREE.Group): void {
    mesh.visible = false;
    const flashRing = mesh.getObjectByName('coinFlashRing');
    if (flashRing) {
      flashRing.visible = false;
    }
    if (this.pool.length < 120) {
      this.pool.push(mesh);
    }
  }
}

export interface InstancedCoinRecord {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  visible: boolean;
  showShadow: boolean;
  shadowY: number;
}

/**
 * High-Performance THREE.InstancedMesh Coin Renderer:
 * Renders up to 160 spinning metallic 3D gold coins + beveled rims + ground Blob Shadows
 * in just 3 draw calls total with zero runtime mesh allocation or garbage collection!
 */
export class InstancedCoinRenderer {
  public readonly group = new THREE.Group();
  private readonly discMesh: THREE.InstancedMesh;
  private readonly rimMesh: THREE.InstancedMesh;
  private readonly shadowMesh: THREE.InstancedMesh;
  private readonly capacity: number;
  private readonly dummy = new THREE.Object3D();

  constructor(builder: WorldBuilder, capacity = 160) {
    this.capacity = capacity;
    const assets = builder.getCoinInstancedAssets();

    this.discMesh = new THREE.InstancedMesh(assets.discGeo, assets.discMat, capacity);
    this.discMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.discMesh.frustumCulled = false;

    this.rimMesh = new THREE.InstancedMesh(assets.rimGeo, assets.rimMat, capacity);
    this.rimMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.rimMesh.frustumCulled = false;

    this.shadowMesh = new THREE.InstancedMesh(assets.shadowGeo, assets.shadowMat, capacity);
    this.shadowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shadowMesh.frustumCulled = false;

    this.group.add(this.discMesh, this.rimMesh, this.shadowMesh);
    this.clear();
  }

  public clear(): void {
    this.discMesh.count = 0;
    this.rimMesh.count = 0;
    this.shadowMesh.count = 0;
  }

  public sync(coins: InstancedCoinRecord[]): void {
    let coinIdx = 0;
    let shadowIdx = 0;
    const limit = Math.min(coins.length, this.capacity);

    for (let i = 0; i < limit; i++) {
      const c = coins[i];
      if (!c.visible || c.scale <= 0.02) continue;

      this.dummy.position.set(c.x, c.y, c.z);
      this.dummy.rotation.set(0, c.rotY, 0);
      this.dummy.scale.setScalar(c.scale);
      this.dummy.updateMatrix();
      this.discMesh.setMatrixAt(coinIdx, this.dummy.matrix);
      this.rimMesh.setMatrixAt(coinIdx, this.dummy.matrix);
      coinIdx++;

      if (c.showShadow) {
        const sScale = Math.max(0.35, 1 - Math.max(0, c.y - c.shadowY) * 0.18) * c.scale;
        this.dummy.position.set(c.x, c.shadowY + 0.02, c.z);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar(sScale);
        this.dummy.updateMatrix();
        this.shadowMesh.setMatrixAt(shadowIdx++, this.dummy.matrix);
      }
    }

    this.discMesh.count = coinIdx;
    this.rimMesh.count = coinIdx;
    this.shadowMesh.count = shadowIdx;
    this.discMesh.instanceMatrix.needsUpdate = true;
    this.rimMesh.instanceMatrix.needsUpdate = true;
    this.shadowMesh.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Reusable Object Pool for Environment Segments keyed by EnvironmentId.
 * Prevents instantiating/destroying buildings, lamps, or foliage mid-run during zone changes!
 */
export class EnvironmentSegmentPool {
  private readonly pools = new Map<EnvironmentId, THREE.Group[]>();
  private readonly builder: WorldBuilder;
  private counter = 0;

  constructor(builder: WorldBuilder) {
    this.builder = builder;
  }

  public acquire(env: EnvironmentId): THREE.Group {
    const bucket = this.pools.get(env);
    if (bucket && bucket.length > 0) {
      const seg = bucket.pop()!;
      seg.visible = true;
      return seg;
    }
    return this.builder.createEnvironmentSegment(env, this.counter++);
  }

  public release(seg: THREE.Group): void {
    seg.visible = false;
    const env = seg.userData.envId as EnvironmentId | undefined;
    if (!env) return;
    let bucket = this.pools.get(env);
    if (!bucket) {
      bucket = [];
      this.pools.set(env, bucket);
    }
    if (bucket.length < 8) {
      bucket.push(seg);
    }
  }
}
