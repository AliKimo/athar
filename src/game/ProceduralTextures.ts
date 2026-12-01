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
        base: '#2b323b',
        grain1: 'rgba(255,255,255,0.05)',
        grain2: 'rgba(0,0,0,0.12)',
        lane: '#f1eee4',
        edge: '#eab308',
        wear: 'rgba(15,18,22,0.18)',
      },
      traditional_souq: {
        base: '#876d55',
        grain1: 'rgba(255,236,205,0.1)',
        grain2: 'rgba(54,36,22,0.16)',
        lane: '#f7e5c6',
        edge: '#d97706',
        wear: 'rgba(62,42,26,0.15)',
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
      ctx.fillStyle = variant % 2 === 0 ? '#e6dccb' : '#d8cab6';
      ctx.fillRect(0, 0, w, h);
      // Warm sandstone stylized facade with crisp navy-teal recessed windows & sills
      const floors = 8;
      const cols = 4;
      const fh = h / floors;
      const cw = w / cols;
      for (let f = 0; f < floors; f++) {
        ctx.fillStyle = 'rgba(70, 56, 42, 0.14)';
        ctx.fillRect(0, f * fh, w, 4);
        for (let c = 0; c < cols; c++) {
          const wx = c * cw + 12;
          const wy = f * fh + 14;
          const ww = cw - 24;
          const wh = fh - 26;
          ctx.fillStyle = '#25394a';
          ctx.fillRect(wx, wy, ww, wh);
          // Subtle sunlit upper glass reflection
          ctx.fillStyle = 'rgba(125, 211, 252, 0.26)';
          ctx.fillRect(wx + 2, wy + 2, ww - 4, wh * 0.32);
          ctx.strokeStyle = '#a89680';
          ctx.lineWidth = 3;
          ctx.strokeRect(wx, wy, ww, wh);
          // Clean window sill highlight
          ctx.fillStyle = '#f5eee0';
          ctx.fillRect(wx - 3, wy + wh, ww + 6, 4);
        }
      }
    } else if (style === 'heritage_stone') {
      ctx.fillStyle = variant % 2 === 0 ? '#c9b393' : '#b89e7c';
      ctx.fillRect(0, 0, w, h);
      // Warm sandstone ashlar masonry lines
      ctx.strokeStyle = 'rgba(92,72,50,0.22)';
      ctx.lineWidth = 1.5;
      for (let y = 0; y < h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Arched traditional wooden-lattice windows
      const floors = 5;
      const cols = 3;
      const fh = h / floors;
      const cw = w / cols;
      for (let f = 0; f < floors; f++) {
        for (let c = 0; c < cols; c++) {
          const cx = c * cw + cw * 0.5;
          const wy = f * fh + 24;
          ctx.fillStyle = '#4a3525';
          ctx.beginPath();
          ctx.arc(cx, wy + 18, 16, Math.PI, 0);
          ctx.lineTo(cx + 16, wy + 58);
          ctx.lineTo(cx - 16, wy + 58);
          ctx.closePath();
          ctx.fill();
          // Lattice detail
          ctx.strokeStyle = '#8b6844';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, wy + 4);
          ctx.lineTo(cx, wy + 58);
          ctx.moveTo(cx - 14, wy + 34);
          ctx.lineTo(cx + 14, wy + 34);
          ctx.stroke();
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
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#f8fafc';
    for (let x = -64; x < 320; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 22, 0);
      ctx.lineTo(x + 54, 64);
      ctx.lineTo(x + 32, 64);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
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
    ctx.fillStyle = '#9c7448';
    ctx.fillRect(0, 0, 256, 256);

    // Horizontal planks
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? 'rgba(255,235,200,0.08)' : 'rgba(40,25,10,0.08)';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = '#5c4022';
      ctx.fillRect(0, y + 30, 256, 2);
    }
    // Outer frame & diagonal brace
    ctx.strokeStyle = '#6e4e2a';
    ctx.lineWidth = 20;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.beginPath();
    ctx.moveTo(20, 20);
    ctx.lineTo(236, 236);
    ctx.stroke();

    this.woodCrateTex = this.configureColorTex(new THREE.CanvasTexture(canvas), 1, 1);
    return this.woodCrateTex;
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
  }
}
