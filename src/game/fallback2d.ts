import { Character, GameObject, ThemeConfig } from './types';

interface FallbackParticle {
  kind: 'dust' | 'spark' | 'debris';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
}

/**
 * High-craft atmospheric 2D perspective renderer used automatically when
 * WebGL/WebGL2 cannot be initialized (e.g. older Direct3D9Ex GPUs or sandboxes).
 */
export class Fallback2DRenderer {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public W = 0;
  public H = 0;
  public hz = 0;
  public base = 0;
  public LW = 0;
  public F = 14;

  private grainPattern: CanvasPattern | null = null;
  private ballastFlecks: Array<{ laneOffset: number; zOffset: number; size: number; tone: number }> = [];
  private clouds: Array<{ x: number; y: number; w: number; h: number; speed: number; alpha: number }> = [];
  private skyline: Array<{ x: number; w: number; h: number; dome: boolean; spire: boolean }> = [];
  private weatherItems: Array<{ x: number; y: number; speed: number; size: number; color: string; phase: number }> = [];
  private particles: FallbackParticle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;

    this.grainPattern = this.createGrainPattern();
    this.initAssets();
    this.resize();
  }

  private createGrainPattern(): CanvasPattern | null {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    if (!g) return null;
    const img = g.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 18;
    }
    g.putImageData(img, 0, 0);
    return this.ctx.createPattern(c, 'repeat');
  }

  private initAssets() {
    const rand = (seed: number) => {
      const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
      return x - Math.floor(x);
    };
    for (let i = 0; i < 120; i++) {
      this.ballastFlecks.push({
        laneOffset: (rand(i * 3.1) - 0.5) * 4.1,
        zOffset: rand(i * 7.3) * 16,
        size: 0.018 + rand(i * 5.7) * 0.028,
        tone: rand(i * 11.1)
      });
    }
    for (let i = 0; i < 6; i++) {
      this.clouds.push({
        x: rand(i * 13.3 + 2),
        y: 0.14 + rand(i * 9.7 + 4) * 0.5,
        w: 0.18 + rand(i * 4.9 + 1) * 0.24,
        h: 0.03 + rand(i * 8.1 + 3) * 0.045,
        speed: 0.002 + rand(i * 6.2) * 0.005,
        alpha: 0.14 + rand(i * 17.5) * 0.2
      });
    }
    let cursor = -0.05;
    let idx = 0;
    while (cursor < 1.1) {
      const w = 0.025 + rand(idx * 5.3 + 10) * 0.045;
      const h = 0.04 + rand(idx * 7.9 + 20) * 0.14;
      this.skyline.push({ x: cursor, w, h, dome: rand(idx * 11.3) > 0.72, spire: rand(idx * 17.1) > 0.85 });
      cursor += w * (0.72 + rand(idx * 3.7) * 0.38);
      idx++;
    }
    const confettiColors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff99c8', '#ffffff'];
    for (let i = 0; i < 64; i++) {
      this.weatherItems.push({
        x: rand(i * 19.3 + 5),
        y: rand(i * 23.7 + 1),
        speed: 0.35 + rand(i * 7.7) * 0.55,
        size: 3 + rand(i * 11.9) * 5,
        color: confettiColors[i % confettiColors.length],
        phase: rand(i * 13.1) * Math.PI * 2
      });
    }
  }

  resize() {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.W * r));
    this.canvas.height = Math.max(1, Math.floor(this.H * r));
    this.canvas.style.width = `${this.W}px`;
    this.canvas.style.height = `${this.H}px`;
    this.ctx.setTransform(r, 0, 0, r, 0, 0);
    this.hz = this.H * 0.36;
    this.base = this.H * 0.86;
    this.LW = Math.min(this.W * 0.32, this.H * 0.27);
  }

  private S(z: number) { return this.F / (this.F + z); }
  private Y(z: number) { return this.hz + (this.base - this.hz) * this.S(z); }
  private X(lane: number, z: number) { return this.W / 2 + lane * this.LW * this.S(z); }
  private fog(z: number) { return z <= 8 ? 0 : Math.min(0.84, 1 - Math.exp(-(z - 8) * 0.024)); }

  private poly(...coords: number[]) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(coords[0], coords[1]);
    for (let i = 2; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1]);
    ctx.closePath();
    ctx.fill();
  }

  private roundedRect(x: number, y: number, w: number, h: number, r: number) {
    const ctx = this.ctx;
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.fill();
  }

  private circle(x: number, y: number, r: number) {
    this.ctx.beginPath();
    this.ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    this.ctx.fill();
  }

  spawnDust(laneX: number, jy: number, count = 3, isSlide = false) {
    const x = this.W / 2 + laneX * this.LW;
    const y = this.base - jy * this.LW;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 26,
        y: y - Math.random() * 5,
        vx: (Math.random() - 0.5) * (isSlide ? 90 : 34),
        vy: -Math.random() * (isSlide ? 55 : 32) - 10,
        r: 3 + Math.random() * (isSlide ? 5 : 3.5),
        color: Math.random() < 0.5 ? 'rgba(220,195,170,' : 'rgba(185,160,145,',
        alpha: 0.6,
        life: 0.42,
        maxLife: 0.42,
        rot: 0,
        vrot: 0
      });
    }
  }

  spawnCoinBurst(laneX: number, jy: number) {
    const x = this.W / 2 + laneX * this.LW;
    const y = this.base - jy * this.LW - 45;
    const cols = ['#ffd700', '#ff9933', '#ffffff', '#ffeb3b'];
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 145;
      this.particles.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 3,
        color: cols[i % cols.length],
        alpha: 1,
        life: 0.5,
        maxLife: 0.5,
        rot: 0,
        vrot: 0
      });
    }
  }

  spawnExplosion(laneX: number, jy: number) {
    const x = this.W / 2 + laneX * this.LW;
    const y = this.base - jy * this.LW - 60;
    const cols = ['#ff9933', '#ffffff', '#1d4ed8', '#b91c1c', '#f59e0b'];
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 260;
      this.particles.push({
        kind: 'debris',
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 65,
        r: 3 + Math.random() * 5,
        color: cols[i % cols.length],
        alpha: 1,
        life: 0.8,
        maxLife: 0.8,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10
      });
    }
  }

  renderFrame(params: {
    dist: number;
    t: number;
    dt: number;
    speedRatio: number;
    px: number;
    jy: number;
    sl: number;
    tilt: number;
    run: number;
    shake: number;
    chaserX: number;
    chaserDist: number;
    objs: GameObject[];
    character: Character;
    theme: ThemeConfig;
    hasShield: boolean;
    hasBoots: boolean;
    hasJetpack: boolean;
    hasShieldBubble: boolean;
  }) {
    const {
      dist, t, dt, speedRatio, px, jy, sl, tilt, run, shake, chaserX, chaserDist, objs,
      character, theme, hasShield, hasBoots, hasJetpack, hasShieldBubble
    } = params;
    if (this.W <= 0 || this.H <= 0) this.resize();
    const ctx = this.ctx;
    const W = this.W, H = this.H, hz = this.hz, LW = this.LW;
    const sunX = W * 0.5 + Math.sin(t * 0.08) * W * 0.04;
    const sunY = hz * 0.86;

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * 32 * shake, (Math.random() - 0.5) * 32 * shake);
    }

    // Theme-driven sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, hz);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(0.55, theme.skyMid);
    skyGrad.addColorStop(1, theme.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-40, -40, W + 80, hz + 50);

    // Sun / moon corona & disc
    const sunOuter = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, LW * 2.2);
    sunOuter.addColorStop(0, theme.id === 'mumbai' ? 'rgba(210,238,252,0.85)' : 'rgba(255,244,214,0.95)');
    sunOuter.addColorStop(0.18, `${theme.fogCss}0.45)`);
    sunOuter.addColorStop(1, `${theme.fogCss}0)`);
    ctx.fillStyle = sunOuter;
    this.circle(sunX, sunY, LW * 2.2);
    ctx.fillStyle = theme.sunColor;
    this.circle(sunX, sunY, Math.max(15, LW * 0.18));

    // Drifting clouds
    for (const c of this.clouds) {
      const cx = ((c.x + t * c.speed) % 1.3 - 0.15) * W;
      const cy = c.y * hz;
      const cw = c.w * W;
      const ch = c.h * hz;
      const cGrad = ctx.createLinearGradient(cx, cy - ch, cx, cy + ch);
      cGrad.addColorStop(0, `rgba(68,42,74,${c.alpha * 0.7})`);
      cGrad.addColorStop(1, `rgba(255,210,128,${c.alpha})`);
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.5, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant mountain peaks & layered skyline silhouette
    if (theme.id === 'himalaya') {
      for (let i = 0; i < 9; i++) {
        const px = (i / 8) * W;
        const pw = W * 0.22;
        const ph = hz * (0.48 + ((i * 5) % 4) * 0.12);
        const mg = ctx.createLinearGradient(px, hz - ph, px, hz);
        mg.addColorStop(0, '#94a3b8');
        mg.addColorStop(0.55, '#475569');
        mg.addColorStop(1, '#1e293b');
        ctx.fillStyle = mg;
        this.poly(px - pw * 0.55, hz, px, hz - ph, px + pw * 0.55, hz);
        ctx.fillStyle = 'rgba(248,250,252,0.9)';
        this.poly(px - pw * 0.19, hz - ph * 0.65, px, hz - ph, px + pw * 0.19, hz - ph * 0.65, px + pw * 0.06, hz - ph * 0.56, px - pw * 0.06, hz - ph * 0.56);
      }
    }
    for (const b of this.skyline) {
      const bx = b.x * W, bw = b.w * W, bh = b.h * hz;
      ctx.fillStyle =
        theme.id === 'cyber'
          ? 'rgba(15,6,40,0.82)'
          : theme.id === 'himalaya'
          ? 'rgba(51,65,85,0.48)'
          : 'rgba(58,34,62,0.58)';
      ctx.fillRect(bx, hz - bh, bw, bh + 4);
      if (theme.id === 'cyber') {
        ctx.strokeStyle = 'rgba(0,245,212,0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, hz - bh, bw, bh + 2);
      }
      if (b.dome) {
        ctx.beginPath();
        ctx.arc(bx + bw / 2, hz - bh, bw * 0.36, Math.PI, 0);
        ctx.fill();
      }
      if (b.spire) ctx.fillRect(bx + bw * 0.46, hz - bh * 1.45, Math.max(2, bw * 0.08), bh * 0.45);
      // Tiny distant lit city windows
      if (bh > 22 && bw > 14) {
        ctx.fillStyle = theme.id === 'cyber' ? 'rgba(0,245,212,0.55)' : 'rgba(255,224,148,0.45)';
        for (let wy = 8; wy < bh - 8; wy += 10) {
          for (let wx = 4; wx < bw - 5; wx += 8) {
            if (((Math.round(bx) + wx + wy) % 3) === 0) ctx.fillRect(bx + wx, hz - bh + wy, 3, 4);
          }
        }
      }
    }

    // Horizon volumetric god rays
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = -3; i <= 3; i++) {
      const spread = i * 0.19 + Math.sin(t * 0.25 + i) * 0.02;
      const botX = sunX + spread * W * 0.85;
      const rg = ctx.createLinearGradient(sunX, sunY, botX, hz + H * 0.22);
      rg.addColorStop(0, 'rgba(255,224,156,0.08)');
      rg.addColorStop(1, 'rgba(255,180,100,0)');
      ctx.fillStyle = rg;
      this.poly(sunX - 8, sunY, sunX + 8, sunY, botX + 64, hz + H * 0.22, botX - 64, hz + H * 0.22);
    }
    ctx.restore();

    // Ground & side structures (theme-aware terrain)
    const groundGrad = ctx.createLinearGradient(0, hz, 0, H);
    if (theme.id === 'himalaya') {
      groundGrad.addColorStop(0, '#cbd5e1');
      groundGrad.addColorStop(0.32, '#94a3b8');
      groundGrad.addColorStop(1, '#334155');
    } else if (theme.id === 'mumbai') {
      groundGrad.addColorStop(0, '#2c414d');
      groundGrad.addColorStop(0.32, '#18262e');
      groundGrad.addColorStop(1, '#091016');
    } else if (theme.id === 'cyber') {
      groundGrad.addColorStop(0, '#210f4a');
      groundGrad.addColorStop(0.32, '#0f0829');
      groundGrad.addColorStop(1, '#040112');
    } else {
      groundGrad.addColorStop(0, '#5a3a46');
      groundGrad.addColorStop(0.28, '#2d2030');
      groundGrad.addColorStop(1, '#100c16');
    }
    ctx.fillStyle = groundGrad;
    ctx.fillRect(-40, hz, W + 80, H - hz + 50);

    const pal = theme.buildingCss;
    for (let k = 22; k >= 0; k--) {
      const zz = k * 8 - (dist % 8);
      if (zz < -5) continue;
      const idx = Math.floor(dist / 8) + k;
      const f = this.fog(zz);
      for (const sd of [-1, 1]) {
        const hash = Math.imul(idx * 2 + (sd > 0 ? 1 : 0), 2654435761) >>> 0;
        const s = this.S(zz);
        const bw = (1.42 + ((hash >>> 3) & 3) * 0.3) * LW * s;
        const bh = (1.85 + ((hash >>> 5) & 7) * 0.35) * LW * s;
        const x = this.X(sd * 2.88, zz);
        const y = this.Y(zz);
        const p = pal[(hash >>> 8) % pal.length];
        const bg = ctx.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0);
        bg.addColorStop(0, sunX > x ? p.side : p.rim);
        bg.addColorStop(0.5, p.front);
        bg.addColorStop(1, sunX > x ? p.rim : p.side);
        ctx.fillStyle = bg;
        ctx.fillRect(x - bw / 2, y - bh, bw, bh);
        // Snow cap on rooftops in Himalaya Snow
        if (theme.id === 'himalaya') {
          ctx.fillStyle = 'rgba(248,250,252,0.88)';
          ctx.fillRect(x - bw / 2 - 1, y - bh - 2 * s, bw + 2, Math.max(2, 6 * s));
        }
        if (hash & 1) {
          ctx.beginPath();
          ctx.arc(x, y - bh, bw * 0.42, Math.PI, 0);
          ctx.fill();
        }
        const winW = bw * 0.18, winH = bh * 0.2;
        ctx.fillStyle = ((hash >>> 12) & 3) === 0 ? (theme.id === 'cyber' ? '#00f5d4' : '#ffd888') : 'rgba(22,14,34,0.82)';
        ctx.fillRect(x - bw * 0.30, y - bh * 0.72, winW, winH);
        ctx.fillRect(x + bw * 0.12, y - bh * 0.72, winW, winH);
        if (f > 0.02) {
          ctx.fillStyle = `${theme.fogCss}${f * 0.72})`;
          ctx.fillRect(x - bw / 2, y - bh, bw, bh);
        }

        // Trackside trees (pine in snow, palm in sunset/monsoon, glowing pylon in neon)
        if ((idx + (sd > 0 ? 1 : 0)) % 2 === 0 && zz > 1) {
          const tx = this.X(sd * 2.15, zz);
          if (theme.id === 'himalaya') {
            const th = 1.45 * LW * s;
            const tw = 0.46 * LW * s;
            ctx.fillStyle = '#3b2f2f';
            ctx.fillRect(tx - tw * 0.1, y - th * 0.25, tw * 0.2, th * 0.25);
            ctx.fillStyle = '#1e3a2f';
            this.poly(tx - tw, y - th * 0.2, tx, y - th, tx + tw, y - th * 0.2);
            ctx.fillStyle = 'rgba(248,250,252,0.85)';
            this.poly(tx - tw * 0.52, y - th * 0.58, tx, y - th, tx + tw * 0.52, y - th * 0.58);
          } else if (theme.id === 'cyber') {
            ctx.fillStyle = 'rgba(0,245,212,0.75)';
            ctx.fillRect(tx - 1.5, y - 1.2 * LW * s, Math.max(2, 3 * s), 1.2 * LW * s);
          } else {
            const th = 1.55 * LW * s;
            ctx.fillStyle = '#3a2b28';
            ctx.fillRect(tx - Math.max(1.5, 4 * s), y - th, Math.max(3, 8 * s), th);
            ctx.fillStyle = theme.id === 'mumbai' ? '#1f5246' : '#2f5d38';
            this.circle(tx, y - th, 0.34 * LW * s);
            this.circle(tx - 0.18 * LW * s, y - th * 0.9, 0.24 * LW * s);
            this.circle(tx + 0.18 * LW * s, y - th * 0.9, 0.24 * LW * s);
          }
        }
      }
    }

    // Track ballast & flecks (snow-dusted or wet monsoon sheen)
    const ballastGrad = ctx.createLinearGradient(0, hz, 0, H);
    if (theme.id === 'himalaya') {
      ballastGrad.addColorStop(0, '#cbd5e1');
      ballastGrad.addColorStop(0.4, '#64748b');
      ballastGrad.addColorStop(1, '#334155');
    } else if (theme.id === 'mumbai') {
      ballastGrad.addColorStop(0, '#5a6e7c');
      ballastGrad.addColorStop(0.4, '#293540');
      ballastGrad.addColorStop(1, '#111820');
    } else {
      ballastGrad.addColorStop(0, '#806466');
      ballastGrad.addColorStop(0.4, '#413740');
      ballastGrad.addColorStop(1, '#1d1920');
    }
    ctx.fillStyle = ballastGrad;
    this.poly(this.X(-2.25, 320), this.Y(320), this.X(2.25, 320), this.Y(320), this.X(2.25, -6), this.Y(-6), this.X(-2.25, -6), this.Y(-6));
    const fShift = dist % 16;
    for (let rep = 0; rep < 3; rep++) {
      for (const fl of this.ballastFlecks) {
        const zz = rep * 16 + fl.zOffset - fShift;
        if (zz < -2 || zz > 44) continue;
        const s = this.S(zz);
        const sz = Math.max(0.8, fl.size * LW * s);
        ctx.fillStyle = fl.tone > 0.5 ? `rgba(210,195,180,${(1 - zz / 46) * 0.34})` : `rgba(18,14,22,${(1 - zz / 46) * 0.28})`;
        ctx.fillRect(this.X(fl.laneOffset, zz), this.Y(zz), sz * 1.4, sz);
      }
    }

    // Beveled concrete sleepers with steel tie plates & frosted snow option
    for (let k = 0; k < 46; k++) {
      const zz = k * 2.5 - (dist % 2.5);
      if (zz < -5) continue;
      const s = this.S(zz);
      const sx = this.X(-1.78, zz), sy = this.Y(zz) - 0.095 * LW * s;
      const sw = 3.56 * LW * s, sh = 0.125 * LW * s;
      const f = this.fog(zz);
      ctx.fillStyle = `rgba(0,0,0,${0.48 * (1 - f)})`;
      ctx.fillRect(sx, sy + sh * 0.72, sw, sh * 0.42);
      ctx.fillStyle = theme.id === 'himalaya' ? '#b8c4d0' : '#928588';
      ctx.fillRect(sx, sy, sw, sh * 0.78);
      ctx.fillStyle =
        theme.id === 'himalaya'
          ? `rgba(255,255,255,${0.65 * (1 - f)})`
          : `rgba(255,214,154,${0.38 * (1 - f)})`;
      ctx.fillRect(sx, sy, sw, Math.max(1.5, sh * 0.2));
      if (zz < 26) {
        ctx.fillStyle = '#334155';
        for (const lane of [-1, 0, 1]) {
          for (const ro of [-0.24, 0.24]) {
            const rx = this.X(lane + ro, zz);
            ctx.fillRect(rx - 3.5 * s, sy + 1, Math.max(2, 7 * s), Math.max(2, sh * 0.65));
          }
        }
      }
    }

    // Overhead catenary wires converging smoothly toward the horizon
    ctx.strokeStyle = 'rgba(30,24,42,0.55)';
    ctx.lineWidth = 1.3;
    for (const lane of [-1, 0, 1]) {
      const xf = this.X(lane, 260), yf = this.Y(260) - 2.6 * LW * this.S(260);
      const xn = this.X(lane, -6), yn = this.Y(-6) - 2.6 * LW * this.S(-6);
      ctx.beginPath(); ctx.moveTo(xf, yf); ctx.lineTo(xn, yn); ctx.stroke();
    }

    // Brushed steel rails (glossy wet sheen in Monsoon Mumbai / Himalaya / Cyber)
    for (const lane of [-1, 0, 1]) {
      for (const ro of [-0.24, 0.24]) {
        const xf = this.X(lane + ro, 300), yf = this.Y(300), xn = this.X(lane + ro, -6), yn = this.Y(-6);
        ctx.lineWidth = 7.5; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath(); ctx.moveTo(xf, yf + 1.5); ctx.lineTo(xn, yn + 2); ctx.stroke();
        const rg = ctx.createLinearGradient(xf, yf, xn, yn);
        if (theme.wetRails) {
          rg.addColorStop(0, '#bae6fd'); rg.addColorStop(0.5, '#f0f9ff'); rg.addColorStop(1, '#7dd3fc');
        } else {
          rg.addColorStop(0, '#ffe8b8'); rg.addColorStop(0.45, '#e2e8f0'); rg.addColorStop(1, '#cbd5e1');
        }
        ctx.lineWidth = theme.wetRails ? 3.8 : 3.2; ctx.strokeStyle = rg;
        ctx.beginPath(); ctx.moveTo(xf, yf - 1.5); ctx.lineTo(xn, yn - 2); ctx.stroke();
      }
    }

    // OHE masts, warm lanterns & optional Fiesta bunting
    for (let k = 12; k >= 0; k--) {
      const zz = k * 14 - (dist % 14);
      if (zz < -5) continue;
      const s = this.S(zz), y = this.Y(zz), top = y - 2.85 * LW * s, pw = Math.max(2, 0.08 * LW * s);
      const f = this.fog(zz);
      const xL = this.X(-2.05, zz), xR = this.X(2.05, zz);
      ctx.fillStyle = '#261e30';
      ctx.fillRect(xL - pw / 2, top, pw, y - top);
      ctx.fillRect(xR - pw / 2, top, pw, y - top);
      ctx.strokeStyle = '#261e30'; ctx.lineWidth = Math.max(1.5, 0.07 * LW * s);
      ctx.beginPath(); ctx.moveTo(xL, top + 0.16 * LW * s); ctx.lineTo(xR, top + 0.16 * LW * s); ctx.stroke();
      if (theme.bunting) {
        const flags = 8;
        const flagCols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#f15bb5'];
        for (let fi = 0; fi < flags; fi++) {
          const fx = xL + ((xR - xL) * (fi + 0.5)) / flags;
          const fy = top + 0.18 * LW * s;
          const fh = 0.24 * LW * s;
          const fw = (xR - xL) / (flags * 1.4);
          ctx.fillStyle = flagCols[(fi + k) % flagCols.length];
          this.poly(fx - fw / 2, fy, fx + fw / 2, fy, fx, fy + fh);
        }
      }
      // Classic Indian Railway yellow station signboard on every 3rd gantry
      if ((k + Math.floor(dist / 14)) % 3 === 0 && zz > 6) {
        const bw = (xR - xL) * 0.42;
        const bh = Math.max(8, 0.26 * LW * s);
        const bx = (xL + xR) / 2 - bw / 2;
        const by = top + 0.04 * LW * s;
        ctx.fillStyle = '#facc15';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = Math.max(1, 1.5 * s);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = '#0f172a';
        ctx.font = `bold ${Math.max(6, bh * 0.56)}px "Titan One", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(theme.stationName, (xL + xR) / 2, by + bh / 2 + 0.5);
      }
      const lampY = top + 0.24 * LW * s;
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (const lane of [-1, 0, 1]) {
        const lx = this.X(lane, zz), lr = 0.045 * LW * s;
        const glow = ctx.createRadialGradient(lx, lampY, lr * 0.2, lx, lampY, lr * 4.5);
        glow.addColorStop(0, `rgba(255,245,200,${0.8 * (1 - f * 0.3)})`);
        glow.addColorStop(1, 'rgba(255,160,60,0)');
        ctx.fillStyle = glow; this.circle(lx, lampY, lr * 4.5);
      }
      ctx.restore();
    }

    // Soft distance fog wash (kept gentle so distant trains remain crisp)
    const gFog = ctx.createLinearGradient(0, hz, 0, hz + (H - hz) * 0.34);
    gFog.addColorStop(0, `${theme.fogCss}0.38)`);
    gFog.addColorStop(1, `${theme.fogCss}0)`);
    ctx.fillStyle = gFog;
    ctx.fillRect(-40, hz, W + 80, (H - hz) * 0.34);

    // Render sorted obstacles
    const sorted = [...objs].sort((a, b) => b.z - a.z);
    for (const o of sorted) this.renderObject(o, t, theme);

    // Render player with responsive lean, jetpack & shield bubble
    this.renderPlayer(px, jy, sl, tilt, run, t, character, hasShield, hasBoots, hasJetpack, hasShieldBubble);

    // Subtle trailing TT Inspector torch indicator when chaser is close
    if (chaserDist < 4.0) {
      const cx = this.W / 2 + chaserX * LW;
      const cy = this.base + Math.min(34, (chaserDist - 1.2) * 14);
      const glow = ctx.createRadialGradient(cx, cy - 12, 2, cx, cy - 12, 26);
      glow.addColorStop(0, Math.sin(t * 14) > 0 ? 'rgba(254,240,138,0.85)' : 'rgba(56,189,248,0.85)');
      glow.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = glow; this.circle(cx, cy - 12, 26);
      ctx.restore();
    }

    // Theme Weather Overlay (Realistic Rain + Splash Ripples / Soft Snow / Confetti / Neon / Kites)
    if (theme.weather === 'rain') {
      ctx.save();
      for (let i = 0; i < this.weatherItems.length; i++) {
        const w = this.weatherItems[i];
        const depth = 0.55 + (i % 3) * 0.35;
        const rx = ((w.x + t * (0.14 + 0.08 * depth)) % 1.15 - 0.08) * W;
        const ry = ((w.y + t * (1.25 + w.speed * depth)) % 1.12 - 0.06) * H;
        ctx.strokeStyle = `rgba(205,236,255,${0.25 + depth * 0.25})`;
        ctx.lineWidth = 0.9 + depth * 0.7;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7 * depth, ry + 26 * depth);
        ctx.stroke();
      }
      // Track ground splash ripples during Monsoon
      for (let i = 0; i < 18; i++) {
        const w = this.weatherItems[i];
        const phase = (t * 2.1 + w.phase) % 1;
        const sx = W * 0.2 + w.x * W * 0.6;
        const sy = hz + (H - hz) * (0.35 + (w.y * 0.62));
        ctx.strokeStyle = `rgba(224,242,254,${(1 - phase) * 0.45})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 3 + phase * 16, 1 + phase * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (theme.weather === 'confetti') {
      for (const w of this.weatherItems) {
        const cx = ((w.x + Math.sin(t * 1.4 + w.phase) * 0.04) % 1) * W;
        const cy = ((w.y + t * w.speed * 0.25) % 1) * H;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 3 + w.phase);
        ctx.fillStyle = w.color;
        ctx.globalAlpha = 0.78;
        ctx.fillRect(-w.size * 0.5, -w.size * 0.3, w.size, w.size * 0.6);
        ctx.restore();
      }
    } else if (theme.weather === 'snow') {
      ctx.save();
      for (let i = 0; i < this.weatherItems.length; i++) {
        const w = this.weatherItems[i];
        const depth = 0.55 + (i % 3) * 0.35;
        const sx = ((w.x + Math.sin(t * (0.7 + depth * 0.35) + w.phase) * 0.05) % 1) * W;
        const sy = ((w.y + t * w.speed * 0.19 * depth) % 1) * H;
        const sr = Math.max(2.2, w.size * 0.85 * depth);
        const sg = ctx.createRadialGradient(sx, sy, 0.2, sx, sy, sr);
        sg.addColorStop(0, 'rgba(255,255,255,0.95)');
        sg.addColorStop(0.5, 'rgba(235,246,255,0.62)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sg;
        this.circle(sx, sy, sr);
      }
      ctx.restore();
    } else if (theme.weather === 'neon') {
      const neonCols = ['#00f5d4', '#f72585', '#4cc9f0', '#fee440'];
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < this.weatherItems.length; i++) {
        const w = this.weatherItems[i];
        const nx = ((w.x + Math.cos(t * 1.1 + w.phase) * 0.035) % 1) * W;
        const ny = (1 - ((w.y + t * w.speed * 0.18) % 1)) * H;
        const col = neonCols[i % neonCols.length];
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.72;
        this.circle(nx, ny, Math.max(1.8, w.size * 0.55));
      }
      ctx.restore();
    } else {
      // Sunset Delhi drifting kites (patang)
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const kx = (0.18 + i * 0.21 + Math.sin(t * 0.45 + i * 1.7) * 0.04) * W;
        const ky = (0.1 + (i % 2) * 0.08 + Math.cos(t * 0.6 + i) * 0.025) * H;
        const ks = 8 + (i % 2) * 3;
        ctx.fillStyle = ['#ff9933', '#ef4444', '#facc15', '#10b981'][i];
        this.poly(kx, ky - ks, kx + ks * 0.85, ky, kx, ky + ks, kx - ks * 0.85, ky);
      }
      ctx.restore();
    }

    // Update & render 2D particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.alpha = p.life / p.maxLife;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'debris') { p.vy += 380 * dt; p.rot += p.vrot * dt; }
      if (p.kind === 'dust') {
        p.r *= 1 + 0.6 * dt;
        const dg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.5);
        dg.addColorStop(0, p.color + (p.alpha * 0.5) + ')');
        dg.addColorStop(1, p.color + '0)');
        ctx.fillStyle = dg; this.circle(p.x, p.y, p.r * 1.5);
      } else if (p.kind === 'spark') {
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color; this.circle(p.x, p.y, p.r * 1.6); ctx.restore();
      } else {
        ctx.save(); ctx.globalAlpha = p.alpha; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 1.5); ctx.restore();
      }
    }

    // Subtle lens flare + vignette + grain
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const st = ctx.createLinearGradient(sunX - W * 0.38, sunY, sunX + W * 0.38, sunY);
    st.addColorStop(0, 'rgba(255,198,120,0)'); st.addColorStop(0.5, 'rgba(255,228,174,0.16)'); st.addColorStop(1, 'rgba(255,198,120,0)');
    ctx.fillStyle = st; ctx.fillRect(sunX - W * 0.38, sunY - 2.5, W * 0.76, 5);
    ctx.restore();

    if (speedRatio > 0.25) {
      ctx.save();
      ctx.strokeStyle = `rgba(255,226,178,${(speedRatio - 0.25) * 0.16})`;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r1 = Math.min(W, H) * 0.44;
        const r2 = Math.max(W, H) * 0.72;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 + Math.cos(a) * r1, hz + H * 0.1 + Math.sin(a) * r1 * 0.7);
        ctx.lineTo(W * 0.5 + Math.cos(a) * r2, hz + H * 0.1 + Math.sin(a) * r2 * 0.7);
        ctx.stroke();
      }
      ctx.restore();
    }

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.35, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(6,4,12,0.36)');
    ctx.fillStyle = vig; ctx.fillRect(-40, -40, W + 80, H + 80);

    if (this.grainPattern) {
      ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = this.grainPattern; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    ctx.restore();
  }

  private renderObject(o: GameObject, t: number, theme: ThemeConfig) {
    const ctx = this.ctx, LW = this.LW;
    ctx.globalAlpha = o.z > 58 ? Math.max(0, (72 - o.z) / 14) : 1;
    const s = this.S(Math.max(o.z, 0.2)), x = this.X(o.l, Math.max(o.z, 0.2)), y = this.Y(Math.max(o.z, 0.2));
    const f = this.fog(o.z);

    if (o.t === 'train') {
      const z = Math.max(o.z, 0.2), z2 = z + o.len, s2 = this.S(z2), y2 = this.Y(z2);
      const w = LW * 0.88 * s, h = LW * 1.62 * s, h2 = LW * 1.62 * s2;
      const isV = o.trainType === 'vande_bharat';
      const isMoving = (o.speedBonus || 0) > 0;
      if (o.l !== 0) {
        const e = o.l < 0 ? 1 : -1;
        const xe = x + (e * w) / 2, xf = this.X(o.l + e * 0.44, z2);
        ctx.fillStyle = isV ? '#aeb8c6' : o.c ? '#6b221f' : '#143c6d';
        this.poly(xe, y, xe, y - h, xf, y2 - h2, xf, y2);
      }
      ctx.fillStyle = isV ? '#dbe2ea' : o.c ? '#c7aeb2' : '#aac0d8';
      this.poly(x - w / 2, y - h, x + w / 2, y - h, this.X(o.l + 0.44, z2), y2 - h2, this.X(o.l - 0.44, z2), y2 - h2);
      const fg = ctx.createLinearGradient(x - w / 2, y - h, x + w / 2, y);
      fg.addColorStop(0, isV ? '#c8d0da' : o.c ? '#782522' : '#143c6d');
      fg.addColorStop(0.5, isV ? '#eef1f5' : o.c ? '#ad3a34' : '#2466b0');
      fg.addColorStop(1, isV ? '#9aa5b5' : o.c ? '#631d1b' : '#11335c');
      ctx.fillStyle = fg;
      this.roundedRect(x - w / 2, y - h, w, h, w * 0.06);
      ctx.fillStyle = isV ? '#2563eb' : '#ea8929';
      ctx.fillRect(x - w / 2, y - h * 0.36, w, h * 0.1);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - w * 0.4, y - h * 0.92, w * 0.8, h * 0.36);
      // Diagonal glass specular reflection streak across windshield
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      this.poly(
        x - w * 0.32, y - h * 0.92,
        x - w * 0.14, y - h * 0.92,
        x - w * 0.28, y - h * 0.56,
        x - w * 0.39, y - h * 0.56
      );
      // Dual windshield wiper blades
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(1, 1.8 * s);
      ctx.beginPath();
      ctx.moveTo(x - w * 0.18, y - h * 0.57); ctx.lineTo(x - w * 0.08, y - h * 0.82);
      ctx.moveTo(x + w * 0.18, y - h * 0.57); ctx.lineTo(x + w * 0.28, y - h * 0.82);
      ctx.stroke();
      // Steel cowcatcher grille slats at lower bumper
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - w * 0.46, y - h * 0.1, w * 0.92, h * 0.1);
      ctx.fillStyle = '#94a3b8';
      for (let gi = -3; gi <= 3; gi++) {
        ctx.fillRect(x + gi * w * 0.11 - 1, y - h * 0.09, Math.max(1.2, 2.2 * s), h * 0.085);
      }
      // Subtle lit side passenger windows when viewing angled train side
      if (o.l !== 0) {
        const e = o.l < 0 ? 1 : -1;
        for (let wi = 0; wi < 3; wi++) {
          const tz = z + (o.len * (wi + 0.5)) / 3;
          const ts = this.S(tz);
          const wx = this.X(o.l + e * 0.44, tz);
          const wy = this.Y(tz) - LW * 1.15 * ts;
          ctx.fillStyle = (wi + (o.c || 0)) % 2 === 0 ? '#fde68a' : '#1e293b';
          ctx.fillRect(wx - 2.5 * ts, wy, Math.max(2, 5 * ts), Math.max(3, 0.28 * LW * ts));
        }
      }
      ctx.fillStyle = isV ? '#1e293b' : '#f8f4ec';
      ctx.font = `bold ${Math.max(6, 9 * s)}px "Titan One", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(isV ? 'VANDE BHARAT' : 'INDIAN RAILWAYS', x, y - h * 0.42);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const pulse = isMoving ? 1 + 0.38 * Math.sin(t * 14 + o.z) : 1;
      for (const lx of [x - w * 0.28, x + w * 0.28]) {
        const radius = w * 0.34 * pulse;
        const bg = ctx.createRadialGradient(lx, y - h * 0.18, 2, lx, y - h * 0.18, radius);
        bg.addColorStop(0, isMoving ? 'rgba(255,250,200,0.98)' : 'rgba(255,250,224,0.9)');
        bg.addColorStop(1, isMoving ? 'rgba(255,140,40,0)' : 'rgba(255,190,96,0)');
        ctx.fillStyle = bg; this.circle(lx, y - h * 0.18, radius);
      }
      ctx.restore();
      if (f > 0.04) {
        ctx.fillStyle = `${theme.fogCss}${f * 0.38})`;
        ctx.fillRect(x - w / 2, y - h, w, h);
      }
    } else if (o.t === 'low') {
      const w = LW * 0.88 * s, h = LW * 0.52 * s;
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - w * 0.46, y - h, w * 0.09, h);
      ctx.fillRect(x + w * 0.37, y - h, w * 0.09, h);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? '#c93832' : '#ebe4db';
        ctx.fillRect(x - w / 2 + (i * w) / 6, y - h, w / 6 + 0.5, h * 0.55);
      }
    } else if (o.t === 'high') {
      const w = LW * 0.88 * s;
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - w * 0.5, y - LW * 1.35 * s, w * 0.08, LW * 1.35 * s);
      ctx.fillRect(x + w * 0.42, y - LW * 1.35 * s, w * 0.08, LW * 1.35 * s);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? '#111827' : '#eab308';
        ctx.fillRect(x - w / 2 + (i * w) / 6, y - LW * 1.25 * s, w / 6 + 0.5, LW * 0.38 * s);
      }
    } else if (o.t === 'signal') {
      // Indian Railway Signal Post: striped pole + red/amber lamps
      const pw = Math.max(4, LW * 0.14 * s), ph = LW * 1.55 * s;
      const hw = Math.max(10, LW * 0.34 * s), hh = LW * 0.62 * s;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x - pw * 1.3, y - pw * 0.7, pw * 2.6, pw * 0.7);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f1f5f9' : '#1e293b';
        ctx.fillRect(x - pw / 2, y - ((i + 1) * ph) / 6, pw, ph / 6 + 0.5);
      }
      ctx.fillStyle = '#1f2937';
      this.roundedRect(x - hw / 2, y - ph - hh * 0.6, hw, hh, hw * 0.2);
      const redPulse = 0.72 + 0.28 * Math.sin(t * 7 + o.z);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const rg = ctx.createRadialGradient(x, y - ph - hh * 0.35, 1, x, y - ph - hh * 0.35, hw * 0.75);
      rg.addColorStop(0, `rgba(255,80,80,${redPulse})`); rg.addColorStop(1, 'rgba(255,40,40,0)');
      ctx.fillStyle = rg; this.circle(x, y - ph - hh * 0.35, hw * 0.75);
      ctx.restore();
      ctx.fillStyle = '#ef4444'; this.circle(x, y - ph - hh * 0.35, hw * 0.22);
      ctx.fillStyle = '#f59e0b'; this.circle(x, y - ph - hh * 0.08, hw * 0.2);
    } else if (o.t === 'mystery') {
      const sz = Math.max(12, 0.56 * LW * s);
      const cy = y - 0.65 * LW * s + Math.sin(t * 5.2 + o.z) * 5;
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const mg = ctx.createRadialGradient(x, cy, 2, x, cy, sz * 1.15);
      mg.addColorStop(0, 'rgba(250,204,21,0.8)'); mg.addColorStop(1, 'rgba(250,204,21,0)');
      ctx.fillStyle = mg; this.circle(x, cy, sz * 1.15);
      ctx.restore();
      ctx.fillStyle = '#facc15';
      this.roundedRect(x - sz / 2, cy - sz / 2, sz, sz, sz * 0.16);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(x - sz * 0.11, cy - sz / 2, sz * 0.22, sz);
      ctx.fillRect(x - sz / 2, cy - sz * 0.11, sz, sz * 0.22);
      ctx.fillStyle = '#fff';
      ctx.font = `900 ${Math.max(10, sz * 0.52)}px "Titan One", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', x, cy + 1);
    } else if (o.t === 'diamond') {
      const sz = Math.max(10, 0.34 * LW * s);
      const cy = y - (0.68 + (o.y || 0) * 0.9) * LW * s + Math.sin(t * 5.2 + o.z) * 5;
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const dg = ctx.createRadialGradient(x, cy, 2, x, cy, sz * 1.45);
      dg.addColorStop(0, 'rgba(56,189,248,0.92)'); dg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = dg; this.circle(x, cy, sz * 1.45);
      ctx.restore();
      const spin = 0.65 + 0.35 * Math.abs(Math.cos(t * 4 + o.z));
      ctx.fillStyle = '#38bdf8';
      this.poly(x, cy - sz * 1.15, x + sz * spin, cy, x, cy + sz * 1.15, x - sz * spin, cy);
      ctx.fillStyle = '#e0f2fe';
      this.poly(x, cy - sz * 0.72, x + sz * 0.48 * spin, cy - sz * 0.05, x, cy + sz * 0.15, x - sz * 0.48 * spin, cy - sz * 0.05);
    } else if (o.t === 'spring') {
      const rx = 0.44 * LW * s;
      const ry = 0.14 * LW * s;
      const bounce = Math.sin(t * 7.5 + o.z) * 3 * s;
      // Steel base & coils
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.ellipse(x, y, rx * 1.05, ry * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = Math.max(1.5, 2.5 * s);
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath(); ctx.ellipse(x, y - i * 0.08 * LW * s + bounce * 0.4, rx * 0.66, ry * 0.65, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // Glowing emerald trampoline disc
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const sg = ctx.createRadialGradient(x, y - 0.22 * LW * s + bounce, 2, x, y - 0.22 * LW * s + bounce, rx * 1.3);
      sg.addColorStop(0, 'rgba(52,211,153,0.85)'); sg.addColorStop(1, 'rgba(16,185,129,0)');
      ctx.fillStyle = sg; this.circle(x, y - 0.22 * LW * s + bounce, rx * 1.3);
      ctx.restore();
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.ellipse(x, y - 0.22 * LW * s + bounce, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a7f3d0'; ctx.lineWidth = Math.max(1.5, 2.2 * s);
      ctx.beginPath(); ctx.ellipse(x, y - 0.22 * LW * s + bounce, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (o.t === 'powerup') {
      const r = 0.28 * LW * s, cy = y - 0.7 * LW * s + Math.sin(t * 5 + o.z) * 4;
      ctx.fillStyle = o.color || '#ff9933'; this.circle(x, cy, r * 1.12);
      ctx.fillStyle = '#1e1138'; this.circle(x, cy, r * 0.9);
      ctx.font = `${Math.max(12, r * 1.12)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.icon || '⭐', x, cy + 1);
    } else {
      const r = 0.19 * LW * s, cy = y - (0.58 + (o.y || 0) * 0.95) * LW * s;
      const spin = 0.28 + 0.72 * Math.abs(Math.cos(t * 5 + o.z));
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      const cg = ctx.createLinearGradient(x - r, cy - r, x + r, cy + r);
      cg.addColorStop(0, '#c2820a'); cg.addColorStop(0.5, '#fff6c2'); cg.addColorStop(1, '#925b06');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(x, cy, r * spin, r, 0, 0, Math.PI * 2); ctx.fill();
      if (spin > 0.44) {
        ctx.fillStyle = '#6b4700'; ctx.font = `800 ${Math.max(8, r * 1.2)}px "Baloo 2", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('₹', x, cy + r * 0.05);
      }
    }
    ctx.globalAlpha = 1;
  }

  private renderPlayer(
    px: number,
    jy: number,
    sl: number,
    tilt: number,
    run: number,
    t: number,
    charConfig: Character,
    hasShield: boolean,
    hasBoots: boolean,
    hasJetpack: boolean,
    hasShieldBubble: boolean
  ) {
    const ctx = this.ctx, u = this.LW;
    const x = this.W / 2 + px * u, y = this.base - jy * u;
    const sw = jy > 0 ? 0.28 : Math.sin(run * 6) * 0.32;
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.18, 0.52 - jy * 0.22)})`;
    ctx.beginPath(); ctx.ellipse(x, this.base, 0.34 * u * Math.max(0.4, 1 - jy * 0.32), 0.08 * u, 0, 0, Math.PI * 2); ctx.fill();
    if (hasShield) {
      ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.ellipse(x, y + 0.02 * u, 0.35 * u, 0.09 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.save(); ctx.translate(x, y);
    if (sl > 0) {
      ctx.rotate(-1.2); ctx.translate(0.12 * u, 0);
    } else {
      ctx.rotate(tilt * 0.14);
    }
    if (hasJetpack) {
      // Twin thruster cylinders & animated flame plumes behind runner
      for (const sx of [-0.22 * u, 0.22 * u]) {
        ctx.fillStyle = '#0284c7';
        this.roundedRect(sx - 0.075 * u, -0.98 * u, 0.15 * u, 0.48 * u, 0.05 * u);
        const flameLen = (0.38 + Math.sin(t * 32 + sx) * 0.14) * u;
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        const fg = ctx.createLinearGradient(sx, -0.5 * u, sx, -0.5 * u + flameLen);
        fg.addColorStop(0, '#fef08a'); fg.addColorStop(0.5, '#38bdf8'); fg.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = fg;
        this.poly(sx - 0.08 * u, -0.5 * u, sx + 0.08 * u, -0.5 * u, sx, -0.5 * u + flameLen);
        ctx.restore();
      }
    }
    ctx.lineCap = 'round'; ctx.lineWidth = 0.14 * u; ctx.strokeStyle = charConfig.pantColor || '#f3efe4';
    for (const [cx, d] of [[-0.09, sw], [0.09, -sw]]) {
      ctx.beginPath(); ctx.moveTo(cx * u, -0.5 * u); ctx.lineTo((cx + d) * u, -0.06 * u); ctx.stroke();
      ctx.fillStyle = hasBoots ? '#22c55e' : '#2a1a10'; this.circle((cx + d) * u, -0.05 * u, hasBoots ? 0.095 * u : 0.08 * u);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect((cx + d) * u - 0.085 * u, -0.01 * u, 0.17 * u, 0.03 * u);
    }
    ctx.lineWidth = 0.1 * u; ctx.strokeStyle = '#d98a4e';
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * 0.22 * u, -0.95 * u); ctx.lineTo(sd * 0.24 * u + sd * sw * 0.38 * u, -0.62 * u); ctx.stroke();
    }
    // Flowing neck scarf trailing dynamically behind the runner
    ctx.fillStyle = '#facc15';
    const wave = Math.sin(t * 14) * 0.08 * u;
    this.poly(
      0.06 * u, -1.03 * u,
      0.16 * u, -1.01 * u,
      0.24 * u - tilt * 0.14 * u + wave, -0.66 * u,
      0.09 * u - tilt * 0.1 * u + wave, -0.69 * u
    );
    ctx.fillStyle = charConfig.shirtColor || '#ff9933';
    this.roundedRect(-0.21 * u, -1.04 * u, 0.42 * u, 0.58 * u, 0.12 * u);
    // Backpack with straps for crisp rear silhouette
    ctx.fillStyle = '#1e293b';
    this.roundedRect(-0.14 * u, -0.96 * u, 0.28 * u, 0.36 * u, 0.05 * u);
    ctx.strokeStyle = 'rgba(255,236,196,0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#c98a55'; this.circle(0, -1.2 * u, 0.16 * u);
    ctx.fillStyle = charConfig.capColor || '#138808';
    ctx.beginPath(); ctx.ellipse(0, -1.31 * u, 0.19 * u, 0.11 * u, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2ede4'; ctx.fillRect(-0.19 * u, -1.33 * u, 0.38 * u, 0.035 * u);
    if (hasShieldBubble) {
      const pulse = 1 + 0.05 * Math.sin(t * 6);
      ctx.save();
      const sg = ctx.createRadialGradient(0, -0.72 * u, 0.1 * u, 0, -0.72 * u, 0.78 * u * pulse);
      sg.addColorStop(0, 'rgba(192,132,252,0.08)');
      sg.addColorStop(0.75, 'rgba(168,85,247,0.28)');
      sg.addColorStop(1, 'rgba(233,213,255,0.72)');
      ctx.fillStyle = sg;
      this.circle(0, -0.72 * u, 0.78 * u * pulse);
      ctx.strokeStyle = 'rgba(216,180,254,0.85)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  afterDraw(cb: () => void): number {
    return window.setTimeout(cb, 16);
  }

  dispose() {
    this.particles = [];
  }
}
