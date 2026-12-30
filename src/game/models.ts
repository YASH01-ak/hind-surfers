import * as THREE from 'three';
import { Character } from './types';
import { ProceduralTextures } from './textures';

export interface PlayerRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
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
  dispose: () => void;
}

export function createSharedMaterials(tex: ProceduralTextures): SharedMaterials {
  const shadowPlane = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.72
  });

  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x262933,
    roughness: 0.42,
    metalness: 0.85
  });

  const brushedSteel = new THREE.MeshStandardMaterial({
    map: tex.steelColor,
    roughnessMap: tex.steelRough,
    color: 0xd8dee6,
    roughness: 0.28,
    metalness: 0.92
  });

  const concrete = new THREE.MeshStandardMaterial({
    map: tex.concreteColor,
    bumpMap: tex.concreteBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.04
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
    emissiveIntensity: 3.6,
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
    roughness: 0.22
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
    windowDark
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
    dispose: () => list.forEach((m) => m.dispose())
  };
}

/**
 * Composite multi-part Indian Railway carriage (Vande Bharat or Rajdhani).
 * Pivot sits at bottom-center of front face (z = 0, extending along -Z by `length`).
 */
export function createTrainGroup(
  variant: 'vande_bharat' | 'rajdhani_red' | 'rajdhani_blue',
  length: number,
  tex: ProceduralTextures,
  mats: SharedMaterials
): THREE.Group {
  const g = new THREE.Group();
  const w = 2.45;
  const h = 3.55;
  const isVande = variant === 'vande_bharat';

  const liveryTex =
    variant === 'vande_bharat'
      ? tex.vandeLivery
      : variant === 'rajdhani_red'
      ? tex.rajdhaniRedLivery
      : tex.rajdhaniBlueLivery;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: isVande ? 0xe6ebf0 : variant === 'rajdhani_red' ? 0x992e29 : 0x1e5694,
    roughness: isVande ? 0.24 : 0.34,
    metalness: isVande ? 0.55 : 0.38,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16
  });

  const frontMat = new THREE.MeshPhysicalMaterial({
    map: liveryTex,
    roughness: isVande ? 0.22 : 0.34,
    metalness: isVande ? 0.48 : 0.32,
    clearcoat: 0.75,
    clearcoatRoughness: 0.15
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: isVande ? 0xc6ced8 : 0xb3b8c2,
    roughness: 0.48,
    metalness: 0.62
  });

  // 1. Primary rounded-bevel carriage hull
  const shape = new THREE.Shape();
  const hw = w / 2;
  const r = 0.26;
  shape.moveTo(-hw + r, 0.42);
  shape.lineTo(hw - r, 0.42);
  shape.quadraticCurveTo(hw, 0.42, hw, 0.42 + r);
  shape.lineTo(hw, h - r * 1.4);
  shape.quadraticCurveTo(hw, h, hw - r * 1.6, h);
  shape.lineTo(-hw + r * 1.6, h);
  shape.quadraticCurveTo(-hw, h, -hw, h - r * 1.4);
  shape.lineTo(-hw, 0.42 + r);
  shape.quadraticCurveTo(-hw, 0.42, -hw + r, 0.42);

  const hullGeo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: isVande ? 0.22 : 0.1,
    bevelSize: 0.08,
    bevelSegments: 3
  });
  hullGeo.translate(0, 0, -length);
  const hull = new THREE.Mesh(hullGeo, bodyMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  // 2. Front livery nameplate panel (faces +Z toward player/camera)
  const frontPanel = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.18, 1.35), frontMat);
  frontPanel.position.set(0, 1.25, isVande ? 0.29 : 0.17);
  g.add(frontPanel);

  // 3. Recessed glossy cockpit windshield
  const ws = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 1.15, 0.12), mats.windshield);
  ws.position.set(0, 2.58, isVande ? 0.25 : 0.13);
  g.add(ws);

  // Windshield wiper blades
  for (const wx of [-0.42, 0.42]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.04), mats.darkSteel);
    wiper.position.set(wx, 2.48, isVande ? 0.33 : 0.21);
    wiper.rotation.z = 0.28;
    g.add(wiper);
  }

  // 4. Accent stripe wrapping carriage sides
  const stripeMat = new THREE.MeshStandardMaterial({
    color: isVande ? 0x1d4ed8 : 0xea8b24,
    roughness: 0.28,
    metalness: 0.35
  });
  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.19, 0.38, length + 0.02), stripeMat);
  sideStripe.position.set(0, 1.22, -length / 2);
  g.add(sideStripe);

  // 5. Realistic passenger side window strips (lit interior glow + tinted glass bays)
  const sideWinMat = new THREE.MeshStandardMaterial({
    map: tex.trainSideWindows,
    emissive: 0xffd28a,
    emissiveMap: tex.trainSideWindows,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.35
  });
  const sideWinLen = Math.max(0.5, length - 0.9);
  for (const sx of [-1, 1]) {
    const winPanel = new THREE.Mesh(new THREE.PlaneGeometry(sideWinLen, 0.78), sideWinMat);
    winPanel.position.set(sx * (w / 2 + 0.095), 2.42, -length / 2);
    winPanel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(winPanel);
  }

  // Front chrome handrails flanking the cab door
  for (const hx of [-w * 0.42, w * 0.42]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 8), mats.brushedSteel);
    rail.position.set(hx, 1.5, isVande ? 0.31 : 0.19);
    g.add(rail);
  }

  // 6. Roof AC shroud, dual HVAC pods & raised pantograph frame
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.24, Math.max(0.6, length - 0.6)), roofMat);
  roofCap.position.set(0, h + 0.16, -length / 2);
  roofCap.castShadow = true;
  g.add(roofCap);

  const podCount = Math.max(1, Math.floor(length / 7));
  for (let i = 0; i < podCount; i++) {
    const pz = -2.8 - i * 6.5;
    if (pz < -length + 1.4) continue;
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 2.2), mats.darkSteel);
    hvac.position.set(0, h + 0.38, pz);
    g.add(hvac);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), mats.brushedSteel);
    fan.position.set(0, h + 0.52, pz);
    g.add(fan);
  }

  const panto = new THREE.Group();
  panto.position.set(0, h + 0.28, -Math.min(2.4, length * 0.35));
  for (const sx of [-0.45, 0.45]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), mats.darkSteel);
    arm.position.set(sx * 0.65, 0.35, 0);
    arm.rotation.z = sx > 0 ? 0.55 : -0.55;
    panto.add(arm);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.12), mats.brushedSteel);
  bar.position.set(0, 0.72, 0);
  panto.add(bar);
  g.add(panto);

  // 7. Front bumper, cowcatcher grille bars, coupler knuckle & undercarriage bogies
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.32, 0.44), mats.darkSteel);
  bumper.position.set(0, 0.42, 0.16);
  g.add(bumper);

  // Steel cowcatcher slats
  for (let gx = -0.82; gx <= 0.83; gx += 0.27) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.08), mats.brushedSteel);
    slat.position.set(gx, 0.22, isVande ? 0.34 : 0.26);
    slat.rotation.x = 0.28;
    g.add(slat);
  }
  const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.34), mats.darkSteel);
  coupler.position.set(0, 0.48, isVande ? 0.4 : 0.3);
  g.add(coupler);

  const undercarriage = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.42, length), mats.darkSteel);
  undercarriage.position.set(0, 0.22, -length / 2);
  g.add(undercarriage);

  // Wheels peeking along track rails
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.16, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [-1.2, -2.5, -length + 1.2, -length + 2.5]) {
    if (wz > -0.3 || wz < -length + 0.3) continue;
    for (const wx of [-0.74, 0.74]) {
      const wh = new THREE.Mesh(wheelGeo, mats.brushedSteel);
      wh.position.set(wx, 0.32, wz);
      g.add(wh);
    }
  }

  // 8. Dual High-Beam LED Headlights (bloom trigger!) + Marker Lamp
  const lampGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.12, 14);
  lampGeo.rotateX(Math.PI / 2);
  for (const lx of [-0.72, 0.72]) {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14), mats.darkSteel);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(lx, 0.88, isVande ? 0.29 : 0.16);
    g.add(bezel);

    const lamp = new THREE.Mesh(lampGeo, mats.headlight);
    lamp.position.set(lx, 0.88, isVande ? 0.31 : 0.18);
    g.add(lamp);
  }
  const topLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.1), mats.headlight);
  topLamp.position.set(0, 3.28, isVande ? 0.27 : 0.15);
  g.add(topLamp);

  // Pulsing warning beacon / headlight halo for moving oncoming trains
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const warningBeacon = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.15), beaconMat);
  warningBeacon.position.set(0, 0.92, isVande ? 0.38 : 0.24);
  warningBeacon.name = 'warningBeacon';
  g.add(warningBeacon);

  // 9. Soft Contact Shadow underneath carriage
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.38, length + 2.2), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.04, -length / 2 + 0.2);
  g.add(shadow);

  return g;
}

export function createLowBarrierGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  // Concrete base footings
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
  // Main retro-reflective hazard crossbar
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.56, 0.16), mats.lowHazard);
  bar.position.set(0, 0.88, 0.06);
  bar.castShadow = true;
  bar.receiveShadow = true;
  g.add(bar);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.05), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0);
  g.add(shadow);

  return g;
}

export function createHighBarrierGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  for (const sx of [-1.18, 1.18]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.46), mats.concrete);
    foot.position.set(sx, 0.11, 0);
    foot.castShadow = true;
    g.add(foot);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, 0.16), mats.darkSteel);
    col.position.set(sx, 1.56, 0);
    col.castShadow = true;
    g.add(col);
  }
  // Overhead yellow/black hazard gantry beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.86, 0.22), mats.highHazard);
  beam.position.set(0, 2.52, 0);
  beam.castShadow = true;
  beam.receiveShadow = true;
  g.add(beam);

  // Diagonal corner gussets
  for (const sx of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.08), mats.darkSteel);
    brace.position.set(sx * 0.96, 1.98, 0);
    brace.rotation.z = sx * 0.72;
    g.add(brace);
  }

  // Dual amber warning beacons
  for (const bx of [-0.95, 0.95]) {
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 12), mats.amberBeacon);
    beacon.position.set(bx, 3.02, 0);
    g.add(beacon);
  }

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.1), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0);
  g.add(shadow);

  return g;
}

/**
 * Indian Railway Signal Post obstacle: dodge left/right around the narrow mast.
 */
export function createSignalGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  // Concrete plinth base
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.32, 0.86), mats.concrete);
  base.position.set(0, 0.16, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Black & white hazard lower bands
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

  // Tall steel signal mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 2.25, 12), mats.darkSteel);
  mast.position.set(0, 3.12, 0);
  mast.castShadow = true;
  g.add(mast);

  // Signal aspect head housing
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.48, 0.34), mats.darkSteel);
  head.position.set(0, 3.65, 0.14);
  head.castShadow = true;
  g.add(head);

  // Red (top) & Amber (bottom) glowing railway signal lamps
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xff4d4f,
    emissive: 0xff2222,
    emissiveIntensity: 3.4,
    roughness: 0.15
  });
  const redLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 14), redMat);
  redLamp.rotation.x = Math.PI / 2;
  redLamp.position.set(0, 4.02, 0.33);
  redLamp.name = 'signalRed';
  g.add(redLamp);

  const amberLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 14), mats.amberBeacon);
  amberLamp.rotation.x = Math.PI / 2;
  amberLamp.position.set(0, 3.28, 0.33);
  g.add(amberLamp);

  // Visor hoods over lamps
  for (const hy of [4.19, 3.45]) {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.28), mats.darkSteel);
    hood.position.set(0, hy, 0.42);
    g.add(hood);
  }

  // Contact shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.03, 0);
  g.add(shadow);

  return g;
}

/**
 * Mystery Surprise Box: golden glowing cube with crimson ribbon & floating sparkle aura.
 */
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
    roughness: 0.3,
    metalness: 0.2
  });

  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), boxMat);
  cube.castShadow = true;
  cube.name = 'mysteryCube';
  g.add(cube);

  const ribX = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.98, 0.2), ribbonMat);
  const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.98, 0.98), ribbonMat);
  g.add(ribX, ribZ);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.055, 8, 22),
    mats.amberBeacon
  );
  ring.rotation.x = Math.PI / 2;
  ring.name = 'mysteryRing';
  g.add(ring);

  return g;
}

/**
 * Animated Railway Ticket Inspector / Constable chasing behind the player.
 */
export function createChaserRig(mats: SharedMaterials): PlayerRig {
  const rig = createPlayerRig(
    {
      id: 'tt_inspector',
      name: 'TT Inspector',
      subtitle: '',
      emoji: '',
      shirtColor: '#1e3a8a',
      capColor: '#0f172a',
      pantColor: '#1e293b',
      cost: 0,
      unlocked: true,
      perk: ''
    },
    mats
  );
  // Subtle flashing red/blue torch beacon held in right hand for chase tension
  const torchMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const torch = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), torchMat);
  torch.position.set(0, -0.58, -0.18);
  torch.name = 'chaserTorch';
  rig.rightArmPivot.add(torch);
  return rig;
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

  // Outer beveled torus rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 8, 20), mats.goldRim);
  g.add(rim);

  return g;
}

/**
 * Rare Diamond Star gem: spinning faceted glowing cyan octahedron with halo ring.
 */
export function createDiamondGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.45,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), gemMat);
  gem.scale.set(0.95, 1.35, 0.95);
  gem.castShadow = true;
  gem.name = 'diamondGem';
  g.add(gem);

  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.6
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 8, 24), haloMat);
  halo.rotation.x = Math.PI / 2.3;
  halo.name = 'diamondHalo';
  g.add(halo);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -1.0, 0);
  g.add(shadow);

  return g;
}

/**
 * Glowing Spring Trampoline Pad: dark steel base, coiled springs & bright emerald bounce plate.
 */
export function createSpringPadGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.16, 20), mats.darkSteel);
  base.position.y = 0.08;
  base.receiveShadow = true;
  g.add(base);

  // Stacked spring coils
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 8, 20), mats.brushedSteel);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.2 + i * 0.12;
    coil.name = `coil_${i}`;
    g.add(coil);
  }

  const padMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 2.2,
    roughness: 0.22,
    metalness: 0.35
  });
  const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.86, 0.14, 20), padMat);
  topDisc.position.y = 0.56;
  topDisc.name = 'springTop';
  topDisc.castShadow = true;
  g.add(topDisc);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.72, 24), ringMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.64;
  outerRing.name = 'springRing';
  g.add(outerRing);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), mats.shadowPlane);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  return g;
}

export function createPowerupGroup(icon: string, colorHex: string, mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const col = new THREE.Color(colorHex);

  const ringMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.8
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 12, 24), ringMat);
  outerRing.name = 'ring1';
  g.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 10, 20), mats.brushedSteel);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.name = 'ring2';
  g.add(innerRing);

  const coreMat = new THREE.MeshPhysicalMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 0.75,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.45,
    clearcoat: 1.0
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), coreMat);
  g.add(core);

  // Crisp sprite icon in center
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

  return g;
}

export function createOHEMastGroup(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const trackHalfSpan = 5.4;
  const height = 6.2;

  for (const sx of [-trackHalfSpan, trackHalfSpan]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.45, 0.62), mats.concrete);
    base.position.set(sx, 0.22, 0);
    g.add(base);

    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.26, height, 0.26), mats.darkSteel);
    mast.position.set(sx, height / 2 + 0.15, 0);
    mast.castShadow = true;
    g.add(mast);
  }

  // Top lattice portal beam
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(trackHalfSpan * 2 + 0.4, 0.22, 0.22), mats.darkSteel);
  topBeam.position.set(0, height - 0.15, 0);
  g.add(topBeam);

  const lowBeam = new THREE.Mesh(new THREE.BoxGeometry(trackHalfSpan * 2 + 0.2, 0.12, 0.16), mats.darkSteel);
  lowBeam.position.set(0, height - 0.58, 0);
  g.add(lowBeam);

  // Warm overhead sodium lamps over all 3 lanes (bloom trigger!)
  for (const lx of [-3.1, 0, 3.1]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.3), mats.darkSteel);
    housing.position.set(lx, height - 0.72, 0);
    g.add(housing);

    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.22), mats.lanternEmissive);
    bulb.position.set(lx, height - 0.80, 0);
    g.add(bulb);
  }

  return g;
}

export function createBuildingGroup(
  seed: number,
  tex: ProceduralTextures,
  mats: SharedMaterials
): THREE.Group {
  const g = new THREE.Group();
  const palette = [0xc99156, 0xb85f70, 0x3b8c87, 0xc77757, 0x7961a3, 0xcfa958];
  const color = palette[seed % palette.length];
  const width = 4.6 + (seed % 3) * 1.4;
  const depth = 5.2 + ((seed >> 2) % 3) * 1.2;
  const height = 5.4 + ((seed >> 3) % 5) * 1.5;

  const paletteIdx = seed % palette.length;
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.stuccoColor,
    bumpMap: tex.stuccoBump,
    bumpScale: 0.06,
    roughnessMap: tex.stuccoRough,
    color: palette[paletteIdx],
    roughness: 0.86,
    metalness: 0.04
  });
  wallMat.userData.paletteIndex = paletteIdx;
  g.userData.wallMat = wallMat;

  // Main building volume
  const main = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  main.position.y = height / 2;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Roof parapet & cornice trim
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.36, 0.36, depth + 0.36), mats.concrete);
  cornice.position.y = height + 0.1;
  g.add(cornice);

  // Optional Indian arch dome chhatri
  if (seed % 2 === 0) {
    const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.28, width * 0.31, 0.45, 12), mats.concrete);
    domeBase.position.y = height + 0.42;
    g.add(domeBase);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(width * 0.27, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      wallMat
    );
    dome.position.y = height + 0.62;
    g.add(dome);
  }

  // Windows on front and track-facing side
  const rows = height > 7.5 ? 2 : 1;
  for (let r = 0; r < rows; r++) {
    const wy = height * (rows === 2 ? (r === 0 ? 0.36 : 0.72) : 0.56);
    for (const wz of [-depth * 0.25, depth * 0.25]) {
      const lit = ((seed + r * 3 + Math.abs(Math.round(wz))) % 3) === 0;
      const wMat = lit ? mats.windowLit : mats.windowDark;
      for (const side of [-1, 1]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.95), wMat);
        win.position.set(side * (width / 2 + 0.02), wy, wz);
        g.add(win);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 1.12), mats.concrete);
        sill.position.set(side * (width / 2 + 0.08), wy - 0.62, wz);
        g.add(sill);
      }
    }
  }

  return g;
}

export function createPlayerRig(charConfig: Character, mats: SharedMaterials): PlayerRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const shirtMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(charConfig.shirtColor || '#ff9933'),
    roughness: 0.72,
    metalness: 0.05
  });
  const pantMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(charConfig.pantColor || '#f4ede2'),
    roughness: 0.82,
    metalness: 0.02
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(charConfig.capColor || '#138808'),
    roughness: 0.62,
    metalness: 0.08
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc98a55,
    roughness: 0.58,
    metalness: 0.02
  });
  const leftShoeMat = new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.5, metalness: 0.15 });
  const rightShoeMat = new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.5, metalness: 0.15 });

  // Torso (Sculpted Kurta / Jacket with rounded shoulders)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.34, 6, 12), shirtMat);
  torso.scale.set(1.16, 1.0, 0.68);
  torso.position.y = 1.24;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Flowing neck scarf / collar accent with animated tail
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.68,
    metalness: 0.05
  });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.065, 8, 16), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.66;
  bodyPivot.add(collar);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.54), scarfMat);
  scarfTail.position.set(0.08, 1.6, 0.34);
  scarfTail.rotation.x = -0.35;
  scarfTail.name = 'scarfTail';
  bodyPivot.add(scarfTail);

  // Subtle belt with metallic buckle
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.39), mats.darkSteel);
  belt.position.y = 0.88;
  bodyPivot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.41), mats.goldRim);
  buckle.position.y = 0.88;
  bodyPivot.add(buckle);

  // Backpack / messenger pouch with twin straps for rich rear silhouette
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.22), mats.darkSteel);
  pack.position.set(0, 1.28, 0.26);
  pack.castShadow = true;
  bodyPivot.add(pack);
  for (const sx of [-0.16, 0.16]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.42), mats.darkSteel);
    strap.position.set(sx, 1.38, 0.05);
    bodyPivot.add(strap);
  }

  // Head + Hair edge + Cap/Turban + Visor
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 16), skinMat);
  head.position.y = 1.94;
  head.castShadow = true;
  bodyPivot.add(head);

  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e140e, roughness: 0.85 });
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.275, 16, 12, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.4), hairMat);
  hair.position.set(0, 1.92, 0.04);
  bodyPivot.add(hair);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), capMat);
  cap.position.y = 1.98;
  cap.castShadow = true;
  bodyPivot.add(cap);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.055, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.48 })
  );
  visor.position.set(0, 2.02, -0.24);
  bodyPivot.add(visor);

  // Legs with sculpted cylindrical calves & white-soled sneakers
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

  // Arms with rounded sleeves, forearms & hands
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

  // Tejas Hoverboard Deck with glowing emerald under-thrusters
  const hoverboard = new THREE.Group();
  hoverboard.visible = false;
  const deckMat = new THREE.MeshPhysicalMaterial({
    color: 0x059669,
    roughness: 0.22,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 3.2,
    roughness: 0.15
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 1.65), deckMat);
  deck.position.y = 0.09;
  hoverboard.add(deck);
  const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 1.35), glowMat);
  glowStrip.position.y = 0.03;
  hoverboard.add(glowStrip);
  group.add(hoverboard);

  // Tejas Jetpack twin thruster rig (hidden until Jetpack power-up active)
  const jetpackGroup = new THREE.Group();
  jetpackGroup.visible = false;
  const thrusterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.28,
    metalness: 0.82
  });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending
  });
  const jetpackFlames: THREE.Mesh[] = [];
  for (const sx of [-0.22, 0.22]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.62, 12), thrusterMat);
    tank.position.set(sx, 1.28, 0.36);
    jetpackGroup.add(tank);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.14, 12), mats.darkSteel);
    nozzle.position.set(sx, 0.92, 0.36);
    jetpackGroup.add(nozzle);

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

  // Translucent Glowing Shield Bubble Aura
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.32, 24, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xc084fc,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.65,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.28,
      clearcoat: 1.0,
      depthWrite: false
    })
  );
  shieldBubble.position.y = 1.18;
  shieldBubble.visible = false;
  group.add(shieldBubble);

  // Soft Ground Contact Shadow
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
    scarfTail
  };
}
