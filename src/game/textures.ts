import * as THREE from 'three';

export interface ProceduralTextures {
  ballastColor: THREE.CanvasTexture;
  ballastBump: THREE.CanvasTexture;
  ballastNormal: THREE.CanvasTexture;
  ballastRough: THREE.CanvasTexture;
  concreteColor: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  concreteNormal: THREE.CanvasTexture;
  steelColor: THREE.CanvasTexture;
  steelRough: THREE.CanvasTexture;
  steelNormal: THREE.CanvasTexture;
  stuccoColor: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  stuccoNormal: THREE.CanvasTexture;
  stuccoRough: THREE.CanvasTexture;
  fabricColor: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  fabricRough: THREE.CanvasTexture;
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
  stationBoard: THREE.CanvasTexture;
  stationNameBoard: THREE.CanvasTexture;
  stationClockTex: THREE.CanvasTexture;
  platformKerbTex: THREE.CanvasTexture;
  terrainColor: THREE.CanvasTexture;
  terrainNormal: THREE.CanvasTexture;
  headlightFlareTex: THREE.CanvasTexture;
  waterNormalTex: THREE.CanvasTexture;
  chaiAwningTex: THREE.CanvasTexture;
  lightBeamTex: THREE.CanvasTexture;
  neonSignTex: THREE.CanvasTexture;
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

/**
 * Generates a tileable tangent-space normal map from a grayscale height canvas.
 */
function heightCanvasToNormalCanvas(src: HTMLCanvasElement, strength = 2.0): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const sCtx = src.getContext('2d')!;
  const sData = sCtx.getImageData(0, 0, w, h).data;
  const [out, oCtx] = makeCanvas(w, h);
  const img = oCtx.createImageData(w, h);
  const dst = img.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return sData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x - 1, y) - sample(x + 1, y)) * strength;
      const dy = (sample(x, y - 1) - sample(x, y + 1)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const i = (y * w + x) * 4;
      dst[i] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  oCtx.putImageData(img, 0, 0);
  return out;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const toDispose: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    toDispose.push(t);
    return t;
  };

  // 1. Railway Ballast Gravel (Albedo + Bump + Normal + Roughness)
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

  for (const laneU of [0.18, 0.5, 0.82]) {
    const g = bCol.createLinearGradient((laneU - 0.1) * bSize, 0, (laneU + 0.1) * bSize, 0);
    g.addColorStop(0, 'rgba(18,14,16,0)');
    g.addColorStop(0.5, 'rgba(18,14,16,0.42)');
    g.addColorStop(1, 'rgba(18,14,16,0)');
    bCol.fillStyle = g;
    bCol.fillRect((laneU - 0.1) * bSize, 0, 0.2 * bSize, bSize);
  }

  const bNrmC = heightCanvasToNormalCanvas(bBmpC, 2.8);
  const ballastColor = track(configureTexture(bColC, true, maxAnisotropy, 1, 14));
  const ballastBump = track(configureTexture(bBmpC, false, maxAnisotropy, 1, 14));
  const ballastNormal = track(configureTexture(bNrmC, false, maxAnisotropy, 1, 14));
  const ballastRough = track(configureTexture(bRghC, false, maxAnisotropy, 1, 14));

  // 2. Weathered Concrete (Sleepers / Platforms / Tunnels / Posts)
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
  const cNrmC = heightCanvasToNormalCanvas(cBmpC, 1.9);
  const concreteColor = track(configureTexture(cColC, true, maxAnisotropy, 1, 1));
  const concreteBump = track(configureTexture(cBmpC, false, maxAnisotropy, 1, 1));
  const concreteNormal = track(configureTexture(cNrmC, false, maxAnisotropy, 1, 1));

  // 3. Brushed Steel / Rail Head (with directional normal grain)
  const sSize = 256;
  const [sColC, sCol] = makeCanvas(sSize, sSize);
  const [sRghC, sRgh] = makeCanvas(sSize, sSize);
  const [sBmpC, sBmp] = makeCanvas(sSize, sSize);
  const rSteel = seededRand(301);
  sCol.fillStyle = '#aeb6bf';
  sCol.fillRect(0, 0, sSize, sSize);
  sRgh.fillStyle = '#555555';
  sRgh.fillRect(0, 0, sSize, sSize);
  sBmp.fillStyle = '#808080';
  sBmp.fillRect(0, 0, sSize, sSize);
  for (let i = 0; i < 420; i++) {
    const x = rSteel() * sSize;
    const w = 1 + rSteel() * 2;
    const v = Math.floor(150 + rSteel() * 75);
    sCol.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
    sCol.fillRect(x, 0, w, sSize);
    const rv = Math.floor(42 + rSteel() * 92);
    sRgh.fillStyle = `rgba(${rv},${rv},${rv},0.45)`;
    sRgh.fillRect(x, 0, w, sSize);
    const bv = Math.floor(95 + rSteel() * 65);
    sBmp.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    sBmp.fillRect(x, 0, w, sSize);
  }
  const sNrmC = heightCanvasToNormalCanvas(sBmpC, 1.5);
  const steelColor = track(configureTexture(sColC, true, maxAnisotropy, 1, 6));
  const steelRough = track(configureTexture(sRghC, false, maxAnisotropy, 1, 6));
  const steelNormal = track(configureTexture(sNrmC, false, maxAnisotropy, 1, 6));

  // 4. Architectural Stucco / Plaster Wall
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
  const pNrmC = heightCanvasToNormalCanvas(pBmpC, 1.8);
  const stuccoColor = track(configureTexture(pColC, true, maxAnisotropy, 1, 1));
  const stuccoBump = track(configureTexture(pBmpC, false, maxAnisotropy, 1, 1));
  const stuccoNormal = track(configureTexture(pNrmC, false, maxAnisotropy, 1, 1));
  const stuccoRough = track(configureTexture(pRghC, false, maxAnisotropy, 1, 1));

  // 5. Futuristic 2070 Techwear Fabric Weave (Character clothing PBR maps)
  const fSize = 128;
  const [fColC, fCol] = makeCanvas(fSize, fSize);
  const [fBmpC, fBmp] = makeCanvas(fSize, fSize);
  const [fRghC, fRgh] = makeCanvas(fSize, fSize);
  fCol.fillStyle = '#e8ecf2';
  fCol.fillRect(0, 0, fSize, fSize);
  fBmp.fillStyle = '#808080';
  fBmp.fillRect(0, 0, fSize, fSize);
  fRgh.fillStyle = '#b4b4b4';
  fRgh.fillRect(0, 0, fSize, fSize);
  for (let y = 0; y < fSize; y += 8) {
    for (let x = 0; x < fSize; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      fCol.fillStyle = alt ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)';
      fCol.fillRect(x, y, 7, 7);
      fBmp.fillStyle = alt ? '#b8b8b8' : '#585858';
      fBmp.fillRect(x + 1, y + 1, 6, 6);
      fRgh.fillStyle = alt ? '#888888' : '#d8d8d8';
      fRgh.fillRect(x, y, 7, 7);
    }
  }
  const fNrmC = heightCanvasToNormalCanvas(fBmpC, 2.2);
  const fabricColor = track(configureTexture(fColC, true, maxAnisotropy, 2, 2));
  const fabricNormal = track(configureTexture(fNrmC, false, maxAnisotropy, 2, 2));
  const fabricRough = track(configureTexture(fRghC, false, maxAnisotropy, 2, 2));

  // 6. Hazard Barrier Textures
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

  // 7. Gold Rupee Coin Face (₹)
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

  // 8. Radial Contact AO Shadow
  const [shC, sh] = makeCanvas(128, 128);
  const sg = sh.createRadialGradient(64, 64, 6, 64, 64, 64);
  sg.addColorStop(0, 'rgba(0,0,0,0.78)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  sh.fillStyle = sg;
  sh.fillRect(0, 0, 128, 128);
  const contactShadow = track(configureTexture(shC, true, maxAnisotropy, 1, 1));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 9. Equirectangular Sunset Sky Map
  const [skyC, sky] = makeCanvas(512, 256);
  const skyG = sky.createLinearGradient(0, 0, 0, 256);
  skyG.addColorStop(0.0, '#141732');
  skyG.addColorStop(0.24, '#362752');
  skyG.addColorStop(0.41, '#8c3f4d');
  skyG.addColorStop(0.50, '#e39058');
  skyG.addColorStop(0.56, '#f4ba78');
  skyG.addColorStop(0.68, '#5a3a35');
  skyG.addColorStop(1.0, '#1b141a');
  sky.fillStyle = skyG;
  sky.fillRect(0, 0, 512, 256);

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

  // 10. Train Livery Nameplate Textures
  const makeLivery = (base: string, stripe: string, text: string, textCol: string): THREE.CanvasTexture => {
    const [lc, lctx] = makeCanvas(512, 256);
    lctx.fillStyle = base;
    lctx.fillRect(0, 0, 512, 256);
    lctx.strokeStyle = 'rgba(0,0,0,0.14)';
    lctx.lineWidth = 3;
    lctx.strokeRect(18, 12, 476, 232);
    lctx.beginPath();
    lctx.moveTo(256, 12);
    lctx.lineTo(256, 244);
    lctx.stroke();
    lctx.fillStyle = stripe;
    lctx.fillRect(0, 148, 512, 44);
    lctx.fillStyle = 'rgba(255,255,255,0.22)';
    lctx.fillRect(0, 148, 512, 6);
    const wg = lctx.createLinearGradient(0, 196, 0, 256);
    wg.addColorStop(0, 'rgba(0,0,0,0)');
    wg.addColorStop(1, 'rgba(0,0,0,0.28)');
    lctx.fillStyle = wg;
    lctx.fillRect(0, 196, 512, 60);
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

  // 11. Warm Building Window Grid Texture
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

  // 12. Soft Feathered Particle Sprite Texture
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

  // 13. Rich Train Side Passenger Windows (with interior ceiling light strips, seats & passenger silhouettes!)
  const [twC, twCtx] = makeCanvas(512, 128);
  twCtx.fillStyle = '#0c1220';
  twCtx.fillRect(0, 0, 512, 128);
  const rTw = seededRand(719);
  for (let i = 0; i < 6; i++) {
    const wx = 14 + i * 82;
    const isLit = rTw() > 0.22;
    const paneG = twCtx.createLinearGradient(wx, 18, wx, 110);
    if (isLit) {
      paneG.addColorStop(0, '#fff7d6');
      paneG.addColorStop(0.28, '#f8cc7c');
      paneG.addColorStop(0.68, '#7c5328');
      paneG.addColorStop(1, '#261b18');
    } else {
      paneG.addColorStop(0, '#273a55');
      paneG.addColorStop(0.5, '#121d2e');
      paneG.addColorStop(1, '#09101c');
    }
    twCtx.fillStyle = paneG;
    twCtx.fillRect(wx, 18, 66, 92);

    // Interior ceiling LED bar
    if (isLit) {
      twCtx.fillStyle = 'rgba(255,255,255,0.85)';
      twCtx.fillRect(wx + 10, 22, 46, 5);
      // Seat headrest + subtle passenger silhouette
      twCtx.fillStyle = 'rgba(24, 24, 38, 0.72)';
      twCtx.fillRect(wx + 10, 74, 16, 36);
      twCtx.fillRect(wx + 40, 74, 16, 36);
      if (rTw() > 0.35) {
        twCtx.beginPath();
        twCtx.arc(wx + 18, 60, 8.5, 0, Math.PI * 2);
        twCtx.fill();
        twCtx.fillRect(wx + 8, 68, 20, 42);
      }
      if (rTw() > 0.5) {
        twCtx.beginPath();
        twCtx.arc(wx + 48, 62, 8, 0, Math.PI * 2);
        twCtx.fill();
        twCtx.fillRect(wx + 38, 70, 20, 40);
      }
    }

    // Crisp diagonal glass reflection streak
    twCtx.fillStyle = 'rgba(255,255,255,0.19)';
    twCtx.beginPath();
    twCtx.moveTo(wx + 8, 18);
    twCtx.lineTo(wx + 24, 18);
    twCtx.lineTo(wx + 6, 110);
    twCtx.lineTo(wx, 110);
    twCtx.closePath();
    twCtx.fill();

    twCtx.strokeStyle = '#334155';
    twCtx.lineWidth = 4;
    twCtx.strokeRect(wx, 18, 66, 92);
  }
  const trainSideWindows = track(configureTexture(twC, true, maxAnisotropy, 3, 1));

  // 14. Digital LED Station Arrival Board Texture
  const [sbC, sbCtx] = makeCanvas(512, 128);
  sbCtx.fillStyle = '#090d16';
  sbCtx.fillRect(0, 0, 512, 128);
  sbCtx.strokeStyle = '#334155';
  sbCtx.lineWidth = 8;
  sbCtx.strokeRect(4, 4, 504, 120);
  sbCtx.fillStyle = '#38bdf8';
  sbCtx.font = 'bold 34px "Titan One", system-ui, sans-serif';
  sbCtx.textAlign = 'center';
  sbCtx.fillText('NEXT: EXPRESS 02 MIN', 256, 52);
  sbCtx.fillStyle = '#facc15';
  sbCtx.font = 'bold 26px system-ui, sans-serif';
  sbCtx.fillText('PF 1 • ON TIME • STAND BACK', 256, 98);
  const stationBoard = track(configureTexture(sbC, true, maxAnisotropy, 1, 1));
  stationBoard.wrapS = THREE.ClampToEdgeWrapping;
  stationBoard.wrapT = THREE.ClampToEdgeWrapping;

  // Volumetric headlight / flashlight beam fade texture (zero shader overhead)
  const [lbC, lbCtx] = makeCanvas(128, 128);
  const lbGrad = lbCtx.createLinearGradient(0, 0, 0, 128);
  lbGrad.addColorStop(0, 'rgba(255,255,255,0.92)');
  lbGrad.addColorStop(0.28, 'rgba(255,250,235,0.42)');
  lbGrad.addColorStop(0.75, 'rgba(220,240,255,0.08)');
  lbGrad.addColorStop(1, 'rgba(255,255,255,0.0)');
  lbCtx.fillStyle = lbGrad;
  lbCtx.fillRect(0, 0, 128, 128);
  const lightBeamTex = track(configureTexture(lbC, true, 1, 1, 1));
  lightBeamTex.wrapS = THREE.ClampToEdgeWrapping;
  lightBeamTex.wrapT = THREE.ClampToEdgeWrapping;

  // Futuristic 2070 skyline neon billboard texture
  const [nsC, nsCtx] = makeCanvas(256, 96);
  nsCtx.fillStyle = '#050816';
  nsCtx.fillRect(0, 0, 256, 96);
  nsCtx.strokeStyle = '#00f5d4';
  nsCtx.lineWidth = 4;
  nsCtx.strokeRect(4, 4, 248, 88);
  const nGrad = nsCtx.createLinearGradient(0, 0, 256, 0);
  nGrad.addColorStop(0, '#00f5d4');
  nGrad.addColorStop(0.5, '#38bdf8');
  nGrad.addColorStop(1, '#f72585');
  nsCtx.fillStyle = nGrad;
  nsCtx.fillRect(14, 16, 228, 10);
  nsCtx.font = 'bold 34px "Titan One", system-ui, sans-serif';
  nsCtx.textAlign = 'center';
  nsCtx.fillStyle = '#f8fafc';
  nsCtx.fillText('METRO 2070', 128, 62);
  nsCtx.fillStyle = '#f72585';
  nsCtx.fillRect(42, 74, 172, 6);
  const neonSignTex = track(configureTexture(nsC, true, maxAnisotropy, 1, 1));
  neonSignTex.wrapS = THREE.ClampToEdgeWrapping;
  neonSignTex.wrapT = THREE.ClampToEdgeWrapping;

  // 15. Iconic Indian Railways Yellow Concrete Station Nameboard
  const [snC] = makeCanvas(512, 160);
  paintStationNameBoard(snC, 'NEW DELHI CENTRAL', 'नई दिल्ली जंक्शन', 'MSL 216M');
  const stationNameBoard = track(configureTexture(snC, true, maxAnisotropy, 1, 1));
  stationNameBoard.wrapS = THREE.ClampToEdgeWrapping;
  stationNameBoard.wrapT = THREE.ClampToEdgeWrapping;

  // 16. Classic Hanging Station Analog Clock
  const [clkC, clk] = makeCanvas(256, 256);
  clk.fillStyle = '#0f172a';
  clk.fillRect(0, 0, 256, 256);
  clk.fillStyle = '#f8f5ec';
  clk.beginPath();
  clk.arc(128, 128, 114, 0, Math.PI * 2);
  clk.fill();
  clk.strokeStyle = '#1e293b';
  clk.lineWidth = 10;
  clk.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const inner = i % 3 === 0 ? 80 : 92;
    clk.strokeStyle = '#0f172a';
    clk.lineWidth = i % 3 === 0 ? 8 : 4;
    clk.beginPath();
    clk.moveTo(128 + Math.cos(a) * inner, 128 + Math.sin(a) * inner);
    clk.lineTo(128 + Math.cos(a) * 105, 128 + Math.sin(a) * 105);
    clk.stroke();
  }
  clk.strokeStyle = '#0f172a';
  clk.lineWidth = 8;
  clk.lineCap = 'round';
  clk.beginPath();
  clk.moveTo(128, 128);
  clk.lineTo(128 - 44, 128 - 34);
  clk.stroke();
  clk.lineWidth = 6;
  clk.beginPath();
  clk.moveTo(128, 128);
  clk.lineTo(128 + 56, 128 - 52);
  clk.stroke();
  clk.strokeStyle = '#dc2626';
  clk.lineWidth = 3;
  clk.beginPath();
  clk.moveTo(128, 128);
  clk.lineTo(128 + 68, 128 + 24);
  clk.stroke();
  clk.fillStyle = '#0f172a';
  clk.beginPath();
  clk.arc(128, 128, 9, 0, Math.PI * 2);
  clk.fill();
  const stationClockTex = track(configureTexture(clkC, true, maxAnisotropy, 1, 1));
  stationClockTex.wrapS = THREE.ClampToEdgeWrapping;
  stationClockTex.wrapT = THREE.ClampToEdgeWrapping;

  // 17. Black & White Checkered Railway Platform Kerb
  const [kbC, kb] = makeCanvas(256, 64);
  for (let i = 0; i < 8; i++) {
    kb.fillStyle = i % 2 === 0 ? '#f1f5f9' : '#1e293b';
    kb.fillRect(i * 32, 0, 32, 64);
  }
  const rKb = seededRand(441);
  for (let i = 0; i < 240; i++) {
    kb.fillStyle = rKb() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
    kb.fillRect(rKb() * 256, rKb() * 64, 4, 3);
  }
  const platformKerbTex = track(configureTexture(kbC, true, maxAnisotropy, 10, 1));

  // 18. Detailed Open-World Terrain Color + Normal Map
  const tSize = 256;
  const [trColC, trCol] = makeCanvas(tSize, tSize);
  const [trBmpC, trBmp] = makeCanvas(tSize, tSize);
  const rTr = seededRand(6121);
  trCol.fillStyle = '#c8c4bc';
  trCol.fillRect(0, 0, tSize, tSize);
  trBmp.fillStyle = '#808080';
  trBmp.fillRect(0, 0, tSize, tSize);
  for (let i = 0; i < 2600; i++) {
    const x = rTr() * tSize;
    const y = rTr() * tSize;
    const sz = 2 + rTr() * 11;
    const v = Math.floor(160 + (rTr() - 0.5) * 90);
    trCol.fillStyle = `rgba(${v},${v},${v - 4},0.22)`;
    trCol.beginPath();
    trCol.ellipse(x, y, sz, sz * 0.65, rTr() * Math.PI, 0, Math.PI * 2);
    trCol.fill();
    const bv = Math.floor(70 + rTr() * 130);
    trBmp.fillStyle = `rgba(${bv},${bv},${bv},0.3)`;
    trBmp.beginPath();
    trBmp.ellipse(x, y, sz, sz * 0.6, rTr() * Math.PI, 0, Math.PI * 2);
    trBmp.fill();
  }
  const trNrmC = heightCanvasToNormalCanvas(trBmpC, 2.2);
  const terrainColor = track(configureTexture(trColC, true, maxAnisotropy, 14, 18));
  const terrainNormal = track(configureTexture(trNrmC, false, maxAnisotropy, 14, 18));

  // 19. Soft Anamorphic Headlight Flare Sprite
  const [flC, fl] = makeCanvas(128, 128);
  const flG = fl.createRadialGradient(64, 64, 2, 64, 64, 62);
  flG.addColorStop(0, 'rgba(255,255,255,1)');
  flG.addColorStop(0.18, 'rgba(255,246,205,0.88)');
  flG.addColorStop(0.45, 'rgba(255,214,130,0.28)');
  flG.addColorStop(1, 'rgba(255,200,100,0)');
  fl.fillStyle = flG;
  fl.fillRect(0, 0, 128, 128);
  const hStreak = fl.createLinearGradient(0, 64, 128, 64);
  hStreak.addColorStop(0, 'rgba(255,255,255,0)');
  hStreak.addColorStop(0.5, 'rgba(255,250,220,0.58)');
  hStreak.addColorStop(1, 'rgba(255,255,255,0)');
  fl.fillStyle = hStreak;
  fl.fillRect(0, 58, 128, 12);
  const headlightFlareTex = track(new THREE.CanvasTexture(flC));
  headlightFlareTex.colorSpace = THREE.SRGBColorSpace;
  headlightFlareTex.needsUpdate = true;

  // 20. Ocean / Harbour Water Ripple Normal Map
  const wSize = 256;
  const [wBmpC, wBmp] = makeCanvas(wSize, wSize);
  const rW = seededRand(9921);
  wBmp.fillStyle = '#808080';
  wBmp.fillRect(0, 0, wSize, wSize);
  for (let i = 0; i < 420; i++) {
    const wx = rW() * wSize;
    const wy = rW() * wSize;
    const wl = 16 + rW() * 44;
    const wh = 2 + rW() * 6;
    const v = Math.floor(80 + rW() * 115);
    wBmp.fillStyle = `rgba(${v},${v},${v},0.35)`;
    for (const ox of [-wSize, 0, wSize]) {
      wBmp.beginPath();
      wBmp.ellipse(wx + ox, wy, wl, wh, 0, 0, Math.PI * 2);
      wBmp.fill();
    }
  }
  const wNrmC = heightCanvasToNormalCanvas(wBmpC, 2.4);
  const waterNormalTex = track(configureTexture(wNrmC, false, maxAnisotropy, 12, 22));

  // 21. Indian Railway Chai Stall Striped Awning
  const [awC, aw] = makeCanvas(256, 128);
  for (let i = 0; i < 8; i++) {
    aw.fillStyle = i % 2 === 0 ? '#ea580c' : '#fef3c7';
    aw.fillRect(i * 32, 0, 32, 128);
  }
  aw.fillStyle = 'rgba(0,0,0,0.18)';
  aw.fillRect(0, 108, 256, 20);
  const chaiAwningTex = track(configureTexture(awC, true, maxAnisotropy, 1, 1));

  return {
    ballastColor,
    ballastBump,
    ballastNormal,
    ballastRough,
    concreteColor,
    concreteBump,
    concreteNormal,
    steelColor,
    steelRough,
    steelNormal,
    stuccoColor,
    stuccoBump,
    stuccoNormal,
    stuccoRough,
    fabricColor,
    fabricNormal,
    fabricRough,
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
    stationBoard,
    stationNameBoard,
    stationClockTex,
    platformKerbTex,
    terrainColor,
    terrainNormal,
    headlightFlareTex,
    waterNormalTex,
    chaiAwningTex,
    lightBeamTex,
    neonSignTex,
    dispose: () => {
      toDispose.forEach((t) => t.dispose());
    }
  };
}

/**
 * Repaints the iconic Indian Railways yellow-and-black station nameboard canvas for any zone!
 */
export function paintStationNameBoard(
  canvas: HTMLCanvasElement,
  englishName: string,
  hindiName: string,
  elevation: string
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  // Classic Indian Railways golden-yellow concrete plaque
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#facc15');
  grad.addColorStop(1, '#eab308');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle concrete grime & weathering near bottom
  const grime = ctx.createLinearGradient(0, h * 0.65, 0, h);
  grime.addColorStop(0, 'rgba(0,0,0,0)');
  grime.addColorStop(1, 'rgba(60,40,10,0.2)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, h * 0.65, w, h * 0.35);

  // Crisp black outer border
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  // Hindi station name
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px "Baloo 2", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hindiName, w / 2, 48);

  // Bold English station name
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.fillText(englishName, w / 2, 98);

  // Bottom elevation bar
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#1e293b';
  ctx.fillText(`INDIAN RAILWAYS • ${elevation} ABOVE MSL`, w / 2, 134);
}
