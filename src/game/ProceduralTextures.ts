import * as THREE from 'three';
import { POWERUP_DEFS } from './config';
import type { EnvironmentId, MoralValueDef } from './types';

export interface RoadTextureBundle {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export class ProceduralTextures {
  private maxAnisotropy: number;
  private roadCache = new Map<EnvironmentId, RoadTextureBundle>();
  private facadeCache = new Map<string, THREE.CanvasTexture>();
  private moralSignCache = new Map<string, THREE.CanvasTexture>();
  private contactShadowTex: THREE.CanvasTexture | null = null;
  private hazardStripeTex: THREE.CanvasTexture | null = null;
  private woodCrateTex: THREE.CanvasTexture | null = null;
  private stoneBumpTex: THREE.CanvasTexture | null = null;
  private fabricBumpTex: THREE.CanvasTexture | null = null;
  private denimBumpTex: THREE.CanvasTexture | null = null;
  private hairStrandBumpTex: THREE.CanvasTexture | null = null;
  private softGlowStreakTex: THREE.CanvasTexture | null = null;
  private blackYellowCurbTex: THREE.CanvasTexture | null = null;
  private sudaneseTextileTex: THREE.CanvasTexture | null = null;
  private sudaneseShirtTex: THREE.CanvasTexture | null = null;
  private stripedImmaTex: THREE.CanvasTexture | null = null;
  private jalabiyaLinenBumpTex: THREE.CanvasTexture | null = null;
  private souqAwningTex: THREE.CanvasTexture | null = null;
  private wovenBasketTex: THREE.CanvasTexture | null = null;
  private nileWaterTex: THREE.CanvasTexture | null = null;
  private sudaneseWallMotifTex: THREE.CanvasTexture | null = null;
  private sudaneseFlagTex: THREE.CanvasTexture | null = null;
  private sudaneseShalTex: THREE.CanvasTexture | null = null;
  private angareebWeaveTex: THREE.CanvasTexture | null = null;
  private sudaneseTagiaTex: THREE.CanvasTexture | null = null;
  private sudaneseModernStripeTex: THREE.CanvasTexture | null = null;
  private shopSignCache = new Map<number, THREE.CanvasTexture>();
  private routeBoardCache = new Map<number, THREE.CanvasTexture>();
  private highwaySignCache = new Map<number, THREE.CanvasTexture>();
  private spiceSackCache = new Map<number, THREE.CanvasTexture>();

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  }

  private configureColorTex(tex: THREE.CanvasTexture, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  private configureDataTex(tex: THREE.CanvasTexture, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  public getRoadTextures(env: EnvironmentId): RoadTextureBundle {
    const cached = this.roadCache.get(env);
    if (cached) return cached;

    const w = 512;
    const h = 512;
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = w;
    albedoCanvas.height = h;
    const ctx = albedoCanvas.getContext('2d')!;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const bctx = bumpCanvas.getContext('2d')!;

    // Base road tone per environment
    const palettes: Record<
      EnvironmentId,
      { base: string; grain1: string; grain2: string; lane: string; edge: string; wear: string }
    > = {
      modern_urban: {
        base: '#4a413a',
        grain1: 'rgba(255,236,210,0.065)',
        grain2: 'rgba(18,12,8,0.14)',
        lane: '#f7f4ec',
        edge: '#f4bd22',
        wear: 'rgba(22,16,12,0.18)',
      },
      traditional_souq: {
        base: '#7a5f46',
        grain1: 'rgba(255,232,195,0.11)',
        grain2: 'rgba(48,30,16,0.17)',
        lane: '#fbf0d9',
        edge: '#e08b1b',
        wear: 'rgba(54,34,18,0.16)',
      },
      green_park: {
        base: '#59635a',
        grain1: 'rgba(225,245,220,0.08)',
        grain2: 'rgba(24,42,28,0.13)',
        lane: '#e8f5e6',
        edge: '#16a34a',
        wear: 'rgba(30,48,32,0.12)',
      },
      school_campus: {
        base: '#7a838e',
        grain1: 'rgba(255,250,240,0.09)',
        grain2: 'rgba(32,42,54,0.12)',
        lane: '#f8fafc',
        edge: '#0ea5e9',
        wear: 'rgba(28,36,46,0.11)',
      },
      night_city: {
        base: '#18212f',
        grain1: 'rgba(140,190,245,0.05)',
        grain2: 'rgba(4,8,16,0.22)',
        lane: '#38bdf8',
        edge: '#f59e0b',
        wear: 'rgba(8,14,24,0.24)',
      },
      desert_road: {
        base: '#3d3731',
        grain1: 'rgba(235,195,145,0.1)',
        grain2: 'rgba(30,22,16,0.12)',
        lane: '#f7dfae',
        edge: '#e59a32',
        wear: 'rgba(215,175,130,0.15)',
      },
      old_city: {
        base: '#7d6b59',
        grain1: 'rgba(245,235,215,0.08)',
        grain2: 'rgba(48,38,28,0.15)',
        lane: '#e3d5be',
        edge: '#c2985d',
        wear: 'rgba(55,44,32,0.14)',
      },
      future_city: {
        base: '#1b2430',
        grain1: 'rgba(140,190,230,0.045)',
        grain2: 'rgba(5,10,18,0.16)',
        lane: '#38bdf8',
        edge: '#e6b85c',
        wear: 'rgba(12,18,26,0.22)',
      },
    };

    const pal = palettes[env];
    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, w, h);

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, w, h);

    // Subtle procedural asphalt / stone micro-aggregate
    let seed = env.length * 997;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    if (env === 'old_city' || env === 'green_park' || env === 'traditional_souq' || env === 'school_campus') {
      // Dressed stone paver grid
      const cols = env === 'old_city' ? 8 : 6;
      const rows = env === 'old_city' ? 16 : 12;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + offset;
          const y = r * ch;
          const shade = Math.floor((rand() - 0.5) * 18);
          ctx.fillStyle = shade > 0 ? `rgba(255,248,235,${shade / 255})` : `rgba(25,20,15,${-shade / 255})`;
          ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
          ctx.strokeStyle = 'rgba(28,24,20,0.34)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);

          bctx.fillStyle = '#929292';
          bctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
          bctx.strokeStyle = '#383838';
          bctx.lineWidth = 3;
          bctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
        }
      }
    }

    // Clean stylized mineral grain (balanced contrast, zero harsh visual noise)
    for (let i = 0; i < 3200; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const sz = 1 + rand() * 1.8;
      ctx.fillStyle = rand() > 0.5 ? pal.grain1 : pal.grain2;
      ctx.fillRect(px, py, sz, sz);
      bctx.fillStyle = rand() > 0.5 ? '#969696' : '#6b6b6b';
      bctx.fillRect(px, py, sz, sz);
    }

    // Subtle longitudinal runner-track depth shading down each lane center (1/6, 3/6, 5/6)
    [w * (1 / 6), w * 0.5, w * (5 / 6)].forEach((cx) => {
      const wearGrad = ctx.createLinearGradient(cx - 38, 0, cx + 38, 0);
      wearGrad.addColorStop(0, 'rgba(0,0,0,0)');
      wearGrad.addColorStop(0.5, pal.wear);
      wearGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wearGrad;
      ctx.fillRect(cx - 38, 0, 76, h);
    });

    // Soft grounded ambient-occlusion curb shadow gradients along left & right edges
    const curbAoL = ctx.createLinearGradient(0, 0, 34, 0);
    curbAoL.addColorStop(0, 'rgba(6, 12, 20, 0.42)');
    curbAoL.addColorStop(1, 'rgba(6, 12, 20, 0)');
    ctx.fillStyle = curbAoL;
    ctx.fillRect(0, 0, 34, h);

    const curbAoR = ctx.createLinearGradient(w, 0, w - 34, 0);
    curbAoR.addColorStop(0, 'rgba(6, 12, 20, 0.42)');
    curbAoR.addColorStop(1, 'rgba(6, 12, 20, 0)');
    ctx.fillStyle = curbAoR;
    ctx.fillRect(w - 34, 0, 34, h);

    // Crisp uniform shoulder stripes with subtle inner hairline accent
    ctx.fillStyle = pal.edge;
    ctx.fillRect(14, 0, 9, h);
    ctx.fillRect(w - 23, 0, 9, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(25, 0, 2, h);
    ctx.fillRect(w - 27, 0, 2, h);

    // Uniform rounded-cap dashed lane dividers at exact 1/3 and 2/3 road width
    ctx.fillStyle = pal.lane;
    const laneXs = [Math.round(w / 3) - 4, Math.round((w * 2) / 3) - 4];
    for (const lx of laneXs) {
      for (let y = 26; y < h; y += 128) {
        // Subtle shadow backing for road contrast
        ctx.fillStyle = 'rgba(6, 12, 20, 0.28)';
        ctx.fillRect(lx - 1, y + 2, 10, 68);
        ctx.fillStyle = pal.lane;
        ctx.fillRect(lx, y, 8, 68);
      }
    }

    // Subtle sand drift along desert road margins
    if (env === 'desert_road') {
      const gradL = ctx.createLinearGradient(0, 0, 70, 0);
      gradL.addColorStop(0, 'rgba(216, 178, 128, 0.55)');
      gradL.addColorStop(1, 'rgba(216, 178, 128, 0)');
      ctx.fillStyle = gradL;
      ctx.fillRect(0, 0, 70, h);

      const gradR = ctx.createLinearGradient(w, 0, w - 70, 0);
      gradR.addColorStop(0, 'rgba(216, 178, 128, 0.55)');
      gradR.addColorStop(1, 'rgba(216, 178, 128, 0)');
      ctx.fillStyle = gradR;
      ctx.fillRect(w - 70, 0, 70, h);
    }

    const bundle: RoadTextureBundle = {
      map: this.configureColorTex(new THREE.CanvasTexture(albedoCanvas), 1, 4),
      bumpMap: this.configureDataTex(new THREE.CanvasTexture(bumpCanvas), 1, 4),
    };
    this.roadCache.set(env, bundle);
    return bundle;
  }

  public getBuildingFacade(style: 'glass_modern' | 'limestone_modern' | 'heritage_stone' | 'future_tower', variant: number): THREE.CanvasTexture {
    const key = `${style}_${variant}`;
    const cached = this.facadeCache.get(key);
    if (cached) return cached;

    const w = 256;
    const h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    if (style === 'glass_modern') {
      ctx.fillStyle = variant % 2 === 0 ? '#2b4257' : '#21364a';
      ctx.fillRect(0, 0, w, h);
      // Clean stylized curtain-wall slabs with turquoise-sky window reflections
      const floors = 10;
      const cols = 6;
      const fh = h / floors;
      const cw = w / cols;
      for (let f = 0; f < floors; f++) {
        // Horizontal architectural concrete spandrel + warm accent trim
        ctx.fillStyle = '#ddd6c7';
        ctx.fillRect(0, f * fh, w, 9);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.fillRect(0, f * fh + 9, w, 2);
        for (let c = 0; c < cols; c++) {
          const lit = ((f * 7 + c * 13 + variant * 5) % 11) > 7;
          const wx = c * cw + 4;
          const wy = f * fh + 12;
          const ww = cw - 8;
          const wh = fh - 15;
          ctx.fillStyle = lit ? '#7dd3fc' : '#3d637d';
          ctx.fillRect(wx, wy, ww, wh);
          // Stylized diagonal sky reflection sheen
          ctx.fillStyle = 'rgba(240, 249, 255, 0.24)';
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + ww * 0.72, wy);
          ctx.lineTo(wx, wy + wh * 0.65);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (style === 'limestone_modern') {
      // Warm Khartoum ochre-sandstone plaster with carved dark-wood shuttered windows
      ctx.fillStyle = variant % 2 === 0 ? '#e6bc89' : '#daa671';
      ctx.fillRect(0, 0, w, h);
      // Subtle sun-baked stucco variation & plaster bands
      for (let y = 0; y < h; y += 64) {
        ctx.fillStyle = y % 128 === 0 ? 'rgba(255,245,225,0.12)' : 'rgba(120,68,28,0.09)';
        ctx.fillRect(0, y, w, 64);
      }
      // Decorative Sudanese geometric cornice trim along top
      ctx.fillStyle = '#9f3021';
      ctx.fillRect(0, 8, w, 10);
      ctx.fillStyle = '#1b6d43';
      for (let x = 8; x < w; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x + 10, 6);
        ctx.lineTo(x + 20, 14);
        ctx.lineTo(x + 10, 22);
        ctx.lineTo(x, 14);
        ctx.closePath();
        ctx.fill();
      }
      const floors = 6;
      const cols = 4;
      const fh = (h - 28) / floors;
      const cw = w / cols;
      for (let f = 0; f < floors; f++) {
        const fy = 28 + f * fh;
        ctx.fillStyle = 'rgba(110, 66, 30, 0.16)';
        ctx.fillRect(0, fy, w, 4);
        for (let c = 0; c < cols; c++) {
          const wx = c * cw + 12;
          const wy = fy + 12;
          const ww = cw - 24;
          const wh = fh - 24;
          // Recessed shadowed interior
          ctx.fillStyle = '#3b2416';
          ctx.fillRect(wx, wy, ww, wh);
          // Warm wooden shutter mullions
          ctx.strokeStyle = '#8b572d';
          ctx.lineWidth = 3;
          ctx.strokeRect(wx, wy, ww, wh);
          ctx.beginPath();
          ctx.moveTo(wx + ww * 0.5, wy);
          ctx.lineTo(wx + ww * 0.5, wy + wh);
          ctx.moveTo(wx, wy + wh * 0.45);
          ctx.lineTo(wx + ww, wy + wh * 0.45);
          ctx.stroke();
          // Sandstone sill & lintel
          ctx.fillStyle = '#f2d3a4';
          ctx.fillRect(wx - 4, wy + wh, ww + 8, 5);
          ctx.fillRect(wx - 3, wy - 4, ww + 6, 4);
        }
      }
    } else if (style === 'heritage_stone') {
      // Authentic Omdurman / Khartoum terracotta mud-brick & sunlit adobe facade
      ctx.fillStyle = variant % 2 === 0 ? '#dca874' : '#cb925c';
      ctx.fillRect(0, 0, w, h);
      // Warm hand-plastered courses & earthen horizontal shadow bands
      ctx.strokeStyle = 'rgba(112, 66, 32, 0.22)';
      ctx.lineWidth = 1.5;
      for (let y = 0; y < h; y += 26) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Painted Sudanese geometric roof frieze (crimson, emerald, cream diamonds)
      ctx.fillStyle = '#f5ead6';
      ctx.fillRect(0, 10, w, 24);
      for (let x = 4; x < w; x += 28) {
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(x + 12, 12);
        ctx.lineTo(x + 24, 22);
        ctx.lineTo(x + 12, 32);
        ctx.lineTo(x, 22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(x + 12, 16);
        ctx.lineTo(x + 18, 22);
        ctx.lineTo(x + 12, 28);
        ctx.lineTo(x + 6, 22);
        ctx.closePath();
        ctx.fill();
      }
      // Carved dark-wood Sudanese lattice windows
      const floors = 5;
      const cols = 3;
      const fh = (h - 42) / floors;
      const cw = w / cols;
      for (let f = 0; f < floors; f++) {
        for (let c = 0; c < cols; c++) {
          const cx = c * cw + cw * 0.5;
          const wy = 42 + f * fh + 16;
          ctx.fillStyle = '#3d2517';
          ctx.beginPath();
          ctx.arc(cx, wy + 16, 16, Math.PI, 0);
          ctx.lineTo(cx + 16, wy + 56);
          ctx.lineTo(cx - 16, wy + 56);
          ctx.closePath();
          ctx.fill();
          // Carved wooden mashrabiya lattice
          ctx.strokeStyle = '#915c31';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(cx - 16, wy + 16, 32, 40);
          ctx.beginPath();
          ctx.moveTo(cx, wy + 3);
          ctx.lineTo(cx, wy + 56);
          ctx.moveTo(cx - 15, wy + 34);
          ctx.lineTo(cx + 15, wy + 34);
          ctx.stroke();
          // Warm protruding timber lintel beam
          ctx.fillStyle = '#6c4223';
          ctx.fillRect(cx - 22, wy - 3, 44, 5);
        }
      }
    } else {
      // future_tower
      ctx.fillStyle = '#182433';
      ctx.fillRect(0, 0, w, h);
      const floors = 12;
      const fh = h / floors;
      for (let f = 0; f < floors; f++) {
        ctx.fillStyle = '#24364a';
        ctx.fillRect(0, f * fh + 2, w, fh - 8);
        if (f % 3 === 0) {
          ctx.fillStyle = variant % 2 === 0 ? 'rgba(56,189,248,0.55)' : 'rgba(212,175,55,0.5)';
          ctx.fillRect(10, f * fh + fh - 6, w - 20, 3);
        }
      }
      // Vertical architectural fins
      ctx.fillStyle = '#0e1722';
      for (let x = 0; x < w; x += 64) {
        ctx.fillRect(x, 0, 8, h);
      }
    }

    const tex = this.configureColorTex(new THREE.CanvasTexture(canvas), 1, 1);
    this.facadeCache.set(key, tex);
    return tex;
  }

  public getHazardStripeTexture(): THREE.CanvasTexture {
    if (this.hazardStripeTex) return this.hazardStripeTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    // Crisp Khartoum red-and-white diagonal traffic barrier stripes
    ctx.fillStyle = '#cf2424';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#f8f9fb';
    for (let x = -64; x < 320; x += 52) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 26, 0);
      ctx.lineTo(x + 58, 64);
      ctx.lineTo(x + 32, 64);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(20, 14, 12, 0.28)';
    ctx.fillRect(0, 0, 256, 4);
    ctx.fillRect(0, 60, 256, 4);
    this.hazardStripeTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 2, 1);
    return this.hazardStripeTex;
  }

  public getWoodCrateTexture(): THREE.CanvasTexture {
    if (this.woodCrateTex) return this.woodCrateTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Warm cream-linen Sudanese painted panel center
    ctx.fillStyle = '#f3ebd8';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle wooden plank undertone inside panel
    for (let y = 24; y < 232; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? 'rgba(130, 88, 45, 0.07)' : 'rgba(60, 36, 18, 0.06)';
      ctx.fillRect(24, y, 208, 30);
    }

    // Bold Sudanese geometric diamond motif (crimson, emerald, black, gold)
    const cx = 128;
    const cy = 128;

    // Corner green & red heritage triangles
    const corners: Array<[number, number, number, number, number, number]> = [
      [26, 26, 86, 26, 26, 86],
      [230, 26, 170, 26, 230, 86],
      [26, 230, 86, 230, 26, 170],
      [230, 230, 170, 230, 230, 170],
    ];
    corners.forEach(([x1, y1, x2, y2, x3, y3]) => {
      ctx.fillStyle = '#157a43';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fill();
    });

    // Outer crimson diamond
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(cx, 30);
    ctx.lineTo(226, cy);
    ctx.lineTo(cx, 226);
    ctx.lineTo(30, cy);
    ctx.closePath();
    ctx.fill();

    // Inner cream stepped diamond
    ctx.fillStyle = '#f6efe0';
    ctx.beginPath();
    ctx.moveTo(cx, 54);
    ctx.lineTo(202, cy);
    ctx.lineTo(cx, 202);
    ctx.lineTo(54, cy);
    ctx.closePath();
    ctx.fill();

    // Emerald inner diamond
    ctx.fillStyle = '#146c3e';
    ctx.beginPath();
    ctx.moveTo(cx, 72);
    ctx.lineTo(184, cy);
    ctx.lineTo(cx, 184);
    ctx.lineTo(72, cy);
    ctx.closePath();
    ctx.fill();

    // Charcoal & gold center medallion
    ctx.fillStyle = '#1d1c1a';
    ctx.beginPath();
    ctx.moveTo(cx, 96);
    ctx.lineTo(160, cy);
    ctx.lineTo(cx, 160);
    ctx.lineTo(96, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e5b32e';
    ctx.beginPath();
    ctx.moveTo(cx, 110);
    ctx.lineTo(146, cy);
    ctx.lineTo(cx, 146);
    ctx.lineTo(110, cy);
    ctx.closePath();
    ctx.fill();

    // Crisp black outline border inside timber frame
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 208, 208);

    // Chunky warm oak crate frame with corner bolts
    ctx.strokeStyle = '#9c6838';
    ctx.lineWidth = 24;
    ctx.strokeRect(12, 12, 232, 232);
    ctx.strokeStyle = '#6e4520';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.strokeRect(23, 23, 210, 210);

    // Iron corner nails
    ctx.fillStyle = '#3b2614';
    for (const [nx, ny] of [
      [13, 13],
      [243, 13],
      [13, 243],
      [243, 243],
      [128, 13],
      [128, 243],
      [13, 128],
      [243, 128],
    ]) {
      ctx.beginPath();
      ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    this.woodCrateTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 1, 1);
    return this.woodCrateTex;
  }

  public getBlackYellowCurbTexture(): THREE.CanvasTexture {
    if (this.blackYellowCurbTex) return this.blackYellowCurbTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    // Iconic Khartoum alternating yellow and charcoal-black painted road curb blocks
    const blocks = 4;
    const bw = 256 / blocks;
    for (let i = 0; i < blocks; i++) {
      const isYellow = i % 2 === 0;
      ctx.fillStyle = isYellow ? '#f4c524' : '#25262b';
      ctx.fillRect(i * bw, 0, bw, 64);
      // Top bevel sunlight highlight & bottom ground shadow
      ctx.fillStyle = isYellow ? 'rgba(255,250,210,0.34)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(i * bw, 0, bw, 8);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(i * bw, 54, bw, 10);
      // Mortar seam between curb stones
      ctx.fillStyle = 'rgba(10,10,12,0.45)';
      ctx.fillRect(i * bw, 0, 3, 64);
    }

    this.blackYellowCurbTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 10, 1);
    return this.blackYellowCurbTex;
  }

  public getSouqAwningTexture(): THREE.CanvasTexture {
    if (this.souqAwningTex) return this.souqAwningTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    // Sudanese red-white-green striped souq awning fabric
    const colors = ['#c42622', '#f8f4ea', '#1b7a46', '#f8f4ea'];
    const stripes = 8;
    const sw = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(i * sw, 0, sw, 128);
      // Subtle stitched seam shadow between canvas panels
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(i * sw, 0, 2, 128);
    }
    // Lower scallop hem trim
    ctx.fillStyle = 'rgba(30, 18, 10, 0.2)';
    ctx.fillRect(0, 118, 256, 10);

    this.souqAwningTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 2, 1);
    return this.souqAwningTex;
  }

  public getWovenBasketTexture(): THREE.CanvasTexture {
    if (this.wovenBasketTex) return this.wovenBasketTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#c88d42';
    ctx.fillRect(0, 0, 256, 256);

    // Braided golden palm-frond horizontal coils with alternating weave ridges
    const rows = 16;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = r % 2 === 0 ? '#d89d4e' : '#b77b34';
      ctx.fillRect(0, y, 256, rh - 2);
      ctx.fillStyle = '#7c4c1b';
      ctx.fillRect(0, y + rh - 2, 256, 2);

      // Diagonal palm braid stitch marks
      const offset = (r % 2) * 12;
      for (let x = -16; x < 272; x += 24) {
        ctx.fillStyle = 'rgba(255, 232, 180, 0.28)';
        ctx.fillRect(x + offset, y + 2, 10, rh - 6);
        ctx.fillStyle = 'rgba(92, 52, 16, 0.25)';
        ctx.fillRect(x + offset + 11, y + 2, 4, rh - 6);
      }
    }
    // Decorative Sudanese red & emerald woven accent band near upper rim
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 32, 256, 14);
    ctx.fillStyle = '#157a43';
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x + 8, 34, 16, 10);
    }

    this.wovenBasketTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 2, 1);
    return this.wovenBasketTex;
  }

  public getSudaneseTextileTexture(): THREE.CanvasTexture {
    if (this.sudaneseTextileTex) return this.sudaneseTextileTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Crimson woven Sudanese souq tapestry base
    ctx.fillStyle = '#a81f22';
    ctx.fillRect(0, 0, 256, 256);

    // Vertical decorative geometric border columns
    ctx.fillStyle = '#157242';
    ctx.fillRect(14, 0, 28, 256);
    ctx.fillRect(214, 0, 28, 256);
    ctx.fillStyle = '#f6eee0';
    ctx.fillRect(46, 0, 8, 256);
    ctx.fillRect(202, 0, 8, 256);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(54, 0, 5, 256);
    ctx.fillRect(197, 0, 5, 256);

    // Repeating central Sudanese diamonds
    for (let cy = 42; cy < 256; cy += 84) {
      ctx.fillStyle = '#f6eee0';
      ctx.beginPath();
      ctx.moveTo(128, cy - 36);
      ctx.lineTo(184, cy);
      ctx.lineTo(128, cy + 36);
      ctx.lineTo(72, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#157242';
      ctx.beginPath();
      ctx.moveTo(128, cy - 26);
      ctx.lineTo(170, cy);
      ctx.lineTo(128, cy + 26);
      ctx.lineTo(86, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#e5b52c';
      ctx.beginPath();
      ctx.moveTo(128, cy - 12);
      ctx.lineTo(148, cy);
      ctx.lineTo(128, cy + 12);
      ctx.lineTo(108, cy);
      ctx.closePath();
      ctx.fill();

      // Side column chevrons
      ctx.fillStyle = '#f6eee0';
      for (const sx of [28, 228]) {
        ctx.beginPath();
        ctx.moveTo(sx, cy - 12);
        ctx.lineTo(sx + 10, cy);
        ctx.lineTo(sx, cy + 12);
        ctx.lineTo(sx - 10, cy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Subtle woven weft texture
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < 256; y += 4) {
      ctx.fillRect(0, y, 256, 1);
    }

    this.sudaneseTextileTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 1, 1);
    return this.sudaneseTextileTex;
  }

  public getSudaneseEmbroideredShirtTexture(): THREE.CanvasTexture {
    if (this.sudaneseShirtTex) return this.sudaneseShirtTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Warm cream woven cotton base (inspired by Reference Image 2 middle runner!)
    ctx.fillStyle = '#f6efe2';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle vertical linen texture
    ctx.fillStyle = 'rgba(130, 102, 70, 0.06)';
    for (let x = 0; x < 256; x += 6) {
      ctx.fillRect(x, 0, 2, 256);
    }

    // Draw rich vertical Sudanese embroidered tapestry strips (center + flanks)
    const drawEmbroideredStrip = (centerX: number, halfW: number) => {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(centerX - halfW, 0, halfW * 2, 256);
      ctx.fillStyle = '#f8f2e6';
      ctx.fillRect(centerX - halfW + 4, 0, (halfW - 4) * 2, 256);
      for (let y = 16; y < 256; y += 32) {
        ctx.fillStyle = '#157a43';
        ctx.beginPath();
        ctx.moveTo(centerX, y - 13);
        ctx.lineTo(centerX + halfW - 5, y);
        ctx.lineTo(centerX, y + 13);
        ctx.lineTo(centerX - halfW + 5, y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.moveTo(centerX, y - 7);
        ctx.lineTo(centerX + (halfW - 5) * 0.55, y);
        ctx.lineTo(centerX, y + 7);
        ctx.lineTo(centerX - (halfW - 5) * 0.55, y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#e6b422';
        ctx.fillRect(centerX - 2.5, y - 2.5, 5, 5);
      }
    };

    drawEmbroideredStrip(128, 22);
    drawEmbroideredStrip(58, 12);
    drawEmbroideredStrip(198, 12);

    // Thin crimson & gold side piping lines
    for (const lx of [28, 92, 164, 228]) {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(lx, 0, 3, 256);
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(lx + 4, 0, 2, 256);
    }

    this.sudaneseShirtTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 1, 1);
    return this.sudaneseShirtTex;
  }

  public getStripedImmaTexture(): THREE.CanvasTexture {
    if (this.stripedImmaTex) return this.stripedImmaTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    // Bold Sudanese heritage Imma bands: crimson, charcoal-black, pure white, emerald gold accent
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 256, 36);
    ctx.fillStyle = '#17171a';
    ctx.fillRect(0, 36, 256, 30);
    ctx.fillStyle = '#f8f6f0';
    ctx.fillRect(0, 66, 256, 22);
    ctx.fillStyle = '#146c3e';
    ctx.fillRect(0, 88, 256, 20);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 108, 256, 20);

    // Subtle woven gold thread accent & cotton grain
    ctx.fillStyle = '#e5b832';
    ctx.fillRect(0, 64, 256, 2);
    ctx.fillRect(0, 87, 256, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let x = 0; x < 256; x += 6) {
      ctx.fillRect(x, 0, 1.5, 128);
    }

    this.stripedImmaTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 2, 1);
    return this.stripedImmaTex;
  }

  public getJalabiyaLinenBumpTexture(): THREE.CanvasTexture {
    if (this.jalabiyaLinenBumpTex) return this.jalabiyaLinenBumpTex;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Soft vertical cotton-linen fabric drape folds for authentic Stylized 3D Jalabiya shading
    for (let x = 0; x < size; x++) {
      const fold =
        Math.sin((x / size) * Math.PI * 10) * 18 +
        Math.sin((x / size) * Math.PI * 22 + 0.8) * 8;
      const v = Math.max(84, Math.min(176, Math.round(128 + fold)));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 1, size);
    }
    // Crisp fine cotton linen micro-weave
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < size; y += 3) {
      ctx.fillRect(0, y, size, 1);
    }

    this.jalabiyaLinenBumpTex = this.configureDataTex(
      new THREE.CanvasTexture(canvas),
      3,
      2
    );
    return this.jalabiyaLinenBumpTex;
  }

  public getNileWaterTexture(): THREE.CanvasTexture {
    if (this.nileWaterTex) return this.nileWaterTex;
    const w = 256;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Rich sunlit Blue Nile cobalt-to-turquoise gradient
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#1e82c9');
    grad.addColorStop(0.5, '#2b9be2');
    grad.addColorStop(1, '#1c78bd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Stylized sunlit water ripples & sparkling Nile shimmer strokes
    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 160; i++) {
      const rx = rand() * w;
      const ry = rand() * h;
      const rw = 16 + rand() * 34;
      const rh = 2 + rand() * 2.5;
      ctx.fillStyle =
        rand() > 0.35
          ? 'rgba(186, 234, 255, 0.36)'
          : 'rgba(12, 62, 114, 0.24)';
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp golden-white sun glints
    for (let i = 0; i < 42; i++) {
      const gx = rand() * w;
      const gy = rand() * h;
      ctx.fillStyle = 'rgba(255, 252, 232, 0.52)';
      ctx.fillRect(gx, gy, 8 + rand() * 14, 1.8);
    }

    this.nileWaterTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 4, 3);
    return this.nileWaterTex;
  }

  public getSudaneseWallMotifTexture(): THREE.CanvasTexture {
    if (this.sudaneseWallMotifTex) return this.sudaneseWallMotifTex;
    const w = 256;
    const h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Warm sunlit Khartoum stucco courtyard wall
    ctx.fillStyle = '#e0b37d';
    ctx.fillRect(0, 0, w, h);

    // Cream recessed center band
    ctx.fillStyle = '#f4ebd9';
    ctx.fillRect(0, 20, w, 88);

    // Top & bottom crimson decorative borders with gold dots
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 14, w, 8);
    ctx.fillRect(0, 106, w, 8);

    // Repeating Sudanese emerald & crimson diamond frieze (exact courtyard wall from Ref Image 2!)
    for (let cx = 32; cx < w; cx += 64) {
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(cx, 26);
      ctx.lineTo(cx + 26, 64);
      ctx.lineTo(cx, 102);
      ctx.lineTo(cx - 26, 64);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f4ebd9';
      ctx.beginPath();
      ctx.moveTo(cx, 38);
      ctx.lineTo(cx + 17, 64);
      ctx.lineTo(cx, 90);
      ctx.lineTo(cx - 17, 64);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#157a43';
      ctx.beginPath();
      ctx.moveTo(cx, 46);
      ctx.lineTo(cx + 11, 64);
      ctx.lineTo(cx, 82);
      ctx.lineTo(cx - 11, 64);
      ctx.closePath();
      ctx.fill();

      // Small black & gold intermediate diamonds
      ctx.fillStyle = '#1e1b18';
      ctx.beginPath();
      ctx.moveTo(cx + 32, 54);
      ctx.lineTo(cx + 38, 64);
      ctx.lineTo(cx + 32, 74);
      ctx.lineTo(cx + 26, 64);
      ctx.closePath();
      ctx.fill();
    }

    this.sudaneseWallMotifTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 2, 1);
    return this.sudaneseWallMotifTex;
  }

  public getSudaneseFlagTexture(): THREE.CanvasTexture {
    if (this.sudaneseFlagTex) return this.sudaneseFlagTex;
    const w = 256;
    const h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Authentic Sudanese Flag: Red, White, Black horizontal tricolor + Green hoist triangle
    const stripeH = h / 3;
    ctx.fillStyle = '#d21034';
    ctx.fillRect(0, 0, w, stripeH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, stripeH, w, stripeH);
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, stripeH * 2, w, stripeH);

    // Emerald green triangle on hoist
    ctx.fillStyle = '#007229';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.36, h * 0.5);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Subtle fabric fold shading for wind realism
    const foldGrad = ctx.createLinearGradient(0, 0, w, 0);
    foldGrad.addColorStop(0, 'rgba(0,0,0,0.08)');
    foldGrad.addColorStop(0.28, 'rgba(255,255,255,0.14)');
    foldGrad.addColorStop(0.55, 'rgba(0,0,0,0.1)');
    foldGrad.addColorStop(0.82, 'rgba(255,255,255,0.12)');
    foldGrad.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(0, 0, w, h);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.sudaneseFlagTex = tex;
    return tex;
  }

  public getSudaneseShalTexture(): THREE.CanvasTexture {
    if (this.sudaneseShalTex) return this.sudaneseShalTex;
    const w = 128;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Pure white woven Sudanese cotton Shal base
    ctx.fillStyle = '#fbfcfe';
    ctx.fillRect(0, 0, w, h);

    // Subtle cotton weave ribs
    ctx.fillStyle = 'rgba(205, 198, 185, 0.25)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
    }

    // Authentic Sudanese embroidered border bands along both side edges & ends
    const drawEdgeBand = (x: number) => {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(x, 0, 8, h);
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(x + 9, 0, 4, h);
      ctx.fillStyle = '#0f7640';
      ctx.fillRect(x + 14, 0, 6, h);
    };
    drawEdgeBand(4);
    drawEdgeBand(w - 24);

    // Woven geometric diamond motifs near bottom hem of the Shal
    for (const bandY of [26, h - 38]) {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, bandY, w, 6);
      ctx.fillStyle = '#0f7640';
      ctx.fillRect(0, bandY + 18, w, 6);
      for (let cx = 16; cx < w; cx += 24) {
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.moveTo(cx, bandY + 7);
        ctx.lineTo(cx + 6, bandY + 12);
        ctx.lineTo(cx, bandY + 17);
        ctx.lineTo(cx - 6, bandY + 12);
        ctx.closePath();
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.sudaneseShalTex = tex;
    return tex;
  }

  public getAngareebWeaveTexture(): THREE.CanvasTexture {
    if (this.angareebWeaveTex) return this.angareebWeaveTex;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#d8b474';
    ctx.fillRect(0, 0, size, size);

    // Criss-cross woven palm-fiber ropes (حبال العنقريب السوداني)
    ctx.strokeStyle = '#9c6f34';
    ctx.lineWidth = 4;
    for (let i = -size; i < size * 2; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i + size, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f3dfab';
    ctx.lineWidth = 1.6;
    for (let i = -size; i < size * 2; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i + 2, 0);
      ctx.lineTo(i + size + 2, size);
      ctx.stroke();
    }

    this.angareebWeaveTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 2, 1);
    return this.angareebWeaveTex;
  }

  public getSudaneseShopSignTexture(variant: number): THREE.CanvasTexture {
    const idx = Math.abs(variant) % 8;
    const cached = this.shopSignCache.get(idx);
    if (cached) return cached;

    const signs: Array<{ title: string; sub: string; bg1: string; bg2: string; border: string; text: string }> = [
      {
        title: 'سوق أم درمان الكبير',
        sub: 'تراث وأصالة السودان',
        bg1: '#0a5c36',
        bg2: '#063d24',
        border: '#f3c64f',
        text: '#fff9e6',
      },
      {
        title: 'جبنة وشاي سوداني',
        sub: 'جبنة بالزنجبيل • شاي بالنعناع',
        bg1: '#6e2c18',
        bg2: '#471a0c',
        border: '#f2b84b',
        text: '#fff6e0',
      },
      {
        title: 'مطعم فول وطعمية',
        sub: 'فول مصلّح • طعمية سخنة',
        bg1: '#154d8a',
        bg2: '#0c315c',
        border: '#f8fafc',
        text: '#ffffff',
      },
      {
        title: 'كركديه وقونقليز بارد',
        sub: 'عراديب • قونقليز • تبَلدي',
        bg1: '#9f1239',
        bg2: '#6b0a26',
        border: '#fbbf24',
        text: '#fffbeb',
      },
      {
        title: 'خياط جلابية وعمامة',
        sub: 'جلابية سودانية • سديري • شال',
        bg1: '#0f5c5c',
        bg2: '#083b3b',
        border: '#eab308',
        text: '#f8fafc',
      },
      {
        title: 'بهارات وعطور السودان',
        sub: 'صندل • بخور • بهارات بلدية',
        bg1: '#92400e',
        bg2: '#5c2607',
        border: '#10b981',
        text: '#fef3c7',
      },
      {
        title: 'مركوب وأزياء النيل',
        sub: 'مركوب فاشر أصلي • طواقي مطرزة',
        bg1: '#7f1d1d',
        bg2: '#450a0a',
        border: '#facc15',
        text: '#fffbeb',
      },
      {
        title: 'عطارة وحلويات الخرطوم',
        sub: 'تسالي • فول سوداني • سمسمية',
        bg1: '#1e3a5f',
        bg2: '#0f2238',
        border: '#f59e0b',
        text: '#f8fafc',
      },
    ];
    const spec = signs[idx];

    const w = 512;
    const h = 160;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, spec.bg1);
    grad.addColorStop(1, spec.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sudanese red-white-green accent bar at bottom edge
    ctx.fillStyle = '#d21034';
    ctx.fillRect(10, h - 14, (w - 20) / 3, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10 + (w - 20) / 3, h - 14, (w - 20) / 3, 6);
    ctx.fillStyle = '#007229';
    ctx.fillRect(10 + ((w - 20) * 2) / 3, h - 14, (w - 20) / 3, 6);

    // Decorative double border frame
    ctx.strokeStyle = spec.border;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    // Side diamond ornaments
    for (const dx of [34, w - 34]) {
      ctx.fillStyle = spec.border;
      ctx.beginPath();
      ctx.moveTo(dx, h * 0.5 - 18);
      ctx.lineTo(dx + 14, h * 0.5);
      ctx.lineTo(dx, h * 0.5 + 18);
      ctx.lineTo(dx - 14, h * 0.5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = spec.text;
    ctx.font = '900 42px "Cairo", "Tajawal", "Noto Sans Arabic", sans-serif';
    ctx.fillText(spec.title, w * 0.5, 62);

    ctx.fillStyle = spec.border;
    ctx.font = '700 22px "Cairo", "Tajawal", "Noto Sans Arabic", sans-serif';
    ctx.fillText(spec.sub, w * 0.5, 114);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.shopSignCache.set(idx, tex);
    return tex;
  }

  public getSudaneseRouteBoardTexture(variant: number): THREE.CanvasTexture {
    const idx = Math.abs(variant) % 6;
    const cached = this.routeBoardCache.get(idx);
    if (cached) return cached;

    const routes = [
      'السوق العربي • الخرطوم',
      'أم درمان • الشهداء',
      'بحري • جسر توتي',
      'شارع النيل • المقرن',
      'جبرة • الميناء البري',
      'الكلاكلة • السوق المركزي',
    ];
    const w = 384;
    const h = 80;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#0c4a2b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef9c3';
    ctx.font = '900 30px "Cairo", "Tajawal", "Noto Sans Arabic", sans-serif';
    ctx.fillText(routes[idx], w * 0.5, h * 0.52);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.routeBoardCache.set(idx, tex);
    return tex;
  }

  public getKhartoumHighwaySignTexture(variant: number): THREE.CanvasTexture {
    const idx = Math.abs(variant) % 4;
    const cached = this.highwaySignCache.get(idx);
    if (cached) return cached;

    const boards: Array<{ main: string; sub: string; bg: string }> = [
      {
        main: 'الخرطوم ↑   |   أم درمان ←   |   بحري →',
        sub: 'كورنيش النيل • جسر توتي • المقرن',
        bg: '#085e36',
      },
      {
        main: 'سوق أم درمان الكبير ↑   |   بوابة المهدي ←',
        sub: 'السوق الشعبي • الشهداء • أمدرمان التراثية',
        bg: '#0b4f6c',
      },
      {
        main: 'أهلاً بكم في الخرطوم • ملتقى النيلين',
        sub: 'برج الفاتح • مسجد النيلين • جزيرة توتي',
        bg: '#085e36',
      },
      {
        main: 'طريق مروي ↑   |   أهرامات البجراوية →',
        sub: 'حضارة كوش والنوبة • شمال السودان',
        bg: '#7c3f12',
      },
    ];
    const spec = boards[idx];

    const w = 768;
    const h = 192;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = spec.bg;
    ctx.fillRect(0, 0, w, h);

    // Crisp reflective white highway board frame
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Thin Sudanese flag accent bar along top inside frame
    const barW = (w - 40) / 4;
    ctx.fillStyle = '#d21034';
    ctx.fillRect(20, 20, barW, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(20 + barW, 20, barW, 8);
    ctx.fillStyle = '#111827';
    ctx.fillRect(20 + barW * 2, 20, barW, 8);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(20 + barW * 3, 20, barW, 8);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 40px "Cairo", "Tajawal", "Noto Sans Arabic", sans-serif';
    ctx.fillText(spec.main, w * 0.5, 86);

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 24px "Cairo", "Tajawal", "Noto Sans Arabic", sans-serif';
    ctx.fillText(spec.sub, w * 0.5, 142);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.highwaySignCache.set(idx, tex);
    return tex;
  }

  public getSudaneseTagiaTexture(): THREE.CanvasTexture {
    if (this.sudaneseTagiaTex) return this.sudaneseTagiaTex;
    const w = 256;
    const h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Crisp white woven cotton Tagia skullcap base (طاقية سودانية مطرزة)
    ctx.fillStyle = '#faf8f2';
    ctx.fillRect(0, 0, w, h);

    // Fine knitted cotton grid
    ctx.fillStyle = 'rgba(180, 170, 152, 0.24)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 6) {
      ctx.fillRect(x, 0, 1, h);
    }

    // Authentic Sudanese Tagia embroidered geometric bands (gold, emerald, crimson, charcoal)
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 74, w, 6);
    ctx.fillRect(0, 114, w, 6);

    ctx.fillStyle = '#0f6c3b';
    ctx.fillRect(0, 82, w, 30);

    for (let cx = 16; cx < w; cx += 32) {
      ctx.fillStyle = '#f8f5ec';
      ctx.beginPath();
      ctx.moveTo(cx, 84);
      ctx.lineTo(cx + 12, 97);
      ctx.lineTo(cx, 110);
      ctx.lineTo(cx - 12, 97);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(cx, 89);
      ctx.lineTo(cx + 6, 97);
      ctx.lineTo(cx, 105);
      ctx.lineTo(cx - 6, 97);
      ctx.closePath();
      ctx.fill();

      // Upper zigzag embroidery stitch
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(cx, 52);
      ctx.lineTo(cx + 8, 66);
      ctx.lineTo(cx - 8, 66);
      ctx.closePath();
      ctx.fill();
    }

    this.sudaneseTagiaTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 2, 1);
    return this.sudaneseTagiaTex;
  }

  public getSudaneseModernStripeTexture(): THREE.CanvasTexture {
    if (this.sudaneseModernStripeTex) return this.sudaneseModernStripeTex;
    const w = 256;
    const h = 64;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Sleek modern Sudanese athletic heritage chest & sleeve trim
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d21034';
    ctx.fillRect(0, 8, w, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 22, w, 20);
    ctx.fillStyle = '#007229';
    ctx.fillRect(0, 44, w, 12);

    // Repeating woven Nubian gold & black diamonds along center white ribbon
    for (let cx = 16; cx < w; cx += 32) {
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.moveTo(cx, 24);
      ctx.lineTo(cx + 9, 32);
      ctx.lineTo(cx, 40);
      ctx.lineTo(cx - 9, 32);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.moveTo(cx, 28);
      ctx.lineTo(cx + 4, 32);
      ctx.lineTo(cx, 36);
      ctx.lineTo(cx - 4, 32);
      ctx.closePath();
      ctx.fill();
    }

    this.sudaneseModernStripeTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 1, 1);
    return this.sudaneseModernStripeTex;
  }

  public getSpiceSackTexture(variant: number): THREE.CanvasTexture {
    const idx = Math.abs(variant) % 3;
    const cached = this.spiceSackCache.get(idx);
    if (cached) return cached;

    const labels = [
      { text: 'كركديه', band: '#9f1239' },
      { text: 'فول سوداني', band: '#b45309' },
      { text: 'سمسم بلدي', band: '#15803d' },
    ];
    const spec = labels[idx];

    const w = 256;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Woven jute burlap sack base
    ctx.fillStyle = '#c8a675';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(92, 62, 28, 0.16)';
    for (let y = 0; y < h; y += 8) {
      ctx.fillRect(0, y, w, 2);
    }
    for (let x = 0; x < w; x += 8) {
      ctx.fillRect(x, 0, 2, h);
    }

    // Stenciled colored souq commodity band & bold Arabic product name
    ctx.fillStyle = spec.band;
    ctx.fillRect(0, 72, w, 14);
    ctx.fillRect(0, 174, w, 14);

    ctx.fillStyle = 'rgba(255, 250, 238, 0.86)';
    ctx.fillRect(16, 92, w - 32, 76);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = spec.band;
    ctx.font = '900 44px "Cairo", "Tajawal", "Noto Sans Arabic", sans-serif';
    ctx.fillText(spec.text, w * 0.5, 132);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.spiceSackCache.set(idx, tex);
    return tex;
  }

  public getStoneBumpTexture(): THREE.CanvasTexture {
    if (this.stoneBumpTex) return this.stoneBumpTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 2400; i++) {
      const v = Math.floor(95 + rand() * 70);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 256, rand() * 256, 2 + rand() * 3, 2 + rand() * 3);
    }
    this.stoneBumpTex = this.configureDataTex(new THREE.CanvasTexture(canvas), 2, 2);
    return this.stoneBumpTex;
  }

  public getContactShadowTexture(): THREE.CanvasTexture {
    if (this.contactShadowTex) return this.contactShadowTex;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    // Wide velvety ambient occlusion penumbra
    const penumbra = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.06,
      size * 0.5,
      size * 0.5,
      size * 0.48
    );
    penumbra.addColorStop(0, 'rgba(6, 10, 18, 0.56)');
    penumbra.addColorStop(0.42, 'rgba(6, 10, 18, 0.34)');
    penumbra.addColorStop(0.74, 'rgba(6, 10, 18, 0.12)');
    penumbra.addColorStop(1, 'rgba(6, 10, 18, 0)');
    ctx.fillStyle = penumbra;
    ctx.fillRect(0, 0, size, size);

    // Tighter, crisp dark foot-contact umbra core
    ctx.save();
    ctx.translate(size * 0.5, size * 0.5);
    ctx.scale(0.86, 1.0);
    const umbra = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 0.28);
    umbra.addColorStop(0, 'rgba(2, 4, 10, 0.62)');
    umbra.addColorStop(0.55, 'rgba(4, 7, 14, 0.28)');
    umbra.addColorStop(1, 'rgba(4, 7, 14, 0)');
    ctx.fillStyle = umbra;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    this.contactShadowTex = tex;
    return tex;
  }

  public getMoralSignTexture(val: MoralValueDef): THREE.CanvasTexture {
    const cached = this.moralSignCache.get(val.id);
    if (cached) return cached;

    const w = 512;
    const h = 224;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, w, h);

    const r = 24;
    const pad = 10;
    const bx = pad;
    const by = pad;
    const bw = w - pad * 2;
    const bh = h - pad * 2;

    const drawRoundedRect = (x: number, y: number, rw: number, rh: number, rad: number) => {
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + rw - rad, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + rad);
      ctx.lineTo(x + rw, y + rh - rad);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - rad, y + rh);
      ctx.lineTo(x + rad, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    };

    const powerDef = val.powerUp ? POWERUP_DEFS[val.powerUp] : null;

    // High-contrast rich plaque background (calm emerald/turquoise for positive, muted amber-terracotta for non-preferred)
    const grad = ctx.createLinearGradient(0, by, 0, by + bh);
    if (val.isPositive) {
      grad.addColorStop(0, powerDef ? '#083b36' : '#064e3b');
      grad.addColorStop(1, powerDef ? '#041f27' : '#042f2e');
    } else {
      grad.addColorStop(0, '#5a2315');
      grad.addColorStop(1, '#36130b');
    }
    drawRoundedRect(bx, by, bw, bh, r);
    ctx.fillStyle = grad;
    ctx.fill();

    // Metallic rim stroke (superpower color for value-power gates, emerald-turquoise for standard positive, warm amber for caution)
    ctx.lineWidth = powerDef ? 10 : 8;
    ctx.strokeStyle = powerDef
      ? powerDef.color
      : val.isPositive
      ? '#2dd4bf'
      : '#f59e0b';
    ctx.stroke();

    // Inner hairline accent
    drawRoundedRect(bx + 10, by + 10, bw - 20, bh - 20, r - 8);
    ctx.lineWidth = 2;
    ctx.strokeStyle = val.isPositive
      ? 'rgba(212, 175, 55, 0.78)'
      : 'rgba(253, 186, 116, 0.45)';
    ctx.stroke();

    // High-legibility distance emblem on right (RTL lead)
    const iconX = w - 66;
    const iconY = powerDef ? h * 0.36 : h / 2;
    if (val.isPositive) {
      ctx.beginPath();
      ctx.arc(iconX, iconY, powerDef ? 34 : 42, 0, Math.PI * 2);
      ctx.fillStyle = powerDef ? powerDef.color : '#0d9488';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = powerDef ? '#fef9c3' : '#99f6e4';
      ctx.stroke();

      if (powerDef) {
        // Crisp 4-point star / bolt emblem for superpower value gates
        ctx.fillStyle = '#071018';
        ctx.beginPath();
        ctx.moveTo(iconX + 4, iconY - 20);
        ctx.lineTo(iconX - 13, iconY + 3);
        ctx.lineTo(iconX - 1, iconY + 3);
        ctx.lineTo(iconX - 5, iconY + 20);
        ctx.lineTo(iconX + 13, iconY - 3);
        ctx.lineTo(iconX + 1, iconY - 3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(iconX - 18, iconY + 2);
        ctx.lineTo(iconX - 4, iconY + 17);
        ctx.lineTo(iconX + 20, iconY - 15);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(iconX, iconY - 38);
      ctx.lineTo(iconX + 40, iconY + 32);
      ctx.lineTo(iconX - 40, iconY + 32);
      ctx.closePath();
      ctx.fillStyle = '#d97706';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#fde68a';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(iconX - 4.5, iconY - 15, 9, 25);
      ctx.beginPath();
      ctx.arc(iconX, iconY + 20, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Score value badge ONLY for positive value gates (no harsh negative deduction number)
    if (val.isPositive && val.score > 0) {
      ctx.font = powerDef
        ? '900 44px "JetBrains Mono", monospace'
        : '900 56px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`+${val.score}`, 24, powerDef ? h * 0.36 : h / 2 + 2);
    }

    // Oversized Arabic-only label readable well ahead on mobile screens
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = powerDef
      ? val.ar.length > 10
        ? 54
        : 66
      : val.ar.length > 12
      ? 62
      : val.ar.length > 8
      ? 74
      : 90;
    ctx.font = `900 ${fontSize}px "Cairo", "Segoe UI", Tahoma, sans-serif`;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.72)';
    const textCenterX = val.isPositive ? w * 0.54 : w * 0.44;
    const textCenterY = powerDef ? h * 0.36 : h / 2 + 4;
    ctx.strokeText(val.ar, textCenterX, textCenterY);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(val.ar, textCenterX, textCenterY);

    // Bold high-contrast bottom superpower bar so players immediately read what superpower this value activates!
    if (powerDef && val.powerLabelAr) {
      const barX = 24;
      const barH = 56;
      const barY = h - barH - 18;
      const barW = w - 48;
      drawRoundedRect(barX, barY, barW, barH, 14);
      ctx.fillStyle = powerDef.color;
      ctx.fill();

      ctx.font = '900 38px "Cairo", "Segoe UI", Tahoma, sans-serif';
      ctx.fillStyle = '#071018';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`⚡ ${val.powerLabelAr}`, w / 2, barY + barH / 2 + 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.moralSignCache.set(val.id, tex);
    return tex;
  }

  public getFabricBumpTexture(): THREE.CanvasTexture {
    if (this.fabricBumpTex) return this.fabricBumpTex;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Fine athletic twill / knit weave cross-hatch micro-texture
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const diag = ((x + y) >> 1) & 1;
        const v = diag ? 142 : 114;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
    // Subtle vertical seam fiber variation
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = 0; x < size; x += 8) {
      ctx.fillRect(x, 0, 1, size);
    }

    this.fabricBumpTex = this.configureDataTex(
      new THREE.CanvasTexture(canvas),
      6,
      6
    );
    return this.fabricBumpTex;
  }

  public getDenimBumpTexture(): THREE.CanvasTexture {
    if (this.denimBumpTex) return this.denimBumpTex;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Crisp 2x1 diagonal denim twill weave + subtle vertical warp slubs
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const twill = ((x + y * 2) >> 1) % 3;
        const v = twill === 0 ? 156 : twill === 1 ? 126 : 104;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
    for (let x = 0; x < size; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(x, 0, 1, size);
    }

    this.denimBumpTex = this.configureDataTex(
      new THREE.CanvasTexture(canvas),
      5,
      5
    );
    return this.denimBumpTex;
  }

  public getHairStrandBumpTexture(): THREE.CanvasTexture {
    if (this.hairStrandBumpTex) return this.hairStrandBumpTex;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Fine sculpted directional hair grooves for silky Pixar crown highlights
    for (let x = 0; x < size; x += 2) {
      const wave = Math.sin((x / size) * Math.PI * 16) * 26;
      const v = Math.max(70, Math.min(188, Math.round(128 + wave)));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 2, size);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 0; x < size; x += 7) {
      ctx.fillRect(x, 0, 1, size);
    }

    this.hairStrandBumpTex = this.configureDataTex(
      new THREE.CanvasTexture(canvas),
      4,
      2
    );
    return this.hairStrandBumpTex;
  }

  public getSoftGlowStreakTexture(): THREE.CanvasTexture {
    if (this.softGlowStreakTex) return this.softGlowStreakTex;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      2,
      size * 0.5,
      size * 0.5,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 250, 220, 0.55)');
    grad.addColorStop(0.72, 'rgba(255, 245, 200, 0.14)');
    grad.addColorStop(1, 'rgba(255, 245, 200, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.softGlowStreakTex = tex;
    return tex;
  }

  public dispose(): void {
    this.roadCache.forEach((b) => {
      b.map.dispose();
      b.bumpMap.dispose();
    });
    this.facadeCache.forEach((t) => t.dispose());
    this.moralSignCache.forEach((t) => t.dispose());
    this.contactShadowTex?.dispose();
    this.hazardStripeTex?.dispose();
    this.woodCrateTex?.dispose();
    this.stoneBumpTex?.dispose();
    this.fabricBumpTex?.dispose();
    this.denimBumpTex?.dispose();
    this.hairStrandBumpTex?.dispose();
    this.softGlowStreakTex?.dispose();
    this.blackYellowCurbTex?.dispose();
    this.sudaneseTextileTex?.dispose();
    this.sudaneseShirtTex?.dispose();
    this.stripedImmaTex?.dispose();
    this.jalabiyaLinenBumpTex?.dispose();
    this.souqAwningTex?.dispose();
    this.wovenBasketTex?.dispose();
    this.nileWaterTex?.dispose();
    this.sudaneseWallMotifTex?.dispose();
    this.sudaneseFlagTex?.dispose();
    this.sudaneseShalTex?.dispose();
    this.angareebWeaveTex?.dispose();
    this.sudaneseTagiaTex?.dispose();
    this.sudaneseModernStripeTex?.dispose();
    this.shopSignCache.forEach((t) => t.dispose());
    this.routeBoardCache.forEach((t) => t.dispose());
    this.highwaySignCache.forEach((t) => t.dispose());
    this.spiceSackCache.forEach((t) => t.dispose());
  }
}
