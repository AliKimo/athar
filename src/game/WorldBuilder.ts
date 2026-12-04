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
  // Authentic Sudanese / Khartoum visual identity shared materials
  private readonly blackYellowCurbMat: THREE.MeshStandardMaterial;
  private readonly souqAwningMat: THREE.MeshStandardMaterial;
  private readonly wovenBasketMat: THREE.MeshStandardMaterial;
  private readonly sudaneseTextileMat: THREE.MeshStandardMaterial;
  private readonly nileWaterMat: THREE.MeshStandardMaterial;
  private readonly sudaneseWallMotifMat: THREE.MeshStandardMaterial;
  private readonly sudaneseAdobeMat: THREE.MeshStandardMaterial;
  private readonly terracottaPotMat: THREE.MeshStandardMaterial;
  private readonly sailWhiteMat: THREE.MeshStandardMaterial;
  private readonly rosaCreamMat: THREE.MeshPhysicalMaterial;
  private readonly rosaGreenMat: THREE.MeshPhysicalMaterial;
  private readonly yellowPlateMat: THREE.MeshStandardMaterial;
  private readonly sudaneseFlagMat: THREE.MeshStandardMaterial;
  private readonly angareebMat: THREE.MeshStandardMaterial;
  private readonly rakshaYellowMat: THREE.MeshPhysicalMaterial;
  private readonly rakshaCanopyMat: THREE.MeshStandardMaterial;
  private readonly jabanaMat: THREE.MeshStandardMaterial;
  private readonly sudaneseDoorBlueMat: THREE.MeshStandardMaterial;
  private readonly redBrickMat: THREE.MeshStandardMaterial;
  private readonly boksWhiteMat: THREE.MeshPhysicalMaterial;
  private readonly boksStripeMat: THREE.MeshStandardMaterial;
  private readonly hibiscusMat: THREE.MeshStandardMaterial;
  private readonly peanutMat: THREE.MeshStandardMaterial;
  private readonly sesameMat: THREE.MeshStandardMaterial;
  private readonly shopSignMats: THREE.MeshStandardMaterial[] = [];
  private readonly routeBoardMats: THREE.MeshStandardMaterial[] = [];
  private readonly highwaySignMats: THREE.MeshStandardMaterial[] = [];
  private readonly spiceSackMats: THREE.MeshStandardMaterial[] = [];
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

    // Shared gleaming 3D Real-Gold Coin collectible («رصيد القيم») with bold 5-point star relief
    this.coinDiscGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.1, 28);
    this.coinDiscGeo.rotateX(Math.PI / 2);

    this.coinRimGeo = new THREE.TorusGeometry(0.38, 0.048, 10, 28);
    this.coinEmblemGeo = new THREE.BoxGeometry(0.2, 0.2, 0.115);

    // Crisp 4-point anime star glint shape
    const starShape = new THREE.Shape();
    const outerR = 0.14;
    const innerR = 0.028;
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
    this.coinFlashRingGeo = new THREE.RingGeometry(0.3, 0.48, 24);

    // Procedural Vibrant 24k Golden Star Coin face (matches reference images!)
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 256;
    faceCanvas.height = 256;
    const fctx = faceCanvas.getContext('2d')!;
    const fcx = 128;
    const fcy = 128;

    const baseGrad = fctx.createLinearGradient(22, 16, 232, 240);
    baseGrad.addColorStop(0, '#fff7b0');
    baseGrad.addColorStop(0.28, '#ffe047');
    baseGrad.addColorStop(0.62, '#fbbf24');
    baseGrad.addColorStop(0.88, '#f59e0b');
    baseGrad.addColorStop(1, '#fde047');
    fctx.fillStyle = baseGrad;
    fctx.fillRect(0, 0, 256, 256);

    // Beveled inner recessed coin dish
    fctx.strokeStyle = 'rgba(180, 95, 6, 0.65)';
    fctx.lineWidth = 12;
    fctx.beginPath();
    fctx.arc(fcx, fcy, 102, 0, Math.PI * 2);
    fctx.stroke();

    fctx.strokeStyle = 'rgba(255, 251, 214, 0.92)';
    fctx.lineWidth = 5;
    fctx.beginPath();
    fctx.arc(fcx, fcy, 93, 0, Math.PI * 2);
    fctx.stroke();

    // Nubian Sudanese embossed outer diamond bead ring around the golden star
    for (let di = 0; di < 12; di++) {
      const da = (di / 12) * Math.PI * 2;
      const dx = fcx + Math.cos(da) * 80;
      const dy = fcy + Math.sin(da) * 80;
      fctx.fillStyle = di % 2 === 0 ? 'rgba(180, 83, 9, 0.72)' : 'rgba(255, 251, 214, 0.85)';
      fctx.beginPath();
      fctx.moveTo(dx, dy - 6);
      fctx.lineTo(dx + 5, dy);
      fctx.lineTo(dx, dy + 6);
      fctx.lineTo(dx - 5, dy);
      fctx.closePath();
      fctx.fill();
    }

    // Bold embossed 5-point golden star emblem in center (matching reference coins!)
    const drawFiveStar = (
      ctx2d: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      rOut: number,
      rIn: number
    ) => {
      ctx2d.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? rOut : rIn;
        const sx = cx + Math.cos(a) * r;
        const sy = cy + Math.sin(a) * r;
        if (i === 0) ctx2d.moveTo(sx, sy);
        else ctx2d.lineTo(sx, sy);
      }
      ctx2d.closePath();
    };
    // Star drop bevel shadow
    drawFiveStar(fctx, fcx + 4, fcy + 5, 62, 28);
    fctx.fillStyle = 'rgba(161, 78, 4, 0.55)';
    fctx.fill();
    // Bright raised star face
    drawFiveStar(fctx, fcx, fcy, 62, 28);
    const starGrad = fctx.createLinearGradient(fcx - 50, fcy - 55, fcx + 50, fcy + 55);
    starGrad.addColorStop(0, '#fffde4');
    starGrad.addColorStop(0.5, '#fde047');
    starGrad.addColorStop(1, '#f59e0b');
    fctx.fillStyle = starGrad;
    fctx.fill();
    fctx.strokeStyle = '#d97706';
    fctx.lineWidth = 4;
    fctx.stroke();

    // Glossy diagonal specular sheen sweep
    const sheenGrad = fctx.createLinearGradient(40, 20, 190, 180);
    sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
    sheenGrad.addColorStop(0.45, 'rgba(255,254,230,0.28)');
    sheenGrad.addColorStop(0.54, 'rgba(255,255,255,0.48)');
    sheenGrad.addColorStop(0.65, 'rgba(255,254,230,0.12)');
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
    bctx.arc(64, 64, 51, 0, Math.PI * 2);
    bctx.stroke();
    drawFiveStar(bctx, 64, 64, 32, 14);
    bctx.fillStyle = '#efefef';
    bctx.fill();
    this.coinBumpTex = new THREE.CanvasTexture(bumpCanvas);

    this.coinGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xffea4f,
      map: this.coinFaceTex,
      bumpMap: this.coinBumpTex,
      bumpScale: 0.032,
      emissive: 0xd98a04,
      emissiveIntensity: 0.34,
      roughness: 0.2,
      metalness: 0.38,
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
    });
    this.coinEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.24,
      roughness: 0.26,
      metalness: 0.4,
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
      color: 0x8ea7bf,
      roughness: 0.88,
      metalness: 0.06,
    });

    // Authentic Sudanese / Khartoum Corniche & Souq shared materials
    this.blackYellowCurbMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getBlackYellowCurbTexture(),
      roughness: 0.68,
      metalness: 0.05,
    });
    this.souqAwningMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getSouqAwningTexture(),
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    this.wovenBasketMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getWovenBasketTexture(),
      roughness: 0.86,
      metalness: 0.02,
    });
    this.sudaneseTextileMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getSudaneseTextileTexture(),
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    this.nileWaterMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getNileWaterTexture(),
      roughness: 0.22,
      metalness: 0.16,
      envMapIntensity: 0.9,
    });
    this.sudaneseWallMotifMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getSudaneseWallMotifTexture(),
      roughness: 0.82,
      metalness: 0.03,
    });
    this.sudaneseAdobeMat = new THREE.MeshStandardMaterial({
      color: 0xe3b37d,
      roughness: 0.86,
      metalness: 0.02,
      bumpMap: stoneBump,
      bumpScale: 0.04,
    });
    this.terracottaPotMat = new THREE.MeshStandardMaterial({
      color: 0xba5b32,
      roughness: 0.78,
      metalness: 0.04,
    });
    this.sailWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xfbf8f0,
      roughness: 0.76,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    this.rosaCreamMat = new THREE.MeshPhysicalMaterial({
      color: 0xf6f0de,
      roughness: 0.28,
      metalness: 0.18,
      clearcoat: 0.75,
      clearcoatRoughness: 0.16,
    });
    this.rosaGreenMat = new THREE.MeshPhysicalMaterial({
      color: 0x168043,
      roughness: 0.26,
      metalness: 0.25,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
    });
    this.yellowPlateMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0x92400e,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.18,
    });
    this.sudaneseFlagMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getSudaneseFlagTexture(),
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    this.angareebMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.getAngareebWeaveTexture(),
      roughness: 0.88,
      metalness: 0.0,
    });
    this.rakshaYellowMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      roughness: 0.24,
      metalness: 0.22,
      clearcoat: 0.82,
      clearcoatRoughness: 0.14,
    });
    this.rakshaCanopyMat = new THREE.MeshStandardMaterial({
      color: 0x161a20,
      roughness: 0.82,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    this.jabanaMat = new THREE.MeshStandardMaterial({
      color: 0x2a1c16,
      roughness: 0.32,
      metalness: 0.14,
    });
    this.sudaneseDoorBlueMat = new THREE.MeshStandardMaterial({
      color: 0x146c7a,
      roughness: 0.62,
      metalness: 0.08,
    });
    this.redBrickMat = new THREE.MeshStandardMaterial({
      color: 0xa1412d,
      roughness: 0.86,
      metalness: 0.03,
      bumpMap: stoneBump,
      bumpScale: 0.04,
    });
    this.boksWhiteMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.24,
      metalness: 0.16,
      clearcoat: 0.84,
      clearcoatRoughness: 0.14,
    });
    this.boksStripeMat = new THREE.MeshStandardMaterial({
      color: 0xc42026,
      roughness: 0.36,
      metalness: 0.18,
    });
    this.hibiscusMat = new THREE.MeshStandardMaterial({
      color: 0x8f1132,
      roughness: 0.92,
      metalness: 0.0,
    });
    this.peanutMat = new THREE.MeshStandardMaterial({
      color: 0xd49b54,
      roughness: 0.9,
      metalness: 0.0,
    });
    this.sesameMat = new THREE.MeshStandardMaterial({
      color: 0xf3deb6,
      roughness: 0.88,
      metalness: 0.0,
    });

    for (let i = 0; i < 8; i++) {
      const signMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.getSudaneseShopSignTexture(i),
        emissive: 0x221a0e,
        emissiveIntensity: 0.18,
        roughness: 0.4,
        metalness: 0.08,
      });
      this.shopSignMats.push(signMat);
      this.sharedMaterials.push(signMat);
    }
    for (let i = 0; i < 6; i++) {
      const routeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.getSudaneseRouteBoardTexture(i),
        emissive: 0x14331d,
        emissiveIntensity: 0.26,
        roughness: 0.34,
        metalness: 0.06,
      });
      this.routeBoardMats.push(routeMat);
      this.sharedMaterials.push(routeMat);
    }
    for (let i = 0; i < 4; i++) {
      const hMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.getKhartoumHighwaySignTexture(i),
        emissive: 0x0c2818,
        emissiveIntensity: 0.22,
        roughness: 0.38,
        metalness: 0.08,
      });
      this.highwaySignMats.push(hMat);
      this.sharedMaterials.push(hMat);
    }
    for (let i = 0; i < 3; i++) {
      const sackMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.getSpiceSackTexture(i),
        roughness: 0.9,
        metalness: 0.0,
      });
      this.spiceSackMats.push(sackMat);
      this.sharedMaterials.push(sackMat);
    }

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
      this.skylineMat,
      this.blackYellowCurbMat,
      this.souqAwningMat,
      this.wovenBasketMat,
      this.sudaneseTextileMat,
      this.nileWaterMat,
      this.sudaneseWallMotifMat,
      this.sudaneseAdobeMat,
      this.terracottaPotMat,
      this.sailWhiteMat,
      this.rosaCreamMat,
      this.rosaGreenMat,
      this.yellowPlateMat,
      this.sudaneseFlagMat,
      this.angareebMat,
      this.rakshaYellowMat,
      this.rakshaCanopyMat,
      this.jabanaMat,
      this.sudaneseDoorBlueMat,
      this.redBrickMat,
      this.boksWhiteMat,
      this.boksStripeMat,
      this.hibiscusMat,
      this.peanutMat,
      this.sesameMat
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
      modern_urban: 0xd6a976,
      traditional_souq: 0xc99c6b,
      green_park: 0x2f7539,
      school_campus: 0x869d6e,
      night_city: 0x101c2b,
      desert_road: 0xdcb17c,
      old_city: 0xc49c6e,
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

    // 3. Raised warm sandstone Khartoum sidewalks & iconic black-and-yellow striped curbs
    const sidewalkColor =
      env === 'desert_road'
        ? 0xc49c6c
        : env === 'traditional_souq'
        ? 0xe2ba8c
        : env === 'old_city'
        ? 0xd6b082
        : env === 'green_park'
        ? 0xbba887
        : env === 'school_campus'
        ? 0xdfcaaa
        : env === 'night_city' || env === 'future_city'
        ? 0x243447
        : 0xe6c397;

    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: sidewalkColor,
      roughness: 0.84,
      metalness: 0.04,
      bumpMap: this.textures.getStoneBumpTexture(),
      bumpScale: 0.028,
    });

    const useBlackYellowCurb =
      env === 'modern_urban' ||
      env === 'traditional_souq' ||
      env === 'school_campus' ||
      env === 'old_city' ||
      env === 'night_city';

    [-1, 1].forEach((side) => {
      const sw = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.22, SEGMENT_LENGTH + 0.08),
        sidewalkMat
      );
      sw.position.set(side * (ROAD_WIDTH / 2 + 1.8), 0.11, 0);
      sw.receiveShadow = true;
      group.add(sw);

      // Iconic Khartoum black-and-yellow painted curb stone (rotated/mapped cleanly along Z)
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.27, SEGMENT_LENGTH + 0.08),
        useBlackYellowCurb ? this.blackYellowCurbMat : this.concreteMat
      );
      curb.position.set(side * (ROAD_WIDTH / 2 + 0.14), 0.135, 0);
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
      // Sculpted Khartoum Nile Date Palm (النخيل السوداني): ringed curved trunk + lush arched fronds + golden date clusters
      const segCount = 5;
      const trunkCurve = (variant % 2 === 0 ? 1 : -1) * 0.06;
      for (let s = 0; s < segCount; s++) {
        const rBot = 0.26 - s * 0.024;
        const rTop = 0.23 - s * 0.022;
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(rTop, rBot, 1.24, 9),
          this.trunkMat
        );
        seg.position.set(s * s * trunkCurve * 0.45, 0.62 + s * 1.15, 0);
        seg.rotation.z = -s * trunkCurve * 0.55;
        tree.add(seg);

        // Palm bark ring collar
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(rTop * 1.04, 0.025, 5, 10),
          this.trunkMat
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(s * s * trunkCurve * 0.45, 1.15 + s * 1.15, 0);
        tree.add(ring);
      }

      const crownX = (segCount - 1) * (segCount - 1) * trunkCurve * 0.45;
      const crownGroup = new THREE.Group();
      crownGroup.position.set(crownX, 6.25, 0);
      crownGroup.userData.swayTarget = true;
      crownGroup.userData.swayPhase = variant * 1.17 + 0.4;

      // Golden hanging date bunches beneath the crown
      for (let d = 0; d < 3; d++) {
        const da = (d / 3) * Math.PI * 2 + 0.3;
        const dates = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 7, 6),
          this.goldTrimMat
        );
        dates.scale.set(0.85, 1.35, 0.85);
        dates.position.set(Math.sin(da) * 0.3, -0.25, Math.cos(da) * 0.3);
        crownGroup.add(dates);
      }

      // 10 lush two-segment arched date palm fronds (upper + drooping tip)
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 + (variant % 3) * 0.22;
        const frondGroup = new THREE.Group();
        frondGroup.rotation.y = angle;
        const mat = i % 2 === 0 ? this.foliageMatA : this.foliageMatB;
        const inner = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 1.45), mat);
        inner.position.set(0, 0.24, 0.72);
        inner.rotation.x = -0.24;
        frondGroup.add(inner);

        const outer = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 1.48), mat);
        outer.position.set(0, -0.05, 1.98);
        outer.rotation.x = 0.48;
        frondGroup.add(outer);

        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.65, 5), mat);
        tip.rotation.x = Math.PI * 0.72;
        tip.position.set(0, -0.52, 2.75);
        frondGroup.add(tip);

        crownGroup.add(frondGroup);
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
      // Sculpted Khartoum Acacia / Neem Shade Tree (أشجار السنط والنيم) with wide picturesque umbrella canopy!
      const planter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.42, 10),
        this.sudaneseAdobeMat
      );
      planter.position.y = 0.21;
      tree.add(planter);

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.26, 3.2, 9),
        this.trunkMat
      );
      trunk.position.y = 1.75;
      tree.add(trunk);

      // Spreading acacia limbs fanning into wide shade umbrella
      [
        [-0.65, 3.25, 0.22, 0.58],
        [0.68, 3.32, -0.24, -0.56],
        [0.12, 3.15, 0.52, -0.18],
      ].forEach(([bx, by, bz, rz]) => {
        const limb = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.11, 1.55, 7),
          this.trunkMat
        );
        limb.position.set(bx, by, bz);
        limb.rotation.z = rz;
        tree.add(limb);
      });

      const crownGroup = new THREE.Group();
      crownGroup.position.y = 3.65;
      crownGroup.userData.swayTarget = true;
      crownGroup.userData.swayPhase = variant * 0.93 + 2.1;

      // Broad layered acacia/neem umbrella silhouette (matches large sunlit tree in BOTH reference images!)
      const clusters: [number, number, number, number, number][] = [
        [0, 0.72, 0, 1.85, 0.52],
        [-1.35, 0.42, 0.45, 1.38, 0.54],
        [1.42, 0.48, -0.35, 1.44, 0.52],
        [-0.68, 0.88, -0.92, 1.25, 0.55],
        [0.72, 0.92, 0.86, 1.22, 0.55],
        [0.08, 1.28, -0.05, 1.28, 0.48],
      ];
      clusters.forEach(([x, y, z, r, sy], idx) => {
        const canopy = new THREE.Mesh(
          new THREE.IcosahedronGeometry(r, 1),
          (idx + variant) % 2 === 0 ? this.foliageMatA : this.foliageMatB
        );
        canopy.position.set(x, y, z);
        canopy.scale.set(1.18, sy, 1.12);
        canopy.rotation.set(idx * 0.5 + variant * 0.25, idx * 0.9, 0);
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

    const isSudaneseHeritage =
      style === 'heritage_stone' || style === 'limestone_modern';

    // Ground plinth (warm Khartoum ochre-sandstone for Sudanese facades)
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.3, 2.4, depth + 0.3),
      isSudaneseHeritage ? this.sudaneseAdobeMat : this.concreteMat
    );
    plinth.position.y = 1.2;
    b.add(plinth);

    // Main shaft with architectural facade texture
    const shaftMat = new THREE.MeshStandardMaterial({
      color: tintHex,
      map: facadeTex,
      roughness: style === 'glass_modern' || style === 'future_tower' ? 0.28 : 0.78,
      metalness: style === 'glass_modern' || style === 'future_tower' ? 0.25 : 0.04,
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
      style === 'future_tower'
        ? this.darkSteelMat
        : isSudaneseHeritage
        ? this.sudaneseAdobeMat
        : this.concreteMat
    );
    cornice.position.y = 2.4 + height + 0.25;
    b.add(cornice);

    // Authentic Khartoum / Omdurman Sudanese facade details (Nubian stepped parapet, wooden spouts, painted Hosh doors, Arabic shop sign)
    if (arabicSide !== 0) {
      const roadFaceX = -arabicSide * (width * 0.5 + 0.16);
      const sandTrimMat = isSudaneseHeritage
        ? this.sudaneseAdobeMat
        : this.concreteMat;
      const whitewashMat = this.sailWhiteMat;
      const goldTrimMat = this.goldTrimMat;

      // Stepped Nubian triangular roof crenellations (شرفات نوبية سودانية) along the roofline
      const nubianTriGeo = new THREE.ConeGeometry(0.56, 0.92, 4);
      for (let mz = -depth * 0.4; mz <= depth * 0.4; mz += 2.2) {
        const merlon = new THREE.Mesh(
          nubianTriGeo,
          variant % 2 === 0 ? whitewashMat : sandTrimMat
        );
        merlon.rotation.y = Math.PI / 4;
        merlon.position.set(roadFaceX, 2.4 + height + 0.88, mz);
        b.add(merlon);
      }

      // Traditional projecting Sudanese wooden roof rainwater spouts (مرازيب خشبية)
      for (let sz = -depth * 0.3; sz <= depth * 0.3; sz += depth * 0.3) {
        const spout = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.14, 0.16),
          this.trunkMat
        );
        spout.position.set(roadFaceX - arabicSide * 0.35, 2.4 + height + 0.12, sz);
        b.add(spout);
      }

      // Painted Sudanese geometric Nubian wall frieze band right above ground arcade
      const friezeBand = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.72, depth - 0.8),
        this.sudaneseWallMotifMat
      );
      friezeBand.position.set(roadFaceX, 2.95, 0);
      b.add(friezeBand);

      // Ground-floor Omdurman arched arcade with authentic painted turquoise/wood Hosh doors (باب الحوش)
      const archGeo = new THREE.TorusGeometry(0.92, 0.13, 6, 12, Math.PI);
      for (let az = -depth * 0.3; az <= depth * 0.3; az += depth * 0.3) {
        const doorPanel = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.98, 1.8),
          Math.abs(Math.round(az) + variant) % 2 === 0
            ? this.sudaneseDoorBlueMat
            : this.trunkMat
        );
        doorPanel.position.set(roadFaceX + arabicSide * 0.04, 1.0, az);
        b.add(doorPanel);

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

        const archCurve = new THREE.Mesh(archGeo, whitewashMat);
        archCurve.rotation.y = Math.PI / 2;
        archCurve.position.set(roadFaceX, 1.38, az);
        b.add(archCurve);

        const header = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.24, 2.45),
          sandTrimMat
        );
        header.position.set(roadFaceX, 2.42, az);
        b.add(header);

        const brassLine = new THREE.Mesh(
          new THREE.BoxGeometry(0.35, 0.07, 2.5),
          goldTrimMat
        );
        brassLine.position.set(roadFaceX, 2.56, az);
        b.add(brassLine);
      }

      // Carved projecting Mashrabiya wooden balcony on upper facade
      const mash = this.createMashrabiyaBay(
        3.2,
        2.7,
        0.52,
        variant % 2 === 0 ? 0x7c4a24 : 0x146c7a
      );
      mash.position.set(roadFaceX, 2.4 + Math.min(height * 0.56, 6.4), 0);
      b.add(mash);
    }

    // Authentic Sudanese rooftop silhouettes (Omdurman conical mosque domes & mud-brick turrets!)
    if (isSudaneseHeritage && variant % 3 === 0) {
      // Classic Khartoum / Omdurman Mosque Conical Ribbed Dome & Slender Minaret
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(width * 0.25, width * 0.28, 1.4, 12),
        this.sudaneseAdobeMat
      );
      drum.position.set(0, 2.4 + height + 1.0, 0);
      b.add(drum);

      const dome = new THREE.Mesh(
        new THREE.ConeGeometry(width * 0.26, 3.6, 12),
        this.sailWhiteMat
      );
      dome.position.set(0, 2.4 + height + 3.4, 0);
      b.add(dome);

      const finial = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.95, 6),
        this.goldTrimMat
      );
      finial.position.set(0, 2.4 + height + 5.45, 0);
      b.add(finial);
    } else if (variant % 3 === 1) {
      // Warm Nubian/Sudanese ochre dome penthouse
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(width * 0.24, width * 0.28, 1.2, 12),
        isSudaneseHeritage ? this.sudaneseAdobeMat : this.concreteMat
      );
      drum.position.y = 2.4 + height + 0.95;
      b.add(drum);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(width * 0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        this.rosaGreenMat
      );
      cap.position.y = 2.4 + height + 1.5;
      b.add(cap);
    } else {
      // Traditional terraced courtyard parapet rooms (غرف سطح سودانية)
      [-2.4, 2.4].forEach((tz) => {
        const unit = new THREE.Mesh(
          new THREE.BoxGeometry(width * 0.34, 1.6, 3.2),
          isSudaneseHeritage ? this.sudaneseAdobeMat : this.concreteMat
        );
        unit.position.set(0, 2.4 + height + 1.1, tz);
        b.add(unit);
      });
    }

    return b;
  }

  /**
   * Builds a traditional Nile Felucca sailboat (مركب شراعي نيلي) gliding across the Blue Nile.
   */
  private createNileFelucca(scale = 1.0): THREE.Group {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.85, 4.6, 8),
      this.trunkMat
    );
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.0, 1.0, 0.46);
    hull.position.y = 0.25;
    boat.add(hull);

    const gunwale = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.14, 4.1),
      this.sudaneseAdobeMat
    );
    gunwale.position.y = 0.46;
    boat.add(gunwale);

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.08, 5.4, 6),
      this.trunkMat
    );
    mast.position.set(0, 2.9, 0.2);
    mast.rotation.x = -0.14;
    boat.add(mast);

    // Sculpted billowing triangular lateen white sail (matching both reference images!)
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(0, 4.9);
    sailShape.quadraticCurveTo(1.75, 2.3, 2.85, 0.3);
    sailShape.closePath();
    const sailGeo = new THREE.ShapeGeometry(sailShape, 8);
    const sail = new THREE.Mesh(sailGeo, this.sailWhiteMat);
    sail.position.set(0, 0.75, 0.15);
    sail.rotation.y = Math.PI * 0.42;
    boat.add(sail);

    boat.scale.setScalar(scale);
    return boat;
  }

  /**
   * Builds a vibrant Sudanese Souq Market Stall Cluster (مظلة السوق + القُفَف + السجاد السوداني)
   * placed along the left promenade, faithfully inspired by both Khartoum reference images!
   */
  private createSudaneseSouqStall(
    zPos: number,
    side: -1 | 1,
    signVariant = 0
  ): THREE.Group {
    const stall = new THREE.Group();
    const baseX = side * (ROAD_WIDTH / 2 + 2.45);

    // Slanted Red-White-Green Sudanese striped souq awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.14, 7.6),
      this.souqAwningMat
    );
    awning.position.set(baseX, 3.25, zPos);
    awning.rotation.z = side * 0.28;
    stall.add(awning);

    // Vertical scalloped front valance overhang facing the boulevard
    const valance = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.48, 7.6),
      this.souqAwningMat
    );
    valance.position.set(baseX - side * 1.32, 2.68, zPos);
    stall.add(valance);

    // Crisp Arabic Sudanese Shop Signboard mounted boldly above the awning (e.g., سوق أم درمان الكبير / جبنة وشاي سوداني)
    const signMat =
      this.shopSignMats[Math.abs(signVariant) % this.shopSignMats.length];
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.24, 4.15),
      signMat
    );
    signBoard.position.set(baseX - side * 0.85, 4.22, zPos);
    stall.add(signBoard);

    // Prominent road-facing angled bracket signboard clearly legible straight ahead!
    const frontSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.48, 0.84, 0.14),
      signMat
    );
    frontSign.position.set(baseX - side * 1.12, 3.82, zPos + 3.65);
    stall.add(frontSign);

    // Timber awning support posts
    [-3.4, 3.4].forEach((dz) => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.09, 2.85, 7),
        this.trunkMat
      );
      post.position.set(baseX - side * 1.18, 1.55, zPos + dz);
      stall.add(post);
    });

    // Hanging colorful woven Sudanese geometric rugs/tapestries (سجاد ومفروشات سودانية)
    [-1.8, 1.5].forEach((tz, idx) => {
      const rug = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 2.35),
        this.sudaneseTextileMat
      );
      rug.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      rug.position.set(
        baseX - side * (0.45 - idx * 0.18),
        1.52,
        zPos + tz
      );
      stall.add(rug);
    });

    // Clustered golden braided Sudanese palm-frond baskets (القُفَف السودانية)
    const basketSpecs: Array<[number, number, number, number]> = [
      [-2.7, 0.56, 0.85, -0.82],
      [-1.75, 0.42, 0.62, -1.04],
      [2.65, 0.52, 0.78, -0.86],
    ];
    basketSpecs.forEach(([dz, r, h, xOff]) => {
      const basket = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.92, r * 0.78, h, 12),
        this.wovenBasketMat
      );
      basket.position.set(baseX + side * xOff, 0.22 + h * 0.5, zPos + dz);
      stall.add(basket);
    });

    // Plump upright burlap Sudanese Souq spice/crop sacks right along curb edge (كركديه / فول سوداني / سمسم)!
    const moundMats = [this.hibiscusMat, this.peanutMat, this.sesameMat];
    [
      [-0.65, 0],
      [0.35, 1],
      [1.35, 2],
    ].forEach(([dz, sIdx]) => {
      const sx = baseX - side * 1.25;
      const sz = zPos + dz;
      const sack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.37, 0.74, 12),
        this.spiceSackMats[sIdx]
      );
      sack.position.set(sx, 0.59, sz);
      sack.rotation.y = side < 0 ? Math.PI * 0.25 : -Math.PI * 0.25;
      stall.add(sack);

      const mound = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        moundMats[sIdx]
      );
      mound.position.set(sx, 0.94, sz);
      stall.add(mound);
    });

    // Warm terracotta clay Zeer pot (زير فخاري سوداني)
    const pot = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 10, 8),
      this.terracottaPotMat
    );
    pot.scale.set(1.0, 1.28, 1.0);
    pot.position.set(baseX - side * 0.85, 0.65, zPos + 2.0);
    stall.add(pot);

    return stall;
  }

  /**
   * Builds an unmistakable 3D Sudanese Raksha (الركشة السودانية — Yellow/Black or Emerald/Yellow 3-wheeler!)
   * parked gracefully along Khartoum & Omdurman market sidewalks!
   */
  private createSudaneseRaksha(variant = 0): THREE.Group {
    const raksha = new THREE.Group();
    const bodyMat =
      variant % 2 === 0 ? this.rakshaYellowMat : this.rosaGreenMat;
    const accentMat =
      variant % 2 === 0 ? this.rakshaCanopyMat : this.rakshaYellowMat;

    // Lower curved chassis tub
    const tub = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.62, 2.12),
      bodyMat
    );
    tub.position.set(0, 0.56, 0);
    raksha.add(tub);

    // Front rounded nose apron & black mudguard
    const nose = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.6, 0.78, 12, 1, false, -Math.PI * 0.5, Math.PI),
      bodyMat
    );
    nose.position.set(0, 0.68, 1.0);
    raksha.add(nose);

    // Windshield frame & glass
    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.52, 0.08),
      this.glassMat
    );
    windshield.position.set(0, 1.18, 0.86);
    windshield.rotation.x = -0.18;
    raksha.add(windshield);

    // Twin front & rear roof stanchions
    [
      [-0.54, 0.76],
      [0.54, 0.76],
      [-0.56, -0.92],
      [0.56, -0.92],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.035, 0.82, 6),
        this.darkSteelMat
      );
      post.position.set(px, 1.24, pz);
      raksha.add(post);
    });

    // Iconic arched Sudanese Raksha canvas canopy roof
    const canopy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.66, 2.08, 12, 1, false, -Math.PI * 0.5, Math.PI),
      this.rakshaCanopyMat
    );
    canopy.rotation.x = Math.PI / 2;
    canopy.scale.set(1.0, 1.0, 0.48);
    canopy.position.set(0, 1.58, -0.04);
    raksha.add(canopy);

    // Decorative Sudanese stripe trim along sides
    const sideTrim = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 0.1, 1.75),
      accentMat
    );
    sideTrim.position.set(0, 0.56, -0.12);
    raksha.add(sideTrim);

    // Single bright round headlamp & yellow Sudanese license plate
    const headlamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10),
      this.headlightMat
    );
    headlamp.rotation.x = Math.PI / 2;
    headlamp.position.set(0, 0.72, 1.48);
    raksha.add(headlamp);

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.13, 0.05),
      this.yellowPlateMat
    );
    plate.position.set(0, 0.42, 1.52);
    raksha.add(plate);

    // 3 wheels (1 front steerable wheel + 2 rear wheels)
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    [
      [0, 1.12],
      [-0.58, -0.78],
      [0.58, -0.78],
    ].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, this.tireMat);
      w.position.set(wx, 0.24, wz);
      raksha.add(w);
    });

    return raksha;
  }

  /**
   * Builds an authentic, prominent Sudanese Sidewalk Tea & Jabana Corner (جلسة الشاي والجبنة والعنقريب والزير)
   * positioned clearly right beside the road curb with striped shade umbrella, Jabana pot, tea tray,
   * glowing Kanoon brazier, clay Zeer on tripod, woven Angareeb & colorful Bambar stools!
   */
  private createSudaneseTeaCorner(zPos: number, side: -1 | 1): THREE.Group {
    const corner = new THREE.Group();
    const baseX = side * (ROAD_WIDTH / 2 + 1.92);

    // 0. Festive Sudanese striped shade umbrella canopy above the tea corner (مظلة ست الشاي)
    const umbPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 2.75, 8),
      this.darkSteelMat
    );
    umbPole.position.set(baseX - side * 0.12, 1.55, zPos + 0.15);
    corner.add(umbPole);

    const umbCanopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.72, 0.62, 10),
      this.souqAwningMat
    );
    umbCanopy.position.set(baseX - side * 0.12, 2.92, zPos + 0.15);
    corner.add(umbCanopy);

    // 1. Traditional Wooden Woven Angareeb (عنقريب سوداني واضح)
    const bedFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.11, 2.05),
      this.trunkMat
    );
    bedFrame.position.set(baseX + side * 0.26, 0.64, zPos - 1.05);
    corner.add(bedFrame);

    const bedWeave = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.055, 1.92),
      this.angareebMat
    );
    bedWeave.position.set(baseX + side * 0.26, 0.71, zPos - 1.05);
    corner.add(bedWeave);

    [-0.42, 0.42].forEach((lx) => {
      [-0.9, 0.9].forEach((lz) => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.045, 0.62, 6),
          this.trunkMat
        );
        leg.position.set(baseX + side * 0.26 + lx, 0.35, zPos - 1.05 + lz);
        corner.add(leg);
      });
    });

    // Folded colorful Sudanese woven mat & pillow resting on Angareeb
    const matFold = new THREE.Mesh(
      new THREE.BoxGeometry(0.94, 0.05, 0.64),
      this.sudaneseTextileMat
    );
    matFold.position.set(baseX + side * 0.26, 0.75, zPos - 1.38);
    corner.add(matFold);

    // 2. Prominent Sudanese Clay Zeer Water Jar (زير فخار سوداني كبير) on tripod stand right near curb!
    const zeerX = baseX - side * 0.78;
    const zeerZ = zPos + 1.25;
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const tripodLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.04, 0.88, 6),
        this.darkSteelMat
      );
      tripodLeg.position.set(
        zeerX + Math.cos(ang) * 0.28,
        0.62,
        zeerZ + Math.sin(ang) * 0.28
      );
      corner.add(tripodLeg);
    }
    const zeerPot = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 12, 10),
      this.terracottaPotMat
    );
    zeerPot.scale.set(1.0, 1.35, 1.0);
    zeerPot.position.set(zeerX, 1.08, zeerZ);
    corner.add(zeerPot);

    const zeerLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.07, 10),
      this.chromeMat
    );
    zeerLid.position.set(zeerX, 1.56, zeerZ);
    corner.add(zeerLid);

    // 3. Low Tea Table + Metallic Tray + Black Glossy Sudanese Jabana Pot (جبنة سودانية) + Tea Glasses!
    const tableX = baseX - side * 0.52;
    const tableZ = zPos + 0.12;
    const tableTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.07, 14),
      this.trunkMat
    );
    tableTop.position.set(tableX, 0.72, tableZ);
    corner.add(tableTop);

    const tray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.4, 0.03, 14),
      this.chromeMat
    );
    tray.position.set(tableX, 0.77, tableZ);
    corner.add(tray);

    const tableBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.28, 0.52, 8),
      this.trunkMat
    );
    tableBase.position.set(tableX, 0.46, tableZ);
    corner.add(tableBase);

    // Classic spherical base + slender neck + curved spout Sudanese Jabana coffee pot
    const jabanaBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 10, 8),
      this.jabanaMat
    );
    jabanaBulb.position.set(tableX, 0.94, tableZ);
    corner.add(jabanaBulb);

    const jabanaNeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.068, 0.28, 8),
      this.jabanaMat
    );
    jabanaNeck.position.set(tableX, 1.16, tableZ);
    corner.add(jabanaNeck);

    // Tiny golden-amber Sudanese tea glasses arranged on the tray
    [
      [-0.22, 0.14],
      [0.2, 0.16],
      [-0.18, -0.18],
      [0.2, -0.16],
    ].forEach(([gx, gz]) => {
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.036, 0.11, 8),
        this.amberBeaconMat
      );
      glass.position.set(tableX + gx, 0.84, tableZ + gz);
      corner.add(glass);
    });

    // Glowing charcoal Kanoon brazier (كانون فحم) + 3 colorful plastic stools (بمابر ملونة)
    const brazier = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.16, 0.22, 8),
      this.amberBeaconMat
    );
    brazier.position.set(tableX - side * 0.4, 0.34, tableZ + 0.36);
    corner.add(brazier);

    const stoolMats = [this.rosaGreenMat, this.rakshaYellowMat, this.boksStripeMat];
    [
      [tableX - side * 0.48, tableZ - 0.62],
      [tableX + side * 0.18, tableZ + 0.66],
      [tableX - side * 0.62, tableZ + 0.1],
    ].forEach(([sx, sz], idx) => {
      const stool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.25, 0.42, 10),
        stoolMats[idx % stoolMats.length]
      );
      stool.position.set(sx, 0.42, sz);
      corner.add(stool);
    });

    return corner;
  }

  /**
   * Builds a crisp Sudanese National Flag mounted proudly on a sunlit promenade pole (علم السودان).
   */
  private createSudaneseFlagPole(height = 5.4, dirSign: -1 | 1 = 1): THREE.Group {
    const fg = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.075, height, 8),
      this.chromeMat
    );
    pole.position.y = height * 0.5;
    fg.add(pole);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      this.goldTrimMat
    );
    finial.position.y = height + 0.08;
    fg.add(finial);

    // Flag banner streaming gracefully perpendicular/diagonal to the road so it's clearly legible!
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 0.96),
      this.sudaneseFlagMat
    );
    flag.position.set(dirSign * 0.94, height - 0.56, 0);
    flag.rotation.y = dirSign > 0 ? 0.26 : -0.26;
    fg.add(flag);

    return fg;
  }

  /**
   * High-clearance Khartoum Directional Highway Gantry (لافتات الطرق السودانية العلوية: الخرطوم | أم درمان | بحري)
   * Mounted at y = 10.6m with userData.isOverheadDecor so GameEngine fades it cleanly during Flight!
   */
  private createKhartoumRoadGantry(signVariant = 0): THREE.Group {
    const gantry = new THREE.Group();
    gantry.userData.isOverheadDecor = true;

    const steelMat = this.darkSteelMat.clone();
    const signMat =
      this.highwaySignMats[Math.abs(signVariant) % this.highwaySignMats.length].clone();
    const flagMat = this.sudaneseFlagMat.clone();

    const spanW = ROAD_WIDTH + 5.8;
    const beamY = 10.6;

    // Twin truss horizontal beams
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.24, 0.24), steelMat);
    topBeam.position.set(0, beamY + 0.65, 0);
    gantry.add(topBeam);

    const botBeam = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.24, 0.24), steelMat);
    botBeam.position.set(0, beamY - 0.35, 0);
    gantry.add(botBeam);

    // Side steel support columns cleanly outside the curb
    [-1, 1].forEach((side) => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.25, beamY + 0.8, 8),
        steelMat
      );
      col.position.set(side * (ROAD_WIDTH / 2 + 2.85), (beamY + 0.8) * 0.5, 0);
      gantry.add(col);

      // Small proud Sudanese flags perched atop both gantry corners
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.8), flagMat);
      flag.position.set(side * (ROAD_WIDTH / 2 + 1.9), beamY + 1.32, 0.05);
      gantry.add(flag);
    });

    // Large crisp Arabic Sudanese directional highway board facing the runner (+Z)
    const board = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.05, 0.16), signMat);
    board.position.set(0, beamY + 0.15, 0.16);
    gantry.add(board);

    gantry.userData.fadeMats = [steelMat, signMat, flagMat];
    return gantry;
  }

  /**
   * Festive Omdurman Souq Overhead Bunting Garland (زينة سوق أم درمان بألوان علم السودان)
   * Mounted high above road at y = 9.9–10.5m and tagged isOverheadDecor so it fades smoothly during Flight!
   */
  private createSouqBuntingString(zPos = 0): THREE.Group {
    const garland = new THREE.Group();
    garland.position.z = zPos;
    garland.userData.isOverheadDecor = true;

    const cordMat = this.darkSteelMat.clone();
    const pennantHexes = [0xd21034, 0xffffff, 0x007229, 0x18181b, 0xfacc15];
    const pennantMats = pennantHexes.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.65,
          metalness: 0.04,
          side: THREE.DoubleSide,
        })
    );

    const cord = new THREE.Mesh(
      new THREE.BoxGeometry(ROAD_WIDTH + 5.2, 0.06, 0.06),
      cordMat
    );
    cord.position.set(0, 10.25, 0);
    garland.add(cord);

    const triGeo = new THREE.ConeGeometry(0.32, 0.68, 3);
    triGeo.rotateX(Math.PI);

    const count = 13;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const px = -7.0 + t * 14.0;
      const sag = Math.sin(t * Math.PI) * 0.62;
      const pennant = new THREE.Mesh(triGeo, pennantMats[i % pennantMats.length]);
      pennant.position.set(px, 9.88 - sag, 0);
      garland.add(pennant);
    }

    garland.userData.fadeMats = [cordMat, ...pennantMats];
    return garland;
  }

  /**
   * Persistent Khartoum Iconic Horizon Landmark Diorama (mounted ahead at z = -152 in GameEngine):
   * - Tuti Island Cable-Stayed Suspension Bridge (جسر توتي المعلق) spanning across the Nile
   * - Al-Fateh / Corinthia Egg Tower (برج الفاتح / كورنثيا) rising on the right skyline
   * - Khartoum riverfront skyline & sunlit distant Nile shimmer
   */
  public createKhartoumHorizonDiorama(): THREE.Group {
    const diorama = new THREE.Group();
    diorama.name = 'khartoumHorizonDiorama';

    const bridgeConcreteMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      roughness: 0.72,
      metalness: 0.08,
      fog: false,
    });
    const bridgeDeckMat = new THREE.MeshStandardMaterial({
      color: 0xb8bec7,
      roughness: 0.68,
      metalness: 0.14,
      fog: false,
    });
    const cableMat = new THREE.MeshBasicMaterial({
      color: 0xf4f7fb,
      transparent: true,
      opacity: 0.78,
      fog: false,
    });
    const corinthiaGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b96e0,
      emissive: 0x164e85,
      emissiveIntensity: 0.22,
      roughness: 0.18,
      metalness: 0.55,
      clearcoat: 0.85,
      fog: false,
    });
    const corinthiaRibMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.72,
      fog: false,
    });
    const distantCityMat = new THREE.MeshStandardMaterial({
      color: 0x9bb2c9,
      roughness: 0.88,
      metalness: 0.06,
      fog: false,
    });
    const distantNileMat = new THREE.MeshBasicMaterial({
      color: 0x3ba0e6,
      fog: false,
    });
    const distantGreenMat = new THREE.MeshStandardMaterial({
      color: 0x4ca662,
      roughness: 0.85,
      fog: false,
    });

    // Distant horizon Nile sheen stretching beneath Tuti Bridge
    const horizonNile = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 46),
      distantNileMat
    );
    horizonNile.rotation.x = -Math.PI / 2;
    horizonNile.position.set(36, -0.02, 8);
    diorama.add(horizonNile);

    // Green Tuti Island riverbanks beneath the bridge
    [-42, 48].forEach((gx) => {
      const bank = new THREE.Mesh(
        new THREE.BoxGeometry(52, 2.8, 12),
        distantGreenMat
      );
      bank.position.set(gx, 1.4, -2);
      diorama.add(bank);
    });

    // --- 1. TUTI ISLAND CABLE-STAYED SUSPENSION BRIDGE (جسر توتي المعلق) ---
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(14, 0, 0);

    // Long horizontal bridge span deck across the horizon
    const mainDeck = new THREE.Mesh(
      new THREE.BoxGeometry(150, 2.2, 5.2),
      bridgeDeckMat
    );
    mainDeck.position.set(0, 11.2, 0);
    bridgeGroup.add(mainDeck);

    // Twin iconic concrete A-frame pylons with diagonal steel stay cables
    [-21, 21].forEach((px) => {
      const pylon = new THREE.Group();
      pylon.position.set(px, 0, 0);

      // Left & right slanted A-frame tower legs meeting at apex
      [-1, 1].forEach((ls) => {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 35, 2.6),
          bridgeConcreteMat
        );
        leg.position.set(ls * 2.9, 17.5, 0);
        leg.rotation.z = ls * 0.145;
        pylon.add(leg);
      });

      // Upper & mid concrete cross-beams linking the pylon legs
      const topBeam = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 2.2, 2.8),
        bridgeConcreteMat
      );
      topBeam.position.set(0, 31.8, 0);
      pylon.add(topBeam);

      const midBeam = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 1.8, 2.8),
        bridgeConcreteMat
      );
      midBeam.position.set(0, 12.2, 0);
      pylon.add(midBeam);

      // Fanning steel stay cables stretching from pylon apex down to bridge deck
      const cableOffsets = [-32, -26, -20, -14, -9, 9, 14, 20, 26, 32];
      cableOffsets.forEach((dx, idx) => {
        const startY = 32.5 - Math.abs(idx - 4.5) * 0.9;
        const endY = 11.8;
        const len = Math.hypot(dx, startY - endY);
        const angle = Math.atan2(dx, startY - endY);
        const cable = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, len, 4),
          cableMat
        );
        cable.position.set(dx * 0.5, (startY + endY) * 0.5, 0.4);
        cable.rotation.z = angle;
        pylon.add(cable);
      });

      bridgeGroup.add(pylon);
    });

    // Supporting river piers beneath bridge approach spans + warm deck lamp accents
    [-56, -38, 38, 56].forEach((rx) => {
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 11.2, 3.6),
        bridgeConcreteMat
      );
      pier.position.set(rx, 5.6, 0);
      bridgeGroup.add(pier);
    });
    for (let lx = -58; lx <= 58; lx += 12) {
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 6, 6),
        this.amberBeaconMat
      );
      lamp.position.set(lx, 13.4, 2.3);
      bridgeGroup.add(lamp);
    }
    diorama.add(bridgeGroup);

    // --- 2. ICONIC AL-FATEH / CORINTHIA EGG TOWER (برج الفاتح / كورنثيا) ---
    const corinthia = new THREE.Group();
    corinthia.position.set(52, 0, -4);

    // Sculpted curved ovoid blue-glass tower silhouette (exact silhouette from BOTH reference images!)
    const eggLathePts: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14; // 0 = ground, 1 = apex
      const y = t * 52;
      const r =
        t < 0.08
          ? 7.2 + t * 14
          : Math.max(0.4, Math.sin(Math.pow(t, 0.72) * Math.PI * 0.94) * 8.6);
      eggLathePts.push(new THREE.Vector2(r, y));
    }
    const eggGeo = new THREE.LatheGeometry(eggLathePts, 18);
    const eggBody = new THREE.Mesh(eggGeo, corinthiaGlassMat);
    eggBody.scale.set(1.0, 1.0, 0.76);
    corinthia.add(eggBody);

    // Horizontal brushed-silver architectural floor rings wrapping the ovoid glass shell
    for (let ry = 6; ry <= 46; ry += 4.2) {
      const t = ry / 52;
      const rr = Math.max(1.2, Math.sin(Math.pow(t, 0.72) * Math.PI * 0.94) * 8.72);
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(rr, 0.24, 6, 20),
        corinthiaRibMat
      );
      rib.rotation.x = Math.PI / 2;
      rib.scale.set(1.0, 0.76, 1.0);
      rib.position.y = ry;
      corinthia.add(rib);
    }

    // Twin iconic curved arch spire fins crowning Corinthia Tower
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 7.5, 6),
      corinthiaRibMat
    );
    spire.position.y = 54.5;
    corinthia.add(spire);
    diorama.add(corinthia);

    // --- 3. ICONIC AL-NILIN MOSQUE (مسجد النيلين بالمقرن) — Faceted Pearly Geodesic Clamshell Dome ---
    const nilinGroup = new THREE.Group();
    nilinGroup.position.set(-24, 0, -3);
    const nilinDomeMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7fa,
      roughness: 0.34,
      metalness: 0.28,
      fog: false,
    });
    const nilinDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(9.2, 1),
      nilinDomeMat
    );
    nilinDome.scale.set(1.25, 0.78, 1.0);
    nilinDome.position.y = 4.2;
    nilinGroup.add(nilinDome);

    const nilinBase = new THREE.Mesh(
      new THREE.CylinderGeometry(11.6, 12.2, 3.2, 12),
      bridgeConcreteMat
    );
    nilinBase.position.y = 1.6;
    nilinGroup.add(nilinBase);

    const nilinCrescent = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 3.6, 6),
      this.goldTrimMat
    );
    nilinCrescent.position.y = 13.0;
    nilinGroup.add(nilinCrescent);
    diorama.add(nilinGroup);

    // --- 4. ICONIC AL-MAHDI DOME IN OMDURMAN (قبة الإمام المهدي — أم درمان) ---
    const mahdiGroup = new THREE.Group();
    mahdiGroup.position.set(-54, 0, -6);
    const mahdiSilverMat = new THREE.MeshStandardMaterial({
      color: 0xe8e4da,
      roughness: 0.36,
      metalness: 0.35,
      fog: false,
    });
    const mahdiBase = new THREE.Mesh(
      new THREE.BoxGeometry(14, 13, 12),
      bridgeConcreteMat
    );
    mahdiBase.position.y = 6.5;
    mahdiGroup.add(mahdiBase);

    const mahdiOct = new THREE.Mesh(
      new THREE.CylinderGeometry(6.2, 7.0, 5.5, 8),
      bridgeConcreteMat
    );
    mahdiOct.position.y = 15.6;
    mahdiGroup.add(mahdiOct);

    const mahdiCone = new THREE.Mesh(
      new THREE.ConeGeometry(6.4, 18.5, 14),
      mahdiSilverMat
    );
    mahdiCone.position.y = 27.4;
    mahdiGroup.add(mahdiCone);

    const mahdiSpire = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 4.4, 6),
      this.goldTrimMat
    );
    mahdiSpire.position.y = 38.6;
    mahdiGroup.add(mahdiSpire);
    diorama.add(mahdiGroup);

    // --- 5. DISTANT KHARTOUM SKYLINE SILHOUETTES ---
    const skylineSpecs: Array<[number, number, number, number]> = [
      [35, 20, 8.5, -10],
      [68, 23, 9.5, -12],
      [80, 17, 10, -8],
      [-38, 17, 9, -12],
    ];
    skylineSpecs.forEach(([sx, sh, sw, sz]) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(sw, sh, 8),
        distantCityMat
      );
      b.position.set(sx, sh * 0.5, sz);
      diorama.add(b);
    });

    return diorama;
  }

  private populateModernUrban(group: THREE.Group, segIdx: number): void {
    // -------------------------------------------------------------------------
    // KHARTOUM NILE CORNICHE BOULEVARD (كورنيش النيل - الخرطوم وأم درمان)
    // LEFT (-X): Vibrant Khartoum/Omdurman Souq architecture with Arabic shop signs,
    //            parked Sudanese Rakshas, Tea/Jabana/Angareeb/Zeer corners, red-white-green awnings,
    //            woven palm baskets, hanging Sudanese textiles, Acacia & Date Palm trees!
    // RIGHT (+X): Nile Corniche balustrade & geometric Sudanese riverside walls, Sudanese flags,
    //             Date Palms, shimmering Blue Nile river & white Felucca sailboats!
    // -------------------------------------------------------------------------

    // === LEFT SIDE (-1): KHARTOUM HERITAGE ARCHITECTURE & VIBRANT SOUQ ===
    const leftSide = -1;
    [-10.5, 10.5].forEach((z, bi) => {
      const v = Math.abs(segIdx * 3 + bi);
      const style = v % 2 === 0 ? 'heritage_stone' : 'limestone_modern';
      const h = 7.8 + ((v * 3) % 4) * 2.2;
      const depth = 16.0;
      const b = this.createArchitecturalBuilding(
        style,
        10.2,
        h,
        depth,
        v,
        leftSide
      );
      b.position.set(leftSide * (ROAD_WIDTH / 2 + 9.1), 0, z);
      group.add(b);
    });

    // Vibrant Sudanese Souq market stall with crisp Arabic Sudanese shop sign!
    const stallZ = segIdx % 2 === 0 ? 7.0 : -7.0;
    group.add(this.createSudaneseSouqStall(stallZ, leftSide, segIdx));

    // Prominent Sudanese street-life props along the left sidewalk on EVERY segment:
    // Both Tea/Jabana/Angareeb/Zeer corner AND a bright parked Sudanese Raksha!
    const altZ = segIdx % 2 === 0 ? -9.5 : 9.5;
    if (segIdx % 2 === 0) {
      group.add(this.createSudaneseTeaCorner(altZ, leftSide));
      const parkedRaksha = this.createSudaneseRaksha(segIdx);
      parkedRaksha.position.set(leftSide * (ROAD_WIDTH / 2 + 1.85), 0.2, -16.2);
      parkedRaksha.rotation.y = 0.14;
      group.add(parkedRaksha);
    } else {
      const raksha = this.createSudaneseRaksha(segIdx);
      raksha.position.set(leftSide * (ROAD_WIDTH / 2 + 1.85), 0.2, altZ);
      raksha.rotation.y = 0.16;
      group.add(raksha);
      group.add(this.createSudaneseTeaCorner(-14.5, leftSide));
    }

    // Overhead Khartoum directional highway gantry (الخرطوم ↑ | أم درمان ← | بحري →) or festive bunting!
    if (segIdx % 3 === 1) {
      group.add(this.createKhartoumRoadGantry(segIdx % 2 === 0 ? 0 : 2));
    } else if (segIdx % 3 === 2) {
      group.add(this.createSouqBuntingString(2.5));
    }

    // Painted Sudanese geometric mud-brick courtyard wall behind the sidewalk corner
    const courtyardWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 2.1, 10.5),
      this.sudaneseWallMotifMat
    );
    courtyardWall.position.set(leftSide * (ROAD_WIDTH / 2 + 3.65), 1.22, altZ);
    group.add(courtyardWall);

    // Broad Khartoum Acacia/Neem shade tree + tall Date Palm framing the left souq
    const leftAcacia = this.createRealisticTree('urban', segIdx * 2 + 1);
    leftAcacia.position.set(leftSide * (ROAD_WIDTH / 2 + 3.1), 0.2, -altZ * 0.12);
    group.add(leftAcacia);

    const leftPalm = this.createRealisticTree('palm', segIdx * 3 + 2);
    leftPalm.position.set(leftSide * (ROAD_WIDTH / 2 + 3.0), 0.2, altZ + (segIdx % 2 === 0 ? -4.2 : 4.2));
    group.add(leftPalm);

    // === RIGHT SIDE (+1): BLUE NILE CORNICHE, SUDAN FLAGS, PALMS & FELUCCA SAILBOATS ===
    const rightSide = 1;
    const cornicheEdgeX = ROAD_WIDTH / 2 + 3.5;

    // Expansive shimmering Blue Nile water stretching across the entire right horizon!
    const nileWater = new THREE.Mesh(
      new THREE.PlaneGeometry(115, SEGMENT_LENGTH + 0.2),
      this.nileWaterMat
    );
    nileWater.rotation.x = -Math.PI / 2;
    nileWater.position.set(cornicheEdgeX + 58.2, -0.01, 0);
    group.add(nileWater);

    // Stone river embankment wall dropping cleanly down to the Nile water
    const embankment = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.9, SEGMENT_LENGTH + 0.08),
      this.sudaneseAdobeMat
    );
    embankment.position.set(cornicheEdgeX + 0.35, -0.1, 0);
    group.add(embankment);

    // Alternate between authentic Corniche iron balustrade & painted Sudanese geometric riverside parapet!
    if (segIdx % 3 === 1) {
      const motifWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 1.48, SEGMENT_LENGTH - 2),
        this.sudaneseWallMotifMat
      );
      motifWall.position.set(cornicheEdgeX - 0.05, 0.92, 0);
      group.add(motifWall);
    } else {
      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.1, SEGMENT_LENGTH),
        this.darkSteelMat
      );
      topRail.position.set(cornicheEdgeX, 1.24, 0);
      group.add(topRail);

      const midRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.08, SEGMENT_LENGTH),
        this.darkSteelMat
      );
      midRail.position.set(cornicheEdgeX, 0.78, 0);
      group.add(midRail);

      for (let pz = -18; pz <= 18; pz += 4.5) {
        const pier = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 1.38, 0.32),
          this.sudaneseAdobeMat
        );
        pier.position.set(cornicheEdgeX, 0.8, pz);
        group.add(pier);
      }
    }

    // Proud Sudanese National Flag streaming along the Nile Corniche promenade!
    const cornicheFlag = this.createSudaneseFlagPole(5.2, 1);
    cornicheFlag.position.set(cornicheEdgeX - 0.35, 0.2, segIdx % 2 === 0 ? 1.5 : -1.5);
    group.add(cornicheFlag);

    // Tall sculptural Date Palms along the Nile Corniche promenade
    [-11.5, 11.5].forEach((pz, pi) => {
      const palm = this.createRealisticTree('palm', segIdx * 4 + pi + 5);
      palm.position.set(cornicheEdgeX - 0.75, 0.2, pz);
      group.add(palm);
    });

    // Classic Khartoum riverside streetlamp
    const cornicheLamp = this.createStreetLamp(rightSide, false);
    cornicheLamp.position.set(ROAD_WIDTH / 2 + 0.95, 0.2, segIdx % 2 === 0 ? -6 : 6);
    group.add(cornicheLamp);

    // Graceful white Nile Felucca sailboat gliding close along the Blue Nile on every segment!
    const felucca = this.createNileFelucca(1.22);
    felucca.position.set(cornicheEdgeX + 10.5 + (segIdx % 3) * 5.5, 0.02, segIdx % 2 === 0 ? -5 : 6);
    felucca.rotation.y = -0.32 + (segIdx % 2) * 0.24;
    group.add(felucca);

    // Distant lush far Nile bank (Tuti Island greenery) & Khartoum riverfront skyline
    const farBank = new THREE.Mesh(
      new THREE.BoxGeometry(12, 1.8, SEGMENT_LENGTH + 0.2),
      this.foliageMatA
    );
    farBank.position.set(cornicheEdgeX + 50, 0.8, 0);
    group.add(farBank);

    const skySeed = Math.abs(segIdx * 5 + 7);
    const skyH = 16 + (skySeed % 4) * 5.5;
    const skyTower = new THREE.Mesh(
      new THREE.BoxGeometry(9.5, skyH, 13),
      this.skylineMat
    );
    skyTower.position.set(cornicheEdgeX + 64, skyH * 0.5, -5);
    group.add(skyTower);
  }

  private populateTraditionalSouq(group: THREE.Group, segIdx: number): void {
    // Authentic Omdurman Grand Traditional Souq (سوق أم درمان الكبير)
    [-1, 1].forEach((side) => {
      const s = side as -1 | 1;
      [-10, 10].forEach((z, bi) => {
        const v = Math.abs(segIdx * 3 + bi + (side > 0 ? 2 : 0));
        const h = 7.4 + (v % 3) * 2.5;
        const b = this.createArchitecturalBuilding('heritage_stone', 9.4, h, 17.5, v, s);
        b.position.set(side * (ROAD_WIDTH / 2 + 8.6), 0, z);
        group.add(b);
      });

      // Sudanese market stalls with Arabic shop signs, striped awnings, woven baskets & geometric rugs
      group.add(this.createSudaneseSouqStall(-9.0, s, segIdx * 2 + (side > 0 ? 1 : 0)));
      group.add(this.createSudaneseSouqStall(9.5, s, segIdx * 2 + (side > 0 ? 3 : 2)));

      // Alternate parked Sudanese Raksha & Tea/Jabana corner between stalls
      if ((segIdx + (side > 0 ? 1 : 0)) % 2 === 0) {
        const raksha = this.createSudaneseRaksha(segIdx + (side > 0 ? 1 : 0));
        raksha.position.set(side * (ROAD_WIDTH / 2 + 2.0), 0.2, 0.5);
        raksha.rotation.y = side < 0 ? 0.12 : -0.12;
        group.add(raksha);
      } else {
        group.add(this.createSudaneseTeaCorner(0.5, s));
      }

      // Proud Sudanese Flag flying above the Omdurman Souq entrance
      if (segIdx % 2 === 0) {
        const flag = this.createSudaneseFlagPole(5.6, s);
        flag.position.set(side * (ROAD_WIDTH / 2 + 1.25), 0.2, -16 * side);
        group.add(flag);
      }

      // Warm brass souq lanterns mounted on ochre sandstone pillars
      [-14, 0, 14].forEach((lz) => {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.15, 4.4, 8),
          this.sudaneseAdobeMat
        );
        post.position.set(side * (ROAD_WIDTH / 2 + 1.0), 2.2, lz);
        group.add(post);

        const lantern = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.26, 0),
          this.amberBeaconMat
        );
        lantern.position.set(side * (ROAD_WIDTH / 2 + 0.78), 4.55, lz);
        group.add(lantern);
      });
    });

    // Festive Omdurman Souq Sudanese bunting garland & directional highway gantry (both auto-fade on Flight!)
    group.add(this.createSouqBuntingString(-7.5));
    if (segIdx % 3 === 1) {
      group.add(this.createKhartoumRoadGantry(1));
    } else {
      group.add(this.createSouqBuntingString(8.5));
    }
  }

  private populateSchoolCampus(group: THREE.Group, segIdx: number): void {
    // Historic University of Khartoum Campus (جامعة الخرطوم العريقة — مباني الطوب الأحمر والأقواس السودانية)
    [-1, 1].forEach((side) => {
      const s = side as -1 | 1;
      [-10.5, 10.5].forEach((z, bi) => {
        const v = Math.abs(segIdx * 2 + bi + (side > 0 ? 1 : 0));
        const h = 8.4 + (v % 2) * 2.4;
        const b = this.createArchitecturalBuilding('heritage_stone', 10.2, h, 16.2, v, s);
        b.position.set(side * (ROAD_WIDTH / 2 + 9.4), 0, z);
        group.add(b);

        // Signature University of Khartoum warm red-brick parapet band
        const brickBand = new THREE.Mesh(
          new THREE.BoxGeometry(10.5, 0.85, 16.5),
          this.redBrickMat
        );
        brickBand.position.set(side * (ROAD_WIDTH / 2 + 9.4), h + 2.25, z);
        group.add(brickBand);
      });

      // Shaded Sudanese courtyard Angareeb & Zeer tea spot + Acacia shade tree
      group.add(this.createSudaneseTeaCorner(segIdx % 2 === 0 ? -7 : 7, s));

      const tree = this.createRealisticTree('urban', segIdx + (side > 0 ? 2 : 0));
      tree.position.set(side * (ROAD_WIDTH / 2 + 2.4), 0.2, 0);
      group.add(tree);

      const palm = this.createRealisticTree('palm', segIdx + (side > 0 ? 5 : 1));
      palm.position.set(side * (ROAD_WIDTH / 2 + 2.6), 0.2, segIdx % 2 === 0 ? 11 : -11);
      group.add(palm);

      const flag = this.createSudaneseFlagPole(5.5, s);
      flag.position.set(side * (ROAD_WIDTH / 2 + 1.25), 0.2, -13 * side);
      group.add(flag);
    });

    // High University of Khartoum red-brick & ochre welcome arch (clearance 12.4m + fadeable near camera)
    if (segIdx % 6 === 2) {
      const lintelGroup = new THREE.Group();
      lintelGroup.userData.isOverheadDecor = true;
      const fadeBrick = this.redBrickMat.clone();
      const fadeSand = this.sudaneseAdobeMat.clone();

      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 6.4, 0.85, 1.45),
        fadeBrick
      );
      lintel.position.y = 12.4;
      lintelGroup.add(lintel);

      const accentStrip = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 6.5, 0.22, 1.5),
        fadeSand
      );
      accentStrip.position.y = 11.98;
      lintelGroup.add(accentStrip);

      [-1, 1].forEach((side) => {
        const pier = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 12.4, 1.4),
          fadeSand
        );
        pier.position.set(side * (ROAD_WIDTH / 2 + 2.8), 6.2, 0);
        lintelGroup.add(pier);
      });
      lintelGroup.userData.fadeMats = [fadeBrick, fadeSand];
      group.add(lintelGroup);
    }
  }

  private populateNightCity(group: THREE.Group, segIdx: number): void {
    // Khartoum Nile Night Corniche (ليالي الخرطوم وكورنيش النيل المضيء)
    const leftSide = -1;
    [-10.5, 10.5].forEach((z, bi) => {
      const v = Math.abs(segIdx * 3 + bi);
      const h = 9.5 + (v % 3) * 3.0;
      const b = this.createArchitecturalBuilding('heritage_stone', 10.2, h, 16.2, v, leftSide);
      b.position.set(leftSide * (ROAD_WIDTH / 2 + 9.2), 0, z);
      group.add(b);
    });

    // Glowing Sudanese night souq stall with Arabic signboard + parked Raksha
    group.add(this.createSudaneseSouqStall(segIdx % 2 === 0 ? 6.5 : -6.5, leftSide, segIdx + 1));
    const nightRaksha = this.createSudaneseRaksha(segIdx);
    nightRaksha.position.set(leftSide * (ROAD_WIDTH / 2 + 2.0), 0.2, segIdx % 2 === 0 ? -9.5 : 9.5);
    group.add(nightRaksha);

    const lampL = this.createStreetLamp(-1, true);
    lampL.position.set(-(ROAD_WIDTH / 2 + 0.9), 0.2, 0);
    group.add(lampL);

    // Right side (+1): Moonlit shimmering Blue Nile + illuminated Corniche + Feluccas + Palms + Sudan Flag!
    const cornicheEdgeX = ROAD_WIDTH / 2 + 3.5;
    const nileWater = new THREE.Mesh(
      new THREE.PlaneGeometry(115, SEGMENT_LENGTH + 0.2),
      this.nileWaterMat
    );
    nileWater.rotation.x = -Math.PI / 2;
    nileWater.position.set(cornicheEdgeX + 58.2, -0.01, 0);
    group.add(nileWater);

    const motifWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1.35, SEGMENT_LENGTH - 1.5),
      this.sudaneseWallMotifMat
    );
    motifWall.position.set(cornicheEdgeX - 0.05, 0.85, 0);
    group.add(motifWall);

    const lampR = this.createStreetLamp(1, true);
    lampR.position.set(ROAD_WIDTH / 2 + 0.9, 0.2, -8);
    group.add(lampR);

    const palmR = this.createRealisticTree('palm', segIdx * 3 + 1);
    palmR.position.set(cornicheEdgeX - 0.8, 0.2, 8);
    group.add(palmR);

    const flagR = this.createSudaneseFlagPole(5.2, 1);
    flagR.position.set(cornicheEdgeX - 0.35, 0.2, 0);
    group.add(flagR);

    const felucca = this.createNileFelucca(1.18);
    felucca.position.set(cornicheEdgeX + 12, 0.02, -4);
    group.add(felucca);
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

      // Sculpted sand dunes & authentic Sudanese Nubian / Meroe Pyramids (أهرامات البجراوية - مروي)
      const dune = new THREE.Mesh(
        new THREE.SphereGeometry(16, 14, 10),
        duneMat
      );
      dune.scale.set(1.4, 0.34, 1.6);
      dune.position.set(side * 24, -1.8, (segIdx % 2 === 0 ? -4 : 5));
      group.add(dune);

      // Steep-sloped iconic Meroe Nubian Royal Necropolis cluster (أهرامات البجراوية - مروي)
      const pyrH = 13 + (segIdx % 3) * 3.8;
      const pyramid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, pyrH * 0.45, pyrH, 4),
        sandRockMat
      );
      pyramid.rotation.y = Math.PI / 4;
      pyramid.position.set(side * 27, pyrH * 0.48, side * 5);
      group.add(pyramid);

      // Iconic Nubian offering chapel pylon facing the road
      const chapel = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 3.2, 2.2),
        this.sudaneseAdobeMat
      );
      chapel.position.set(side * (27 - pyrH * 0.36), 1.6, side * 5);
      group.add(chapel);

      // Companion smaller Meroe pyramid behind for majestic horizon silhouette
      const subH = pyrH * 0.68;
      const subPyr = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, subH * 0.44, subH, 4),
        sandRockMat
      );
      subPyr.rotation.y = Math.PI / 4;
      subPyr.position.set(side * 37, subH * 0.48, -side * 8);
      group.add(subPyr);

      if (segIdx % 2 === 0) {
        const palm = this.createRealisticTree('palm', segIdx + (side > 0 ? 2 : 0));
        palm.position.set(side * (ROAD_WIDTH / 2 + 3.2), 0.1, -6 * side);
        group.add(palm);
      }
    });

    if (segIdx % 4 === 1) {
      group.add(this.createKhartoumRoadGantry(3));
    }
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
    // Al-Muqran & Sunut Forest Nile Park in Khartoum (حديقة المقرن وغابة السنط بالخرطوم)
    const leftSide = -1;
    // Left side: Sunut Acacia forest grove, Sudanese Nubian geometric pavilion, Tea/Angareeb corner & Date Palms!
    const leftMotifWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 1.05, SEGMENT_LENGTH),
      this.sudaneseWallMotifMat
    );
    leftMotifWall.position.set(leftSide * (ROAD_WIDTH / 2 + 3.45), 0.56, 0);
    group.add(leftMotifWall);

    for (let z = -14; z <= 14; z += 14) {
      const tree = this.createRealisticTree(
        Math.abs(z) === 0 ? 'palm' : 'urban',
        segIdx * 3 + Math.abs(z)
      );
      tree.position.set(leftSide * (ROAD_WIDTH / 2 + 5.8), 0, z);
      group.add(tree);
    }

    group.add(this.createSudaneseTeaCorner(segIdx % 2 === 0 ? 5.5 : -5.5, leftSide));

    const parkFlag = this.createSudaneseFlagPole(5.2, leftSide);
    parkFlag.position.set(leftSide * (ROAD_WIDTH / 2 + 1.3), 0.2, segIdx % 2 === 0 ? -9 : 9);
    group.add(parkFlag);

    // Right side (+1): Lush Nile Confluence promenade overlooking the shimmering Blue Nile & Feluccas!
    const cornicheEdgeX = ROAD_WIDTH / 2 + 3.5;
    const nileWater = new THREE.Mesh(
      new THREE.PlaneGeometry(115, SEGMENT_LENGTH + 0.2),
      this.nileWaterMat
    );
    nileWater.rotation.x = -Math.PI / 2;
    nileWater.position.set(cornicheEdgeX + 58.2, -0.01, 0);
    group.add(nileWater);

    const lowBankWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.95, SEGMENT_LENGTH),
      this.sudaneseWallMotifMat
    );
    lowBankWall.position.set(cornicheEdgeX, 0.55, 0);
    group.add(lowBankWall);

    [-10, 10].forEach((pz, pi) => {
      const palm = this.createRealisticTree('palm', segIdx * 4 + pi);
      palm.position.set(cornicheEdgeX - 0.8, 0.2, pz);
      group.add(palm);
    });

    const felucca = this.createNileFelucca(1.2);
    felucca.position.set(cornicheEdgeX + 11.5, 0.02, segIdx % 2 === 0 ? -4 : 5);
    group.add(felucca);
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

    // Sleek overhead architectural light rib (high clearance + fadeable near flying camera)
    if (segIdx % 5 === 2) {
      const archMat = this.darkSteelMat.clone();
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(ROAD_WIDTH * 0.92, 0.24, 8, 28, Math.PI),
        archMat
      );
      arch.position.y = 3.2;
      arch.userData.isOverheadDecor = true;
      arch.userData.fadeMats = [archMat];
      group.add(arch);
    }
  }

  public createObstacleMesh(kind: ObstacleKind, variant = 0): THREE.Group {
    const group = new THREE.Group();

    if (kind === 'low_barrier') {
      // Khartoum red-and-white diagonal striped roadblock on weathered timber A-frame legs (jumpable)
      [-0.98, 0.98].forEach((lx) => {
        const legFront = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.94, 0.11),
          this.trunkMat
        );
        legFront.position.set(lx, 0.45, 0.18);
        legFront.rotation.x = -0.24;
        legFront.castShadow = true;
        group.add(legFront);

        const legBack = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.94, 0.11),
          this.trunkMat
        );
        legBack.position.set(lx, 0.45, -0.18);
        legBack.rotation.x = 0.24;
        group.add(legBack);

        // Sandstone anchor foot
        const foot = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.12, 0.56),
          this.sudaneseAdobeMat
        );
        foot.position.set(lx, 0.06, 0);
        group.add(foot);
      });

      // Lower wooden cross-rail
      const crossRail = new THREE.Mesh(
        new THREE.BoxGeometry(2.26, 0.12, 0.09),
        this.trunkMat
      );
      crossRail.position.set(0, 0.28, 0.1);
      group.add(crossRail);

      // Bold red-and-white diagonal striped main barricade plank
      const mainBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.34, 0.46, 0.12),
        this.hazardMat
      );
      mainBoard.position.set(0, 0.72, 0.04);
      mainBoard.castShadow = true;
      group.add(mainBoard);

      // Weathered timber top cap frame
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(2.38, 0.06, 0.14),
        this.trunkMat
      );
      cap.position.set(0, 0.97, 0.04);
      group.add(cap);

      this.addContactShadow(group, 2.75, 1.35);
      return group;
    }

    if (kind === 'construction_barrier') {
      // Double-plank Khartoum street roadwork barricade with red-white hazard stripes & amber beacons
      [-1.05, 1.05].forEach((lx) => {
        const legFront = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 1.06, 0.11),
          this.trunkMat
        );
        legFront.position.set(lx, 0.51, 0.18);
        legFront.rotation.x = -0.22;
        legFront.castShadow = true;
        group.add(legFront);

        const legBack = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 1.06, 0.11),
          this.trunkMat
        );
        legBack.position.set(lx, 0.51, -0.18);
        legBack.rotation.x = 0.22;
        group.add(legBack);

        const foot = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.1, 0.54),
          this.darkSteelMat
        );
        foot.position.set(lx, 0.05, 0);
        group.add(foot);

        const beacon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.09, 0.14, 10),
          this.amberBeaconMat
        );
        beacon.position.set(lx, 1.11, 0);
        group.add(beacon);
      });

      const topBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, 0.3, 0.09),
        this.hazardMat
      );
      topBoard.position.set(0, 0.84, 0.06);
      topBoard.castShadow = true;
      group.add(topBoard);

      const lowBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.22, 0.08),
        this.hazardMat
      );
      lowBoard.position.set(0, 0.45, 0.12);
      group.add(lowBoard);
      this.addContactShadow(group, 2.75, 1.15);
      return group;
    }

    if (kind === 'wooden_crates') {
      // Sudanese geometric painted wooden souq crates on timber pallet (jumpable)
      const c1 = new THREE.Mesh(
        new THREE.BoxGeometry(1.04, 0.98, 1.02),
        this.woodMat
      );
      c1.position.set(-0.46, 0.53, 0.05);
      c1.rotation.y = 0.05;
      c1.castShadow = true;
      group.add(c1);

      const c2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.88, 0.94),
        this.woodMat
      );
      c2.position.set(0.52, 0.48, -0.05);
      c2.rotation.y = -0.08;
      c2.castShadow = true;
      group.add(c2);

      // Wooden pallet base
      const palette = new THREE.Mesh(
        new THREE.BoxGeometry(2.18, 0.1, 1.24),
        this.trunkMat
      );
      palette.position.y = 0.05;
      group.add(palette);
      this.addContactShadow(group, 2.55, 1.65);
      return group;
    }

    if (kind === 'stone_block') {
      // Carved Khartoum ochre-sandstone monument block inlaid with Sudanese geometric motifs
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.22, 1.3),
        this.sudaneseAdobeMat
      );
      plinth.position.y = 0.11;
      group.add(plinth);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.98, 0.72, 1.08),
        this.sudaneseAdobeMat
      );
      body.position.y = 0.58;
      body.castShadow = true;
      group.add(body);

      const motifBand = new THREE.Mesh(
        new THREE.BoxGeometry(2.01, 0.44, 1.11),
        this.sudaneseWallMotifMat
      );
      motifBand.position.y = 0.58;
      group.add(motifBand);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(2.12, 0.12, 1.18),
        this.terracottaPotMat
      );
      cap.position.y = 0.98;
      group.add(cap);
      this.addContactShadow(group, 2.55, 1.65);
      return group;
    }

    if (kind === 'parked_vehicle' || kind === 'moving_vehicle') {
      // Authentic Sudanese Street Transport Trio (Exact 2.04m × 4.35–4.7m × 1.76m Hitbox Parity!):
      // variant % 3 === 0 -> Sudanese Rosa / Hiace Minibus (حافلة المواصلات السودانية)
      // variant % 3 === 1 -> Sudanese "Boks" Toyota Pickup loaded with souq cargo (بوكس تويوتا سوداني)
      // variant % 3 === 2 -> Sudanese Twin-Raksha Convoy (ركشات سودانية على الشارع)
      const isMoving = kind === 'moving_vehicle';
      const bodyLen = isMoving ? 4.7 : 4.35;
      const transportType = Math.abs(variant) % 3;

      if (transportType === 1) {
        // --- SUDANESE "BOKS" TOYOTA PICKUP TRUCK (بوكس تويوتا سوداني محمّل بالبضائع) ---
        const frontSign = isMoving ? 1 : -1;

        // Lower glossy white pickup body
        const chassis = new THREE.Mesh(
          new THREE.BoxGeometry(2.02, 0.72, bodyLen),
          this.boksWhiteMat
        );
        chassis.position.set(0, 0.66, 0);
        chassis.castShadow = true;
        group.add(chassis);

        // Iconic Sudanese crimson & gold Boks side heritage stripes
        const stripeMain = new THREE.Mesh(
          new THREE.BoxGeometry(2.06, 0.14, bodyLen - 0.18),
          this.boksStripeMat
        );
        stripeMain.position.set(0, 0.66, 0);
        group.add(stripeMain);

        const stripeGold = new THREE.Mesh(
          new THREE.BoxGeometry(2.07, 0.05, bodyLen - 0.24),
          this.goldTrimMat
        );
        stripeGold.position.set(0, 0.76, 0);
        group.add(stripeGold);

        // Double-cab passenger greenhouse positioned forward
        const cabZ = frontSign * 0.52;
        const cab = new THREE.Mesh(
          new THREE.BoxGeometry(1.94, 0.74, 1.92),
          this.boksWhiteMat
        );
        cab.position.set(0, 1.38, cabZ);
        cab.castShadow = true;
        group.add(cab);

        const cabGlass = new THREE.Mesh(
          new THREE.BoxGeometry(1.98, 0.5, 1.62),
          this.glassMat
        );
        cabGlass.position.set(0, 1.4, cabZ);
        group.add(cabGlass);

        // Rear pickup bed tubular steel cargo rack & authentic Omdurman market cargo (sacks, baskets, rolled carpets!)
        const bedZ = -frontSign * 1.18;
        [-0.92, 0.92].forEach((rx) => {
          const bedRail = new THREE.Mesh(
            new THREE.BoxGeometry(0.07, 0.07, 1.82),
            this.chromeMat
          );
          bedRail.position.set(rx, 1.66, bedZ);
          group.add(bedRail);

          [-0.75, 0.75].forEach((rz) => {
            const post = new THREE.Mesh(
              new THREE.CylinderGeometry(0.035, 0.035, 0.68, 6),
              this.chromeMat
            );
            post.position.set(rx, 1.34, bedZ + rz);
            group.add(post);
          });
        });

        // Stacked cargo inside the Boks bed: burlap hibiscus/peanut sacks + woven baskets + rolled Sudanese carpet
        const cargoSackA = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.4, 0.68, 10),
          this.spiceSackMats[0]
        );
        cargoSackA.position.set(-0.42, 1.34, bedZ + 0.34);
        group.add(cargoSackA);

        const cargoSackB = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.39, 0.66, 10),
          this.spiceSackMats[1]
        );
        cargoSackB.position.set(0.42, 1.33, bedZ + 0.3);
        group.add(cargoSackB);

        const cargoBasket = new THREE.Mesh(
          new THREE.BoxGeometry(1.52, 0.52, 0.82),
          this.wovenBasketMat
        );
        cargoBasket.position.set(0, 1.28, bedZ - 0.44);
        group.add(cargoBasket);

        const rolledCarpet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 1.65, 10),
          this.sudaneseTextileMat
        );
        rolledCarpet.rotation.z = Math.PI / 2;
        rolledCarpet.position.set(0, 1.66, bedZ - 0.12);
        group.add(rolledCarpet);

        // Chrome front grille bullbar, bumpers & yellow Sudanese license plates
        [-bodyLen / 2, bodyLen / 2].forEach((bz) => {
          const bumper = new THREE.Mesh(
            new THREE.BoxGeometry(2.06, 0.2, 0.18),
            this.darkSteelMat
          );
          bumper.position.set(0, 0.36, bz);
          group.add(bumper);

          const plate = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.15, 0.05),
            this.yellowPlateMat
          );
          plate.position.set(0, 0.52, bz + (bz > 0 ? 0.09 : -0.09));
          group.add(plate);
        });

        const bullbar = new THREE.Mesh(
          new THREE.BoxGeometry(1.36, 0.38, 0.1),
          this.chromeMat
        );
        bullbar.position.set(0, 0.62, frontSign * (bodyLen / 2 + 0.06));
        group.add(bullbar);

        const frontFacingMat = isMoving
          ? this.headlightMat.clone()
          : this.taillightMat;
        const rearFacingMat = isMoving ? this.taillightMat : this.headlightMat;
        [-0.72, 0.72].forEach((lx) => {
          const lightNear = new THREE.Mesh(
            new THREE.BoxGeometry(0.34, 0.18, 0.08),
            frontFacingMat
          );
          lightNear.position.set(lx, 0.76, bodyLen / 2 + 0.02);
          if (isMoving) lightNear.name = 'warningHeadlight';
          group.add(lightNear);

          const lightFar = new THREE.Mesh(
            new THREE.BoxGeometry(0.34, 0.18, 0.08),
            rearFacingMat
          );
          lightFar.position.set(lx, 0.76, -bodyLen / 2 - 0.02);
          group.add(lightFar);
        });

        const wheelGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.26, 14);
        wheelGeo.rotateZ(Math.PI / 2);
        const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10);
        hubGeo.rotateZ(Math.PI / 2);
        [
          [-0.98, 1.38],
          [0.98, 1.38],
          [-0.98, -1.38],
          [0.98, -1.38],
        ].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(wheelGeo, this.tireMat);
          w.position.set(wx, 0.37, wz);
          group.add(w);
          const hub = new THREE.Mesh(hubGeo, this.chromeMat);
          hub.position.set(wx, 0.37, wz);
          group.add(hub);
        });

        this.addContactShadow(group, 2.65, bodyLen + 0.8);
        this.attachInstanceFadeMaterials(group);
        return group;
      }

      if (transportType === 2) {
        // --- SUDANESE TWIN-RAKSHA STREET CONVOY (ركشات سودانية داخل الشارع بنفس أبعاد التصادم!) ---
        const rotY = isMoving ? 0 : Math.PI;
        [
          [1.08, variant],
          [-1.08, variant + 1],
        ].forEach(([rz, rv], idx) => {
          const rk = this.createSudaneseRaksha(rv);
          rk.scale.set(1.24, 1.04, 1.02);
          rk.position.set(0, 0, rz);
          rk.rotation.y = rotY;
          if (isMoving && idx === 0) {
            const beacon = new THREE.Mesh(
              new THREE.SphereGeometry(0.14, 8, 8),
              this.headlightMat.clone()
            );
            beacon.position.set(0, 0.78, 1.56);
            beacon.name = 'warningHeadlight';
            rk.add(beacon);
          }
          group.add(rk);
        });

        this.addContactShadow(group, 2.45, bodyLen + 0.6);
        this.attachInstanceFadeMaterials(group);
        return group;
      }

      // --- SUDANESE ROSA / HIACE MINIBUS (حافلة المواصلات السودانية) ---
      const accentHex = CAR_COLORS[variant % CAR_COLORS.length];
      const rackAccentMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.42,
        metalness: 0.32,
      });

      // Lower emerald-green chassis skirt
      const lowerBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.04, 0.62, bodyLen),
        this.rosaGreenMat
      );
      lowerBody.position.y = 0.61;
      lowerBody.castShadow = true;
      lowerBody.receiveShadow = true;
      group.add(lowerBody);

      // Warm cream-white upper minibus cabin
      const upperCabin = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.84, bodyLen - 0.12),
        this.rosaCreamMat
      );
      upperCabin.position.set(0, 1.32, 0);
      upperCabin.castShadow = true;
      upperCabin.receiveShadow = true;
      group.add(upperCabin);

      // Rounded-edge roof cap cleanly at y ~ 1.76m
      const roofCap = new THREE.Mesh(
        new THREE.BoxGeometry(1.88, 0.1, bodyLen - 0.3),
        this.rosaCreamMat
      );
      roofCap.position.set(0, 1.77, 0);
      group.add(roofCap);

      // Gold/ochre Sudanese transit waist beltline
      const beltStripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.07, 0.08, bodyLen - 0.06),
        this.goldTrimMat
      );
      beltStripe.position.set(0, 0.92, 0);
      group.add(beltStripe);

      // Panoramic tinted minibus windows (side + front + rear)
      const sideWindows = new THREE.Mesh(
        new THREE.BoxGeometry(2.03, 0.52, bodyLen - 0.55),
        this.glassMat
      );
      sideWindows.position.set(0, 1.36, 0);
      group.add(sideWindows);

      const frontRearGlass = new THREE.Mesh(
        new THREE.BoxGeometry(1.76, 0.56, bodyLen - 0.08),
        this.glassMat
      );
      frontRearGlass.position.set(0, 1.36, 0);
      group.add(frontRearGlass);

      // Cream window pillars for authentic minibus bay rhythm
      for (let pz = -bodyLen * 0.34; pz <= bodyLen * 0.34; pz += bodyLen * 0.22) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(2.05, 0.54, 0.09),
          this.rosaCreamMat
        );
        pillar.position.set(0, 1.36, pz);
        group.add(pillar);
      }

      // Iconic rooftop tubular luggage rack
      [-0.78, 0.78].forEach((rx) => {
        const sideRail = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.08, bodyLen * 0.72),
          this.chromeMat
        );
        sideRail.position.set(rx, 1.88, -0.08);
        group.add(sideRail);
      });
      [-bodyLen * 0.32, 0, bodyLen * 0.28].forEach((rz) => {
        const crossBar = new THREE.Mesh(
          new THREE.BoxGeometry(1.62, 0.06, 0.06),
          rackAccentMat
        );
        crossBar.position.set(0, 1.88, rz);
        group.add(crossBar);
      });

      // Authentic Arabic Khartoum Route Board (السوق العربي • الخرطوم / أم درمان • الشهداء) on front & rear roof brow!
      const routeMat =
        this.routeBoardMats[Math.abs(variant) % this.routeBoardMats.length];
      [-bodyLen / 2 + 0.05, bodyLen / 2 - 0.05].forEach((rz) => {
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(1.42, 0.26, 0.07),
          routeMat
        );
        board.position.set(0, 1.66, rz + (rz > 0 ? 0.03 : -0.03));
        group.add(board);
      });

      // Woven Sudanese market basket cargo bundle tied onto the minibus rooftop rack!
      if (variant % 2 === 1) {
        const roofCargo = new THREE.Mesh(
          new THREE.BoxGeometry(1.12, 0.28, 0.95),
          this.wovenBasketMat
        );
        roofCargo.position.set(0, 1.98, -0.25);
        group.add(roofCargo);
      }

      // Front chrome grille & sturdy bumpers + yellow Sudanese license plates
      [-bodyLen / 2, bodyLen / 2].forEach((bz) => {
        const bumper = new THREE.Mesh(
          new THREE.BoxGeometry(2.08, 0.2, 0.18),
          this.darkSteelMat
        );
        bumper.position.set(0, 0.34, bz);
        group.add(bumper);

        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.15, 0.05),
          this.yellowPlateMat
        );
        plate.position.set(0, 0.48, bz + (bz > 0 ? 0.08 : -0.08));
        group.add(plate);
      });

      const grille = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.22, 0.06),
        this.darkSteelMat
      );
      grille.position.set(0, 0.72, isMoving ? bodyLen / 2 + 0.02 : -bodyLen / 2 - 0.02);
      group.add(grille);

      // Headlights & taillights (+Z faces player)
      const frontFacingMat = isMoving
        ? this.headlightMat.clone()
        : this.taillightMat;
      const rearFacingMat = isMoving ? this.taillightMat : this.headlightMat;
      [-0.72, 0.72].forEach((lx) => {
        const lightNear = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.18, 0.08),
          frontFacingMat
        );
        lightNear.position.set(lx, 0.68, bodyLen / 2 + 0.02);
        if (isMoving) lightNear.name = 'warningHeadlight';
        group.add(lightNear);

        const lightFar = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.18, 0.08),
          rearFacingMat
        );
        lightFar.position.set(lx, 0.68, -bodyLen / 2 - 0.02);
        group.add(lightFar);
      });

      // 4 wheels with black tires & alloy hubs
      const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      const hubGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.26, 10);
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
      // Khartoum Nile Transit Bus — Authentic Sudanese Cream-White & Emerald-Green livery (walkable roof at y = 2.68m)
      const isMoving = kind === 'moving_bus';
      const hasRamp = kind === 'bus_with_ramp';
      const busLen = hasRamp ? 10.0 : 10.6;
      const busCenterZ = hasRamp ? -2.6 : 0; // Matches OBSTACLE_SPECS.bus_with_ramp (total 15.2m: ramp +7.6..+2.4, bus +2.4..-7.6)

      const lowerBusMat =
        variant % 3 === 2 ? this.terracottaPotMat : this.rosaGreenMat;
      const roofDeckMat = new THREE.MeshStandardMaterial({
        color: 0xe6decb,
        roughness: 0.7,
        metalness: 0.12,
      });

      // Lower emerald-green / terracotta transit skirt
      const lowerHull = new THREE.Mesh(
        new THREE.BoxGeometry(2.44, 0.96, busLen),
        lowerBusMat
      );
      lowerHull.position.set(0, 0.84, busCenterZ);
      lowerHull.castShadow = true;
      lowerHull.receiveShadow = true;
      group.add(lowerHull);

      // Upper warm cream-white passenger body
      const upperHull = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, 1.3, busLen - 0.04),
        this.rosaCreamMat
      );
      upperHull.position.set(0, 1.96, busCenterZ);
      upperHull.castShadow = true;
      upperHull.receiveShadow = true;
      group.add(upperHull);

      // Walkable flat rooftop deck with non-slip center runner strip (exact y = 2.68m)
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
        new THREE.BoxGeometry(2.47, 0.86, busLen * 0.84),
        this.glassMat
      );
      sideGlass.position.set(0, 1.9, busCenterZ);
      group.add(sideGlass);

      const windshield = new THREE.Mesh(
        new THREE.BoxGeometry(2.18, 0.98, 0.08),
        this.glassMat
      );
      windshield.position.set(0, 1.9, busCenterZ + busLen / 2 + 0.01);
      group.add(windshield);

      // Golden Sudanese transit waist stripe + yellow Sudanese license plate
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.48, 0.14, busLen - 0.1),
        this.goldTrimMat
      );
      stripe.position.set(0, 1.32, busCenterZ);
      group.add(stripe);

      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.18, 0.06),
        this.yellowPlateMat
      );
      plate.position.set(0, 0.56, busCenterZ + busLen / 2 + 0.04);
      group.add(plate);

      // Authentic Arabic Khartoum Destination Board above transit bus windshield!
      const busRouteMat =
        this.routeBoardMats[Math.abs(variant) % this.routeBoardMats.length];
      const busRouteBoard = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.32, 0.08),
        busRouteMat
      );
      busRouteBoard.position.set(0, 2.48, busCenterZ + busLen / 2 + 0.04);
      group.add(busRouteBoard);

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

      // Inclined red-white hazard access ramp for bus_with_ramp (+7.6m -> +2.4m, height 0 -> 2.68m)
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
      // Sudanese Nile Freight Truck (لوري سوداني) with painted cab & geometric decorated cargo box
      const isMoving = kind === 'moving_truck';
      const cabColors = [0x148244, 0xb91c1c, 0xc2410c, 0x1d4ed8];
      const cabMat = new THREE.MeshPhysicalMaterial({
        color: cabColors[variant % cabColors.length],
        roughness: 0.3,
        metalness: 0.35,
        clearcoat: 0.65,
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

      // Long Sudanese decorated cargo box (walkable rooftop at y = 2.62m)
      const cargo = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, 2.15, 6.7),
        this.rosaCreamMat
      );
      cargo.position.set(0, 1.54, boxZ);
      cargo.castShadow = true;
      cargo.receiveShadow = true;
      group.add(cargo);

      // Painted Sudanese geometric side frieze along cargo box
      const cargoFrieze = new THREE.Mesh(
        new THREE.BoxGeometry(2.46, 0.88, 6.42),
        this.sudaneseWallMotifMat
      );
      cargoFrieze.position.set(0, 1.54, boxZ);
      group.add(cargoFrieze);

      // Yellow Sudanese license plate
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.16, 0.06),
        this.yellowPlateMat
      );
      plate.position.set(0, 0.56, 4.6);
      group.add(plate);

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
      // Warm Sudanese sandstone & timber souq overhead gantry with clear slide opening beneath y = 1.25m
      [-1.26, 1.26].forEach((px) => {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 2.85, 0.24),
          this.trunkMat
        );
        post.position.set(px, 1.425, 0);
        post.castShadow = true;
        group.add(post);

        const foot = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.18, 0.55),
          this.sudaneseAdobeMat
        );
        foot.position.set(px, 0.09, 0);
        group.add(foot);
      });

      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(2.68, 0.92, 0.42),
        this.sudaneseAdobeMat
      );
      beam.position.y = 2.08;
      beam.castShadow = true;
      group.add(beam);

      // Decorative red-white-green Sudanese souq awning valance above warning board
      const valance = new THREE.Mesh(
        new THREE.BoxGeometry(2.74, 0.3, 0.48),
        this.souqAwningMat
      );
      valance.position.y = 2.44;
      group.add(valance);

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
        beacon.position.set(bx, 2.66, 0);
        group.add(beacon);
      });
      this.addContactShadow(group, 2.95, 1.1);
      return group;
    }

    if (kind === 'low_tunnel') {
      // Warm Sudanese sandstone souq arcade tunnel with geometric frieze (slide underneath)
      [-1.28, 1.28].forEach((px) => {
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 2.8, 3.8),
          this.sudaneseAdobeMat
        );
        wall.position.set(px, 1.4, 0);
        wall.castShadow = true;
        group.add(wall);
      });
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(2.78, 1.38, 3.86),
        this.sudaneseAdobeMat
      );
      roof.position.y = 2.1;
      roof.castShadow = true;
      group.add(roof);

      const frontMotif = new THREE.Mesh(
        new THREE.BoxGeometry(2.72, 0.72, 0.12),
        this.sudaneseWallMotifMat
      );
      frontMotif.position.set(0, 2.2, 1.94);
      group.add(frontMotif);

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

    // Sleek orbiting energy ring + subtle golden Nubian octagonal heritage frame around power-up icon
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(val.powerUp ? 0.84 : 0.68, 0.04, 8, 28),
      val.powerUp ? accentMat : this.goldTrimMat
    );
    halo.position.y = 1.32;
    halo.rotation.x = Math.PI * 0.36;
    halo.name = 'spinHalo';
    group.add(halo);

    if (val.powerUp) {
      const nubianFrame = new THREE.Mesh(
        new THREE.TorusGeometry(0.94, 0.026, 6, 8),
        this.goldTrimMat
      );
      nubianFrame.position.y = 1.32;
      nubianFrame.rotation.z = Math.PI / 8;
      group.add(nubianFrame);
    }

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

  constructor(builder: WorldBuilder, capacity = 320) {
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
