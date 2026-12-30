import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Character, GameObject, ThemeConfig, ThemeId } from './types';
import { createProceduralTextures, ProceduralTextures } from './textures';
import { Fallback2DRenderer } from './fallback2d';
import {
  createBuildingGroup,
  createChaserRig,
  createCoinGroup,
  createDiamondGroup,
  createHighBarrierGroup,
  createLowBarrierGroup,
  createMysteryBoxGroup,
  createOHEMastGroup,
  createPlayerRig,
  createPowerupGroup,
  createSharedMaterials,
  createSignalGroup,
  createSpringPadGroup,
  createTrainGroup,
  PlayerRig,
  SharedMaterials
} from './models';

const LANE_WIDTH = 3.1;
const Z_SCALE = 1.65; // Maps engine z distance into crisp 3D meters
const TRACK_LEN = 180;
const SLEEPER_COUNT = 72;
const SLEEPER_SPACING = 2.0;
const OHE_COUNT = 10;
const OHE_SPACING = 16.0;
const BUILDING_PAIRS = 14;
const BUILDING_SPACING = 12.0;
const ROCK_COUNT = 96;
const GRASS_COUNT = 150;

// Reusable scratch objects (zero GC per frame)
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _vec3 = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

interface PooledParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  kind: 'dust' | 'spark' | 'debris';
}

export class GameRenderer {
  public canvas: HTMLCanvasElement;
  public W = 0;
  public H = 0;
  public hz = 0;
  public base = 0;
  public LW = 0;
  public readonly isSoftwareGl: boolean = false;

  private mount: HTMLElement;
  private fallback: Fallback2DRenderer | null = null;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private sunDisc!: THREE.Mesh;
  private currentThemeId: ThemeId | '' = '';
  private skyCache = new Map<ThemeId, THREE.CanvasTexture>();
  private rainLines!: THREE.LineSegments;
  private rainSeeds: Array<{ x: number; y: number; z: number; spd: number; len: number }> = [];
  private splashMesh!: THREE.InstancedMesh;
  private splashSeeds: Array<{ x: number; z: number; phase: number; spd: number }> = [];
  private confettiMesh!: THREE.InstancedMesh;
  private confettiSeeds: Array<{ x: number; y: number; z: number; spd: number; phase: number }> = [];
  private snowPoints!: THREE.Points;
  private snowSeeds: Array<{ x: number; y: number; z: number; spd: number; phase: number }> = [];
  private neonPoints!: THREE.Points;
  private neonSeeds: Array<{ x: number; y: number; z: number; spd: number; phase: number }> = [];
  private mountainGroup!: THREE.Group;
  private outerGroundMat!: THREE.MeshStandardMaterial;
  private ballastMat!: THREE.MeshStandardMaterial;

  private textures!: ProceduralTextures;
  private mats!: SharedMaterials;
  private playerRig!: PlayerRig;
  private chaserRig!: PlayerRig;
  private activeCharId = '';

  // Scrolling track & environment structures
  private ballastMesh!: THREE.Mesh;
  private sleepersMesh!: THREE.InstancedMesh;
  private rocksMesh!: THREE.InstancedMesh;
  private grassMesh!: THREE.InstancedMesh;
  private oheMasts: THREE.Group[] = [];
  private buildingRows: Array<{ zBase: number; left: THREE.Group; right: THREE.Group }> = [];
  private rockOffsets: Array<{ x: number; z: number; s: number; rot: number; color: number }> = [];
  private grassOffsets: Array<{ x: number; z: number; s: number; rot: number; color: number }> = [];

  // Dynamic obstacle groups keyed by object reference
  private objectMeshes = new Map<GameObject, THREE.Group>();
  private particlePool: PooledParticle[] = [];
  private particleGroup = new THREE.Group();
  private dustGeo = new THREE.DodecahedronGeometry(0.18, 0);
  private sparkGeo = new THREE.OctahedronGeometry(0.13, 0);
  private debrisGeo = new THREE.BoxGeometry(0.22, 0.16, 0.22);

  constructor(mount: HTMLElement) {
    this.mount = mount;
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.hz = this.H * 0.36;
    this.base = this.H * 0.86;
    this.LW = Math.min(this.W * 0.32, this.H * 0.27);

    // Try creating a single WebGL2 (or WebGL1) context on a fresh canvas.
    // On older drivers (e.g. Direct3D9Ex Intel HD) or restricted sandboxes,
    // gracefully fall back to the atmospheric 2D perspective renderer.
    const webglCanvas = document.createElement('canvas');
    webglCanvas.className = 'absolute inset-0 w-full h-full block';
    let gl: WebGL2RenderingContext | null = null;
    try {
      const attrs: WebGLContextAttributes = {
        alpha: false,
        antialias: true,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false
      };
      gl = webglCanvas.getContext('webgl2', attrs) as WebGL2RenderingContext | null;
    } catch {
      gl = null;
    }

    if (!gl) {
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'absolute inset-0 w-full h-full block';
      mount.innerHTML = '';
      mount.appendChild(this.canvas);
      this.fallback = new Fallback2DRenderer(this.canvas);
      return;
    }

    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      (this as { isSoftwareGl: boolean }).isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);

      mount.innerHTML = '';
      mount.appendChild(webglCanvas);
      this.canvas = webglCanvas;

      // 1. WebGLRenderer with ACESFilmicToneMapping & PCFSoftShadowMap
      this.renderer = new THREE.WebGLRenderer({
        canvas: webglCanvas,
        context: gl,
        antialias: !this.isSoftwareGl,
        powerPreference: 'default'
      });
    } catch {
      // If Three.js still fails to adopt the context, fall back cleanly to 2D canvas
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'absolute inset-0 w-full h-full block';
      mount.innerHTML = '';
      mount.appendChild(this.canvas);
      this.fallback = new Fallback2DRenderer(this.canvas);
      return;
    }

    mount.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.activateFallback();
    });

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.W, this.H, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 2. Scene, Sky Background & Exponential Distance Fog (THREE.FogExp2)
    this.scene = new THREE.Scene();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.mats = createSharedMaterials(this.textures);

    this.scene.background = this.textures.skyEquirect;
    this.scene.fog = new THREE.FogExp2(0xdd8f5c, 0.0115);

    // 3. HDR-like IBL Environment Map via PMREMGenerator + RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 4. Camera (3D third-person chase camera looking down the railway tracks)
    this.camera = new THREE.PerspectiveCamera(56, this.W / Math.max(1, this.H), 0.2, 260);
    this.camera.position.set(0, 5.2, 9.2);
    this.camera.lookAt(0, 1.9, -18);

    // 5. Realistic Lighting Rig
    // Cool sky / warm ground bounce
    this.hemiLight = new THREE.HemisphereLight(0x88aad9, 0x5c3c2a, 0.95);
    this.scene.add(this.hemiLight);

    // Warm golden-hour sunlight with high-res PCFSoftShadowMap
    this.sunLight = new THREE.DirectionalLight(0xffd6a0, 3.0);
    this.sunLight.position.set(16, 20, -28);
    this.sunLight.target.position.set(0, 0, -18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 120;
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 34;
    this.sunLight.shadow.camera.bottom = -28;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.sunLight.shadow.radius = 2.5;
    this.scene.add(this.sunLight, this.sunLight.target);

    // Subtle cool rim/fill light from rear-left for strong silhouette separation
    const rimLight = new THREE.DirectionalLight(0x7ca2de, 0.7);
    rimLight.position.set(-14, 10, 16);
    this.scene.add(rimLight);

    // Glowing Sun Disc in the distant sunset horizon
    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe4a8, fog: false })
    );
    this.sunDisc.position.set(12, 18, -195);
    this.scene.add(this.sunDisc);

    // 6. Build Static & Instanced Railway World + Theme Weather
    this.buildEnvironment();
    this.buildWeather();

    // 7. Player Rig
    this.playerRig = createPlayerRig(
      {
        id: 'veer',
        name: 'Veer',
        subtitle: '',
        emoji: '',
        shirtColor: '#ff9933',
        capColor: '#138808',
        pantColor: '#f4ede2',
        cost: 0,
        unlocked: true,
        perk: ''
      },
      this.mats
    );
    this.scene.add(this.playerRig.group);
    this.chaserRig = createChaserRig(this.mats);
    this.chaserRig.group.position.set(0, 0, 2.8);
    this.scene.add(this.chaserRig.group);
    this.scene.add(this.particleGroup);

    // 8. Post-Processing Stack (EffectComposer + RenderPass + subtle UnrealBloomPass + OutputPass)
    if (!this.isSoftwareGl) {
      try {
        this.composer = new EffectComposer(this.renderer);
        this.composer.setPixelRatio(dpr);
        this.composer.setSize(this.W, this.H);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloomPass = new UnrealBloomPass(
          new THREE.Vector2(Math.max(1, Math.floor(this.W / 2)), Math.max(1, Math.floor(this.H / 2))),
          0.24,
          0.42,
          0.92
        );
        this.composer.addPass(this.bloomPass);
        this.composer.addPass(new OutputPass());
        this.renderer.compile(this.scene, this.camera);
      } catch {
        this.composer = null;
        this.bloomPass = null;
      }
    }
  }

  private activateFallback() {
    if (this.fallback) return;
    const c = document.createElement('canvas');
    c.className = 'absolute inset-0 w-full h-full block';
    this.mount.innerHTML = '';
    this.mount.appendChild(c);
    this.canvas = c;
    this.fallback = new Fallback2DRenderer(c);
  }

  private buildEnvironment() {
    // Ground outer terrain extending to horizon fog
    this.outerGroundMat = new THREE.MeshStandardMaterial({
      color: 0x3b2f2c,
      roughness: 0.94,
      metalness: 0.02
    });
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(180, TRACK_LEN + 100),
      this.outerGroundMat
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.set(0, -0.22, -TRACK_LEN / 2 + 25);
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // Distant Layered Mountain Range / Skyline Peaks behind fog horizon
    this.mountainGroup = new THREE.Group();
    const peakMat = new THREE.MeshStandardMaterial({ color: 0x3b3554, roughness: 0.95, metalness: 0.05 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78, metalness: 0.05 });
    for (let i = 0; i < 14; i++) {
      const px = -105 + i * 16 + ((i * 7) % 5) * 1.4;
      const h = 22 + ((i * 13) % 7) * 5.2;
      const r = 14 + ((i * 5) % 4) * 3.5;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), peakMat);
      peak.position.set(px, h * 0.42 - 3, -155 - (i % 3) * 14);
      peak.rotation.y = i * 0.7;
      this.mountainGroup.add(peak);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, h * 0.36, 5), snowCapMat);
      cap.position.set(px, h * 0.42 - 3 + h * 0.33, -155 - (i % 3) * 14);
      cap.rotation.y = i * 0.7;
      cap.name = 'snowCap';
      this.mountainGroup.add(cap);
    }
    this.scene.add(this.mountainGroup);

    // Raised textured gravel ballast bed beneath the 3 railway tracks
    this.ballastMat = new THREE.MeshStandardMaterial({
      map: this.textures.ballastColor,
      bumpMap: this.textures.ballastBump,
      bumpScale: 0.14,
      roughnessMap: this.textures.ballastRough,
      roughness: 0.96,
      metalness: 0.04
    });
    this.ballastMesh = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, TRACK_LEN), this.ballastMat);
    this.ballastMesh.position.set(0, -0.11, -TRACK_LEN / 2 + 22);
    this.ballastMesh.receiveShadow = true;
    this.scene.add(this.ballastMesh);

    // Concrete drainage curbs flanking the ballast bed for crisp railway framing
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, TRACK_LEN), this.mats.concrete);
      curb.position.set(side * 6.0, -0.05, -TRACK_LEN / 2 + 22);
      curb.receiveShadow = true;
      this.scene.add(curb);
    }

    // Instanced Concrete Sleepers (ties)
    const sleeperGeo = new THREE.BoxGeometry(10.2, 0.14, 0.42);
    this.sleepersMesh = new THREE.InstancedMesh(sleeperGeo, this.mats.concrete, SLEEPER_COUNT);
    this.sleepersMesh.receiveShadow = true;
    this.sleepersMesh.frustumCulled = false;
    this.scene.add(this.sleepersMesh);

    // Continuous Steel Rails + Catenary Overhead Wires for all 3 lanes
    const railGeo = new THREE.BoxGeometry(0.14, 0.18, TRACK_LEN);
    const wireGeo = new THREE.BoxGeometry(0.035, 0.035, TRACK_LEN);
    for (const lane of [-1, 0, 1]) {
      const lx = lane * LANE_WIDTH;
      for (const ro of [-0.74, 0.74]) {
        const rail = new THREE.Mesh(railGeo, this.mats.brushedSteel);
        rail.position.set(lx + ro, 0.14, -TRACK_LEN / 2 + 22);
        rail.castShadow = true;
        rail.receiveShadow = true;
        this.scene.add(rail);
      }
      const wire = new THREE.Mesh(wireGeo, this.mats.darkSteel);
      wire.position.set(lx, 5.2, -TRACK_LEN / 2 + 22);
      this.scene.add(wire);
    }

    // Overhead Electric Traction Masts (OHE portals)
    for (let i = 0; i < OHE_COUNT; i++) {
      const mast = createOHEMastGroup(this.mats);
      mast.position.z = -i * OHE_SPACING;
      this.scene.add(mast);
      this.oheMasts.push(mast);
    }

    // Trackside Indian Buildings along both embankments
    for (let i = 0; i < BUILDING_PAIRS; i++) {
      const zBase = -i * BUILDING_SPACING;
      const left = createBuildingGroup(i * 7 + 3, this.textures, this.mats);
      const right = createBuildingGroup(i * 11 + 5, this.textures, this.mats);
      left.position.set(-9.6 - (i % 2) * 1.1, 0, zBase);
      right.position.set(9.6 + ((i + 1) % 2) * 1.1, 0, zBase);
      this.scene.add(left, right);
      this.buildingRows.push({ zBase, left, right });
    }

    // Instanced Embankment Rocks with ±15% scale & subtle tint variation
    const rockGeo = new THREE.DodecahedronGeometry(0.28, 1);
    const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.05, color: 0xffffff });
    this.rocksMesh = new THREE.InstancedMesh(rockGeo, rockMat, ROCK_COUNT);
    this.rocksMesh.frustumCulled = false;
    this.rocksMesh.receiveShadow = true;
    const rand = (s: number) => {
      const x = Math.sin(s * 127.1 + 311.7) * 43758.5453123;
      return x - Math.floor(x);
    };
    for (let i = 0; i < ROCK_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (5.8 + rand(i * 3.3) * 2.2);
      const z = rand(i * 7.1) * 140;
      const s = 0.65 + rand(i * 5.9) * 0.95;
      const shade = 0.28 + rand(i * 11.7) * 0.24;
      _color.setRGB(shade + 0.05, shade, shade - 0.02);
      this.rocksMesh.setColorAt(i, _color);
      this.rockOffsets.push({ x, z, s, rot: rand(i * 2.1) * Math.PI * 2, color: shade });
    }
    if (this.rocksMesh.instanceColor) this.rocksMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.rocksMesh);

    // Instanced Grass Tuft Blades along outer railway banks
    const bladeGeo = new THREE.ConeGeometry(0.11, 0.72, 4);
    bladeGeo.translate(0, 0.36, 0);
    const grassMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02, color: 0xffffff });
    this.grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, GRASS_COUNT);
    this.grassMesh.frustumCulled = false;
    for (let i = 0; i < GRASS_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (6.1 + rand(i * 4.7 + 99) * 3.6);
      const z = rand(i * 9.3 + 17) * 140;
      const s = 0.6 + rand(i * 6.5 + 31) * 0.9;
      const gTone = 0.28 + rand(i * 8.1) * 0.22;
      _color.setRGB(gTone * 0.75, gTone * 1.15, gTone * 0.42);
      this.grassMesh.setColorAt(i, _color);
      this.grassOffsets.push({ x, z, s, rot: rand(i * 3.9) * Math.PI, color: gTone });
    }
    if (this.grassMesh.instanceColor) this.grassMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.grassMesh);
  }

  private buildWeather() {
    // Monsoon Mumbai heavy angled rain streaks (LineSegments)
    const rainCount = 340;
    const positions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      this.rainSeeds.push({
        x: (Math.random() - 0.5) * 34,
        y: Math.random() * 19,
        z: -Math.random() * 68 + 10,
        spd: 22 + Math.random() * 14,
        len: 0.85 + Math.random() * 0.75
      });
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.LineBasicMaterial({ color: 0xcbeafe, transparent: true, opacity: 0.52 });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // Monsoon ground raindrop splash ripples along track ballast
    const splashCount = 42;
    const splashGeo = new THREE.RingGeometry(0.18, 0.26, 16);
    splashGeo.rotateX(-Math.PI / 2);
    const splashMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.splashMesh = new THREE.InstancedMesh(splashGeo, splashMat, splashCount);
    this.splashMesh.visible = false;
    this.splashMesh.frustumCulled = false;
    for (let i = 0; i < splashCount; i++) {
      this.splashSeeds.push({
        x: (Math.random() - 0.5) * 11,
        z: -Math.random() * 42 + 6,
        phase: Math.random(),
        spd: 1.5 + Math.random() * 1.4
      });
    }
    this.scene.add(this.splashMesh);

    // Fiesta Nights floating confetti (InstancedMesh)
    const confCount = 110;
    const confGeo = new THREE.PlaneGeometry(0.24, 0.14);
    const confMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    this.confettiMesh = new THREE.InstancedMesh(confGeo, confMat, confCount);
    this.confettiMesh.visible = false;
    this.confettiMesh.frustumCulled = false;
    const palette = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0xf15bb5, 0xffffff];
    for (let i = 0; i < confCount; i++) {
      this.confettiSeeds.push({
        x: (Math.random() - 0.5) * 24,
        y: 1 + Math.random() * 12,
        z: -Math.random() * 55 + 8,
        spd: 1.6 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2
      });
      _color.setHex(palette[i % palette.length]);
      this.confettiMesh.setColorAt(i, _color);
    }
    if (this.confettiMesh.instanceColor) this.confettiMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.confettiMesh);

    // Himalaya Snow soft feathered drifting snowflakes (Points with CanvasTexture)
    const snowCount = 360;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      const sx = (Math.random() - 0.5) * 34;
      const sy = Math.random() * 19;
      const sz = -Math.random() * 72 + 10;
      snowPos[i * 3] = sx;
      snowPos[i * 3 + 1] = sy;
      snowPos[i * 3 + 2] = sz;
      this.snowSeeds.push({ x: sx, y: sy, z: sz, spd: 1.8 + Math.random() * 2.6, phase: Math.random() * Math.PI * 2 });
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      map: this.textures.snowflakeTex,
      color: 0xf8fbff,
      size: 0.42,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.snowPoints.visible = false;
    this.snowPoints.frustumCulled = false;
    this.scene.add(this.snowPoints);

    // Neon Night glowing cyan/magenta drifting sparks (Points)
    const neonCount = 180;
    const neonPos = new Float32Array(neonCount * 3);
    const neonColors = new Float32Array(neonCount * 3);
    const nPalette = [0x00f5d4, 0xf72585, 0x4cc9f0, 0xfee440];
    for (let i = 0; i < neonCount; i++) {
      const nx = (Math.random() - 0.5) * 28;
      const ny = Math.random() * 15;
      const nz = -Math.random() * 62 + 8;
      neonPos[i * 3] = nx;
      neonPos[i * 3 + 1] = ny;
      neonPos[i * 3 + 2] = nz;
      _color.setHex(nPalette[i % nPalette.length]);
      neonColors[i * 3] = _color.r;
      neonColors[i * 3 + 1] = _color.g;
      neonColors[i * 3 + 2] = _color.b;
      this.neonSeeds.push({ x: nx, y: ny, z: nz, spd: 1.5 + Math.random() * 2.4, phase: Math.random() * Math.PI * 2 });
    }
    const neonGeo = new THREE.BufferGeometry();
    neonGeo.setAttribute('position', new THREE.BufferAttribute(neonPos, 3));
    neonGeo.setAttribute('color', new THREE.BufferAttribute(neonColors, 3));
    const neonMat = new THREE.PointsMaterial({
      map: this.textures.snowflakeTex,
      vertexColors: true,
      size: 0.42,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.neonPoints = new THREE.Points(neonGeo, neonMat);
    this.neonPoints.visible = false;
    this.neonPoints.frustumCulled = false;
    this.scene.add(this.neonPoints);
  }

  private getSkyTexture(theme: ThemeConfig): THREE.CanvasTexture {
    const cached = this.skyCache.get(theme.id);
    if (cached) return cached;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(0.45, theme.skyMid);
    grad.addColorStop(0.56, theme.skyHorizon);
    grad.addColorStop(1, theme.skyTop);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);
    // Soft painted atmospheric stratus clouds across upper sky hemisphere
    for (let i = 0; i < 20; i++) {
      const cx = ((i * 73) % 480) + 16;
      const cy = 28 + ((i * 41) % 86);
      const cw = 34 + (i % 5) * 18;
      const ch = 4 + (i % 3) * 4;
      const cg = ctx.createLinearGradient(cx, cy - ch, cx, cy + ch);
      cg.addColorStop(0, 'rgba(255,255,255,0.03)');
      cg.addColorStop(1, theme.id === 'cyber' ? 'rgba(0,245,212,0.16)' : 'rgba(255,244,226,0.22)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.mapping = THREE.EquirectangularReflectionMapping;
    this.skyCache.set(theme.id, tex);
    return tex;
  }

  private applyTheme(theme: ThemeConfig) {
    if (this.currentThemeId === theme.id) return;
    this.currentThemeId = theme.id;

    this.scene.background = this.getSkyTexture(theme);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(theme.fogHex);
      this.scene.fog.density =
        theme.id === 'mumbai'
          ? 0.0135
          : theme.id === 'himalaya'
          ? 0.0125
          : theme.id === 'cyber'
          ? 0.0118
          : 0.0108;
    }
    this.hemiLight.color.setHex(theme.hemiSkyHex);
    this.hemiLight.groundColor.setHex(theme.hemiGroundHex);
    this.sunLight.color.setHex(theme.dirColorHex);
    this.sunLight.intensity = theme.dirIntensity;
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(theme.sunHex);

    // Theme-driven ground & ballast atmosphere (snow, wet monsoon, neon night, golden dust)
    if (theme.id === 'himalaya') {
      this.outerGroundMat.color.setHex(0xcbd5e1);
      this.ballastMat.color.setHex(0xdbeafe);
      this.ballastMat.roughness = 0.72;
    } else if (theme.id === 'mumbai') {
      this.outerGroundMat.color.setHex(0x1f2d38);
      this.ballastMat.color.setHex(0x8899a6);
      this.ballastMat.roughness = 0.42;
    } else if (theme.id === 'cyber') {
      this.outerGroundMat.color.setHex(0x120a2a);
      this.ballastMat.color.setHex(0x6d5fa8);
      this.ballastMat.roughness = 0.36;
    } else if (theme.id === 'fiesta') {
      this.outerGroundMat.color.setHex(0x3a2042);
      this.ballastMat.color.setHex(0xe2c7b8);
      this.ballastMat.roughness = 0.88;
    } else {
      this.outerGroundMat.color.setHex(0x3b2f2c);
      this.ballastMat.color.setHex(0xffffff);
      this.ballastMat.roughness = 0.96;
    }

    // Show snow-capped mountain peaks clearly in Himalaya Snow, subtle silhouette elsewhere
    this.mountainGroup.children.forEach((ch) => {
      if (ch.name === 'snowCap') {
        ch.visible = theme.id === 'himalaya';
      } else {
        const mm = (ch as THREE.Mesh).material as THREE.MeshStandardMaterial;
        mm.color.setHex(
          theme.id === 'himalaya' ? 0x64748b : theme.id === 'cyber' ? 0x240046 : 0x3b3554
        );
      }
    });

    // Glossy wet steel rails in Monsoon Mumbai, Himalaya Snow & Neon Night
    this.mats.brushedSteel.roughness = theme.wetRails ? 0.14 : 0.28;
    this.mats.brushedSteel.metalness = theme.wetRails ? 0.96 : 0.92;

    // Retint trackside buildings to match selected city/festival theme
    for (const row of this.buildingRows) {
      for (const bldg of [row.left, row.right]) {
        const wallMat = bldg.userData.wallMat as THREE.MeshStandardMaterial | undefined;
        if (wallMat) {
          const idx = (wallMat.userData.paletteIndex as number) || 0;
          wallMat.color.setHex(theme.buildingPalette[idx % theme.buildingPalette.length]);
        }
      }
    }

    this.rainLines.visible = theme.weather === 'rain';
    this.splashMesh.visible = theme.weather === 'rain';
    this.confettiMesh.visible = theme.weather === 'confetti';
    this.snowPoints.visible = theme.weather === 'snow';
    this.neonPoints.visible = theme.weather === 'neon';
  }

  resize() {
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.hz = this.H * 0.36;
    this.base = this.H * 0.86;
    this.LW = Math.min(this.W * 0.32, this.H * 0.27);

    if (this.fallback) {
      this.fallback.resize();
      return;
    }

    this.camera.aspect = this.W / Math.max(1, this.H);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.W, this.H, false);
    if (this.composer) {
      this.composer.setSize(this.W, this.H);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(this.W / 2)), Math.max(1, Math.floor(this.H / 2)));
    }
  }

  // Expose simple particle helpers (works seamlessly in both 3D WebGL and 2D fallback)
  spawnDust(laneX: number, jy: number, count = 3, isSlide = false) {
    if (this.fallback) {
      this.fallback.spawnDust(laneX, jy, count, isSlide);
      return;
    }
    const wx = laneX * LANE_WIDTH;
    const wy = 0.16 + jy * 2.5;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xc2aa90,
        roughness: 0.95,
        transparent: true,
        opacity: 0.65
      });
      const mesh = new THREE.Mesh(this.dustGeo, mat);
      mesh.position.set(wx + (Math.random() - 0.5) * 0.7, wy, (Math.random() - 0.5) * 0.4);
      this.particleGroup.add(mesh);
      this.particlePool.push({
        mesh,
        vx: (Math.random() - 0.5) * (isSlide ? 4.2 : 1.8),
        vy: 0.8 + Math.random() * 1.4,
        vz: 2.5 + Math.random() * 2.5,
        life: 0.45,
        maxLife: 0.45,
        kind: 'dust'
      });
    }
  }

  spawnCoinBurst(laneX: number, jy: number) {
    if (this.fallback) {
      this.fallback.spawnCoinBurst(laneX, jy);
      return;
    }
    const wx = laneX * LANE_WIDTH;
    const wy = 1.25 + jy * 2.5;
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffe066,
        emissive: 0xffb703,
        emissiveIntensity: 3.2,
        roughness: 0.15
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.set(wx, wy, 0);
      this.particleGroup.add(mesh);
      const ang = (i / 10) * Math.PI * 2;
      const spd = 2.6 + Math.random() * 3.0;
      this.particlePool.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + 1.2,
        vz: (Math.random() - 0.5) * 2.0,
        life: 0.48,
        maxLife: 0.48,
        kind: 'spark'
      });
    }
  }

  spawnExplosion(laneX: number, jy: number) {
    if (this.fallback) {
      this.fallback.spawnExplosion(laneX, jy);
      return;
    }
    const wx = laneX * LANE_WIDTH;
    const wy = 1.3 + jy * 2.5;
    const palette = [0xff9933, 0xf8fafc, 0x1d4ed8, 0xb91c1c, 0xf59e0b];
    for (let i = 0; i < 18; i++) {
      const col = palette[i % palette.length];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.55,
        roughness: 0.5,
        metalness: 0.3
      });
      const mesh = new THREE.Mesh(this.debrisGeo, mat);
      mesh.position.set(wx, wy, 0);
      this.particleGroup.add(mesh);
      this.particlePool.push({
        mesh,
        vx: (Math.random() - 0.5) * 9.5,
        vy: 3.0 + Math.random() * 6.0,
        vz: (Math.random() - 0.5) * 6.5,
        life: 0.85,
        maxLife: 0.85,
        kind: 'debris'
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particlePool.length - 1; i >= 0; i--) {
      const p = this.particlePool[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particleGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particlePool.splice(i, 1);
        continue;
      }
      const k = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.kind === 'debris') {
        p.vy -= 14 * dt;
        p.mesh.rotation.x += 7 * dt;
        p.mesh.rotation.y += 5 * dt;
        p.mesh.scale.setScalar(k);
      } else if (p.kind === 'dust') {
        p.mesh.scale.setScalar(1 + (1 - k) * 1.4);
        (p.mesh.material as THREE.MeshStandardMaterial).opacity = k * 0.55;
      } else {
        p.mesh.scale.setScalar(k);
      }
    }
  }

  /**
   * Synchronizes and renders the entire 3D Three.js frame.
   */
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
    if (this.fallback) {
      this.fallback.renderFrame(params);
      return;
    }
    const {
      dist, t, dt, speedRatio, px, jy, sl, tilt, run, shake, chaserX, chaserDist, objs,
      character, theme, hasShield, hasBoots, hasJetpack, hasShieldBubble
    } = params;
    this.applyTheme(theme);
    const worldDist = dist * 1.4;

    // 1. Scroll Ballast UV textures seamlessly
    this.textures.ballastColor.offset.y = -(worldDist * 0.08) % 1;
    this.textures.ballastBump.offset.y = this.textures.ballastColor.offset.y;
    this.textures.ballastRough.offset.y = this.textures.ballastColor.offset.y;
    this.textures.steelColor.offset.y = -(worldDist * 0.08) % 1;
    this.textures.steelRough.offset.y = this.textures.steelColor.offset.y;

    // 2. Update Instanced Concrete Sleepers
    const sleeperShift = worldDist % SLEEPER_SPACING;
    for (let i = 0; i < SLEEPER_COUNT; i++) {
      const z = 14 - i * SLEEPER_SPACING + sleeperShift;
      _vec3.set(0, 0.01, z);
      _quat.identity();
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      this.sleepersMesh.setMatrixAt(i, _mat4);
    }
    this.sleepersMesh.instanceMatrix.needsUpdate = true;

    // 3. Scroll OHE Masts
    const totalOheSpan = OHE_COUNT * OHE_SPACING;
    for (let i = 0; i < OHE_COUNT; i++) {
      let z = 14 - ((i * OHE_SPACING - worldDist) % totalOheSpan);
      if (z > 16) z -= totalOheSpan;
      if (z < -totalOheSpan + 16) z += totalOheSpan;
      this.oheMasts[i].position.z = z;
    }

    // 4. Scroll Side Buildings
    const totalBldgSpan = BUILDING_PAIRS * BUILDING_SPACING;
    for (let i = 0; i < BUILDING_PAIRS; i++) {
      const row = this.buildingRows[i];
      let z = 16 - ((i * BUILDING_SPACING - worldDist) % totalBldgSpan);
      if (z > 20) z -= totalBldgSpan;
      if (z < -totalBldgSpan + 20) z += totalBldgSpan;
      row.left.position.z = z;
      row.right.position.z = z;
    }

    // 5. Scroll Instanced Rocks & Grass Blades
    const propSpan = 140;
    for (let i = 0; i < ROCK_COUNT; i++) {
      const r = this.rockOffsets[i];
      const z = 14 - (((r.z - worldDist) % propSpan + propSpan) % propSpan);
      _vec3.set(r.x, 0.02, z);
      _euler.set(r.rot * 0.2, r.rot, 0);
      _quat.setFromEuler(_euler);
      _scale.set(r.s, r.s * 0.65, r.s);
      _mat4.compose(_vec3, _quat, _scale);
      this.rocksMesh.setMatrixAt(i, _mat4);
    }
    this.rocksMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < GRASS_COUNT; i++) {
      const g = this.grassOffsets[i];
      const z = 14 - (((g.z - worldDist) % propSpan + propSpan) % propSpan);
      _vec3.set(g.x, -0.1, z);
      _euler.set(0.12 * Math.sin(t * 2.5 + i), g.rot, 0.08 * Math.cos(t * 2.1 + i));
      _quat.setFromEuler(_euler);
      _scale.set(g.s, g.s, g.s);
      _mat4.compose(_vec3, _quat, _scale);
      this.grassMesh.setMatrixAt(i, _mat4);
    }
    this.grassMesh.instanceMatrix.needsUpdate = true;

    // 6. Sync Dynamic Obstacles (Trains, Barriers, Coins, Power-ups)
    const alive = new Set<GameObject>();
    for (const o of objs) {
      alive.add(o);
      let group = this.objectMeshes.get(o);
      if (!group) {
        if (o.t === 'train') {
          const variant =
            o.trainType === 'vande_bharat'
              ? 'vande_bharat'
              : o.c
              ? 'rajdhani_red'
              : 'rajdhani_blue';
          group = createTrainGroup(variant, Math.max(8, o.len * Z_SCALE), this.textures, this.mats);
        } else if (o.t === 'low') {
          group = createLowBarrierGroup(this.mats);
        } else if (o.t === 'high') {
          group = createHighBarrierGroup(this.mats);
        } else if (o.t === 'signal') {
          group = createSignalGroup(this.mats);
        } else if (o.t === 'mystery') {
          group = createMysteryBoxGroup(this.mats);
        } else if (o.t === 'diamond') {
          group = createDiamondGroup(this.mats);
        } else if (o.t === 'spring') {
          group = createSpringPadGroup(this.mats);
        } else if (o.t === 'powerup') {
          group = createPowerupGroup(o.icon || '⭐', o.color || '#ff9933', this.mats);
        } else {
          group = createCoinGroup(this.mats);
        }
        this.scene.add(group);
        this.objectMeshes.set(o, group);
      }

      const wx = o.l * LANE_WIDTH;
      const wz = -o.z * Z_SCALE;
      if (o.t === 'coin') {
        group.position.set(wx, 1.15 + (o.y || 0) * 2.1 + Math.sin(t * 4.5 + o.z) * 0.14, wz);
        group.rotation.y = t * 3.8 + o.z;
      } else if (o.t === 'diamond') {
        group.position.set(wx, 1.45 + (o.y || 0) * 2.0 + Math.sin(t * 5.0 + o.z) * 0.22, wz);
        group.rotation.y = t * 2.8 + o.z;
        const halo = group.getObjectByName('diamondHalo');
        if (halo) halo.rotation.z = t * 3.6;
      } else if (o.t === 'spring') {
        group.position.set(wx, 0, wz);
        const top = group.getObjectByName('springTop');
        const ring = group.getObjectByName('springRing');
        const bounce = Math.sin(t * 7.5 + o.z) * 0.08;
        if (top) top.position.y = 0.56 + bounce;
        if (ring) {
          ring.position.y = 0.64 + bounce;
          const sc = 0.92 + Math.sin(t * 7.5 + o.z) * 0.18;
          ring.scale.set(sc, sc, 1);
        }
      } else if (o.t === 'mystery') {
        group.position.set(wx, 1.48 + Math.sin(t * 4.2 + o.z) * 0.2, wz);
        group.rotation.y = t * 2.0 + o.z;
        const mRing = group.getObjectByName('mysteryRing');
        if (mRing) mRing.rotation.z = t * 2.8;
      } else if (o.t === 'powerup') {
        group.position.set(wx, 1.55 + Math.sin(t * 3.8 + o.z) * 0.18, wz);
        const r1 = group.getObjectByName('ring1');
        const r2 = group.getObjectByName('ring2');
        if (r1) r1.rotation.y = t * 2.4;
        if (r2) r2.rotation.z = -t * 3.2;
      } else if (o.t === 'train') {
        group.position.set(wx, 0, wz);
        const beacon = group.getObjectByName('warningBeacon') as THREE.Mesh | undefined;
        if (beacon) {
          const bMat = beacon.material as THREE.MeshBasicMaterial;
          if ((o.speedBonus || 0) > 0) {
            bMat.opacity = 0.22 + 0.25 * (0.5 + 0.5 * Math.sin(t * 14 + o.z));
          } else {
            bMat.opacity = 0.0;
          }
        }
      } else {
        group.position.set(wx, 0, wz);
      }
    }

    // Cleanup removed obstacles & release non-shared GPU resources
    for (const [obj, group] of this.objectMeshes.entries()) {
      if (!alive.has(obj)) {
        this.scene.remove(group);
        this.disposeGroupUnique(group);
        this.objectMeshes.delete(obj);
      }
    }

    // 7. Update Articulated Player Rig
    if (this.activeCharId !== character.id) {
      this.activeCharId = character.id;
      this.playerRig.shirtMat.color.set(character.shirtColor || '#ff9933');
      this.playerRig.pantMat.color.set(character.pantColor || '#f4ede2');
      this.playerRig.capMat.color.set(character.capColor || '#138808');
    }
    const playerX = px * LANE_WIDTH;
    const playerY = jy * 2.55;
    this.playerRig.group.position.set(playerX, playerY, 0);
    this.playerRig.hoverboard.visible = hasShield;
    this.playerRig.jetpackGroup.visible = hasJetpack;
    this.playerRig.shieldBubble.visible = hasShieldBubble;
    if (hasJetpack) {
      const flick = 0.85 + Math.sin(t * 36) * 0.25;
      this.playerRig.jetpackFlames.forEach((f, idx) => {
        f.scale.set(1, flick + (idx % 2) * 0.12, 1);
      });
    }
    if (hasShieldBubble) {
      const pulse = 1 + Math.sin(t * 5.5) * 0.05;
      this.playerRig.shieldBubble.scale.setScalar(pulse);
      this.playerRig.shieldBubble.rotation.y = t * 1.4;
    }
    this.playerRig.shadow.position.y = -playerY + 0.04;
    const shadowScale = Math.max(0.4, 1 - jy * 0.35);
    this.playerRig.shadow.scale.set(shadowScale, shadowScale, 1);

    // Super boots glow feedback
    const bootColor = hasBoots ? 0x22c55e : 0x261a12;
    const bootEmissive = hasBoots ? 0x16a34a : 0x000000;
    this.playerRig.leftShoeMat.color.setHex(bootColor);
    this.playerRig.leftShoeMat.emissive.setHex(bootEmissive);
    this.playerRig.leftShoeMat.emissiveIntensity = hasBoots ? 1.8 : 0;
    this.playerRig.rightShoeMat.color.setHex(bootColor);
    this.playerRig.rightShoeMat.emissive.setHex(bootEmissive);
    this.playerRig.rightShoeMat.emissiveIntensity = hasBoots ? 1.8 : 0;

    // Smooth articulated running / jumping / sliding / jetpack animation + lean banking
    const swing = hasJetpack ? 0.22 : jy > 0.05 ? 0.55 : Math.sin(run * 6.5) * 0.68;
    if (sl > 0) {
      this.playerRig.bodyPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.bodyPivot.rotation.x, 1.15, 16, dt);
      this.playerRig.bodyPivot.position.y = THREE.MathUtils.damp(this.playerRig.bodyPivot.position.y, -0.58, 16, dt);
      this.playerRig.leftLegPivot.rotation.x = -0.3;
      this.playerRig.rightLegPivot.rotation.x = -0.15;
    } else {
      const pitchTarget = hasJetpack ? -0.35 : -0.08;
      this.playerRig.bodyPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.bodyPivot.rotation.x, pitchTarget, 12, dt);
      this.playerRig.bodyPivot.position.y = THREE.MathUtils.damp(
        this.playerRig.bodyPivot.position.y,
        hasJetpack ? Math.sin(t * 7) * 0.08 : jy > 0.05 ? 0.1 : Math.abs(Math.cos(run * 6.5)) * 0.08,
        14,
        dt
      );
      this.playerRig.leftLegPivot.rotation.x = swing;
      this.playerRig.rightLegPivot.rotation.x = -swing;
    }
    this.playerRig.bodyPivot.rotation.z = THREE.MathUtils.damp(this.playerRig.bodyPivot.rotation.z, -tilt * 0.26, 12, dt);
    this.playerRig.leftArmPivot.rotation.x = -swing * 0.9;
    this.playerRig.rightArmPivot.rotation.x = swing * 0.9;
    if (this.playerRig.scarfTail) {
      this.playerRig.scarfTail.rotation.x = -0.35 - speedRatio * 0.22 + Math.sin(t * 14) * 0.18;
      this.playerRig.scarfTail.rotation.y = Math.cos(t * 9) * 0.24 - tilt * 0.3;
    }

    // Animated TT Inspector Chaser running right behind the player
    const cZ = Math.min(8.2, chaserDist * 1.45);
    this.chaserRig.group.visible = cZ < 7.8;
    this.chaserRig.group.position.set(chaserX * LANE_WIDTH, 0, cZ);
    const cSwing = Math.sin(run * 7.2 + 1.1) * 0.72;
    this.chaserRig.leftLegPivot.rotation.x = cSwing;
    this.chaserRig.rightLegPivot.rotation.x = -cSwing;
    this.chaserRig.leftArmPivot.rotation.x = -cSwing * 0.85;
    this.chaserRig.rightArmPivot.rotation.x = 0.6;
    this.chaserRig.bodyPivot.position.y = Math.abs(Math.cos(run * 7.2)) * 0.08;
    const torch = this.chaserRig.rightArmPivot.getObjectByName('chaserTorch') as THREE.Mesh | undefined;
    if (torch) {
      const tm = torch.material as THREE.MeshBasicMaterial;
      tm.color.setHex(Math.sin(t * 14) > 0 ? 0xfef08a : 0x38bdf8);
    }

    // Update 3D Weather Layers
    if (this.rainLines.visible) {
      const posAttr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < this.rainSeeds.length; i++) {
        const s = this.rainSeeds[i];
        s.y -= s.spd * dt;
        s.x -= 3.2 * dt;
        if (s.y < -0.5) {
          s.y = 19;
          s.x = (Math.random() - 0.5) * 34;
        }
        const j = i * 6;
        arr[j] = s.x; arr[j + 1] = s.y; arr[j + 2] = s.z;
        arr[j + 3] = s.x + 0.22; arr[j + 4] = s.y + s.len; arr[j + 5] = s.z;
      }
      posAttr.needsUpdate = true;
    }
    if (this.splashMesh.visible) {
      for (let i = 0; i < this.splashSeeds.length; i++) {
        const s = this.splashSeeds[i];
        const p = (s.phase + t * s.spd) % 1;
        const sc = 0.4 + p * 2.2;
        _vec3.set(s.x, 0.06, s.z);
        _quat.identity();
        _scale.set(sc, 1, sc);
        _mat4.compose(_vec3, _quat, _scale);
        this.splashMesh.setMatrixAt(i, _mat4);
      }
      this.splashMesh.instanceMatrix.needsUpdate = true;
    }
    if (this.confettiMesh.visible) {
      for (let i = 0; i < this.confettiSeeds.length; i++) {
        const s = this.confettiSeeds[i];
        const y = ((s.y - t * s.spd) % 13 + 13) % 13;
        _vec3.set(s.x + Math.sin(t * 2.2 + s.phase) * 0.8, y, s.z);
        _euler.set(t * 3 + s.phase, t * 2.1 + s.phase, s.phase);
        _quat.setFromEuler(_euler);
        _scale.set(1, 1, 1);
        _mat4.compose(_vec3, _quat, _scale);
        this.confettiMesh.setMatrixAt(i, _mat4);
      }
      this.confettiMesh.instanceMatrix.needsUpdate = true;
    }
    if (this.snowPoints.visible) {
      const posAttr = this.snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < this.snowSeeds.length; i++) {
        const s = this.snowSeeds[i];
        s.y -= s.spd * dt;
        if (s.y < -0.5) s.y = 18;
        arr[i * 3] = s.x + Math.sin(t * 1.4 + s.phase) * 1.1;
        arr[i * 3 + 1] = s.y;
        arr[i * 3 + 2] = s.z;
      }
      posAttr.needsUpdate = true;
    }
    if (this.neonPoints.visible) {
      const posAttr = this.neonPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < this.neonSeeds.length; i++) {
        const s = this.neonSeeds[i];
        s.y += s.spd * dt;
        if (s.y > 16) s.y = 0;
        arr[i * 3] = s.x + Math.cos(t * 1.8 + s.phase) * 0.9;
        arr[i * 3 + 1] = s.y;
        arr[i * 3 + 2] = s.z;
      }
      posAttr.needsUpdate = true;
    }

    // 8. Subway-Style Smooth Chase Camera with Dynamic Speed/Jetpack FOV, Banking Roll & Impact Shake
    const targetFov = 54 + speedRatio * 9 + (hasJetpack ? 7 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
      this.camera.updateProjectionMatrix();
    }
    const camTargetX = playerX * 0.58;
    const camTargetY = 5.1 + jy * 1.15;
    const shakeX = shake > 0 ? (Math.random() - 0.5) * 1.2 * shake : 0;
    const shakeY = shake > 0 ? (Math.random() - 0.5) * 0.9 * shake : 0;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camTargetX, 7, dt) + shakeX;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camTargetY, 7, dt) + shakeY;
    this.camera.lookAt(playerX * 0.34, 1.85 + jy * 0.55, -18);
    this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, -tilt * 0.055, 8, dt);

    // 9. Update 3D particles & render frame (auto-fallback if WebGL ever throws)
    try {
      this.updateParticles(dt);
      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    } catch {
      this.activateFallback();
      const fb = this.fallback as Fallback2DRenderer | null;
      fb?.renderFrame(params);
    }
  }

  /** Software WebGL fence-sync pacing helper (Three.js skill §2.3) */
  afterDraw(cb: () => void): number {
    if (this.fallback) {
      return this.fallback.afterDraw(cb);
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      return window.setTimeout(cb, 80);
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    let timer = 0;
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        timer = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        timer = window.setTimeout(cb, 80);
      }
    };
    timer = window.setTimeout(poll, 5);
    return timer;
  }

  private disposeGroupUnique(group: THREE.Group) {
    const shared = new Set<THREE.Material>([
      this.mats.shadowPlane,
      this.mats.darkSteel,
      this.mats.brushedSteel,
      this.mats.concrete,
      this.mats.windshield,
      this.mats.headlight,
      this.mats.tailLight,
      this.mats.lanternEmissive,
      this.mats.lowHazard,
      this.mats.highHazard,
      this.mats.amberBeacon,
      this.mats.goldRim,
      this.mats.goldFace,
      this.mats.windowLit,
      this.mats.windowDark
    ]);
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (m && !shared.has(m)) m.dispose();
        }
      } else if ((child as THREE.Sprite).isSprite) {
        const sm = (child as THREE.Sprite).material;
        sm.map?.dispose();
        sm.dispose();
      }
    });
  }

  dispose() {
    if (this.fallback) {
      this.fallback.dispose();
      this.fallback = null;
      return;
    }
    for (const group of this.objectMeshes.values()) {
      this.scene.remove(group);
      this.disposeGroupUnique(group);
    }
    this.objectMeshes.clear();
    this.dustGeo.dispose();
    this.sparkGeo.dispose();
    this.debrisGeo.dispose();
    for (const tex of this.skyCache.values()) tex.dispose();
    this.skyCache.clear();
    if (this.rainLines) {
      this.rainLines.geometry.dispose();
      (this.rainLines.material as THREE.Material).dispose();
    }
    if (this.splashMesh) {
      this.splashMesh.geometry.dispose();
      (this.splashMesh.material as THREE.Material).dispose();
    }
    if (this.confettiMesh) {
      this.confettiMesh.geometry.dispose();
      (this.confettiMesh.material as THREE.Material).dispose();
    }
    if (this.snowPoints) {
      this.snowPoints.geometry.dispose();
      (this.snowPoints.material as THREE.Material).dispose();
    }
    if (this.neonPoints) {
      this.neonPoints.geometry.dispose();
      (this.neonPoints.material as THREE.Material).dispose();
    }
    this.mats.dispose();
    this.textures.dispose();
    if (this.composer) this.composer.dispose();
    this.renderer.dispose();
  }
}
