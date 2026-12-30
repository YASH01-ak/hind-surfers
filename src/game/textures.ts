import * as THREE from 'three';

export interface ProceduralTextures {
  ballastColor: THREE.CanvasTexture;
  ballastBump: THREE.CanvasTexture;
  ballastRough: THREE.CanvasTexture;
  concreteColor: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  steelColor: THREE.CanvasTexture;
  steelRough: THREE.CanvasTexture;
  stuccoColor: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  stuccoRough: THREE.CanvasTexture;
  lowHazardColor: THREE.CanvasTexture;
  highHazardColor: THREE.CanvasTexture;
  coinFaceColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  skyEquirect: THREE.CanvasTexture;
  vandeLivery: THREE.CanvasTexture;
  rajdhaniRedLivery: THREE.CanvasTexture;
  rajdhaniBlueLivery: THREE.CanvasTexture;
  windowGlowColor: THREE.CanvasTexture;
  snowflakeTex: THREE.CanvasTexture;
  trainSideWindows: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const toDispose: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    toDispose.push(t);
    return t;
  };

  // 1. Railway Ballast Gravel (Albedo + Bump + Roughness)
  const bSize = 512;
  const [bColC, bCol] = makeCanvas(bSize, bSize);
  const [bBmpC, bBmp] = makeCanvas(bSize, bSize);
  const [bRghC, bRgh] = makeCanvas(bSize, bSize);
  const rBallast = seededRand(4217);

  bCol.fillStyle = '#3b3337';
  bCol.fillRect(0, 0, bSize, bSize);
  bBmp.fillStyle = '#555555';
  bBmp.fillRect(0, 0, bSize, bSize);
  bRgh.fillStyle = '#d8d8d8';
  bRgh.fillRect(0, 0, bSize, bSize);

  for (let i = 0; i < 4200; i++) {
    const x = rBallast() * bSize;
    const y = rBallast() * bSize;
    const rx = 2.5 + rBallast() * 6.5;
    const ry = 2.0 + rBallast() * 5.0;
    const rot = rBallast() * Math.PI;
    const shade = Math.floor(48 + rBallast() * 62);
    const warm = Math.floor((rBallast() - 0.35) * 18);

    const drawWrapped = (ctx: CanvasRenderingContext2D, fill: string) => {
      ctx.fillStyle = fill;
      for (const ox of [-bSize, 0, bSize]) {
        for (const oy of [-bSize, 0, bSize]) {
          if (x + ox < -14 || x + ox > bSize + 14 || y + oy < -14 || y + oy > bSize + 14) continue;
          ctx.save();
          ctx.translate(x + ox, y + oy);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.moveTo(-rx, -ry * 0.4);
          ctx.lineTo(-rx * 0.2, -ry);
          ctx.lineTo(rx, -ry * 0.3);
          ctx.lineTo(rx * 0.7, ry);
          ctx.lineTo(-rx * 0.8, ry * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    };

    drawWrapped(bCol, `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.4)}, ${shade - Math.floor(warm * 0.2)})`);
    const bVal = Math.floor(90 + rBallast() * 160);
    drawWrapped(bBmp, `rgb(${bVal},${bVal},${bVal})`);
    const rVal = Math.floor(175 + rBallast() * 72);
    drawWrapped(bRgh, `rgb(${rVal},${rVal},${rVal})`);
  }

  // Subtle dark oil/soot streaks down track centers
  for (const laneU of [0.18, 0.5, 0.82]) {
    const g = bCol.createLinearGradient((laneU - 0.1) * bSize, 0, (laneU + 0.1) * bSize, 0);
    g.addColorStop(0, 'rgba(18,14,16,0)');
    g.addColorStop(0.5, 'rgba(18,14,16,0.42)');
    g.addColorStop(1, 'rgba(18,14,16,0)');
    bCol.fillStyle = g;
    bCol.fillRect((laneU - 0.1) * bSize, 0, 0.2 * bSize, bSize);
  }

  const ballastColor = track(configureTexture(bColC, true, maxAnisotropy, 1, 14));
  const ballastBump = track(configureTexture(bBmpC, false, maxAnisotropy, 1, 14));
  const ballastRough = track(configureTexture(bRghC, false, maxAnisotropy, 1, 14));

  // 2. Weathered Concrete (Sleepers / Platforms / Posts)
  const cSize = 256;
  const [cColC, cCol] = makeCanvas(cSize, cSize);
  const [cBmpC, cBmp] = makeCanvas(cSize, cSize);
  const rConc = seededRand(883);
  cCol.fillStyle = '#8b837e';
  cCol.fillRect(0, 0, cSize, cSize);
  cBmp.fillStyle = '#808080';
  cBmp.fillRect(0, 0, cSize, cSize);

  for (let i = 0; i < 2400; i++) {
    const x = rConc() * cSize;
    const y = rConc() * cSize;
    const sz = 1 + rConc() * 4;
    const v = Math.floor(96 + rConc() * 68);
    cCol.fillStyle = `rgba(${v + 4}, ${v}, ${v - 4}, 0.28)`;
    cCol.fillRect(x, y, sz, sz);
    const bv = Math.floor(60 + rConc() * 140);
    cBmp.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    cBmp.fillRect(x, y, sz, sz);
  }
  const concreteColor = track(configureTexture(cColC, true, maxAnisotropy, 1, 1));
  const concreteBump = track(configureTexture(cBmpC, false, maxAnisotropy, 1, 1));

  // 3. Brushed Steel / Rail Head
  const sSize = 256;
  const [sColC, sCol] = makeCanvas(sSize, sSize);
  const [sRghC, sRgh] = makeCanvas(sSize, sSize);
  const rSteel = seededRand(301);
  sCol.fillStyle = '#aeb6bf';
  sCol.fillRect(0, 0, sSize, sSize);
  sRgh.fillStyle = '#555555';
  sRgh.fillRect(0, 0, sSize, sSize);
  for (let i = 0; i < 420; i++) {
    const x = rSteel() * sSize;
    const w = 1 + rSteel() * 2;
    const v = Math.floor(150 + rSteel() * 75);
    sCol.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
    sCol.fillRect(x, 0, w, sSize);
    const rv = Math.floor(42 + rSteel() * 92);
    sRgh.fillStyle = `rgba(${rv},${rv},${rv},0.45)`;
    sRgh.fillRect(x, 0, w, sSize);
  }
  const steelColor = track(configureTexture(sColC, true, maxAnisotropy, 1, 6));
  const steelRough = track(configureTexture(sRghC, false, maxAnisotropy, 1, 6));

  // 4. Troweled Indian Stucco / Plaster Wall
  const pSize = 256;
  const [pColC, pCol] = makeCanvas(pSize, pSize);
  const [pBmpC, pBmp] = makeCanvas(pSize, pSize);
  const [pRghC, pRgh] = makeCanvas(pSize, pSize);
  const rStucco = seededRand(1999);
  pCol.fillStyle = '#e5ddd3';
  pCol.fillRect(0, 0, pSize, pSize);
  pBmp.fillStyle = '#808080';
  pBmp.fillRect(0, 0, pSize, pSize);
  pRgh.fillStyle = '#d4d4d4';
  pRgh.fillRect(0, 0, pSize, pSize);

  // Grime gradient from bottom edge upward
  const grime = pCol.createLinearGradient(0, pSize * 0.55, 0, pSize);
  grime.addColorStop(0, 'rgba(60,48,40,0)');
  grime.addColorStop(1, 'rgba(42,32,26,0.34)');
  pCol.fillStyle = grime;
  pCol.fillRect(0, pSize * 0.55, pSize, pSize * 0.45);

  for (let i = 0; i < 1600; i++) {
    const x = rStucco() * pSize;
    const y = rStucco() * pSize;
    const r = 2 + rStucco() * 8;
    const v = Math.floor(195 + rStucco() * 55);
    pCol.fillStyle = `rgba(${v},${v - 5},${v - 10},0.16)`;
    pCol.beginPath();
    pCol.arc(x, y, r, 0, Math.PI * 2);
    pCol.fill();
    const bv = Math.floor(80 + rStucco() * 110);
    pBmp.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    pBmp.beginPath();
    pBmp.arc(x, y, r * 0.8, 0, Math.PI * 2);
    pBmp.fill();
    const rv = Math.floor(180 + rStucco() * 68);
    pRgh.fillStyle = `rgba(${rv},${rv},${rv},0.22)`;
    pRgh.fillRect(x, y, r, r);
  }
  const stuccoColor = track(configureTexture(pColC, true, maxAnisotropy, 1, 1));
  const stuccoBump = track(configureTexture(pBmpC, false, maxAnisotropy, 1, 1));
  const stuccoRough = track(configureTexture(pRghC, false, maxAnisotropy, 1, 1));

  // 5. Hazard Barrier Textures (Weathered retro-reflective paint)
  const makeHazard = (a: string, b: string, diagonal: boolean): THREE.CanvasTexture => {
    const [hc, hctx] = makeCanvas(512, 128);
    hctx.fillStyle = a;
    hctx.fillRect(0, 0, 512, 128);
    hctx.fillStyle = b;
    const stripeW = 64;
    for (let x = -128; x < 640; x += stripeW * 2) {
      hctx.beginPath();
      if (diagonal) {
        hctx.moveTo(x, 0);
        hctx.lineTo(x + stripeW, 0);
        hctx.lineTo(x + stripeW - 44, 128);
        hctx.lineTo(x - 44, 128);
      } else {
        hctx.rect(x, 0, stripeW, 128);
      }
      hctx.closePath();
      hctx.fill();
    }
    // Edge wear & grime
    const r = seededRand(diagonal ? 71 : 37);
    for (let i = 0; i < 420; i++) {
      hctx.fillStyle = r() > 0.5 ? 'rgba(20,16,14,0.18)' : 'rgba(255,255,255,0.12)';
      hctx.fillRect(r() * 512, r() * 128, 2 + r() * 8, 1 + r() * 4);
    }
    hctx.strokeStyle = 'rgba(0,0,0,0.45)';
    hctx.lineWidth = 8;
    hctx.strokeRect(0, 0, 512, 128);
    return track(configureTexture(hc, true, maxAnisotropy, 1, 1));
  };
  const lowHazardColor = makeHazard('#ebe5dc', '#b82a24', true);
  const highHazardColor = makeHazard('#eab308', '#141923', true);

  // 6. Gold Rupee Coin Face (₹)
  const [cnC, cn] = makeCanvas(256, 256);
  const cnGrad = cn.createRadialGradient(128, 128, 12, 128, 128, 128);
  cnGrad.addColorStop(0, '#fff2a6');
  cnGrad.addColorStop(0.55, '#f4bc24');
  cnGrad.addColorStop(0.85, '#c98a0b');
  cnGrad.addColorStop(1, '#8a5804');
  cn.fillStyle = cnGrad;
  cn.fillRect(0, 0, 256, 256);
  cn.strokeStyle = '#925b06';
  cn.lineWidth = 14;
  cn.beginPath();
  cn.arc(128, 128, 108, 0, Math.PI * 2);
  cn.stroke();
  cn.strokeStyle = '#ffe580';
  cn.lineWidth = 4;
  cn.beginPath();
  cn.arc(128, 128, 94, 0, Math.PI * 2);
  cn.stroke();
  cn.fillStyle = '#6f4200';
  cn.font = 'bold 138px "Baloo 2", sans-serif';
  cn.textAlign = 'center';
  cn.textBaseline = 'middle';
  cn.fillText('₹', 128, 136);
  const coinFaceColor = track(configureTexture(cnC, true, maxAnisotropy, 1, 1));
  coinFaceColor.wrapS = THREE.ClampToEdgeWrapping;
  coinFaceColor.wrapT = THREE.ClampToEdgeWrapping;

  // 7. Radial Contact AO Shadow
  const [shC, sh] = makeCanvas(128, 128);
  const sg = sh.createRadialGradient(64, 64, 6, 64, 64, 64);
  sg.addColorStop(0, 'rgba(0,0,0,0.72)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  sh.fillStyle = sg;
  sh.fillRect(0, 0, 128, 128);
  const contactShadow = track(configureTexture(shC, true, maxAnisotropy, 1, 1));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 8. Golden-Hour Sunset Sky Equirectangular Map
  const [skyC, sky] = makeCanvas(512, 256);
  const skyG = sky.createLinearGradient(0, 0, 0, 256);
  skyG.addColorStop(0.0, '#141732');   // Cool deep zenith
  skyG.addColorStop(0.24, '#362752');  // Muted twilight violet
  skyG.addColorStop(0.41, '#8c3f4d');  // Warm rose-crimson
  skyG.addColorStop(0.50, '#e39058');  // Horizon scatter (matches FogExp2)
  skyG.addColorStop(0.56, '#f4ba78');  // Golden band
  skyG.addColorStop(0.68, '#5a3a35');  // Ground warm bounce
  skyG.addColorStop(1.0, '#1b141a');   // Lower ground
  sky.fillStyle = skyG;
  sky.fillRect(0, 0, 512, 256);

  // Subtle painted stratus cloud wisps across upper hemisphere
  const rSky = seededRand(505);
  for (let i = 0; i < 28; i++) {
    const cx = rSky() * 512;
    const cy = 48 + rSky() * 72;
    const cw = 36 + rSky() * 88;
    const ch = 4 + rSky() * 10;
    const cg = sky.createLinearGradient(cx, cy - ch, cx, cy + ch);
    cg.addColorStop(0, 'rgba(65,42,72,0.18)');
    cg.addColorStop(0.65, 'rgba(235,148,92,0.22)');
    cg.addColorStop(1, 'rgba(255,214,136,0.28)');
    sky.fillStyle = cg;
    sky.beginPath();
    sky.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
    sky.fill();
  }
  const skyEquirect = track(new THREE.CanvasTexture(skyC));
  skyEquirect.colorSpace = THREE.SRGBColorSpace;
  skyEquirect.mapping = THREE.EquirectangularReflectionMapping;
  skyEquirect.needsUpdate = true;

  // 9. Train Livery Nameplate Textures
  const makeLivery = (base: string, stripe: string, text: string, textCol: string): THREE.CanvasTexture => {
    const [lc, lctx] = makeCanvas(512, 256);
    lctx.fillStyle = base;
    lctx.fillRect(0, 0, 512, 256);
    // Panel seam lines
    lctx.strokeStyle = 'rgba(0,0,0,0.14)';
    lctx.lineWidth = 3;
    lctx.strokeRect(18, 12, 476, 232);
    lctx.beginPath();
    lctx.moveTo(256, 12);
    lctx.lineTo(256, 244);
    lctx.stroke();
    // Accent livery stripe
    lctx.fillStyle = stripe;
    lctx.fillRect(0, 148, 512, 44);
    lctx.fillStyle = 'rgba(255,255,255,0.22)';
    lctx.fillRect(0, 148, 512, 6);
    // Subtle weathering at lower edge
    const wg = lctx.createLinearGradient(0, 196, 0, 256);
    wg.addColorStop(0, 'rgba(0,0,0,0)');
    wg.addColorStop(1, 'rgba(0,0,0,0.28)');
    lctx.fillStyle = wg;
    lctx.fillRect(0, 196, 512, 60);
    // Crisp nameplate text
    lctx.fillStyle = textCol;
    lctx.font = 'bold 42px "Titan One", sans-serif';
    lctx.textAlign = 'center';
    lctx.textBaseline = 'middle';
    lctx.fillText(text, 256, 108);
    return track(configureTexture(lc, true, maxAnisotropy, 1, 1));
  };
  const vandeLivery = makeLivery('#dde3ea', '#1d4ed8', 'VANDE BHARAT', '#1e293b');
  const rajdhaniRedLivery = makeLivery('#922c28', '#ea8929', 'INDIAN RAILWAYS', '#f7efe3');
  const rajdhaniBlueLivery = makeLivery('#1c4e8a', '#ea8929', 'RAJDHANI EXP', '#f7efe3');

  // 10. Warm Building Window Grid Texture
  const [wc, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#181421';
  wctx.fillRect(0, 0, 256, 256);
  const wg = wctx.createLinearGradient(0, 0, 0, 256);
  wg.addColorStop(0, '#ffe8b0');
  wg.addColorStop(0.55, '#f0a642');
  wg.addColorStop(1, '#9e5c1f');
  wctx.fillStyle = wg;
  wctx.fillRect(18, 18, 220, 220);
  wctx.strokeStyle = '#2d2129';
  wctx.lineWidth = 12;
  wctx.beginPath();
  wctx.moveTo(128, 18);
  wctx.lineTo(128, 238);
  wctx.moveTo(18, 128);
  wctx.lineTo(238, 128);
  wctx.stroke();
  const windowGlowColor = track(configureTexture(wc, true, maxAnisotropy, 1, 1));
  windowGlowColor.wrapS = THREE.ClampToEdgeWrapping;
  windowGlowColor.wrapT = THREE.ClampToEdgeWrapping;

  // 11. Soft Feathered Snowflake Sprite Texture
  const [sfC, sfCtx] = makeCanvas(64, 64);
  const sfGrad = sfCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  sfGrad.addColorStop(0, 'rgba(255,255,255,1)');
  sfGrad.addColorStop(0.45, 'rgba(235,246,255,0.82)');
  sfGrad.addColorStop(0.8, 'rgba(210,235,255,0.22)');
  sfGrad.addColorStop(1, 'rgba(255,255,255,0)');
  sfCtx.fillStyle = sfGrad;
  sfCtx.fillRect(0, 0, 64, 64);
  const snowflakeTex = track(new THREE.CanvasTexture(sfC));
  snowflakeTex.colorSpace = THREE.SRGBColorSpace;
  snowflakeTex.needsUpdate = true;

  // 12. Train Side Passenger Windows Strip (lit + tinted glass bays with mullions)
  const [twC, twCtx] = makeCanvas(512, 128);
  twCtx.fillStyle = '#0d1524';
  twCtx.fillRect(0, 0, 512, 128);
  const rTw = seededRand(719);
  for (let i = 0; i < 6; i++) {
    const wx = 14 + i * 82;
    const isLit = rTw() > 0.32;
    const paneG = twCtx.createLinearGradient(wx, 18, wx, 110);
    if (isLit) {
      paneG.addColorStop(0, '#fff3c4');
      paneG.addColorStop(0.55, '#f6be60');
      paneG.addColorStop(1, '#7c5328');
    } else {
      paneG.addColorStop(0, '#273a55');
      paneG.addColorStop(0.5, '#121d2e');
      paneG.addColorStop(1, '#09101c');
    }
    twCtx.fillStyle = paneG;
    twCtx.fillRect(wx, 18, 66, 92);
    // Diagonal reflection streak
    twCtx.fillStyle = 'rgba(255,255,255,0.16)';
    twCtx.beginPath();
    twCtx.moveTo(wx + 8, 18);
    twCtx.lineTo(wx + 24, 18);
    twCtx.lineTo(wx + 6, 110);
    twCtx.lineTo(wx, 110);
    twCtx.closePath();
    twCtx.fill();
    // Window frame border
    twCtx.strokeStyle = '#334155';
    twCtx.lineWidth = 4;
    twCtx.strokeRect(wx, 18, 66, 92);
  }
  const trainSideWindows = track(configureTexture(twC, true, maxAnisotropy, 3, 1));

  return {
    ballastColor,
    ballastBump,
    ballastRough,
    concreteColor,
    concreteBump,
    steelColor,
    steelRough,
    stuccoColor,
    stuccoBump,
    stuccoRough,
    lowHazardColor,
    highHazardColor,
    coinFaceColor,
    contactShadow,
    skyEquirect,
    vandeLivery,
    rajdhaniRedLivery,
    rajdhaniBlueLivery,
    windowGlowColor,
    snowflakeTex,
    trainSideWindows,
    dispose: () => {
      toDispose.forEach((t) => t.dispose());
    }
  };
}
