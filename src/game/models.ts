import * as THREE from 'three';
import { Character, TrainId } from './types';
import { TRAIN_BRANDING, TRAIN_MAP } from './constants';
import { ProceduralTextures } from './textures';

export interface PlayerRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  accessoryGroup: THREE.Group;
  shirtMat: THREE.MeshStandardMaterial;
  pantMat: THREE.MeshStandardMaterial;
  capMat: THREE.MeshStandardMaterial;
  leftShoeMat: THREE.MeshStandardMaterial;
  rightShoeMat: THREE.MeshStandardMaterial;
  hoverboard: THREE.Group;
  jetpackGroup: THREE.Group;
  jetpackFlames: THREE.Mesh[];
  shieldBubble: THREE.Mesh;
  shadow: THREE.Mesh;
  scarfTail?: THREE.Mesh;
  // Enhanced spring-physics parts (especially for AKANSHA)
  hairStrands?: THREE.Group[];
  capeSegments?: THREE.Group[];
  auraGroup?: THREE.Group;
  auraDiamonds?: THREE.Mesh[];
  haloCrown?: THREE.Group;
}

export interface SharedMaterials {
  shadowPlane: THREE.MeshBasicMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  windshield: THREE.MeshPhysicalMaterial;
  headlight: THREE.MeshStandardMaterial;
  tailLight: THREE.MeshStandardMaterial;
  lanternEmissive: THREE.MeshStandardMaterial;
  lowHazard: THREE.MeshStandardMaterial;
  highHazard: THREE.MeshStandardMaterial;
  amberBeacon: THREE.MeshStandardMaterial;
  goldRim: THREE.MeshStandardMaterial;
  goldFace: THREE.MeshStandardMaterial;
  windowLit: THREE.MeshStandardMaterial;
  windowDark: THREE.MeshPhysicalMaterial;
  yellowSafety: THREE.MeshStandardMaterial;
  woodBench: THREE.MeshStandardMaterial;
  neonSign: THREE.MeshStandardMaterial;
  neonTrimCyan: THREE.MeshStandardMaterial;
  neonTrimPink: THREE.MeshStandardMaterial;
  rustedSteel: THREE.MeshStandardMaterial;
  insulatorCeramic: THREE.MeshStandardMaterial;
  stationNameMat: THREE.MeshStandardMaterial;
  stationClockMat: THREE.MeshStandardMaterial;
  platformKerbMat: THREE.MeshStandardMaterial;
  chaiAwningMat: THREE.MeshStandardMaterial;
  boulderMat: THREE.MeshStandardMaterial;
  timberMat: THREE.MeshStandardMaterial;
  jerseyConcreteMat: THREE.MeshStandardMaterial;
  lightBeamTex: THREE.Texture;
  headlightFlareTex: THREE.Texture;
  fabricColor: THREE.Texture;
  fabricNormal: THREE.Texture;
  fabricRough: THREE.Texture;
  dispose: () => void;
}

export function createSharedMaterials(tex: ProceduralTextures): SharedMaterials {
  const shadowPlane = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.78
  });

  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x262933,
    normalMap: tex.steelNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.4,
    metalness: 0.86
  });

  const brushedSteel = new THREE.MeshStandardMaterial({
    map: tex.steelColor,
    roughnessMap: tex.steelRough,
    normalMap: tex.steelNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xdce4ee,
    roughness: 0.24,
    metalness: 0.94
  });

  const concrete = new THREE.MeshStandardMaterial({
    color: 0x8d97a6,
    map: tex.concreteColor,
    bumpMap: tex.concreteBump,
    bumpScale: 0.04,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.88,
    metalness: 0.06
  });

  const windshield = new THREE.MeshPhysicalMaterial({
    color: 0x0c1424,
    roughness: 0.07,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95
  });

  const headlight = new THREE.MeshStandardMaterial({
    color: 0xfff8de,
    emissive: 0xffe4a0,
    emissiveIntensity: 3.8,
    roughness: 0.15,
    metalness: 0.1
  });

  const tailLight = new THREE.MeshStandardMaterial({
    color: 0xff4444,
    emissive: 0xff2222,
    emissiveIntensity: 2.2,
    roughness: 0.2
  });

  const lanternEmissive = new THREE.MeshStandardMaterial({
    color: 0xfff0c4,
    emissive: 0xffc660,
    emissiveIntensity: 2.8,
    roughness: 0.2
  });

  const lowHazard = new THREE.MeshStandardMaterial({
    map: tex.lowHazardColor,
    roughness: 0.42,
    metalness: 0.22
  });

  const highHazard = new THREE.MeshStandardMaterial({
    map: tex.highHazardColor,
    roughness: 0.38,
    metalness: 0.28
  });

  const amberBeacon = new THREE.MeshStandardMaterial({
    color: 0xffca42,
    emissive: 0xff9f1a,
    emissiveIntensity: 2.6,
    roughness: 0.18
  });

  const goldRim = new THREE.MeshStandardMaterial({
    color: 0xf4bd24,
    metalness: 0.96,
    roughness: 0.2
  });

  const goldFace = new THREE.MeshStandardMaterial({
    map: tex.coinFaceColor,
    metalness: 0.92,
    roughness: 0.24,
    emissive: 0x6b4300,
    emissiveIntensity: 0.32
  });

  const windowLit = new THREE.MeshStandardMaterial({
    map: tex.windowGlowColor,
    emissive: 0xffb347,
    emissiveMap: tex.windowGlowColor,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.1
  });

  const windowDark = new THREE.MeshPhysicalMaterial({
    color: 0x161826,
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1
  });

  const yellowSafety = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.65,
    metalness: 0.08
  });

  const woodBench = new THREE.MeshStandardMaterial({
    color: 0x7c4a2d,
    roughness: 0.78,
    metalness: 0.05
  });

  const neonSign = new THREE.MeshStandardMaterial({
    map: tex.neonSignTex,
    emissive: 0x38bdf8,
    emissiveMap: tex.neonSignTex,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.2
  });

  const neonTrimCyan = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x00f5d4,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.5
  });

  const neonTrimPink = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xf72585,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.5
  });

  const rustedSteel = new THREE.MeshStandardMaterial({
    color: 0x5c3e2e,
    normalMap: tex.steelNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.72,
    metalness: 0.58
  });

  const insulatorCeramic = new THREE.MeshPhysicalMaterial({
    color: 0x8a5233,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1
  });

  const stationNameMat = new THREE.MeshStandardMaterial({
    map: tex.stationNameBoard,
    emissive: 0xfef08a,
    emissiveMap: tex.stationNameBoard,
    emissiveIntensity: 0.35,
    roughness: 0.5,
    metalness: 0.08
  });

  const stationClockMat = new THREE.MeshStandardMaterial({
    map: tex.stationClockTex,
    emissive: 0xfef3c7,
    emissiveMap: tex.stationClockTex,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.15
  });

  const platformKerbMat = new THREE.MeshStandardMaterial({
    map: tex.platformKerbTex,
    roughness: 0.78,
    metalness: 0.05
  });

  const chaiAwningMat = new THREE.MeshStandardMaterial({
    map: tex.chaiAwningTex,
    roughness: 0.75,
    metalness: 0.04,
    side: THREE.DoubleSide
  });

  const boulderMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.94,
    metalness: 0.04,
    flatShading: true
  });

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x6e472b,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.88,
    metalness: 0.02
  });

  const jerseyConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xb8bcc2,
    map: tex.concreteColor,
    normalMap: tex.concreteNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.86,
    metalness: 0.05
  });

  const list = [
    shadowPlane,
    darkSteel,
    brushedSteel,
    concrete,
    windshield,
    headlight,
    tailLight,
    lanternEmissive,
    lowHazard,
    highHazard,
    amberBeacon,
    goldRim,
    goldFace,
    windowLit,
    windowDark,
    yellowSafety,
    woodBench,
    neonSign,
    neonTrimCyan,
    neonTrimPink,
    rustedSteel,
    insulatorCeramic,
    stationNameMat,
    stationClockMat,
    platformKerbMat,
    chaiAwningMat,
    boulderMat,
    timberMat,
    jerseyConcreteMat
  ];

  return {
    shadowPlane,
    darkSteel,
    brushedSteel,
    concrete,
    windshield,
    headlight,
    tailLight,
    lanternEmissive,
    lowHazard,
    highHazard,
    amberBeacon,
    goldRim,
    goldFace,
    windowLit,
    windowDark,
    yellowSafety,
    woodBench,
    neonSign,
    neonTrimCyan,
    neonTrimPink,
    rustedSteel,
    insulatorCeramic,
    stationNameMat,
    stationClockMat,
    platformKerbMat,
    chaiAwningMat,
    boulderMat,
    timberMat,
    jerseyConcreteMat,
    lightBeamTex: tex.lightBeamTex,
    headlightFlareTex: tex.headlightFlareTex,
    fabricColor: tex.fabricColor,
    fabricNormal: tex.fabricNormal,
    fabricRough: tex.fabricRough,
    dispose: () => list.forEach((m) => m.dispose())
  };
}

function makeNameplateTexture(code: string, label: string, motto: string, bg: string, stripe: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 124, 512, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 124, 512, 6);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 176);

  // Left crest emblem badge matching UI TrainLogo
  ctx.fillStyle = 'rgba(10, 14, 26, 0.85)';
  ctx.fillRect(22, 26, 98, 76);
  ctx.strokeStyle = stripe;
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 26, 98, 76);
  ctx.fillStyle = fg;
  ctx.font = 'bold 26px "Titan One", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 71, 64);

  // Train Name & Motto
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px "Titan One", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, 138, 66);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(motto, 256, 148);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Builds any of the 10 distinct ultra-detailed procedural 3D trains.
 * Pivot sits at bottom-center of front face (z = 0, extending along -Z by `length`).
 */
export function createTrainGroup(
  trainId: TrainId,
  length: number,
  tex: ProceduralTextures,
  mats: SharedMaterials
): THREE.Group {
  const cfg = TRAIN_MAP[trainId] || TRAIN_MAP.city_metro;
  const g = new THREE.Group();
  g.userData.trainId = trainId;

  const w = 2.48;
  const h = 3.5 * cfg.heightFactor;
  const isSteelLike = trainId === 'royal_gold' || trainId === 'bullet_train' || trainId === 'solar_hypertrain';

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(cfg.primaryColor),
    roughness: trainId === 'royal_gold' ? 0.16 : isSteelLike ? 0.2 : trainId === 'military_armored' ? 0.68 : 0.32,
    metalness: trainId === 'royal_gold' ? 0.92 : trainId === 'military_armored' ? 0.45 : isSteelLike ? 0.65 : 0.45,
    clearcoat: trainId === 'military_armored' || trainId === 'steam_loco' ? 0.12 : 0.82,
    clearcoatRoughness: 0.14
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.secondaryColor),
    roughness: trainId === 'royal_gold' ? 0.2 : 0.36,
    metalness: trainId === 'royal_gold' ? 0.88 : 0.48
  });

  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.accentColor),
    emissive: new THREE.Color(cfg.glowColor),
    emissiveIntensity: trainId === 'neon_maglev' || trainId === 'solar_hypertrain' ? 2.4 : 0.5,
    roughness: 0.22,
    metalness: 0.4
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.roofColor),
    roughness: 0.45,
    metalness: 0.62
  });

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(cfg.glowColor),
    emissiveIntensity: 3.8,
    roughness: 0.12
  });

  // Shared chassis undercarriage + wheels seated accurately on rail top (y = 0.23)
  const underH = trainId === 'neon_maglev' ? 0.26 : 0.36;
  const under = new THREE.Mesh(
    new THREE.BoxGeometry(w * (trainId === 'neon_maglev' ? 0.96 : 0.78), underH, length),
    mats.darkSteel
  );
  under.position.set(0, trainId === 'neon_maglev' ? 0.56 : 0.52, -length / 2);
  g.add(under);

  const wheels: THREE.Mesh[] = [];
  if (trainId !== 'neon_maglev') {
    const wheelR = 0.28;
    const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.16, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wz of [-1.2, -2.5, -length + 1.2, -length + 2.5]) {
      if (wz > -0.3 || wz < -length + 0.3) continue;
      for (const wx of [-0.74, 0.74]) {
        const wh = new THREE.Mesh(wheelGeo, trainId === 'steam_loco' ? secondaryMat : mats.brushedSteel);
        wh.position.set(wx, 0.23 + wheelR, wz);
        g.add(wh);
        wheels.push(wh);
      }
    }
  } else {
    // Glowing maglev levitation guide rails
    for (const sx of [-1.05, 1.05]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, length + 0.6), accentGlowMat);
      strip.position.set(sx, 0.26, -length / 2);
      g.add(strip);
    }
  }

  // Futuristic 2070 under-chassis emissive accent rail on every train
  const underGlowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(cfg.accentColor),
    transparent: true,
    opacity: trainId === 'neon_maglev' || trainId === 'solar_hypertrain' ? 0.72 : 0.32
  });
  for (const sx of [-1.18, 1.18]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, length * 0.92), underGlowMat);
    trim.position.set(sx, 0.68, -length / 2);
    g.add(trim);
  }

  // Soft Ground Contact Shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.45, length + 2.8), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.04, -length / 2 + 0.2);
  g.add(shadow);

  // Train-specific composite geometry
  if (trainId === 'steam_loco') {
    // Vintage Steam Locomotive: cylindrical iron boiler, brass bands, tall smokestack, red cab
    const boilerLen = Math.max(4.5, length * 0.56);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, boilerLen, 20), bodyMat);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 1.82, -boilerLen / 2 + 0.2);
    boiler.castShadow = true;
    g.add(boiler);

    // Brass boiler bands
    for (let bz = -0.6; bz > -boilerLen + 0.5; bz -= 1.6) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.045, 8, 22), mats.goldRim);
      band.position.set(0, 1.82, bz);
      g.add(band);
    }

    // Smokebox door + brass center emblem
    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.88, 0.25, 16), mats.darkSteel);
    door.rotation.x = Math.PI / 2;
    door.position.set(0, 1.82, 0.26);
    g.add(door);

    // Tall smokestack funnel
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 1.15, 14), mats.darkSteel);
    stack.position.set(0, 3.25, -0.9);
    stack.castShadow = true;
    g.add(stack);
    const stackRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16), mats.goldRim);
    stackRim.rotation.x = Math.PI / 2;
    stackRim.position.set(0, 3.8, -0.9);
    g.add(stackRim);

    // Animated steam puff spheres (tagged for renderer animation)
    const steamGroup = new THREE.Group();
    steamGroup.name = 'steamPuffs';
    const puffMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.95,
      transparent: true,
      opacity: 0.65
    });
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28 + i * 0.14, 10, 8), puffMat);
      puff.position.set(0, 4.1 + i * 0.45, -0.9 - i * 0.5);
      steamGroup.add(puff);
    }
    g.add(steamGroup);

    // Classic triangular cowcatcher
    const catcher = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.25, 4), secondaryMat);
    catcher.rotation.x = Math.PI / 2;
    catcher.rotation.y = Math.PI / 4;
    catcher.scale.set(1.0, 1.0, 0.55);
    catcher.position.set(0, 0.65, 0.72);
    g.add(catcher);

    // Engineer cab + coal tender behind boiler
    const cabLen = Math.max(3.5, length - boilerLen + 0.4);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.35, cabLen), secondaryMat);
    cab.position.set(0, h / 2 + 0.15, -boilerLen - cabLen / 2 + 0.3);
    cab.castShadow = true;
    g.add(cab);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.22, cabLen + 0.3), mats.darkSteel);
    cabRoof.position.set(0, h + 0.08, -boilerLen - cabLen / 2 + 0.3);
    g.add(cabRoof);

    // Central brass lantern headlamp
    const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 14), lampMat);
    headlamp.rotation.x = Math.PI / 2;
    headlamp.position.set(0, 2.95, 0.38);
    g.add(headlamp);
  } else if (trainId === 'hazard_tanker') {
    // Pressurized Yellow/Black Chemical Tanker Train
    const cabLen = 3.2;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.86, cabLen), secondaryMat);
    cab.position.set(0, h * 0.43 + 0.38, -cabLen / 2);
    cab.castShadow = true;
    g.add(cab);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.9, 0.14), mats.windshield);
    ws.position.set(0, h * 0.66 + 0.25, 0.06);
    g.add(ws);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.48, cabLen + 0.06), bodyMat);
    stripe.position.set(0, 1.35, -cabLen / 2);
    g.add(stripe);

    // Twin cylindrical chemical tanks behind cab
    const tankLen = Math.max(4, length - cabLen - 0.5);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, tankLen, 20), bodyMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 1.98, -cabLen - tankLen / 2 - 0.15);
    tank.castShadow = true;
    g.add(tank);
    // Steel containment ribs & orange hazard rings
    for (let rz = -cabLen - 0.8; rz > -length + 0.6; rz -= 2.2) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(1.19, 0.07, 8, 20), secondaryMat);
      rib.position.set(0, 1.98, rz);
      g.add(rib);
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.26, 10), mats.darkSteel);
      dome.position.set(0, 3.2, rz);
      g.add(dome);
    }
    for (const lx of [-0.72, 0.72]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), lampMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(lx, 0.92, 0.08);
      g.add(lamp);
    }
  } else if (trainId === 'cargo_freight') {
    // Rugged Heavy Diesel Cargo Locomotive + Stacked Shipping Containers
    const locoLen = Math.min(4.6, length * 0.45);
    const loco = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.78, locoLen), bodyMat);
    loco.position.set(0, h * 0.39 + 0.4, -locoLen / 2);
    loco.castShadow = true;
    g.add(loco);
    const noseHood = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 1.35, 1.4), secondaryMat);
    noseHood.position.set(0, 1.12, 0.5);
    g.add(noseHood);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.88, 0.14), mats.windshield);
    ws.position.set(0, 2.55, 0.05);
    g.add(ws);

    // Corrugated steel shipping containers
    const containerColors = [0xb91c1c, 0x1d4ed8, 0x047857, 0xd97706];
    let cz = -locoLen - 0.35;
    let idx = 0;
    while (cz > -length + 1.8) {
      const cLen = Math.min(4.2, cz - (-length + 0.4));
      if (cLen < 1.2) break;
      const cMat = new THREE.MeshStandardMaterial({
        color: containerColors[idx % containerColors.length],
        roughness: 0.62,
        metalness: 0.32
      });
      const cont = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 2.75, cLen), cMat);
      cont.position.set(0, 1.92, cz - cLen / 2);
      cont.castShadow = true;
      g.add(cont);
      cz -= cLen + 0.3;
      idx++;
    }
    for (const lx of [-0.65, 0.65]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 12), lampMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(lx, 1.18, 1.22);
      g.add(lamp);
    }
  } else {
    // Sleek Beveled Carriage Hull (Metro, Bullet, Double-Decker, Maglev, Royal Gold, Military, Solar)
    const shape = new THREE.Shape();
    const hw = w / 2;
    const r = trainId === 'military_armored' ? 0.12 : trainId === 'bullet_train' || trainId === 'solar_hypertrain' ? 0.42 : 0.26;
    shape.moveTo(-hw + r, 0.42);
    shape.lineTo(hw - r, 0.42);
    shape.quadraticCurveTo(hw, 0.42, hw, 0.42 + r);
    shape.lineTo(hw, h - r * 1.3);
    shape.quadraticCurveTo(hw, h, hw - r * 1.5, h);
    shape.lineTo(-hw + r * 1.5, h);
    shape.quadraticCurveTo(-hw, h, -hw, h - r * 1.3);
    shape.lineTo(-hw, 0.42 + r);
    shape.quadraticCurveTo(-hw, 0.42, -hw + r, 0.42);

    const hullGeo = new THREE.ExtrudeGeometry(shape, {
      depth: length,
      bevelEnabled: true,
      bevelThickness: trainId === 'bullet_train' ? 0.36 : 0.16,
      bevelSize: 0.08,
      bevelSegments: 3
    });
    hullGeo.translate(0, 0, -length);
    const hull = new THREE.Mesh(hullGeo, bodyMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    g.add(hull);

    // Shinkansen aerodynamic tapered nose cone for Bullet Train & Solar Hypertrain
    if (trainId === 'bullet_train' || trainId === 'solar_hypertrain') {
      const noseGeo = new THREE.ConeGeometry(w * 0.52, 2.25, 18);
      noseGeo.rotateX(Math.PI / 2);
      noseGeo.scale(1.0, 0.72, 1.0);
      const nose = new THREE.Mesh(noseGeo, bodyMat);
      nose.position.set(0, 1.25, 1.15);
      nose.castShadow = true;
      g.add(nose);

      // Sleek curved canopy glass
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(w * 0.46, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        trainId === 'solar_hypertrain' ? accentGlowMat : mats.windshield
      );
      canopy.scale.set(0.95, 0.65, 1.45);
      canopy.position.set(0, 2.15, 0.45);
      g.add(canopy);

      if (trainId === 'solar_hypertrain') {
        // Blue glowing photovoltaic roof strips
        for (let sz = -1.6; sz > -length + 1.0; sz -= 2.4) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.08, 1.9), accentGlowMat);
          panel.position.set(0, h + 0.14, sz);
          g.add(panel);
        }
      }
    } else {
      // Nameplate front panel strictly mapped via TRAIN_BRANDING
      const brand = TRAIN_BRANDING[trainId] || TRAIN_BRANDING.city_metro;
      const plateTex = makeNameplateTexture(
        brand.code,
        brand.label,
        brand.motto,
        cfg.primaryColor,
        cfg.secondaryColor,
        trainId === 'royal_gold' ? '#fef08a' : '#f8fafc'
      );
      const frontPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 0.2, 1.15),
        new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.3, metalness: 0.35 })
      );
      frontPanel.position.set(0, 1.25, 0.24);
      g.add(frontPanel);

      const ws = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.78, trainId === 'double_decker' ? 1.0 : 1.18, 0.14),
        mats.windshield
      );
      ws.position.set(0, h * 0.72, 0.2);
      g.add(ws);
    }

    // Side accent stripe
    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.36, length + 0.04), secondaryMat);
    sideStripe.position.set(0, 1.2, -length / 2);
    g.add(sideStripe);

    // Neon edge accent strips for Maglev & Royal Gold
    if (trainId === 'neon_maglev' || trainId === 'royal_gold') {
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.12, length + 0.04), accentGlowMat);
      topTrim.position.set(0, h - 0.18, -length / 2);
      g.add(topTrim);
    }

    // Passenger side windows (double tier for Double-Decker!)
    const sideWinMat = new THREE.MeshStandardMaterial({
      map: tex.trainSideWindows,
      emissive: new THREE.Color(cfg.glowColor),
      emissiveMap: tex.trainSideWindows,
      emissiveIntensity: trainId === 'military_armored' ? 0.15 : 0.78,
      roughness: 0.14,
      metalness: 0.35
    });
    const sideWinLen = Math.max(0.5, length - 0.9);
    const winLevels = trainId === 'double_decker' ? [1.75, 3.05] : [2.32];
    for (const wy of winLevels) {
      for (const sx of [-1, 1]) {
        const winPanel = new THREE.Mesh(new THREE.PlaneGeometry(sideWinLen, 0.72), sideWinMat);
        winPanel.position.set(sx * (w / 2 + 0.095), wy, -length / 2);
        winPanel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        g.add(winPanel);
      }
    }

    // Military Armored tactical roof turret / radar crate
    if (trainId === 'military_armored') {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 1.8), secondaryMat);
      crate.position.set(0, h + 0.35, -3.2);
      g.add(crate);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.12, 0.28, 12), mats.darkSteel);
      dish.position.set(0, h + 0.72, -3.2);
      dish.rotation.x = 0.4;
      g.add(dish);
    } else if (trainId !== 'solar_hypertrain') {
      // Roof AC shroud + pantograph
      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, 0.22, Math.max(0.6, length - 0.8)), roofMat);
      roofCap.position.set(0, h + 0.14, -length / 2);
      g.add(roofCap);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.12), mats.brushedSteel);
      bar.position.set(0, h + 0.65, -Math.min(2.5, length * 0.35));
      g.add(bar);
      for (const sx of [-0.45, 0.45]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.06), mats.darkSteel);
        arm.position.set(sx * 0.6, h + 0.36, -Math.min(2.5, length * 0.35));
        arm.rotation.z = sx > 0 ? 0.52 : -0.52;
        g.add(arm);
      }
    }

    // Dual high-beam LED headlights (bloom trigger!)
    const lampZ = trainId === 'bullet_train' || trainId === 'solar_hypertrain' ? 1.05 : 0.26;
    const lampGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14);
    lampGeo.rotateX(Math.PI / 2);
    for (const lx of [-0.72, 0.72]) {
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(lx, trainId === 'bullet_train' ? 1.3 : 0.9, lampZ);
      g.add(lamp);
    }
    const topLamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.1), lampMat);
    topLamp.position.set(0, h - 0.28, trainId === 'bullet_train' || trainId === 'solar_hypertrain' ? 0.4 : 0.24);
    g.add(topLamp);
  }

  // Universal side branding livery plaques so ALL 10 trains (incl. Steam, Cargo, Hazard, Bullet, Solar) display their exact logo!
  const sideBrand = TRAIN_BRANDING[trainId] || TRAIN_BRANDING.city_metro;
  const sidePlateTex = makeNameplateTexture(
    sideBrand.code,
    sideBrand.label,
    sideBrand.motto,
    cfg.primaryColor,
    cfg.accentColor,
    trainId === 'royal_gold' ? '#fef08a' : trainId === 'bullet_train' || trainId === 'solar_hypertrain' ? '#0f172a' : '#f8fafc'
  );
  const sidePlateMat = new THREE.MeshStandardMaterial({ map: sidePlateTex, roughness: 0.28, metalness: 0.35 });
  const sidePlaqueX =
    trainId === 'steam_loco'
      ? 1.12
      : trainId === 'hazard_tanker'
      ? 1.22
      : w / 2 + 0.14;
  const sidePlaqueY =
    trainId === 'steam_loco' ? 1.82 : trainId === 'hazard_tanker' ? 1.98 : 1.48;
  const sidePlaqueZ =
    trainId === 'steam_loco'
      ? -Math.min(3.1, length * 0.32)
      : trainId === 'hazard_tanker'
      ? -Math.min(5.2, length * 0.5)
      : -Math.min(3.0, length * 0.35);
  for (const sx of [-1, 1]) {
    const sidePlaque = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.96), sidePlateMat);
    sidePlaque.position.set(sx * sidePlaqueX, sidePlaqueY, sidePlaqueZ);
    sidePlaque.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(sidePlaque);
  }

  // Shift visual nose flush to z = 0 so every train's front matches its exact hitbox!
  const frontShift =
    trainId === 'bullet_train' || trainId === 'solar_hypertrain'
      ? -2.25
      : trainId === 'steam_loco'
      ? -1.25
      : trainId === 'cargo_freight'
      ? -1.2
      : -0.26;
  const visualRoot = new THREE.Group();
  while (g.children.length > 0) {
    visualRoot.add(g.children[0]);
  }
  visualRoot.position.z = frontShift;
  g.add(visualRoot);

  // Real-world hydraulic front buffers, Janney coupler & red tail markers on every train!
  const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.42), mats.rustedSteel);
  coupler.position.set(0, 0.72, 0.14);
  g.add(coupler);
  const bufferGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.34, 10);
  bufferGeo.rotateX(Math.PI / 2);
  for (const bx of [-0.78, 0.78]) {
    const buf = new THREE.Mesh(bufferGeo, mats.darkSteel);
    buf.position.set(bx, 0.74, 0.12);
    g.add(buf);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10), mats.brushedSteel);
    pad.rotation.x = Math.PI / 2;
    pad.position.set(bx, 0.74, 0.29);
    g.add(pad);
  }
  // Twin bogie side frames (real suspension housing along lower flanks)
  if (trainId !== 'neon_maglev') {
    for (const bz of [-1.85, -length + 1.85]) {
      if (bz > -0.6 || bz < -length + 0.6) continue;
      for (const sx of [-0.92, 0.92]) {
        const bogie = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 2.2), mats.rustedSteel);
        bogie.position.set(sx, 0.54, bz);
        g.add(bogie);
      }
    }
  }
  // Rear glowing red tail markers (visible when passing!)
  for (const rx of [-0.78, 0.78]) {
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 8), mats.tailLight);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(rx, 1.05, -length + frontShift - 0.15);
    g.add(tail);
  }

  g.userData.wheels = wheels;
  g.userData.steamPuffs = g.getObjectByName('steamPuffs') || null;
  return g;
}

/**
 * Dynamic Train Station Platform Segment:
 * Left & Right raised concrete platforms with safety strips, canopy pillars, benches & digital LED board.
 */
export function createStationGroup(tex: ProceduralTextures, mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const len = 42;

  const boardTex = tex.stationBoard;
  const boardMat = new THREE.MeshStandardMaterial({
    map: boardTex,
    emissive: 0x38bdf8,
    emissiveMap: boardTex,
    emissiveIntensity: 1.5,
    roughness: 0.25
  });

  const roofGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x26384d,
    roughness: 0.18,
    metalness: 0.55,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.88
  });

  const passengerColors = [0xe11d48, 0x2563eb, 0xf59e0b, 0x10b981, 0x9333ea, 0xea580c, 0x0f766e];

  for (const side of [-1, 1]) {
    const px = side * 8.15;

    // Raised beveled concrete platform deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.9, 1.28, len), mats.concrete);
    deck.position.set(px, 0.44, 0);
    deck.receiveShadow = true;
    g.add(deck);

    // Real-world black & white checkered platform kerb strip along track wall
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, len), mats.platformKerbMat);
    kerb.position.set(px - side * 2.42, 0.96, 0);
    g.add(kerb);

    // Bright yellow tactile warning paving line
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, len), mats.yellowSafety);
    edge.position.set(px - side * 2.15, 1.1, 0);
    g.add(edge);

    // Back station wall with warm architectural stucco
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, len), mats.concrete);
    backWall.position.set(px + side * 2.35, 3.05, 0);
    backWall.receiveShadow = true;
    g.add(backWall);

    // Support H-columns + truss arches
    for (const pz of [-15, -5, 5, 15]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.6, 0.28), mats.darkSteel);
      pillar.position.set(px + side * 0.45, 3.32, pz);
      pillar.castShadow = true;
      g.add(pillar);

      const truss = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.16, 0.18), mats.darkSteel);
      truss.position.set(px - side * 0.18, 5.45, pz);
      g.add(truss);

      // Station steel-frame wooden benches between columns
      if (pz === -5 || pz === 5) {
        const bz = pz > 0 ? pz + 4.8 : pz - 4.8;
        const bench = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 2.9), mats.woodBench);
        bench.position.set(px + side * 0.85, 1.48, bz);
        g.add(bench);
        const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 2.9), mats.woodBench);
        backrest.position.set(px + side * 1.2, 1.72, bz);
        g.add(backrest);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 2.4), mats.darkSteel);
        leg.position.set(px + side * 0.85, 1.26, bz);
        g.add(leg);
      }

      // Stylized waiting passengers standing safely behind yellow tactile strip!
      const pSeed = Math.abs(pz * 3 + side * 7);
      const count = pz === 0 ? 0 : 2;
      for (let pi = 0; pi < count; pi++) {
        const pGroup = new THREE.Group();
        const col = passengerColors[(pSeed + pi * 3) % passengerColors.length];
        const torsoMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 });
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xc88f62, roughness: 0.65 });
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.52, 4, 8), torsoMat);
        body.position.y = 0.72;
        pGroup.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), skinMat);
        head.position.y = 1.22;
        pGroup.add(head);
        const pLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.16), mats.darkSteel);
        pLeg.position.y = 0.24;
        pGroup.add(pLeg);
        pGroup.position.set(px - side * (0.75 + (pi % 2) * 0.55), 1.08, pz + (pi === 0 ? -1.8 : 1.7));
        pGroup.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        g.add(pGroup);
      }
    }

    // Sloped sleek curved steel-and-glass canopy roof
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.22, len + 1.2), roofGlassMat);
    canopy.position.set(px - side * 0.15, 5.62, 0);
    canopy.rotation.z = side * 0.1;
    canopy.castShadow = true;
    g.add(canopy);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, len + 1.2), mats.yellowSafety);
    fascia.position.set(px - side * 2.82, 5.38, 0);
    g.add(fascia);

    // Overhead hanging LED tubes (clean, no downward light-focus cones)
    for (const lz of [-13, -4, 4, 13]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 3.0), mats.lanternEmissive);
      strip.position.set(px - side * 0.85, 5.32, lz);
      g.add(strip);
    }

    // Iconic Indian Railways Yellow & Black Concrete Nameboards at BOTH ends of the platform!
    for (const nz of [-16.8, 16.8]) {
      const boardBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.38, 4.15), mats.concrete);
      boardBack.position.set(px - side * 0.95, 2.55, nz);
      g.add(boardBack);
      const nameFace = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.22), mats.stationNameMat);
      nameFace.position.set(px - side * 1.11, 2.55, nz);
      nameFace.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(nameFace);
      const nameFaceEnd = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.22), mats.stationNameMat);
      nameFaceEnd.position.set(px - side * 0.95, 2.55, nz + (nz > 0 ? 0.15 : -0.15));
      nameFaceEnd.rotation.y = nz > 0 ? 0 : Math.PI;
      g.add(nameFaceEnd);
      // Support posts
      for (const zp of [-1.4, 1.4]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.18), mats.darkSteel);
        sp.position.set(px - side * 0.95, 1.5, nz + zp);
        g.add(sp);
      }
    }

    // Chai & Refreshment Kiosk Stall with striped saffron awning!
    const stallZ = side < 0 ? -1.5 : 1.5;
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.25, 3.4), mats.windowLit);
    kiosk.position.set(px + side * 1.25, 2.2, stallZ);
    g.add(kiosk);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.95, 3.55), mats.woodBench);
    counter.position.set(px + side * 0.35, 1.55, stallZ);
    g.add(counter);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 3.8), mats.chaiAwningMat);
    awning.position.set(px + side * 0.48, 3.32, stallZ);
    awning.rotation.z = side * 0.32;
    g.add(awning);

    // Glowing digital arrival LED board + classic hanging analog station clock
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 3.0), boardMat);
    board.position.set(px - side * 1.55, 4.25, -4);
    g.add(board);

    const clockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.18, 16), mats.darkSteel);
    clockBody.rotation.x = Math.PI / 2;
    clockBody.position.set(px - side * 1.85, 4.25, 8);
    g.add(clockBody);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), mats.stationClockMat);
    clockFace.position.set(px - side * 1.85, 4.25, 8.1);
    g.add(clockFace);
  }

  // Monumental Pedestrian Foot Overbridge (FOB) spanning across ALL 3 railway tracks!
  const fobZ = -10;
  const fobY = 7.4;
  const deckSpan = 16.5;
  const fobDeck = new THREE.Mesh(new THREE.BoxGeometry(deckSpan, 0.38, 2.8), mats.concrete);
  fobDeck.position.set(0, fobY, fobZ);
  g.add(fobDeck);
  const fobRoof = new THREE.Mesh(new THREE.BoxGeometry(deckSpan + 0.6, 0.18, 3.2), mats.darkSteel);
  fobRoof.position.set(0, fobY + 2.65, fobZ);
  g.add(fobRoof);
  for (const rSide of [-1.32, 1.32]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(deckSpan, 0.95, 0.12), mats.darkSteel);
    rail.position.set(0, fobY + 0.65, fobZ + rSide);
    g.add(rail);
  }
  // Vertical lattice support columns & illuminated FOB walkway strip
  for (const cx of [-7.5, -5.6, 5.6, 7.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, fobY - 0.5, 0.32), mats.darkSteel);
    col.position.set(cx, (fobY - 0.5) / 2 + 0.8, fobZ);
    g.add(col);
  }
  const fobSign = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.92, 0.24), mats.stationNameMat);
  fobSign.position.set(0, fobY + 0.62, fobZ + 1.48);
  g.add(fobSign);
  const fobLight = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.1, 0.4), mats.lanternEmissive);
  fobLight.position.set(0, fobY - 0.24, fobZ);
  g.add(fobLight);

  return g;
}

/**
 * Dynamic Atmospheric Tunnel Segment:
 * Dark vaulted archway tunnel rings, concrete outer walls, echoing glowing guide LED strips.
 */
export function createTunnelGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const len = 42;
  const radius = 7.1;

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x0d111a,
    normalMap: mats.concrete.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.86,
    metalness: 0.16,
    side: THREE.BackSide
  });

  // Vaulted tunnel arch shell (open bottom)
  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, len, 22, 1, true, 0, Math.PI),
    wallMat
  );
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0.45, 0);
  g.add(arch);

  // Monumental concrete entrance & exit portal facades
  const portalMat = new THREE.MeshStandardMaterial({
    color: 0x1b2230,
    normalMap: mats.concrete.normalMap,
    roughness: 0.82,
    metalness: 0.22
  });
  const beaconCyan = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 3.4,
    roughness: 0.18
  });
  for (const endZ of [-len / 2, len / 2]) {
    const portalArch = new THREE.Mesh(
      new THREE.TorusGeometry(radius + 0.15, 0.58, 10, 26, Math.PI),
      portalMat
    );
    portalArch.position.set(0, 0.45, endZ);
    g.add(portalArch);

    for (const sx of [-1, 1]) {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.2, 1.3), portalMat);
      buttress.position.set(sx * (radius + 0.55), 2.5, endZ);
      g.add(buttress);
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.2, 0.28), beaconCyan);
      marker.position.set(sx * (radius - 0.15), 2.6, endZ + (endZ > 0 ? 0.65 : -0.65));
      g.add(marker);
    }
    const lintelLight = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 0.28), mats.amberBeacon);
    lintelLight.position.set(0, radius + 0.25, endZ + (endZ > 0 ? 0.65 : -0.65));
    g.add(lintelLight);
  }

  // Structural tunnel concrete rib rings, steel I-beam pillars & overhead cable trays
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 3.5,
    roughness: 0.18
  });
  for (const sx of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, len), mats.concrete);
    curb.position.set(sx * (radius - 0.8), 0.24, 0);
    g.add(curb);
    const cableTray = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, len), mats.darkSteel);
    cableTray.position.set(sx * (radius - 0.7), 4.65, 0);
    g.add(cableTray);
  }
  for (let rz = -len / 2 + 3; rz <= len / 2 - 3; rz += 6) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.12, 0.26, 8, 22, Math.PI),
      mats.concrete
    );
    ring.position.set(0, 0.45, rz);
    g.add(ring);

    for (const sx of [-1, 1]) {
      // Structural side steel pillar
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.4, 0.36), mats.darkSteel);
      pillar.position.set(sx * (radius - 0.65), 2.2, rz);
      g.add(pillar);

      // Echoing side guide LED strip
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 2.3), stripMat);
      led.position.set(sx * (radius - 0.52), 3.35, rz);
      g.add(led);
    }

    // Dual ceiling fluorescent echo bars
    for (const cx of [-2.4, 2.4]) {
      const crownLamp = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.36), beaconCyan);
      crownLamp.position.set(cx, radius - 0.55, rz);
      g.add(crownLamp);
    }
  }

  return g;
}

export function createLowBarrierGroup(mats: SharedMaterials, variant = 0): THREE.Group {
  const g = new THREE.Group();
  const v = ((variant % 5) + 5) % 5;

  if (v === 1) {
    // Level 2 (Konkan Coast): Heavy concrete Jersey road barrier with reflective chevrons
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.42, 0.68), mats.jerseyConcreteMat);
    base.position.y = 0.21;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
    const mid = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.52, 0.44), mats.jerseyConcreteMat);
    mid.position.y = 0.68;
    mid.castShadow = true;
    g.add(mid);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.24, 0.26), mats.lowHazard);
    top.position.y = 1.02;
    g.add(top);
    for (const bx of [-0.95, 0.95]) {
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 10), mats.amberBeacon);
      beacon.position.set(bx, 1.22, 0);
      g.add(beacon);
    }
  } else if (v === 2) {
    // Level 3 (Thar Desert): Sandbag embankment + timber plank fence & oil drums
    for (let i = -2; i <= 2; i++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.52), mats.timberMat);
      bag.scale.set(1.0, 0.9, 1.0);
      bag.position.set(i * 0.52, 0.19, (i % 2) * 0.06);
      bag.castShadow = true;
      g.add(bag);
    }
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.48, metalness: 0.42 });
    for (const bx of [-0.88, 0.88]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 12), barrelMat);
      drum.position.set(bx, 0.62, 0);
      drum.castShadow = true;
      g.add(drum);
    }
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.24, 0.14), mats.highHazard);
    plank.position.set(0, 0.98, 0.2);
    g.add(plank);
  } else if (v === 3) {
    // Level 4 (Himalayan Pass): Fallen jagged alpine rockslide boulders + red danger flags
    const positions: Array<[number, number, number, number]> = [
      [-0.78, 0.46, 0, 0.58],
      [0.05, 0.58, 0.06, 0.68],
      [0.82, 0.42, -0.05, 0.54]
    ];
    for (const [bx, by, bz, r] of positions) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mats.boulderMat);
      rock.position.set(bx, by, bz);
      rock.scale.set(1.12, 0.85, 0.9);
      rock.rotation.set(bx, by, bz * 3);
      rock.castShadow = true;
      g.add(rock);
    }
    const snowCap = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 })
    );
    snowCap.position.set(0.05, 1.04, 0.06);
    snowCap.scale.set(1.15, 0.35, 0.85);
    g.add(snowCap);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6), mats.darkSteel);
    pole.position.set(0.95, 1.02, 0.1);
    g.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.03), mats.tailLight);
    flag.position.set(1.13, 1.32, 0.1);
    g.add(flag);
  } else if (v === 4) {
    // Level 5+ (Mumbai Harbour): Electrified HV Neon Caution Gate with laser warning bars
    for (const sx of [-1.1, 1.1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.24, 0.34), mats.darkSteel);
      pod.position.set(sx, 0.62, 0);
      pod.castShadow = true;
      g.add(pod);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.38), mats.neonTrimPink);
      glow.position.set(sx, 1.05, 0);
      g.add(glow);
    }
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.14), mats.neonTrimPink);
    barTop.position.set(0, 1.04, 0);
    g.add(barTop);
    const barMid = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.12), mats.neonTrimCyan);
    barMid.position.set(0, 0.56, 0);
    g.add(barMid);
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.18, 0.38), mats.concrete);
    basePlate.position.y = 0.09;
    g.add(basePlate);
  } else {
    // Level 1 (Delhi Central): Classic Indian Railways striped steel level-crossing barricade
    for (const sx of [-1.05, 1.05]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.42), mats.concrete);
      base.position.set(sx, 0.09, 0);
      base.castShadow = true;
      base.receiveShadow = true;
      g.add(base);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.14), mats.darkSteel);
      post.position.set(sx, 0.68, 0);
      post.castShadow = true;
      g.add(post);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), mats.amberBeacon);
      cap.position.set(sx, 1.29, 0);
      g.add(cap);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.56, 0.16), mats.lowHazard);
    bar.position.set(0, 0.88, 0.06);
    bar.castShadow = true;
    bar.receiveShadow = true;
    g.add(bar);
  }

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.05), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0);
  g.add(shadow);

  return g;
}

export function createHighBarrierGroup(mats: SharedMaterials, variant = 0): THREE.Group {
  const g = new THREE.Group();
  const v = ((variant % 5) + 5) % 5;

  for (const sx of [-1.18, 1.18]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.46), mats.concrete);
    foot.position.set(sx, 0.11, 0);
    foot.castShadow = true;
    g.add(foot);

    const colMat = v === 3 ? mats.timberMat : v === 2 ? mats.rustedSteel : mats.darkSteel;
    const col = new THREE.Mesh(new THREE.BoxGeometry(v === 3 ? 0.26 : 0.16, 2.95, v === 3 ? 0.26 : 0.16), colMat);
    col.position.set(sx, 1.56, 0);
    col.castShadow = true;
    g.add(col);
  }

  if (v === 1) {
    // Level 2 (Konkan Coast): Heavy yellow steel coastal crane boom overhead
    const boom = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.72, 0.34), mats.highHazard);
    boom.position.set(0, 2.55, 0);
    boom.castShadow = true;
    g.add(boom);
    const truss = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.38), mats.darkSteel);
    truss.position.set(0, 2.15, 0);
    g.add(truss);
    for (const bx of [-0.95, 0, 0.95]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.42), mats.neonTrimCyan);
      lamp.position.set(bx, 2.95, 0);
      g.add(lamp);
    }
  } else if (v === 2) {
    // Level 3 (Thar Desert): Solar-panel maintenance rig frame
    const panelMat = new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, roughness: 0.14, metalness: 0.78, clearcoat: 1.0 });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.92, 0.18), panelMat);
    panel.position.set(0, 2.52, 0);
    panel.rotation.x = 0.28;
    panel.castShadow = true;
    g.add(panel);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.12, 0.24), mats.brushedSteel);
    frame.position.set(0, 2.06, 0);
    g.add(frame);
  } else if (v === 3) {
    // Level 4 (Himalayan Pass): Timber snow-shed avalanche beam with hanging icicles
    const log = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.78, 0.42), mats.timberMat);
    log.position.set(0, 2.55, 0);
    log.castShadow = true;
    g.add(log);
    const snowRoof = new THREE.Mesh(
      new THREE.BoxGeometry(2.84, 0.22, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 })
    );
    snowRoof.position.set(0, 3.02, 0);
    g.add(snowRoof);
    const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.1, transparent: true, opacity: 0.85 });
    for (let ix = -1.0; ix <= 1.0; ix += 0.4) {
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 5), iceMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(ix, 2.02, 0.14);
      g.add(icicle);
    }
  } else if (v === 4) {
    // Level 5+ (Mumbai Harbour): Illuminated container gantry crossbeam
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.82, 0.36), mats.darkSteel);
    beam.position.set(0, 2.52, 0);
    beam.castShadow = true;
    g.add(beam);
    const stripC = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.14, 0.42), mats.neonTrimCyan);
    stripC.position.set(0, 2.86, 0);
    g.add(stripC);
    const stripP = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.14, 0.42), mats.neonTrimPink);
    stripP.position.set(0, 2.16, 0);
    g.add(stripP);
  } else {
    // Level 1 (Delhi Central): Overhead junction hazard gantry beam
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.86, 0.22), mats.highHazard);
    beam.position.set(0, 2.52, 0);
    beam.castShadow = true;
    beam.receiveShadow = true;
    g.add(beam);
    for (const sx of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.08), mats.darkSteel);
      brace.position.set(sx * 0.96, 1.98, 0);
      brace.rotation.z = sx * 0.72;
      g.add(brace);
    }
    for (const bx of [-0.95, 0.95]) {
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 12), mats.amberBeacon);
      beacon.position.set(bx, 3.02, 0);
      g.add(beacon);
    }
  }

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.1), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0);
  g.add(shadow);
  return g;
}

export function createSignalGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.32, 0.86), mats.concrete);
  base.position.set(0, 0.16, 0);
  base.castShadow = true;
  g.add(base);

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5, metalness: 0.1 });
  for (let i = 0; i < 4; i++) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12),
      i % 2 === 0 ? whiteMat : mats.darkSteel
    );
    band.position.set(0, 0.53 + i * 0.42, 0);
    band.castShadow = true;
    g.add(band);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.25, 12), mats.darkSteel);
  mast.position.set(0, 3.12, 0);
  g.add(mast);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.48, 0.34), mats.darkSteel);
  head.position.set(0, 3.65, 0.14);
  g.add(head);

  const redMat = new THREE.MeshStandardMaterial({
    color: 0xff4d4f,
    emissive: 0xff2222,
    emissiveIntensity: 3.4,
    roughness: 0.15
  });
  const redLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 14), redMat);
  redLamp.rotation.x = Math.PI / 2;
  redLamp.position.set(0, 4.02, 0.33);
  g.add(redLamp);

  const amberLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 14), mats.amberBeacon);
  amberLamp.rotation.x = Math.PI / 2;
  amberLamp.position.set(0, 3.28, 0.33);
  g.add(amberLamp);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0);
  g.add(shadow);
  return g;
}

export function createMysteryBoxGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.55,
    clearcoat: 1.0
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x9f1239,
    emissiveIntensity: 0.45,
    roughness: 0.3
  });
  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), boxMat);
  cube.castShadow = true;
  g.add(cube);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.98, 0.2), ribbonMat));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.98, 0.98), ribbonMat));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.055, 8, 22), mats.amberBeacon);
  ring.rotation.x = Math.PI / 2;
  ring.name = 'mysteryRing';
  g.add(ring);
  g.userData.mysteryRing = ring;
  return g;
}

export function createCoinGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.11, 20),
    [mats.goldRim, mats.goldFace, mats.goldFace]
  );
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  g.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 8, 20), mats.goldRim);
  g.add(rim);
  return g;
}

export function createDiamondGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.45,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), gemMat);
  gem.scale.set(0.95, 1.35, 0.95);
  gem.castShadow = true;
  g.add(gem);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.04, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 2.2, roughness: 0.15, metalness: 0.6 })
  );
  halo.rotation.x = Math.PI / 2.3;
  halo.name = 'diamondHalo';
  g.add(halo);
  g.userData.diamondHalo = halo;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -1.0, 0);
  g.add(shadow);
  return g;
}

export function createSpringPadGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.16, 20), mats.darkSteel);
  base.position.y = 0.08;
  g.add(base);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 8, 20), mats.brushedSteel);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.2 + i * 0.12;
    g.add(coil);
  }
  const topDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.86, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 2.2, roughness: 0.22, metalness: 0.35 })
  );
  topDisc.position.y = 0.56;
  topDisc.name = 'springTop';
  g.add(topDisc);
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.64;
  outerRing.name = 'springRing';
  g.add(outerRing);
  g.userData.springTop = topDisc;
  g.userData.springRing = outerRing;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);
  return g;
}

export function createPowerupGroup(icon: string, colorHex: string, mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const col = new THREE.Color(colorHex);
  const ringMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.8, roughness: 0.2, metalness: 0.8 });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 12, 24), ringMat);
  outerRing.name = 'ring1';
  g.add(outerRing);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 10, 20), mats.brushedSteel);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.name = 'ring2';
  g.add(innerRing);
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 1),
    new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.75, roughness: 0.1, transparent: true, opacity: 0.45, clearcoat: 1.0 })
  );
  g.add(core);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.font = '88px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, 64, 68);
  const sTex = new THREE.CanvasTexture(c);
  sTex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sTex, transparent: true }));
  sprite.scale.set(0.85, 0.85, 1);
  g.add(sprite);
  g.userData.r1 = outerRing;
  g.userData.r2 = innerRing;
  return g;
}

export function createOHEMastGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const trackHalfSpan = 5.45;
  const height = 6.35;

  for (const sx of [-trackHalfSpan, trackHalfSpan]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.76), mats.concrete);
    base.position.set(sx, 0.28, 0);
    g.add(base);
    // Galvanized H-beam steel mast
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.28, height, 0.28), mats.darkSteel);
    mast.position.set(sx, height / 2 + 0.15, 0);
    mast.castShadow = true;
    g.add(mast);
    // Side warning chevron plate near base
    const warn = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, 0.32), mats.yellowSafety);
    warn.position.set(sx, 1.6, 0);
    g.add(warn);
  }
  // Upper & lower lattice portal beams
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(trackHalfSpan * 2 + 0.5, 0.22, 0.24), mats.darkSteel);
  topBeam.position.set(0, height - 0.12, 0);
  g.add(topBeam);
  const lowBeam = new THREE.Mesh(new THREE.BoxGeometry(trackHalfSpan * 2 + 0.3, 0.14, 0.16), mats.darkSteel);
  lowBeam.position.set(0, height - 0.68, 0);
  g.add(lowBeam);

  // Diagonal lattice truss struts between top & lower portal beams
  for (let tx = -4.5; tx <= 4.5; tx += 1.5) {
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), mats.darkSteel);
    diag.position.set(tx, height - 0.4, 0);
    diag.rotation.z = tx % 3 === 0 ? 0.65 : -0.65;
    g.add(diag);
  }

  // Per-lane ceramic porcelain 25kV insulators, registration arms & volumetric track floodlights
  for (const lx of [-3.1, 0, 3.1]) {
    // Ribbed brown ceramic insulator dropping down from portal
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.48, 8), mats.insulatorCeramic);
    ins.position.set(lx, height - 1.0, 0);
    g.add(ins);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.62), mats.brushedSteel);
    arm.position.set(lx, height - 1.24, 0);
    g.add(arm);

    // Overhead warm LED floodlight fixture (clean housing & bulb, no focus cone)
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.32), mats.darkSteel);
    housing.position.set(lx, height - 0.78, 0.28);
    g.add(housing);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.24), mats.lanternEmissive);
    bulb.position.set(lx, height - 0.86, 0.28);
    g.add(bulb);
  }
  return g;
}

/**
 * Open-world procedural roadside flora & city lamps (zero 404s, pivoted at bottom-center).
 */
export function createRoadsidePropGroup(kind: 'broadleaf' | 'palm' | 'cactus' | 'pine' | 'city_light', mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'palm') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 6.2, 7), mats.timberMat);
    trunk.position.y = 3.1;
    trunk.rotation.z = 0.08;
    trunk.castShadow = true;
    g.add(trunk);
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x2d7a36, roughness: 0.78 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 4), frondMat);
      frond.position.set(Math.cos(ang) * 1.15 - 0.22, 6.05, Math.sin(ang) * 1.15);
      frond.rotation.z = -Math.PI / 2.3;
      frond.rotation.y = -ang;
      g.add(frond);
    }
  } else if (kind === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 7), mats.timberMat);
    trunk.position.y = 1.1;
    g.add(trunk);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e4d38, roughness: 0.88 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.85 });
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.75 - i * 0.38, 2.8, 7), pineMat);
      cone.position.y = 2.6 + i * 1.65;
      cone.castShadow = true;
      g.add(cone);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95 - i * 0.22, 0.9, 7), snowMat);
      cap.position.y = 3.6 + i * 1.65;
      g.add(cap);
    }
  } else if (kind === 'cactus') {
    const cMat = new THREE.MeshStandardMaterial({ color: 0x4d7c41, roughness: 0.82 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 2.8, 5, 8), cMat);
    body.position.y = 1.65;
    g.add(body);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.95, 4, 6), cMat);
    arm.position.set(0.45, 2.25, 0);
    arm.rotation.z = -0.7;
    g.add(arm);
  } else if (kind === 'city_light') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 6.2, 8), mats.darkSteel);
    pole.position.y = 3.1;
    g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.12), mats.darkSteel);
    arm.position.set(0.75, 6.1, 0);
    g.add(arm);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.28), mats.lanternEmissive);
    lamp.position.set(1.4, 6.02, 0);
    g.add(lamp);
  } else {
    // Lush Indian broadleaf Neem / Banyan tree
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.8, 7), mats.timberMat);
    trunk.position.y = 1.4;
    trunk.castShadow = true;
    g.add(trunk);
    const leafA = new THREE.MeshStandardMaterial({ color: 0x3b6e28, roughness: 0.88 });
    const leafB = new THREE.MeshStandardMaterial({ color: 0x4f8a36, roughness: 0.84 });
    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65, 1), leafA);
    crown1.position.set(0, 3.8, 0);
    crown1.scale.set(1.15, 0.9, 1.05);
    crown1.castShadow = true;
    g.add(crown1);
    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), leafB);
    crown2.position.set(0.85, 4.4, 0.35);
    g.add(crown2);
    const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), leafB);
    crown3.position.set(-0.78, 3.55, -0.35);
    g.add(crown3);
  }
  return g;
}

export function createBuildingGroup(seed: number, tex: ProceduralTextures, mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const palette = [0xc99156, 0xb85f70, 0x3b8c87, 0xc77757, 0x7961a3, 0xcfa958];
  const width = 4.6 + (seed % 3) * 1.4;
  const depth = 5.2 + ((seed >> 2) % 3) * 1.2;
  const height = 5.8 + ((seed >> 3) % 5) * 1.8;
  const paletteIdx = seed % palette.length;
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.stuccoColor,
    bumpMap: tex.stuccoBump,
    bumpScale: 0.06,
    normalMap: tex.stuccoNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: tex.stuccoRough,
    color: palette[paletteIdx],
    roughness: 0.84,
    metalness: 0.06
  });
  wallMat.userData.paletteIndex = paletteIdx;
  g.userData.wallMat = wallMat;

  const main = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  main.position.y = height / 2;
  main.receiveShadow = true;
  g.add(main);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.36, 0.36, depth + 0.36), mats.concrete);
  cornice.position.y = height + 0.1;
  g.add(cornice);

  // 2070 Neon roofline accent strip + occasional spire & holographic billboard
  const trimMat = seed % 2 === 0 ? mats.neonTrimCyan : mats.neonTrimPink;
  const roofNeon = new THREE.Mesh(new THREE.BoxGeometry(width + 0.42, 0.12, depth + 0.42), trimMat);
  roofNeon.position.y = height + 0.3;
  g.add(roofNeon);

  if (seed % 3 === 0) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.72, 1.35), mats.neonSign);
    sign.position.set(0, height * 0.72, depth / 2 + 0.08);
    g.add(sign);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 2.8, 6), mats.darkSteel);
    spire.position.set(0, height + 1.65, 0);
    g.add(spire);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), trimMat);
    tip.position.set(0, height + 3.1, 0);
    g.add(tip);
  }

  if (seed % 2 === 0) {
    const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.28, width * 0.31, 0.45, 10), mats.concrete);
    domeBase.position.y = height + 0.42;
    g.add(domeBase);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(width * 0.27, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      wallMat
    );
    dome.position.y = height + 0.62;
    g.add(dome);
  }

  const rows = height > 8 ? 3 : height > 6 ? 2 : 1;
  for (let r = 0; r < rows; r++) {
    const wy = (height / (rows + 0.6)) * (r + 0.8);
    for (const wz of [-depth * 0.25, depth * 0.25]) {
      const lit = ((seed + r * 3 + Math.abs(Math.round(wz))) % 3) === 0;
      const wMat = lit ? mats.windowLit : mats.windowDark;
      for (const side of [-1, 1]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.92), wMat);
        win.position.set(side * (width / 2 + 0.02), wy, wz);
        g.add(win);
      }
    }
  }
  return g;
}

/**
 * Rebuilds unique headgear/accessories when switching among the 15 characters.
 */
export function populateCharacterAccessory(
  accessoryGroup: THREE.Group,
  character: Character,
  mats: SharedMaterials,
  capMat: THREE.MeshStandardMaterial
): {
  hairStrands: THREE.Group[];
  capeSegments: THREE.Group[];
  auraGroup: THREE.Group | undefined;
  auraDiamonds: THREE.Mesh[];
  haloCrown: THREE.Group | undefined;
} {
  // Dispose previous dynamic children
  while (accessoryGroup.children.length > 0) {
    const child = accessoryGroup.children[0];
    accessoryGroup.remove(child);
    child.traverse((n) => {
      if ((n as THREE.Mesh).isMesh) {
        (n as THREE.Mesh).geometry?.dispose();
      }
    });
  }

  const hairStrands: THREE.Group[] = [];
  const capeSegments: THREE.Group[] = [];
  const auraDiamonds: THREE.Mesh[] = [];
  let auraGroup: THREE.Group | undefined;
  let haloCrown: THREE.Group | undefined;

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(character.accentColor),
    metalness: character.isSupreme || character.accessory === 'crown' ? 0.95 : 0.45,
    roughness: character.isSupreme ? 0.14 : 0.35,
    emissive: character.isSupreme ? new THREE.Color('#d4af37') : new THREE.Color(0x000000),
    emissiveIntensity: character.isSupreme ? 0.6 : 0
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(character.hairColor),
    roughness: 0.48,
    metalness: 0.25
  });

  if (character.accessory === 'akansha_supreme') {
    // 1. Sculpted golden-diamond shoulder pauldrons
    for (const sx of [-0.46, 0.46]) {
      const pauldron = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), accentMat);
      pauldron.scale.set(1.25, 0.65, 1.0);
      pauldron.position.set(sx, 1.62, 0);
      accessoryGroup.add(pauldron);
    }

    // 2. Royal-Diamond Halo Diadem Crown floating gracefully above head
    haloCrown = new THREE.Group();
    haloCrown.position.set(0, 2.26, 0);
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.025, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xffb703, emissiveIntensity: 2.4, metalness: 0.96, roughness: 0.12 })
    );
    haloRing.rotation.x = Math.PI / 2;
    haloCrown.add(haloRing);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(
        new THREE.OctahedronGeometry(i === 0 ? 0.1 : 0.065, 0),
        new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 1.5, roughness: 0.05, clearcoat: 1.0 })
      );
      spike.position.set(Math.cos(ang) * 0.28, 0.08, Math.sin(ang) * 0.28);
      haloCrown.add(spike);
    }
    accessoryGroup.add(haloCrown);

    // 3. Long flowing articulated hair strands (realistic physics sway!)
    for (let i = -2; i <= 2; i++) {
      const strandPivot = new THREE.Group();
      strandPivot.position.set(i * 0.095, 1.98, 0.22);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.42, 5, 10), hairMat);
      upper.position.set(0, -0.24, 0.06);
      upper.rotation.x = 0.22;
      strandPivot.add(upper);

      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.36, 5, 10), hairMat);
      lower.position.set(0, -0.58, 0.18);
      lower.rotation.x = 0.38;
      strandPivot.add(lower);
      accessoryGroup.add(strandPivot);
      hairStrands.push(strandPivot);
    }

    // 4. Layered golden-ivory celestial cape with dynamic sway
    const capeMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff8e7,
      emissive: 0xd4af37,
      emissiveIntensity: 0.22,
      roughness: 0.32,
      metalness: 0.4,
      clearcoat: 0.9,
      side: THREE.DoubleSide
    });
    for (let s = 0; s < 3; s++) {
      const segPivot = new THREE.Group();
      segPivot.position.set(0, 1.62 - s * 0.38, 0.26 + s * 0.14);
      const width = 0.68 + s * 0.14;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(width, 0.42, 0.04), s === 2 ? accentMat : capeMat);
      cloth.position.y = -0.18;
      segPivot.add(cloth);
      accessoryGroup.add(segPivot);
      capeSegments.push(segPivot);
    }

    // 5. Orbiting Golden-Diamond Aura Particles!
    auraGroup = new THREE.Group();
    auraGroup.position.set(0, 1.25, 0);
    const dMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff8dc,
      emissive: 0xffd700,
      emissiveIntensity: 2.8,
      roughness: 0.05,
      metalness: 0.85,
      clearcoat: 1.0
    });
    for (let i = 0; i < 8; i++) {
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), i % 2 === 0 ? dMat : new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 2.6, roughness: 0.08 }));
      const ang = (i / 8) * Math.PI * 2;
      d.position.set(Math.cos(ang) * 0.95, (i % 3 - 1) * 0.48, Math.sin(ang) * 0.95);
      auraGroup.add(d);
      auraDiamonds.push(d);
    }
    accessoryGroup.add(auraGroup);
  } else if (character.accessory === 'crown') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.22, 8, 1, true), accentMat);
    crown.position.y = 2.18;
    accessoryGroup.add(crown);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), accentMat);
      pt.position.set(Math.cos(a) * 0.25, 2.34, Math.sin(a) * 0.25);
      accessoryGroup.add(pt);
    }
  } else if (character.accessory === 'astro_helmet') {
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 18, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.55, clearcoat: 1.0 })
    );
    glass.position.y = 1.94;
    accessoryGroup.add(glass);
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.29, 14, 10, -Math.PI * 0.4, Math.PI * 0.8, Math.PI * 0.3, Math.PI * 0.36),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.95, roughness: 0.1 })
    );
    visor.position.set(0, 1.94, -0.08);
    visor.rotation.y = Math.PI;
    accessoryGroup.add(visor);
  } else if (character.accessory === 'knight_crest') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), mats.darkSteel);
    helm.position.y = 1.96;
    accessoryGroup.add(helm);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.46), accentMat);
    crest.position.set(0, 2.26, 0.02);
    accessoryGroup.add(crest);
  } else if (character.accessory === 'headphones') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 18, Math.PI), accentMat);
    band.position.y = 1.96;
    accessoryGroup.add(band);
    for (const sx of [-0.3, 0.3]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), accentMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx, 1.94, 0);
      accessoryGroup.add(cup);
    }
  } else if (character.accessory === 'visor' || character.accessory === 'pilot_goggles' || character.accessory === 'welder_goggles') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.285, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), capMat);
    cap.position.y = 1.98;
    accessoryGroup.add(cap);
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.18), accentMat);
    goggles.position.set(0, 1.96, -0.22);
    accessoryGroup.add(goggles);
  } else if (character.accessory === 'hood' || character.accessory === 'ninja_mask') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.68), capMat);
    hood.position.set(0, 1.96, 0.03);
    accessoryGroup.add(hood);
    if (character.accessory === 'ninja_mask') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.04, 8, 18), accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 2.02;
      accessoryGroup.add(band);
    }
  } else {
    // Classic cap / beanie / bandana / headband
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), capMat);
    cap.position.y = 1.98;
    cap.castShadow = true;
    accessoryGroup.add(cap);
    if (character.accessory === 'cap') {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.055, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.48 })
      );
      visor.position.set(0, 2.02, -0.24);
      accessoryGroup.add(visor);
    } else if (character.accessory === 'headband' || character.accessory === 'bandana') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.045, 8, 18), accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 2.01;
      accessoryGroup.add(band);
    }
  }

  return { hairStrands, capeSegments, auraGroup, auraDiamonds, haloCrown };
}

export function createPlayerRig(charConfig: Character, mats: SharedMaterials): PlayerRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const shirtMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(charConfig.shirtColor || '#ff9933'),
    map: mats.fabricColor,
    normalMap: mats.fabricNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: mats.fabricRough,
    roughness: 0.56,
    metalness: 0.16
  });
  const pantMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(charConfig.pantColor || '#f4ede2'),
    map: mats.fabricColor,
    normalMap: mats.fabricNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: mats.fabricRough,
    roughness: 0.68,
    metalness: 0.08
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(charConfig.capColor || '#138808'),
    normalMap: mats.fabricNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.46,
    metalness: 0.18
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(charConfig.skinColor || '#c98a55'),
    roughness: 0.54,
    metalness: 0.02
  });
  const leftShoeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(charConfig.shoeColor || '#261a12'), roughness: 0.36, metalness: 0.28 });
  const rightShoeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(charConfig.shoeColor || '#261a12'), roughness: 0.36, metalness: 0.28 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.34, 6, 12), shirtMat);
  torso.scale.set(1.16, 1.0, 0.68);
  torso.position.y = 1.24;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Futuristic 2070 luminescent chest seam & cuff accents
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(charConfig.accentColor || '#38bdf8'),
    emissive: new THREE.Color(charConfig.accentColor || '#38bdf8'),
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.6
  });
  const chestArc = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.06), trimMat);
  chestArc.position.set(0, 1.38, -0.2);
  bodyPivot.add(chestArc);

  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6, metalness: 0.12 });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.065, 8, 16), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.66;
  bodyPivot.add(collar);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.54), scarfMat);
  scarfTail.position.set(0.08, 1.6, 0.34);
  scarfTail.rotation.x = -0.35;
  bodyPivot.add(scarfTail);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.39), mats.darkSteel);
  belt.position.y = 0.88;
  bodyPivot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.41), mats.goldRim);
  buckle.position.y = 0.88;
  bodyPivot.add(buckle);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.22), mats.darkSteel);
  pack.position.set(0, 1.28, 0.26);
  pack.castShadow = true;
  bodyPivot.add(pack);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 16), skinMat);
  head.position.y = 1.94;
  head.castShadow = true;
  bodyPivot.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.275, 16, 12, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.4),
    new THREE.MeshStandardMaterial({ color: 0x1e140e, roughness: 0.78 })
  );
  hair.position.set(0, 1.92, 0.04);
  bodyPivot.add(hair);

  const accessoryGroup = new THREE.Group();
  bodyPivot.add(accessoryGroup);

  const accParts = populateCharacterAccessory(accessoryGroup, charConfig, mats, capMat);

  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const buildLeg = (xOff: number, shoeMat: THREE.MeshStandardMaterial): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 0.82, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.46, 5, 10), pantMat);
    leg.position.y = -0.34;
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.42), shoeMat);
    shoe.position.set(0, -0.71, -0.06);
    shoe.castShadow = true;
    pivot.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.44), soleMat);
    sole.position.set(0, -0.79, -0.06);
    pivot.add(sole);
    return pivot;
  };
  const leftLegPivot = buildLeg(-0.18, leftShoeMat);
  const rightLegPivot = buildLeg(0.18, rightShoeMat);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  const buildArm = (xOff: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.56, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.18, 4, 10), shirtMat);
    sleeve.position.y = -0.14;
    sleeve.castShadow = true;
    pivot.add(sleeve);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 4, 10), skinMat);
    arm.position.y = -0.44;
    arm.castShadow = true;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), skinMat);
    hand.position.y = -0.62;
    pivot.add(hand);
    return pivot;
  };
  const leftArmPivot = buildArm(-0.44);
  const rightArmPivot = buildArm(0.44);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  const hoverboard = new THREE.Group();
  hoverboard.visible = false;
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.09, 1.65),
    new THREE.MeshPhysicalMaterial({ color: 0x059669, roughness: 0.22, metalness: 0.55, clearcoat: 1.0 })
  );
  deck.position.y = 0.09;
  hoverboard.add(deck);
  const glowStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.04, 1.35),
    new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 3.2 })
  );
  glowStrip.position.y = 0.03;
  hoverboard.add(glowStrip);
  group.add(hoverboard);

  const jetpackGroup = new THREE.Group();
  jetpackGroup.visible = false;
  const thrusterMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.28, metalness: 0.82 });
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
  const flameCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending });
  const jetpackFlames: THREE.Mesh[] = [];
  for (const sx of [-0.22, 0.22]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.62, 12), thrusterMat);
    tank.position.set(sx, 1.28, 0.36);
    jetpackGroup.add(tank);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.72, 10), flameOuterMat);
    flame.rotation.x = Math.PI;
    flame.position.set(sx, 0.52, 0.36);
    jetpackGroup.add(flame);
    jetpackFlames.push(flame);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.44, 8), flameCoreMat);
    core.rotation.x = Math.PI;
    core.position.set(sx, 0.64, 0.36);
    jetpackGroup.add(core);
    jetpackFlames.push(core);
  }
  bodyPivot.add(jetpackGroup);

  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.32, 24, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 0.65, roughness: 0.08, transparent: true, opacity: 0.28, clearcoat: 1.0, depthWrite: false })
  );
  shieldBubble.position.y = 1.18;
  shieldBubble.visible = false;
  group.add(shieldBubble);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  return {
    group,
    bodyPivot,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    accessoryGroup,
    shirtMat,
    pantMat,
    capMat,
    leftShoeMat,
    rightShoeMat,
    hoverboard,
    jetpackGroup,
    jetpackFlames,
    shieldBubble,
    shadow,
    scarfTail,
    hairStrands: accParts.hairStrands,
    capeSegments: accParts.capeSegments,
    auraGroup: accParts.auraGroup,
    auraDiamonds: accParts.auraDiamonds,
    haloCrown: accParts.haloCrown
  };
}

export function createChaserRig(mats: SharedMaterials): PlayerRig {
  const rig = createPlayerRig(
    {
      id: 'tt_inspector',
      name: 'Inspector',
      subtitle: '',
      shirtColor: '#172554',
      accentColor: '#38bdf8',
      capColor: '#0f172a',
      pantColor: '#0f172a',
      skinColor: '#c48a62',
      hairColor: '#111827',
      shoeColor: '#0f172a',
      accessory: 'visor',
      cost: 0,
      unlocked: true,
      perk: '',
      stats: { speed: 5, jump: 5, magnet: 5 }
    },
    mats
  );
  // Tactical 2070 shoulder strobe beacon
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.14), mats.neonTrimPink);
  badge.position.set(-0.36, 1.66, 0.04);
  rig.bodyPivot.add(badge);
  const badgeR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.14), mats.neonTrimCyan);
  badgeR.position.set(0.36, 1.66, 0.04);
  rig.bodyPivot.add(badgeR);

  return rig;
}

/**
 * Glowing Golden Aerial Boost Ring for Jetpack Sky Flight.
 * Players fly straight through for bonus coins, score, combo boost & sparkle burst!
 */
export function createSkyRingGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  const outerMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xff9900,
    emissiveIntensity: 2.2,
    metalness: 0.9,
    roughness: 0.16
  });
  const innerMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.16, 12, 32), outerMat);
  g.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 8, 28), innerMat);
  g.add(innerRing);

  // Subtle Tiranga accent beads orbiting the ring
  const beadColors = [0xff9933, 0xffffff, 0x138808];
  const beadGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const bMat = new THREE.MeshBasicMaterial({ color: beadColors[i % 3] });
    const bead = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), bMat);
    bead.position.set(Math.cos(ang) * 1.48, Math.sin(ang) * 1.48, 0);
    beadGroup.add(bead);
  }
  g.add(beadGroup);

  // Central faint energy disc
  const coreDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.02, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  g.add(coreDisc);

  // Reuse a dummy metallic anchor reference so GC tracking knows mats
  g.userData.ringSpinner = beadGroup;
  g.userData.innerRing = innerRing;
  g.userData.sharedRef = mats.goldRim;
  return g;
}

/**
 * Festive Hot Air Balloon drifting across the upper skyway.
 */
export function createHotAirBalloonGroup(seed = 0): THREE.Group {
  const g = new THREE.Group();
  const palettes: Array<[number, number]> = [
    [0xff6b35, 0xfde047],
    [0x06b6d4, 0xf8fafc],
    [0xec4899, 0xfbbf24],
    [0x10b981, 0xfef08a],
    [0x8b5cf6, 0xfb7185]
  ];
  const [c1, c2] = palettes[seed % palettes.length];

  const envMat1 = new THREE.MeshStandardMaterial({ color: c1, roughness: 0.65, metalness: 0.05 });
  const envMat2 = new THREE.MeshStandardMaterial({ color: c2, roughness: 0.65, metalness: 0.05 });
  const basketMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const burnerMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

  // Multi-tier striped envelope
  const upper = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 12), envMat1);
  upper.scale.set(1, 1.18, 1);
  upper.position.y = 3.2;
  g.add(upper);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(2.62, 2.35, 1.15, 14, 1, true), envMat2);
  belt.position.y = 2.65;
  g.add(belt);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.15, 2.6, 12), envMat1);
  cone.rotation.x = Math.PI;
  cone.position.y = 0.9;
  g.add(cone);

  const burner = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), burnerMat);
  burner.position.y = -0.55;
  g.add(burner);

  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), basketMat);
  basket.position.y = -1.6;
  g.add(basket);

  return g;
}

/**
 * Traditional Indian Patang (Kite) with fluttering ribbon tail.
 */
export function createKiteGroup(seed = 0): THREE.Group {
  const g = new THREE.Group();
  const colors = [0xff595e, 0xffca3a, 0x06d6a0, 0x3b82f6, 0xf472b6, 0xff9933];
  const col = colors[seed % colors.length];
  const kiteMat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide });

  const diamond = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), kiteMat);
  diamond.rotation.z = Math.PI / 4;
  diamond.rotation.x = -0.35;
  g.add(diamond);

  const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 1.8), tailMat);
  tail.position.set(0, -1.25, 0.25);
  tail.rotation.x = -0.45;
  g.add(tail);
  g.userData.kiteTail = tail;
  return g;
}

/**
 * Subtle soaring bird silhouette for atmospheric open-world skies.
 */
export function createBirdFlockGroup(seed = 0): THREE.Group {
  const g = new THREE.Group();
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e1b2e, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(0.75, 0.22);
  const birds: Array<{ group: THREE.Group; lWing: THREE.Mesh; rWing: THREE.Mesh; phase: number }> = [];
  const offsets: Array<[number, number, number]> = [
    [0, 0, 0],
    [-1.4, 0.35, -0.9],
    [1.35, 0.2, -1.1],
    [-2.5, -0.2, -1.9],
    [2.4, 0.5, -2.0]
  ];
  offsets.forEach(([ox, oy, oz], i) => {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat);
    lw.position.x = -0.36;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    rw.position.x = 0.36;
    bg.add(lw, rw);
    bg.position.set(ox, oy, oz);
    bg.scale.setScalar(0.85 + ((i + seed) % 3) * 0.12);
    g.add(bg);
    birds.push({ group: bg, lWing: lw, rWing: rw, phase: seed * 1.1 + i * 0.9 });
  });
  g.userData.birds = birds;
  return g;
}

