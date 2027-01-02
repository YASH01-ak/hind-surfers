import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Character, GameObject, GraphicsPreset, TrainId, WeatherConfig, WeatherId, WorldZoneConfig, WorldZoneId } from './types';
import { CHARACTERS } from './constants';
import { getZoneForLevel } from './worldZones';
import { createProceduralTextures, paintStationNameBoard, ProceduralTextures } from './textures';
import { Fallback2DRenderer } from './fallback2d';
import { createAtmosphericSkyMaterial, createOceanWaterMaterial } from './shaders';
import {
  createBirdFlockGroup,
  createBuildingGroup,
  createChaserRig,
  createCoinGroup,
  createDiamondGroup,
  createHighBarrierGroup,
  createHotAirBalloonGroup,
  createKiteGroup,
  createLowBarrierGroup,
  createMysteryBoxGroup,
  createOHEMastGroup,
  createPlayerRig,
  createPowerupGroup,
  createRoadsidePropGroup,
  createSharedMaterials,
  createSignalGroup,
  createSkyRingGroup,
  createSpringPadGroup,
  createStationGroup,
  createTrainGroup,
  createTunnelGroup,
  PlayerRig,
  populateCharacterAccessory,
  SharedMaterials
} from './models';
import { sounds } from './audio';

const LANE_WIDTH = 3.1;
const Z_SCALE = 1.65;
const TRACK_LEN = 188;
const SLEEPER_COUNT = 74;
const SLEEPER_SPACING = 2.0;
const OHE_COUNT = 10;
const OHE_SPACING = 16.0;
const BUILDING_PAIRS = 14;
const BUILDING_SPACING = 12.0;
const ROCK_COUNT = 96;
const GRASS_COUNT = 150;
const WORLD_CYCLE = 190; // Faster rhythmic Station + Twin-Tunnel cinematic spacing

// Pre-allocated scratch math helpers (zero GC per frame)
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _vec3 = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _sunColor = new THREE.Color();
const _nightColor = new THREE.Color(0x0b1124);
const _sunriseColor = new THREE.Color(0xffb36b);
const _dayColor = new THREE.Color(0xfff1d6);
const _sunsetColor = new THREE.Color(0xff7744);
const _fogDay = new THREE.Color();
const _fogNight = new THREE.Color(0x161233);
const _fogSunset = new THREE.Color(0xc86442);
const _skyNight = new THREE.Color(0x07091e);
const _skySunset = new THREE.Color(0xd96b43);
const _skyMorning = new THREE.Color(0xffb86b);
const _hemiDay = new THREE.Color();
const _hemiNight = new THREE.Color(0x1e3a8a);
const _zenithTmp = new THREE.Color();
const _horizonTmp = new THREE.Color();
const _groundTmp = new THREE.Color();
const _sunDirTmp = new THREE.Vector3();
const _cloudDay = new THREE.Color(0xffffff);
const _cloudNight = new THREE.Color(0x475569);
const _waterDeep = new THREE.Color();
const _waterShallow = new THREE.Color();

interface PooledParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  kind: 'dust' | 'spark' | 'debris' | 'railSpark';
}

export class GameRenderer {
  public canvas!: HTMLCanvasElement;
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
  private rimLight!: THREE.DirectionalLight;
  private sunDisc!: THREE.Mesh;
  private eclipseCore!: THREE.Mesh;
  private rainbowArc!: THREE.Group;
  private auroraGroup!: THREE.Group;
  private currentWeatherId: WeatherId | '' = '';
  private skyCache = new Map<WeatherId, THREE.CanvasTexture>();

  // Weather particle layers
  private rainLines!: THREE.LineSegments;
  private rainMat!: THREE.LineBasicMaterial;
  private rainSeeds: Array<{ x: number; y: number; z: number; spd: number; len: number }> = [];
  private splashMesh!: THREE.InstancedMesh;
  private splashSeeds: Array<{ x: number; z: number; phase: number; spd: number }> = [];
  private leafMesh!: THREE.InstancedMesh;
  private leafMat!: THREE.MeshBasicMaterial;
  private leafSeeds: Array<{ x: number; y: number; z: number; spd: number; phase: number; drift: number }> = [];
  private driftPoints!: THREE.Points;
  private driftMat!: THREE.PointsMaterial;
  private driftSeeds: Array<{ x: number; y: number; z: number; spd: number; phase: number; vx: number }> = [];
  private lightningTimer = 3.5;
  private lightningFlash = 0;

  private mountainGroup!: THREE.Group;
  private outerGroundMat!: THREE.MeshStandardMaterial;
  private outerGroundMesh!: THREE.Mesh;
  private waterMesh!: THREE.Mesh;
  private waterShaderMat!: THREE.ShaderMaterial;
  private viaductRailGroup!: THREE.Group;
  private cloudGroup!: THREE.Group;
  private cloudMat!: THREE.MeshBasicMaterial;
  private skyPropsGroup!: THREE.Group;
  private balloonGroups: THREE.Group[] = [];
  private kiteGroups: THREE.Group[] = [];
  private birdFlocks: THREE.Group[] = [];
  private activeBootKey = '';
  private cachedCharBootHex = 0x1e293b;
  private distantSkylineGroup!: THREE.Group;
  private roadsideProps: Array<{
    zBase: number;
    left: Record<WorldZoneConfig['foliageKind'], THREE.Group>;
    right: Record<WorldZoneConfig['foliageKind'], THREE.Group>;
  }> = [];
  private activeZoneId: WorldZoneId | '' = '';
  private currentZone: WorldZoneConfig = getZoneForLevel(1);
  private ballastMat!: THREE.MeshStandardMaterial;
  private stationGroup!: THREE.Group;
  private tunnelGroups: THREE.Group[] = [];
  private tunnelLight!: THREE.PointLight;
  private tunnelCamBlend = 0;
  private inTunnelPrev = false;
  public isInTunnel = false;
  public autoDayNight = true;
  public readonly isMobile: boolean =
    typeof window !== 'undefined' &&
    (Boolean(typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));
  public qualityMode: GraphicsPreset = 'high';
  private adaptiveDprScale = 1.0;
  private smoothFps = 60;
  private fpsCheckTimer = 0;
  private baseTargetDpr = 1.5;
  private aliveSet = new Set<GameObject>();
  private skyDome!: THREE.Mesh;
  private skyShaderMat!: THREE.ShaderMaterial;

  private textures!: ProceduralTextures;
  private mats!: SharedMaterials;
  private playerRig!: PlayerRig;
  private chaserRig!: PlayerRig;
  private activeCharId = '';
  private showcaseGroup: THREE.Group | null = null;
  private showcaseTrainId: TrainId | null = null;

  // Scrolling track & environment structures
  private sleepersMesh!: THREE.InstancedMesh;
  private rocksMesh!: THREE.InstancedMesh;
  private grassMesh!: THREE.InstancedMesh;
  private oheMasts: THREE.Group[] = [];
  private buildingRows: Array<{ zBase: number; left: THREE.Group; right: THREE.Group }> = [];
  private rockOffsets: Array<{ x: number; z: number; s: number; rot: number }> = [];
  private grassOffsets: Array<{ x: number; z: number; s: number; rot: number }> = [];

  // Object pools for zero-GC spawning (60 FPS Chrome optimization)
  private objectMeshes = new Map<GameObject, { group: THREE.Group; poolKey: string }>();
  private meshPools = new Map<string, THREE.Group[]>();
  private particlePool: PooledParticle[] = [];
  private particleFreeList: THREE.Mesh[] = [];
  private particleGroup = new THREE.Group();
  private dustGeo = new THREE.DodecahedronGeometry(0.18, 0);
  private sparkGeo = new THREE.OctahedronGeometry(0.13, 0);
  private railSparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.34);
  private debrisGeo = new THREE.BoxGeometry(0.22, 0.16, 0.22);
  private sharedDustMat = new THREE.MeshStandardMaterial({ color: 0xc2aa90, roughness: 0.95, transparent: true, opacity: 0.62 });
  private sharedSparkMat = new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffb703, emissiveIntensity: 3.4, roughness: 0.12 });
  private sharedRailSparkMat = new THREE.MeshBasicMaterial({ color: 0xffcf70, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95 });
  private sharedDebrisMat = new THREE.MeshStandardMaterial({ color: 0xff9933, emissive: 0xb45309, emissiveIntensity: 0.5, roughness: 0.45, metalness: 0.4 });

  constructor(mount: HTMLElement) {
    this.mount = mount;
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.hz = this.H * 0.36;
    this.base = this.H * 0.86;
    this.LW = Math.min(this.W * 0.32, this.H * 0.27);

    const webglCanvas = document.createElement('canvas');
    webglCanvas.className = 'absolute inset-0 w-full h-full block';
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = webglCanvas.getContext('webgl2', {
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false
      }) as WebGL2RenderingContext | null;
    } catch {
      gl = null;
    }

    if (!gl) {
      this.activateFallback();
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

      this.renderer = new THREE.WebGLRenderer({
        canvas: webglCanvas,
        context: gl,
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance'
      });
    } catch {
      this.activateFallback();
      return;
    }

    mount.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.activateFallback();
    });

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    // Intelligently auto-select optimal preset based on device hardware (PC & Mobile)
    this.qualityMode = this.detectDefaultPreset();
    const dpr = this.computePresetDpr(this.qualityMode);
    this.baseTargetDpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.W, this.H, false);
    this.renderer.shadowMap.enabled =
      !this.isSoftwareGl && (this.qualityMode === 'high' || this.qualityMode === 'ultra');
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    const rawAniso = this.renderer.capabilities.getMaxAnisotropy();
    const maxAniso = this.isMobile ? Math.min(rawAniso, 4) : rawAniso;
    this.textures = createProceduralTextures(maxAniso);
    this.mats = createSharedMaterials(this.textures);

    this.scene.background = this.textures.skyEquirect;
    this.scene.fog = new THREE.FogExp2(0xd1ab78, 0.0078);

    // Physically inspired Rayleigh + Mie atmospheric scattering sky dome
    this.skyShaderMat = createAtmosphericSkyMaterial();
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(245, 24, 16), this.skyShaderMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Studio IBL reflections via RoomEnvironment for realistic PBR metals, glass & rails
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = this.qualityMode === 'ultra' ? 0.56 : 0.44;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(56, this.W / Math.max(1, this.H), 0.2, this.getFarForPreset(this.qualityMode));
    this.camera.position.set(0, 5.2, 9.2);
    this.camera.lookAt(0, 1.9, -18);

    // Natural 3-point atmospheric lighting rig (warm sunlight, sky-ground hemisphere bounce, subtle cool rim)
    this.hemiLight = new THREE.HemisphereLight(0x88b8f8, 0x563f2a, 0.62);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe4b0, 2.35);
    this.sunLight.position.set(16, 22, -26);
    this.sunLight.target.position.set(0, 0, -14);
    this.sunLight.castShadow =
      !this.isSoftwareGl && (this.qualityMode === 'high' || this.qualityMode === 'ultra');
    const initShadowRes = this.qualityMode === 'ultra' ? 2048 : 1024;
    this.sunLight.shadow.mapSize.set(initShadowRes, initShadowRes);
    this.sunLight.shadow.radius = 2.4;
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 68;
    this.sunLight.shadow.camera.left = -16;
    this.sunLight.shadow.camera.right = 16;
    this.sunLight.shadow.camera.top = 26;
    this.sunLight.shadow.camera.bottom = -18;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x6c93d1, 0.42);
    this.rimLight.position.set(-14, 10, 16);
    this.scene.add(this.rimLight);

    // Sun / Blood Moon Disc
    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 36),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })
    );
    this.sunDisc.position.set(12, 20, -195);
    this.scene.add(this.sunDisc);

    this.eclipseCore = new THREE.Mesh(
      new THREE.CircleGeometry(12.2, 32),
      new THREE.MeshBasicMaterial({ color: 0x0a0205, fog: false })
    );
    this.eclipseCore.position.set(12, 20, -193.5);
    this.eclipseCore.visible = false;
    this.scene.add(this.eclipseCore);

    // Post-Rain 3D Rainbow Arc
    this.rainbowArc = new THREE.Group();
    const rbColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0x8b5cf6];
    rbColors.forEach((col, i) => {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(62 - i * 1.65, 0.85, 6, 48, Math.PI),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.34, fog: false })
      );
      this.rainbowArc.add(band);
    });
    this.rainbowArc.position.set(0, -4, -170);
    this.rainbowArc.visible = false;
    this.scene.add(this.rainbowArc);

    // Animated Aurora Borealis Ribbons
    this.auroraGroup = new THREE.Group();
    const auroraCols = [0x10b981, 0x22d3ee, 0x818cf8];
    auroraCols.forEach((col, i) => {
      const ribbon = new THREE.Mesh(
        new THREE.PlaneGeometry(180, 26, 20, 1),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false
        })
      );
      ribbon.position.set((i - 1) * 26, 36 + i * 7, -155 - i * 12);
      ribbon.rotation.z = (i - 1) * 0.14;
      ribbon.userData.baseY = ribbon.position.y;
      ribbon.userData.phase = i * 1.8;
      this.auroraGroup.add(ribbon);
    });
    this.auroraGroup.visible = false;
    this.scene.add(this.auroraGroup);

    this.buildEnvironment();
    this.buildWeather();

    this.playerRig = createPlayerRig(CHARACTERS[0], this.mats);
    this.activeCharId = CHARACTERS[0].id;
    this.scene.add(this.playerRig.group);

    this.chaserRig = createChaserRig(this.mats);
    this.chaserRig.group.position.set(0, 0, 2.8);
    this.scene.add(this.chaserRig.group);
    this.scene.add(this.particleGroup);

    // Subtle post-processing bloom on desktop Ultra (high threshold 1.12 keeps light focus completely clean!)
    if (!this.isSoftwareGl && !this.isMobile) {
      try {
        this.composer = new EffectComposer(this.renderer);
        this.composer.setPixelRatio(dpr);
        this.composer.setSize(this.W, this.H);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloomPass = new UnrealBloomPass(
          new THREE.Vector2(Math.max(1, Math.floor(this.W / 4)), Math.max(1, Math.floor(this.H / 4))),
          0.11,
          0.32,
          1.12
        );
        this.composer.addPass(this.bloomPass);
        this.composer.addPass(new OutputPass());
        this.renderer.compile(this.scene, this.camera);
      } catch {
        this.composer = null;
        this.bloomPass = null;
      }
    } else if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private detectDefaultPreset(): GraphicsPreset {
    try {
      const saved = localStorage.getItem('hs_graphics_preset') as GraphicsPreset | null;
      if (saved === 'low' || saved === 'medium' || saved === 'high' || saved === 'ultra') {
        return saved;
      }
    } catch {
      // ignore storage failure
    }
    if (this.isSoftwareGl) return 'low';
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const mem = typeof navigator !== 'undefined' ? (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4 : 4;
    if (this.isMobile) {
      return cores >= 6 && mem >= 6 ? 'high' : 'medium';
    }
    return cores >= 6 && mem >= 8 ? 'ultra' : 'high';
  }

  private computePresetDpr(mode: GraphicsPreset): number {
    if (this.isSoftwareGl) return 1;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (mode === 'low') return Math.min(dpr, 1.0);
    if (mode === 'medium') return Math.min(dpr, this.isMobile ? 1.25 : 1.35);
    if (mode === 'high') return Math.min(dpr, this.isMobile ? 1.5 : 1.6);
    return Math.min(dpr, this.isMobile ? 1.75 : 2.0);
  }

  private getFarForPreset(mode: GraphicsPreset): number {
    if (mode === 'low') return 185;
    if (mode === 'medium') return 225;
    if (mode === 'high') return 255;
    return 275;
  }

  public setQualityMode(mode: GraphicsPreset) {
    this.qualityMode = mode;
    this.adaptiveDprScale = 1.0;
    this.fpsCheckTimer = 0;
    try {
      localStorage.setItem('hs_graphics_preset', mode);
    } catch {
      // ignore
    }
    if (this.fallback || !this.renderer) return;
    if (this.isSoftwareGl) return;

    const targetDpr = this.computePresetDpr(mode);
    this.baseTargetDpr = targetDpr;
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.setSize(this.W, this.H, false);

    const shadowsOn = mode === 'high' || mode === 'ultra';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.sunLight.castShadow = shadowsOn;
    if (shadowsOn) {
      const sRes = mode === 'ultra' ? (this.isMobile ? 1024 : 2048) : 1024;
      if (this.sunLight.shadow.mapSize.x !== sRes) {
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
        this.sunLight.shadow.mapSize.set(sRes, sRes);
      }
      this.sunLight.shadow.needsUpdate = true;
    }

    this.scene.environmentIntensity = mode === 'ultra' ? 0.56 : mode === 'high' ? 0.46 : mode === 'medium' ? 0.36 : 0.25;
    this.camera.far = this.getFarForPreset(mode);
    this.camera.updateProjectionMatrix();

    if (this.waterShaderMat) {
      this.waterShaderMat.uniforms.uDetailScale.value = mode === 'low' ? 0.0 : mode === 'medium' ? 0.5 : 1.0;
    }
    if (this.skyShaderMat) {
      this.skyShaderMat.uniforms.uCloudOpacity.value = mode === 'low' ? 0.14 : 0.3;
    }
    if (this.composer) {
      this.composer.setPixelRatio(targetDpr);
      this.composer.setSize(this.W, this.H);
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
    // Huge open-world textured terrain extending far to the horizon
    this.outerGroundMat = new THREE.MeshStandardMaterial({
      color: 0x5c6840,
      map: this.textures.terrainColor,
      normalMap: this.textures.terrainNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.94,
      metalness: 0.02
    });
    this.outerGroundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(420, TRACK_LEN + 180),
      this.outerGroundMat
    );
    this.outerGroundMesh.rotation.x = -Math.PI / 2;
    this.outerGroundMesh.position.set(0, -0.26, -TRACK_LEN / 2 + 25);
    this.outerGroundMesh.receiveShadow = true;
    this.scene.add(this.outerGroundMesh);

    // Realistic Animated Ocean / Harbour Water surface with Fresnel reflections & shoreline foam
    this.waterShaderMat = createOceanWaterMaterial();
    this.waterShaderMat.uniforms.uDetailScale.value =
      this.qualityMode === 'low' ? 0.0 : this.qualityMode === 'medium' ? 0.5 : 1.0;
    this.waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(420, TRACK_LEN + 180, 48, 36),
      this.waterShaderMat
    );
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(0, -0.35, -TRACK_LEN / 2 + 25);
    this.waterMesh.visible = false;
    this.scene.add(this.waterMesh);

    // Distant Layered Mountain Range extending across the full open horizon
    this.mountainGroup = new THREE.Group();
    const peakMat = new THREE.MeshStandardMaterial({ color: 0x475a6e, roughness: 0.95, metalness: 0.05 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78, metalness: 0.05 });
    for (let i = 0; i < 20; i++) {
      const px = -165 + i * 17.5 + ((i * 7) % 5) * 1.4;
      const h = 24 + ((i * 13) % 7) * 6.0;
      const r = 16 + ((i * 5) % 4) * 4.2;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), peakMat);
      peak.position.set(px, h * 0.42 - 4, -172 - (i % 3) * 16);
      peak.rotation.y = i * 0.7;
      this.mountainGroup.add(peak);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, h * 0.36, 5), snowCapMat);
      cap.position.set(px, h * 0.42 - 4 + h * 0.33, -172 - (i % 3) * 16);
      cap.rotation.y = i * 0.7;
      cap.name = 'snowCap';
      this.mountainGroup.add(cap);
    }
    this.scene.add(this.mountainGroup);

    // Open-World Distant City Skyline Silhouettes (depth layer behind trackside buildings)
    this.distantSkylineGroup = new THREE.Group();
    const skylineMat = new THREE.MeshStandardMaterial({ color: 0x4c5f7a, roughness: 0.65, metalness: 0.35 });
    for (let i = 0; i < 22; i++) {
      const sx = -125 + i * 12 + (i % 3) * 2.5;
      if (Math.abs(sx) < 16) continue;
      const sh = 14 + ((i * 17) % 9) * 4.8;
      const sw = 5.5 + (i % 4) * 2.4;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sw * 0.8), skylineMat);
      tower.position.set(sx, sh / 2 - 1, -138 - (i % 3) * 18);
      this.distantSkylineGroup.add(tower);
      if (i % 4 === 0) {
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), this.mats.tailLight);
        beacon.position.set(sx, sh, -138 - (i % 3) * 18);
        this.distantSkylineGroup.add(beacon);
      }
    }
    this.scene.add(this.distantSkylineGroup);

    // Volumetric Moving Cloud Clusters in the Upper Sky (dynamically tinted by sunlight/sunset/night!)
    this.cloudGroup = new THREE.Group();
    this.cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      fog: true
    });
    for (let i = 0; i < 14; i++) {
      const cl = new THREE.Group();
      const puffs = 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(6 + (p % 2) * 3.2, 8, 6), this.cloudMat);
        puff.scale.set(2.2, 0.52, 1.1);
        puff.position.set((p - 1.2) * 7.5, (p % 2) * 1.4, (p % 3) * 2.2);
        cl.add(puff);
      }
      cl.position.set(-130 + ((i * 29) % 260), 34 + (i % 4) * 7, -85 - (i % 5) * 22);
      cl.userData.speed = 1.4 + (i % 4) * 0.65;
      this.cloudGroup.add(cl);
    }
    this.scene.add(this.cloudGroup);

    // Creative Sky World: Hot Air Balloons, Festive Indian Kites (Patang), & Soaring Bird Flocks
    this.skyPropsGroup = new THREE.Group();
    const balloonCoords: Array<[number, number, number]> = [
      [-26, 15, -58],
      [28, 19, -82],
      [-40, 23, -118],
      [42, 16, -135],
      [-14, 24, -148]
    ];
    balloonCoords.forEach(([bx, by, bz], i) => {
      const b = createHotAirBalloonGroup(i);
      b.position.set(bx, by, bz);
      b.userData.baseX = bx;
      b.userData.baseY = by;
      b.userData.baseZ = bz;
      b.userData.phase = i * 1.3;
      this.skyPropsGroup.add(b);
      this.balloonGroups.push(b);
    });

    const kiteCoords: Array<[number, number, number]> = [
      [-11, 8.5, -28],
      [12.5, 9.8, -42],
      [-14, 11.2, -62],
      [10.5, 10.6, -78],
      [-9.5, 9.5, -94],
      [13, 12.2, -108]
    ];
    kiteCoords.forEach(([kx, ky, kz], i) => {
      const k = createKiteGroup(i);
      k.position.set(kx, ky, kz);
      k.userData.baseX = kx;
      k.userData.baseY = ky;
      k.userData.baseZ = kz;
      k.userData.phase = i * 1.7;
      this.skyPropsGroup.add(k);
      this.kiteGroups.push(k);
    });

    for (let i = 0; i < 3; i++) {
      const flock = createBirdFlockGroup(i);
      flock.position.set(-45 + i * 32, 14 + i * 4, -55 - i * 30);
      flock.userData.speed = 4.2 + i * 1.4;
      this.skyPropsGroup.add(flock);
      this.birdFlocks.push(flock);
    }
    this.scene.add(this.skyPropsGroup);

    // Gravel ballast bed with full PBR normal + bump + roughness maps
    this.ballastMat = new THREE.MeshStandardMaterial({
      map: this.textures.ballastColor,
      bumpMap: this.textures.ballastBump,
      bumpScale: 0.16,
      normalMap: this.textures.ballastNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: this.textures.ballastRough,
      roughness: 0.94,
      metalness: 0.04
    });
    const ballastMesh = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.28, TRACK_LEN), this.ballastMat);
    ballastMesh.position.set(0, -0.12, -TRACK_LEN / 2 + 22);
    ballastMesh.receiveShadow = true;
    this.scene.add(ballastMesh);

    // Concrete Embankment Curbs & Dynamic Bridge Viaduct Railings
    this.viaductRailGroup = new THREE.Group();
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.46, TRACK_LEN), this.mats.concrete);
      curb.position.set(side * 6.08, -0.02, -TRACK_LEN / 2 + 22);
      curb.receiveShadow = true;
      this.scene.add(curb);

      const bridgeParapet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, TRACK_LEN), this.mats.jerseyConcreteMat);
      bridgeParapet.position.set(side * 6.32, 0.56, -TRACK_LEN / 2 + 22);
      this.viaductRailGroup.add(bridgeParapet);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, TRACK_LEN), this.mats.brushedSteel);
      topRail.position.set(side * 6.32, 1.24, -TRACK_LEN / 2 + 22);
      this.viaductRailGroup.add(topRail);
    }
    this.viaductRailGroup.visible = false;
    this.scene.add(this.viaductRailGroup);

    // Instanced concrete sleepers
    const sleeperGeo = new THREE.BoxGeometry(10.4, 0.16, 0.46);
    this.sleepersMesh = new THREE.InstancedMesh(sleeperGeo, this.mats.concrete, SLEEPER_COUNT);
    this.sleepersMesh.receiveShadow = true;
    this.sleepersMesh.frustumCulled = false;
    this.scene.add(this.sleepersMesh);

    // Profiled Real-World I-Beam Steel Rails (dark rusted base + web + shiny brushed steel rail head)
    // + Twin 25kV AC Overhead Catenary Wires (contact wire + upper messenger wire!)
    const railBaseGeo = new THREE.BoxGeometry(0.24, 0.05, TRACK_LEN);
    const railWebGeo = new THREE.BoxGeometry(0.08, 0.12, TRACK_LEN);
    const railHeadGeo = new THREE.BoxGeometry(0.13, 0.07, TRACK_LEN);
    const wireGeo = new THREE.BoxGeometry(0.032, 0.032, TRACK_LEN);
    for (const lane of [-1, 0, 1]) {
      const lx = lane * LANE_WIDTH;
      for (const ro of [-0.74, 0.74]) {
        const rx = lx + ro;
        const rBase = new THREE.Mesh(railBaseGeo, this.mats.rustedSteel);
        rBase.position.set(rx, 0.09, -TRACK_LEN / 2 + 22);
        this.scene.add(rBase);

        const rWeb = new THREE.Mesh(railWebGeo, this.mats.rustedSteel);
        rWeb.position.set(rx, 0.15, -TRACK_LEN / 2 + 22);
        this.scene.add(rWeb);

        const rHead = new THREE.Mesh(railHeadGeo, this.mats.brushedSteel);
        rHead.position.set(rx, 0.21, -TRACK_LEN / 2 + 22);
        rHead.receiveShadow = true;
        this.scene.add(rHead);
      }
      // Contact wire (pantograph contact level)
      const contactWire = new THREE.Mesh(wireGeo, this.mats.darkSteel);
      contactWire.position.set(lx, 5.1, -TRACK_LEN / 2 + 22);
      this.scene.add(contactWire);
      // Higher catenary messenger wire
      const messengerWire = new THREE.Mesh(wireGeo, this.mats.darkSteel);
      messengerWire.position.set(lx, 5.75, -TRACK_LEN / 2 + 22);
      this.scene.add(messengerWire);
    }

    // Overhead 25kV OHE Catenary Portals
    for (let i = 0; i < OHE_COUNT; i++) {
      const mast = createOHEMastGroup(this.mats);
      mast.position.z = -i * OHE_SPACING;
      this.scene.add(mast);
      this.oheMasts.push(mast);
    }

    // Open-World Roadside Flora & City Lamps (swapped dynamically per biome!)
    const PROP_PAIRS = 10;
    const kinds: Array<WorldZoneConfig['foliageKind']> = ['broadleaf', 'palm', 'cactus', 'pine', 'city_light'];
    for (let i = 0; i < PROP_PAIRS; i++) {
      const zBase = -i * 15.5;
      const leftMap = {} as Record<WorldZoneConfig['foliageKind'], THREE.Group>;
      const rightMap = {} as Record<WorldZoneConfig['foliageKind'], THREE.Group>;
      for (const kind of kinds) {
        const lObj = createRoadsidePropGroup(kind, this.mats);
        lObj.position.set(-8.6 - (i % 2) * 1.4, 0, zBase);
        lObj.visible = kind === 'broadleaf';
        lObj.scale.setScalar(0.85 + (i % 3) * 0.14);
        this.scene.add(lObj);
        leftMap[kind] = lObj;

        const rObj = createRoadsidePropGroup(kind, this.mats);
        rObj.position.set(8.6 + ((i + 1) % 2) * 1.4, 0, zBase);
        rObj.rotation.y = Math.PI;
        rObj.visible = kind === 'broadleaf';
        rObj.scale.setScalar(0.85 + ((i + 1) % 3) * 0.14);
        this.scene.add(rObj);
        rightMap[kind] = rObj;
      }
      this.roadsideProps.push({ zBase, left: leftMap, right: rightMap });
    }

    // Trackside cityscape buildings
    for (let i = 0; i < BUILDING_PAIRS; i++) {
      const zBase = -i * BUILDING_SPACING;
      const left = createBuildingGroup(i * 7 + 3, this.textures, this.mats);
      const right = createBuildingGroup(i * 11 + 5, this.textures, this.mats);
      left.position.set(-10.8 - (i % 2) * 1.1, 0, zBase);
      right.position.set(10.8 + ((i + 1) % 2) * 1.1, 0, zBase);
      this.scene.add(left, right);
      this.buildingRows.push({ zBase, left, right });
    }

    // Dynamic Train Station Platform + Two Frequent Atmospheric Tunnels
    this.stationGroup = createStationGroup(this.textures, this.mats);
    this.stationGroup.position.set(0, 0, -40);
    this.scene.add(this.stationGroup);

    const tunA = createTunnelGroup(this.mats);
    tunA.position.set(0, 0, -95);
    const tunB = createTunnelGroup(this.mats);
    tunB.position.set(0, 0, -155);
    this.scene.add(tunA, tunB);
    this.tunnelGroups.push(tunA, tunB);

    // Internal dynamic PointLight illuminating tunnel arches & glossy trains
    this.tunnelLight = new THREE.PointLight(0x38bdf8, 0, 32, 1.4);
    this.tunnelLight.position.set(0, 5.2, -3);
    this.scene.add(this.tunnelLight);

    // Embankment rocks & grass tufts
    const rand = (s: number) => {
      const x = Math.sin(s * 127.1 + 311.7) * 43758.5453123;
      return x - Math.floor(x);
    };
    this.rocksMesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.28, 1),
      new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.05, color: 0xffffff }),
      ROCK_COUNT
    );
    this.rocksMesh.frustumCulled = false;
    this.rocksMesh.receiveShadow = true;
    for (let i = 0; i < ROCK_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const shade = 0.28 + rand(i * 11.7) * 0.24;
      _color.setRGB(shade + 0.05, shade, shade - 0.02);
      this.rocksMesh.setColorAt(i, _color);
      this.rockOffsets.push({ x: side * (5.8 + rand(i * 3.3) * 2.2), z: rand(i * 7.1) * 140, s: 0.65 + rand(i * 5.9) * 0.95, rot: rand(i * 2.1) * Math.PI * 2 });
    }
    if (this.rocksMesh.instanceColor) this.rocksMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.rocksMesh);

    const bladeGeo = new THREE.ConeGeometry(0.11, 0.72, 4);
    bladeGeo.translate(0, 0.36, 0);
    this.grassMesh = new THREE.InstancedMesh(
      bladeGeo,
      new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02, color: 0xffffff }),
      GRASS_COUNT
    );
    this.grassMesh.frustumCulled = false;
    for (let i = 0; i < GRASS_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const gTone = 0.28 + rand(i * 8.1) * 0.22;
      _color.setRGB(gTone * 0.75, gTone * 1.15, gTone * 0.42);
      this.grassMesh.setColorAt(i, _color);
      this.grassOffsets.push({ x: side * (6.1 + rand(i * 4.7 + 99) * 3.6), z: rand(i * 9.3 + 17) * 140, s: 0.6 + rand(i * 6.5 + 31) * 0.9, rot: rand(i * 3.9) * Math.PI });
    }
    if (this.grassMesh.instanceColor) this.grassMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.grassMesh);
  }

  private buildWeather() {
    // 1. Rain / Acid Rain / Thunder Streaks (tuned count for smooth mobile FPS)
    const rainCount = this.isMobile ? 190 : 420;
    const positions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      this.rainSeeds.push({
        x: (Math.random() - 0.5) * 36,
        y: Math.random() * 20,
        z: -Math.random() * 72 + 10,
        spd: 24 + Math.random() * 14,
        len: 0.9 + Math.random() * 0.85
      });
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: 0xcbeafe, transparent: true, opacity: 0.58 });
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // 2. Wet ground splash ripples
    const splashCount = this.isMobile ? 24 : 48;
    const splashGeo = new THREE.RingGeometry(0.18, 0.26, 16);
    splashGeo.rotateX(-Math.PI / 2);
    this.splashMesh = new THREE.InstancedMesh(
      splashGeo,
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, depthWrite: false }),
      splashCount
    );
    this.splashMesh.visible = false;
    this.splashMesh.frustumCulled = false;
    for (let i = 0; i < splashCount; i++) {
      this.splashSeeds.push({ x: (Math.random() - 0.5) * 11, z: -Math.random() * 44 + 6, phase: Math.random(), spd: 1.5 + Math.random() * 1.4 });
    }
    this.scene.add(this.splashMesh);

    // 3. Tumbling plane particles (Autumn Leaves / Cherry Blossom Petals)
    const leafCount = this.isMobile ? 75 : 150;
    this.leafMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    this.leafMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.16), this.leafMat, leafCount);
    this.leafMesh.visible = false;
    this.leafMesh.frustumCulled = false;
    for (let i = 0; i < leafCount; i++) {
      this.leafSeeds.push({
        x: (Math.random() - 0.5) * 28,
        y: Math.random() * 14,
        z: -Math.random() * 60 + 8,
        spd: 1.4 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        drift: 0.8 + Math.random() * 1.4
      });
    }
    this.scene.add(this.leafMesh);

    // 4. Soft feathered drifting points (Snow / Sand / Embers / Neon / Blood / Cosmic Stars / Fog)
    const dCount = this.isMobile ? 190 : 420;
    const dPos = new Float32Array(dCount * 3);
    const dCol = new Float32Array(dCount * 3);
    for (let i = 0; i < dCount; i++) {
      const dx = (Math.random() - 0.5) * 38;
      const dy = Math.random() * 20;
      const dz = -Math.random() * 76 + 10;
      dPos[i * 3] = dx; dPos[i * 3 + 1] = dy; dPos[i * 3 + 2] = dz;
      dCol[i * 3] = 1; dCol[i * 3 + 1] = 1; dCol[i * 3 + 2] = 1;
      this.driftSeeds.push({ x: dx, y: dy, z: dz, spd: 1.6 + Math.random() * 2.8, phase: Math.random() * Math.PI * 2, vx: (Math.random() - 0.5) * 2.2 });
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
    this.driftMat = new THREE.PointsMaterial({
      map: this.textures.snowflakeTex,
      vertexColors: true,
      size: 0.45,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });
    this.driftPoints = new THREE.Points(dGeo, this.driftMat);
    this.driftPoints.visible = false;
    this.driftPoints.frustumCulled = false;
    this.scene.add(this.driftPoints);
  }

  private getSkyTexture(w: WeatherConfig): THREE.CanvasTexture {
    const cached = this.skyCache.get(w.id);
    if (cached) return cached;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, w.skyTop);
    grad.addColorStop(0.44, w.skyMid);
    grad.addColorStop(0.56, w.skyHorizon);
    grad.addColorStop(1, w.skyTop);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Night starfield for dark celestial skies
    if (w.id === 'cosmic_starfall' || w.id === 'aurora_borealis' || w.id === 'neon_night' || w.id === 'blood_moon') {
      for (let i = 0; i < 160; i++) {
        const sx = (i * 97) % 512;
        const sy = (i * 53) % 120;
        const r = i % 7 === 0 ? 1.8 : 0.9;
        ctx.fillStyle = `rgba(255,255,255,${0.35 + (i % 5) * 0.14})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Soft atmospheric clouds
    for (let i = 0; i < 18; i++) {
      const cx = ((i * 73) % 480) + 16;
      const cy = 30 + ((i * 41) % 84);
      const cw = 36 + (i % 5) * 18;
      const ch = 4 + (i % 3) * 4;
      const cg = ctx.createLinearGradient(cx, cy - ch, cx, cy + ch);
      cg.addColorStop(0, 'rgba(255,255,255,0.03)');
      cg.addColorStop(1, 'rgba(255,244,230,0.2)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.mapping = THREE.EquirectangularReflectionMapping;
    this.skyCache.set(w.id, tex);
    return tex;
  }

  private applyWeather(w: WeatherConfig) {
    if (this.currentWeatherId === w.id) return;
    this.currentWeatherId = w.id;

    this.scene.background = this.getSkyTexture(w);
    this.renderer.toneMappingExposure = w.exposure * 0.86;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(w.fogHex);
      this.scene.fog.density = w.fogDensity;
    }

    this.hemiLight.color.setHex(w.hemiSkyHex);
    this.hemiLight.groundColor.setHex(w.hemiGroundHex);
    this.sunLight.color.setHex(w.dirColorHex);
    this.sunLight.intensity = w.dirIntensity;
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(w.sunHex);
    this.eclipseCore.visible = w.id === 'blood_moon';
    this.rainbowArc.visible = w.id === 'rainbow_mist';
    this.auroraGroup.visible = w.id === 'aurora_borealis';

    const isClearWeather =
      w.id === 'sunny_day' || w.id === 'rainbow_mist' || w.id === 'cherry_blossom' || w.id === 'autumn_leaves';
    if (isClearWeather && this.currentZone) {
      this.outerGroundMat.color.setHex(this.currentZone.groundHex).multiplyScalar(0.82);
      this.ballastMat.color.setHex(this.currentZone.ballastHex).multiplyScalar(0.72);
    } else {
      this.outerGroundMat.color.setHex(w.groundHex).multiplyScalar(0.72);
      this.ballastMat.color.setHex(w.ballastHex).multiplyScalar(0.64);
    }
    this.ballastMat.roughness = w.ballastRoughness;

    this.mats.brushedSteel.roughness = w.wetRails ? 0.12 : 0.28;
    this.mats.brushedSteel.metalness = w.wetRails ? 0.98 : 0.92;

    this.mountainGroup.children.forEach((ch) => {
      if (ch.name === 'snowCap') {
        ch.visible = w.id === 'arctic_blizzard' || w.id === 'winter_fog' || Boolean(this.currentZone?.snowCaps);
      } else {
        ((ch as THREE.Mesh).material as THREE.MeshStandardMaterial).color.setHex(
          isClearWeather && this.currentZone ? this.currentZone.mountainHex : w.buildingPalette[0]
        );
      }
    });

    const activePalette = isClearWeather && this.currentZone ? this.currentZone.buildingPalette : w.buildingPalette;
    for (const row of this.buildingRows) {
      for (const bldg of [row.left, row.right]) {
        const wallMat = bldg.userData.wallMat as THREE.MeshStandardMaterial | undefined;
        if (wallMat) {
          const idx = (wallMat.userData.paletteIndex as number) || 0;
          wallMat.color.setHex(activePalette[idx % activePalette.length]);
        }
      }
    }

    const mode = w.particleMode;
    this.rainLines.visible = mode === 'rain' || mode === 'thunder' || mode === 'acid';
    this.splashMesh.visible = mode === 'rain' || mode === 'thunder' || mode === 'acid' || mode === 'rainbow';
    this.rainMat.color.setHex(mode === 'acid' ? 0xa3e635 : mode === 'thunder' ? 0xe0f2fe : 0xcbeafe);
    (this.splashMesh.material as THREE.MeshBasicMaterial).color.setHex(mode === 'acid' ? 0x84cc16 : 0xe0f2fe);

    // Leaves / Petals
    const showLeaves = mode === 'leaves' || mode === 'petals';
    this.leafMesh.visible = showLeaves;
    if (showLeaves) {
      const palette =
        mode === 'petals'
          ? [0xfbcfe8, 0xf9a8d4, 0xf472b6, 0xfff1f2]
          : [0xf59e0b, 0xdc2626, 0xea580c, 0xfacc15];
      for (let i = 0; i < this.leafSeeds.length; i++) {
        _color.setHex(palette[i % palette.length]);
        this.leafMesh.setColorAt(i, _color);
      }
      if (this.leafMesh.instanceColor) this.leafMesh.instanceColor.needsUpdate = true;
    }

    // Drifting point sprites (Snow, Sand, Embers, Neon, Aurora, Blood, Cosmic, Fog)
    const showDrift =
      mode === 'snow' ||
      mode === 'sand' ||
      mode === 'embers' ||
      mode === 'neon' ||
      mode === 'aurora' ||
      mode === 'blood' ||
      mode === 'cosmic' ||
      mode === 'fog';
    this.driftPoints.visible = showDrift;
    if (showDrift) {
      const colAttr = this.driftPoints.geometry.getAttribute('color') as THREE.BufferAttribute;
      const arr = colAttr.array as Float32Array;
      const paletteMap: Record<string, number[]> = {
        snow: [0xffffff, 0xe0f2fe, 0xf8fafc],
        sand: [0xfcd34d, 0xd97706, 0xfef3c7],
        embers: [0xf97316, 0xef4444, 0xfde047],
        neon: [0x00f5d4, 0xf72585, 0x4cc9f0, 0xfee440],
        aurora: [0x34d399, 0x22d3ee, 0x818cf8],
        blood: [0xff2a3c, 0xfb7185, 0xfef2f2],
        cosmic: [0xf0abfc, 0x818cf8, 0xffffff, 0x38bdf8],
        fog: [0xe2e8f0, 0xcbd5e1]
      };
      const pal = paletteMap[mode] || [0xffffff];
      for (let i = 0; i < this.driftSeeds.length; i++) {
        _color.setHex(pal[i % pal.length]);
        arr[i * 3] = _color.r;
        arr[i * 3 + 1] = _color.g;
        arr[i * 3 + 2] = _color.b;
      }
      colAttr.needsUpdate = true;
      this.driftMat.size = mode === 'fog' ? 1.85 : mode === 'cosmic' ? 0.55 : mode === 'embers' ? 0.38 : 0.48;
      this.driftMat.opacity = mode === 'fog' ? 0.16 : 0.92;
      this.driftMat.blending =
        mode === 'neon' || mode === 'embers' || mode === 'cosmic' || mode === 'aurora'
          ? THREE.AdditiveBlending
          : THREE.NormalBlending;
    }

    sounds.setWeatherAmbience(w.ambience);
  }

  setShowcaseTrain(trainId: TrainId | null) {
    if (this.fallback || !this.scene) return;
    if (this.showcaseTrainId === trainId) return;
    if (this.showcaseGroup) {
      this.scene.remove(this.showcaseGroup);
      this.disposeGroupUnique(this.showcaseGroup);
      this.showcaseGroup = null;
    }
    this.showcaseTrainId = trainId;
    if (trainId) {
      this.showcaseGroup = createTrainGroup(trainId, 14, this.textures, this.mats);
      this.showcaseGroup.position.set(0, 0, -6.5);
      this.scene.add(this.showcaseGroup);
    }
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
    const targetDpr = this.computePresetDpr(this.qualityMode) * this.adaptiveDprScale;
    this.baseTargetDpr = this.computePresetDpr(this.qualityMode);
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.setSize(this.W, this.H, false);
    if (this.composer) {
      this.composer.setPixelRatio(targetDpr);
      this.composer.setSize(this.W, this.H);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(this.W / 4)), Math.max(1, Math.floor(this.H / 4)));
    }
  }

  private acquireParticleMesh(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
    const recycled = this.particleFreeList.pop();
    if (recycled) {
      recycled.geometry = geo;
      recycled.material = mat;
      recycled.visible = true;
      recycled.scale.set(1, 1, 1);
      recycled.rotation.set(0, 0, 0);
      return recycled;
    }
    const mesh = new THREE.Mesh(geo, mat);
    this.particleGroup.add(mesh);
    return mesh;
  }

  spawnDust(laneX: number, jy: number, count = 3, isSlide = false) {
    if (this.fallback) {
      this.fallback.spawnDust(laneX, jy, count, isSlide);
      return;
    }
    const wx = laneX * LANE_WIDTH;
    const wy = 0.18 + jy * 2.5;
    for (let i = 0; i < count; i++) {
      if (this.particlePool.length > 90) break;
      const mesh = this.acquireParticleMesh(this.dustGeo, this.sharedDustMat);
      mesh.position.set(wx + (Math.random() - 0.5) * 0.7, wy, (Math.random() - 0.5) * 0.4);
      this.particlePool.push({
        mesh,
        vx: (Math.random() - 0.5) * (isSlide ? 4.2 : 1.8),
        vy: 0.8 + Math.random() * 1.4,
        vz: 2.5 + Math.random() * 2.5,
        life: 0.42,
        maxLife: 0.42,
        kind: 'dust'
      });
    }
  }

  spawnRailSparks(laneX: number, count = 5) {
    if (this.fallback) return;
    const wx = laneX * LANE_WIDTH;
    for (let i = 0; i < count; i++) {
      if (this.particlePool.length > 110) break;
      const side = i % 2 === 0 ? -0.72 : 0.72;
      const mesh = this.acquireParticleMesh(this.railSparkGeo, this.sharedRailSparkMat);
      mesh.position.set(wx + side, 0.28, (Math.random() - 0.5) * 0.8);
      this.particlePool.push({
        mesh,
        vx: (Math.random() - 0.5) * 5.2,
        vy: 1.6 + Math.random() * 3.8,
        vz: 5.5 + Math.random() * 7.5,
        life: 0.34,
        maxLife: 0.34,
        kind: 'railSpark'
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
    for (let i = 0; i < 8; i++) {
      if (this.particlePool.length > 110) break;
      const mesh = this.acquireParticleMesh(this.sparkGeo, this.sharedSparkMat);
      mesh.position.set(wx, wy, 0);
      const ang = (i / 8) * Math.PI * 2;
      const spd = 2.6 + Math.random() * 2.8;
      this.particlePool.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + 1.2,
        vz: (Math.random() - 0.5) * 2.0,
        life: 0.44,
        maxLife: 0.44,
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
    for (let i = 0; i < 14; i++) {
      const mesh = this.acquireParticleMesh(this.debrisGeo, this.sharedDebrisMat);
      mesh.position.set(wx, wy, 0);
      this.particlePool.push({
        mesh,
        vx: (Math.random() - 0.5) * 9.5,
        vy: 3.0 + Math.random() * 6.0,
        vz: (Math.random() - 0.5) * 6.5,
        life: 0.8,
        maxLife: 0.8,
        kind: 'debris'
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particlePool.length - 1; i >= 0; i--) {
      const p = this.particlePool[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        this.particleFreeList.push(p.mesh);
        this.particlePool.splice(i, 1);
        continue;
      }
      const k = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.kind === 'debris' || p.kind === 'railSpark') {
        p.vy -= 14 * dt;
        p.mesh.rotation.x += 7 * dt;
        p.mesh.rotation.y += 5 * dt;
        p.mesh.scale.setScalar(k);
      } else if (p.kind === 'dust') {
        p.mesh.scale.setScalar(1 + (1 - k) * 1.4);
      } else {
        p.mesh.scale.setScalar(k);
      }
    }
  }

  private applyZone(zone: WorldZoneConfig) {
    if (this.activeZoneId === zone.id) return;
    this.activeZoneId = zone.id;
    this.currentZone = zone;

    // Repaint the iconic yellow Indian Railways concrete station board for this real-world region!
    const boardCanvas = this.textures.stationNameBoard.image as HTMLCanvasElement;
    if (boardCanvas) {
      paintStationNameBoard(
        boardCanvas,
        zone.name,
        zone.hindiName,
        zone.stationCode === 'SML' ? 'MSL 2205M' : zone.stationCode === 'JSM' ? 'MSL 225M' : zone.stationCode === 'RN' ? 'MSL 11M' : zone.stationCode === 'CSMT' ? 'MSL 14M' : 'MSL 216M'
      );
      this.textures.stationNameBoard.needsUpdate = true;
    }

    // Show ocean water + concrete bridge viaduct railings + coastal wave ambience
    this.waterMesh.visible = zone.waterVisible;
    this.outerGroundMesh.visible = !zone.waterVisible;
    this.viaductRailGroup.visible = zone.waterVisible;
    sounds.setCoastalAmbience(zone.waterVisible);
    if (this.waterShaderMat) {
      _waterDeep.setHex(zone.waterHex).multiplyScalar(0.55);
      _waterShallow.setHex(zone.waterHex).offsetHSL(-0.02, 0.08, 0.14);
      this.waterShaderMat.uniforms.uDeepColor.value.copy(_waterDeep);
      this.waterShaderMat.uniforms.uShallowColor.value.copy(_waterShallow);
    }

    // Update distant mountain silhouettes & snow caps
    this.mountainGroup.children.forEach((ch) => {
      if (ch.name === 'snowCap') {
        ch.visible = zone.snowCaps;
      } else {
        ((ch as THREE.Mesh).material as THREE.MeshStandardMaterial).color.setHex(zone.mountainHex);
      }
    });

    // Update distant skyline tint
    this.distantSkylineGroup.children.forEach((ch) => {
      if ((ch as THREE.Mesh).isMesh && (ch as THREE.Mesh).material !== this.mats.tailLight) {
        ((ch as THREE.Mesh).material as THREE.MeshStandardMaterial).color.setHex(zone.skylineTint);
      }
    });

    // Swap roadside biome flora & city streetlamps cleanly!
    const kinds: Array<WorldZoneConfig['foliageKind']> = ['broadleaf', 'palm', 'cactus', 'pine', 'city_light'];
    for (const pair of this.roadsideProps) {
      for (const k of kinds) {
        pair.left[k].visible = k === zone.foliageKind;
        pair.right[k].visible = k === zone.foliageKind;
      }
    }

    // Apply zone terrain, ballast & architectural palette ONLY in clear weather (preserves dark/storm themes!)
    const isClearWeather =
      !this.currentWeatherId ||
      this.currentWeatherId === 'sunny_day' ||
      this.currentWeatherId === 'rainbow_mist' ||
      this.currentWeatherId === 'cherry_blossom' ||
      this.currentWeatherId === 'autumn_leaves';
    if (isClearWeather) {
      this.outerGroundMat.color.setHex(zone.groundHex).multiplyScalar(0.82);
      this.ballastMat.color.setHex(zone.ballastHex).multiplyScalar(0.72);
      for (const row of this.buildingRows) {
        for (const bldg of [row.left, row.right]) {
          const wallMat = bldg.userData.wallMat as THREE.MeshStandardMaterial | undefined;
          if (wallMat) {
            const idx = (wallMat.userData.paletteIndex as number) || 0;
            wallMat.color.setHex(zone.buildingPalette[idx % zone.buildingPalette.length]);
          }
        }
      }
    }
  }

  private getPoolKey(o: GameObject): string {
    if (o.t === 'train') return `train:${o.trainId || 'city_metro'}:${Math.round(o.len / 2) * 2}`;
    if (o.t === 'powerup') return `powerup:${o.pType || 'star'}`;
    if (o.t === 'low' || o.t === 'high') return `${o.t}:v${(o.variant || 0) % 5}`;
    return o.t;
  }

  private acquireObjectGroup(o: GameObject): { group: THREE.Group; poolKey: string } {
    const poolKey = this.getPoolKey(o);
    const bucket = this.meshPools.get(poolKey);
    if (bucket && bucket.length > 0) {
      const reused = bucket.pop()!;
      reused.visible = true;
      return { group: reused, poolKey };
    }
    let group: THREE.Group;
    if (o.t === 'train') {
      const tid: TrainId = o.trainId || 'city_metro';
      const roundedLen = Math.round(o.len / 2) * 2;
      group = createTrainGroup(tid, Math.max(8, roundedLen * Z_SCALE), this.textures, this.mats);
    } else if (o.t === 'low') {
      group = createLowBarrierGroup(this.mats, o.variant || 0);
    } else if (o.t === 'high') {
      group = createHighBarrierGroup(this.mats, o.variant || 0);
    } else if (o.t === 'signal') {
      group = createSignalGroup(this.mats);
    } else if (o.t === 'mystery') {
      group = createMysteryBoxGroup(this.mats);
    } else if (o.t === 'diamond') {
      group = createDiamondGroup(this.mats);
    } else if (o.t === 'spring') {
      group = createSpringPadGroup(this.mats);
    } else if (o.t === 'skyring') {
      group = createSkyRingGroup(this.mats);
    } else if (o.t === 'powerup') {
      group = createPowerupGroup(o.icon || '⭐', o.color || '#ff9933', this.mats);
    } else {
      group = createCoinGroup(this.mats);
    }
    this.scene.add(group);
    return { group, poolKey };
  }

  private releaseObjectGroup(entry: { group: THREE.Group; poolKey: string }) {
    entry.group.visible = false;
    let bucket = this.meshPools.get(entry.poolKey);
    if (!bucket) {
      bucket = [];
      this.meshPools.set(entry.poolKey, bucket);
    }
    if (bucket.length < 18) {
      bucket.push(entry.group);
    } else {
      this.scene.remove(entry.group);
      this.disposeGroupUnique(entry.group);
    }
  }

  renderFrame(params: {
    dist: number;
    t: number;
    dt: number;
    speedRatio: number;
    px: number;
    jy: number;
    vy: number;
    sl: number;
    tilt: number;
    run: number;
    shake: number;
    chaserX: number;
    chaserDist: number;
    objs: GameObject[];
    character: Character;
    theme: WeatherConfig;
    hasShield: boolean;
    hasBoots: boolean;
    hasJetpack: boolean;
    hasShieldBubble: boolean;
    stumble?: number;
    showcaseTrainId?: TrainId | null;
    zone?: WorldZoneConfig;
  }) {
    if (this.fallback) {
      this.fallback.renderFrame(params);
      return;
    }

    const {
      dist, t, dt, speedRatio, px, jy, vy, sl, tilt, run, shake, chaserX, chaserDist, objs,
      character, theme, hasShield, hasBoots, hasJetpack, hasShieldBubble, stumble = 0, showcaseTrainId, zone
    } = params;

    this.applyWeather(theme);
    this.applyZone(zone || getZoneForLevel(1));
    this.setShowcaseTrain(showcaseTrainId || null);

    const worldDist = dist * 1.4;

    // 1. Scroll ballast, terrain, water & rail UV textures
    const uvOffsetY = -(worldDist * 0.08) % 1;
    this.textures.ballastColor.offset.y = uvOffsetY;
    this.textures.ballastBump.offset.y = uvOffsetY;
    this.textures.ballastNormal.offset.y = uvOffsetY;
    this.textures.ballastRough.offset.y = uvOffsetY;
    this.textures.steelColor.offset.y = uvOffsetY;
    this.textures.steelRough.offset.y = uvOffsetY;
    this.textures.steelNormal.offset.y = uvOffsetY;
    this.textures.terrainColor.offset.y = -(worldDist * 0.032) % 1;
    this.textures.terrainNormal.offset.y = this.textures.terrainColor.offset.y;
    if (this.waterMesh.visible && this.waterShaderMat) {
      this.waterShaderMat.uniforms.uTime.value = t;
      this.waterShaderMat.uniforms.uScrollZ.value = -worldDist * 0.9;
    }

    // Drift volumetric upper-sky clouds smoothly (faster rush while flying on Jetpack!)
    const skyFlow = hasJetpack ? 3.2 : 1.0;
    for (let ci = 0; ci < this.cloudGroup.children.length; ci++) {
      const cl = this.cloudGroup.children[ci];
      const spd = ((cl.userData.speed as number) || 1.6) * skyFlow;
      cl.position.x += spd * dt;
      if (cl.position.x > 160) cl.position.x = -160;
    }

    // Animate creative sky props: hot air balloons, festive Indian kites, soaring bird flocks
    for (let bi = 0; bi < this.balloonGroups.length; bi++) {
      const b = this.balloonGroups[bi];
      const phase = (b.userData.phase as number) || 0;
      b.position.y = (b.userData.baseY as number) + Math.sin(t * 0.65 + phase) * 1.4 - (hasJetpack ? 3.5 : 0);
      b.position.x = (b.userData.baseX as number) + Math.cos(t * 0.25 + phase) * 2.2;
      b.position.z += (hasJetpack ? 16 : 2.5) * dt;
      if (b.position.z > 20) b.position.z = -155 - (bi * 14);
      b.rotation.y = Math.sin(t * 0.4 + phase) * 0.18;
    }

    for (let ki = 0; ki < this.kiteGroups.length; ki++) {
      const k = this.kiteGroups[ki];
      const phase = (k.userData.phase as number) || 0;
      k.position.x = (k.userData.baseX as number) + Math.sin(t * 1.4 + phase) * 1.9;
      k.position.y = (k.userData.baseY as number) + Math.cos(t * 1.8 + phase) * 1.1 - (hasJetpack ? 1.8 : 0);
      k.position.z += (hasJetpack ? 22 : 4.2) * dt;
      if (k.position.z > 18) k.position.z = -120 - (ki * 10);
      k.rotation.z = Math.sin(t * 2.3 + phase) * 0.22;
      const tail = k.userData.kiteTail as THREE.Mesh | undefined;
      if (tail) tail.rotation.z = Math.sin(t * 6.5 + phase) * 0.32;
    }

    for (let fi = 0; fi < this.birdFlocks.length; fi++) {
      const fl = this.birdFlocks[fi];
      const spd = ((fl.userData.speed as number) || 4.5) * (hasJetpack ? 1.9 : 1.0);
      fl.position.x += spd * dt;
      if (fl.position.x > 90) fl.position.x = -90;
      const birds = fl.userData.birds as Array<{ lWing: THREE.Mesh; rWing: THREE.Mesh; phase: number }> | undefined;
      if (birds) {
        for (let i = 0; i < birds.length; i++) {
          const bd = birds[i];
          const flap = Math.sin(t * 7.5 + bd.phase) * 0.48;
          bd.lWing.rotation.z = flap;
          bd.rWing.rotation.z = -flap;
        }
      }
    }

    // 2. Scroll concrete sleepers
    const sleeperShift = worldDist % SLEEPER_SPACING;
    for (let i = 0; i < SLEEPER_COUNT; i++) {
      _vec3.set(0, 0.01, 14 - i * SLEEPER_SPACING + sleeperShift);
      _quat.identity();
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3, _quat, _scale);
      this.sleepersMesh.setMatrixAt(i, _mat4);
    }
    this.sleepersMesh.instanceMatrix.needsUpdate = true;

    // 3. Scroll OHE masts
    const totalOheSpan = OHE_COUNT * OHE_SPACING;
    for (let i = 0; i < OHE_COUNT; i++) {
      let z = 14 - ((i * OHE_SPACING - worldDist) % totalOheSpan);
      if (z > 16) z -= totalOheSpan;
      if (z < -totalOheSpan + 16) z += totalOheSpan;
      this.oheMasts[i].position.z = z;
    }

    // 4. Scroll Station + Two Frequent Detailed Tunnels (approach from -Z and pass BEHIND camera toward +Z)
    const stZ = 36 - (((38 - worldDist) % WORLD_CYCLE) + WORLD_CYCLE) % WORLD_CYCLE;
    this.stationGroup.position.z = stZ;
    let inTunnel = false;
    let tunnelNearZ = -999;
    const offsets = [95, 155];
    for (let i = 0; i < this.tunnelGroups.length; i++) {
      const tz = 36 - (((offsets[i] - worldDist) % WORLD_CYCLE) + WORLD_CYCLE) % WORLD_CYCLE;
      this.tunnelGroups[i].position.z = tz;
      if (tz > -21 && tz < 21) {
        inTunnel = true;
        tunnelNearZ = tz;
      }
    }

    // Smoothly toggle echoing muffled audio inside tunnels
    this.isInTunnel = inTunnel;
    if (inTunnel !== this.inTunnelPrev) {
      this.inTunnelPrev = inTunnel;
      sounds.setInTunnel(inTunnel);
    }

    // Smooth camera tunnel transition blend & internal dynamic tunnel point light
    this.tunnelCamBlend = THREE.MathUtils.damp(this.tunnelCamBlend, inTunnel ? 1 : 0, 5.2, dt);
    this.tunnelLight.intensity = THREE.MathUtils.damp(this.tunnelLight.intensity, inTunnel ? 28 : 0, 7, dt);
    if (inTunnel) {
      this.tunnelLight.position.set(px * LANE_WIDTH * 0.4, 5.0, Math.sin(t * 8) * 1.2 - 3);
      this.tunnelLight.color.setHex(Math.abs(tunnelNearZ) % 12 < 6 ? 0x38bdf8 : 0xfbbf24);
    }

    // Real-time Atmospheric Scattering Day-to-Night Cycle (Morning -> Noon -> Golden Sunset -> Night)
    let cycleDim = 1.0;
    let nightGlow = 0.0;
    let starStrength = 0.0;
    if (this.autoDayNight && !showcaseTrainId && (theme.id === 'sunny_day' || theme.id === 'rainbow_mist' || theme.id === 'cherry_blossom' || theme.id === 'autumn_leaves')) {
      const phase = ((t * 0.01) % 1 + 1) % 1; // smooth ~100s natural cycle
      const sunAngle = phase * Math.PI * 2;
      const elevation = Math.sin(sunAngle); // -1 night, 0 sunrise/sunset, +1 noon
      const sunX = Math.cos(sunAngle) * 58;
      const sunY = 8 + Math.max(-18, elevation * 38);
      this.sunDisc.position.set(sunX, sunY, -195);
      _sunDirTmp.set(sunX, Math.max(-10, sunY), -195).normalize();

      if (elevation > 0.35) {
        _sunColor.copy(_dayColor);
        _zenithTmp.set(theme.skyTop);
        _horizonTmp.set(theme.skyHorizon);
        cycleDim = 0.95;
        nightGlow = 0;
        starStrength = 0;
      } else if (elevation > 0) {
        const k = elevation / 0.35;
        _sunColor.copy(_sunriseColor).lerp(_dayColor, k);
        _zenithTmp.copy(_skyMorning).lerp(_color.set(theme.skyTop), k);
        _horizonTmp.copy(_fogSunset).lerp(_color.set(theme.skyHorizon), k);
        cycleDim = 0.72 + k * 0.23;
        nightGlow = (1 - k) * 0.4;
        starStrength = (1 - k) * 0.2;
      } else if (elevation > -0.3) {
        const k = (-elevation) / 0.3;
        _sunColor.copy(_sunsetColor).lerp(_nightColor, k);
        _zenithTmp.copy(_skySunset).lerp(_skyNight, k);
        _horizonTmp.copy(_fogSunset).lerp(_fogNight, k);
        cycleDim = 0.68 - k * 0.32;
        nightGlow = 0.42 + k * 0.52;
        starStrength = k * 0.75;
      } else {
        _sunColor.setHex(0x9ab4ff);
        _zenithTmp.copy(_skyNight);
        _horizonTmp.copy(_fogNight);
        cycleDim = 0.38;
        nightGlow = 1.0;
        starStrength = 0.95;
      }

      this.sunLight.color.copy(_sunColor);
      _hemiDay.setHex(theme.hemiSkyHex);
      this.hemiLight.color.copy(_hemiDay).lerp(_hemiNight, nightGlow * 0.72);
      if (this.scene.fog instanceof THREE.FogExp2) {
        _fogDay.setHex(theme.fogHex);
        if (elevation < 0 && elevation > -0.3) {
          this.scene.fog.color.copy(_fogSunset).lerp(_fogNight, (-elevation) / 0.3);
        } else {
          this.scene.fog.color.copy(_fogDay).lerp(_fogNight, nightGlow);
        }
      }
    } else {
      this.sunLight.color.setHex(theme.dirColorHex);
      this.sunDisc.position.set(12, 20, -195);
      _sunDirTmp.set(12, 20, -195).normalize();
      _sunColor.setHex(theme.sunHex);
      _zenithTmp.set(theme.skyTop);
      _horizonTmp.set(theme.skyHorizon);
      const isDarkWeather =
        theme.id === 'neon_night' ||
        theme.id === 'blood_moon' ||
        theme.id === 'aurora_borealis' ||
        theme.id === 'cosmic_starfall' ||
        theme.id === 'thunderstorm' ||
        theme.id === 'volcanic_ash';
      nightGlow = isDarkWeather ? 0.92 : Math.max(0.08, this.currentZone.nightBias * 0.8);
      starStrength =
        theme.id === 'cosmic_starfall' || theme.id === 'aurora_borealis' || theme.id === 'neon_night' || theme.id === 'blood_moon'
          ? 0.95
          : this.currentZone.nightBias * 0.45;
    }

    // Update live atmospheric scattering sky dome & realistic cloud lighting tint
    if (this.skyShaderMat) {
      _groundTmp.setHex(theme.hemiGroundHex);
      this.skyShaderMat.uniforms.uZenith.value.copy(_zenithTmp);
      this.skyShaderMat.uniforms.uHorizon.value.copy(_horizonTmp);
      this.skyShaderMat.uniforms.uGround.value.copy(_groundTmp);
      this.skyShaderMat.uniforms.uSunColor.value.copy(_sunColor);
      this.skyShaderMat.uniforms.uSunDir.value.copy(_sunDirTmp);
      this.skyShaderMat.uniforms.uTime.value = t;
      this.skyShaderMat.uniforms.uNightFactor.value = nightGlow;
      this.skyShaderMat.uniforms.uStarStrength.value = starStrength;
    }
    if (this.cloudMat) {
      this.cloudMat.color.copy(_cloudDay).lerp(_sunColor, 0.25).lerp(_cloudNight, nightGlow * 0.65);
    }
    if (this.waterMesh.visible && this.waterShaderMat) {
      this.waterShaderMat.uniforms.uSkyZenith.value.copy(_zenithTmp);
      this.waterShaderMat.uniforms.uSkyHorizon.value.copy(_horizonTmp);
      this.waterShaderMat.uniforms.uSunColor.value.copy(_sunColor);
      this.waterShaderMat.uniforms.uSunDir.value.copy(_sunDirTmp);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.waterShaderMat.uniforms.uFogColor.value.copy(this.scene.fog.color);
        this.waterShaderMat.uniforms.uFogDensity.value = this.scene.fog.density;
      }
    }

    // Dynamically energize 2070 city neon signs, trims & windows at night or in dark weather
    const neonFactor = Math.max(nightGlow, inTunnel ? 0.85 : 0, this.currentZone.nightBias);
    this.mats.windowLit.emissiveIntensity = THREE.MathUtils.lerp(1.0, 3.3, neonFactor);
    this.mats.neonSign.emissiveIntensity = THREE.MathUtils.lerp(0.6, 2.8, neonFactor);
    this.mats.neonTrimCyan.emissiveIntensity = THREE.MathUtils.lerp(0.5, 3.0, neonFactor);
    this.mats.neonTrimPink.emissiveIntensity = THREE.MathUtils.lerp(0.5, 3.0, neonFactor);

    const tunnelDim = inTunnel ? 0.18 : 1.0;

    // Thunderstorm dynamic lightning flashes
    if (theme.particleMode === 'thunder') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 1.0;
        this.lightningTimer = 3.2 + Math.random() * 5.2;
        sounds.playThunder();
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
    }
    this.sunLight.intensity = theme.dirIntensity * cycleDim * tunnelDim + this.lightningFlash * 5.5;

    // 5. Scroll buildings (hide when overlapping station, tunnels, or thinned for open-world vistas)
    const totalBldgSpan = BUILDING_PAIRS * BUILDING_SPACING;
    const thinBuildings = this.currentZone.buildingOpacity < 0.7;
    for (let i = 0; i < BUILDING_PAIRS; i++) {
      const row = this.buildingRows[i];
      let z = 16 - ((i * BUILDING_SPACING - worldDist) % totalBldgSpan);
      if (z > 20) z -= totalBldgSpan;
      if (z < -totalBldgSpan + 20) z += totalBldgSpan;
      row.left.position.z = z;
      row.right.position.z = z;
      let hide = Math.abs(z - stZ) < 24 || (thinBuildings && i % 3 !== 0);
      if (!hide) {
        for (let k = 0; k < this.tunnelGroups.length; k++) {
          if (Math.abs(z - this.tunnelGroups[k].position.z) < 23) {
            hide = true;
            break;
          }
        }
      }
      row.left.visible = !hide;
      row.right.visible = !hide;
    }

    // 5b. Scroll open-world roadside biome props (trees, palms, cacti, pines, harbour city lamps)
    const activeKind = this.currentZone.foliageKind;
    const propRowSpan = this.roadsideProps.length * 15.5;
    for (let i = 0; i < this.roadsideProps.length; i++) {
      const pair = this.roadsideProps[i];
      let z = 16 - ((i * 15.5 - worldDist) % propRowSpan);
      if (z > 20) z -= propRowSpan;
      if (z < -propRowSpan + 20) z += propRowSpan;
      let hide = Math.abs(z - stZ) < 24;
      if (!hide) {
        for (let k = 0; k < this.tunnelGroups.length; k++) {
          if (Math.abs(z - this.tunnelGroups[k].position.z) < 23) {
            hide = true;
            break;
          }
        }
      }
      const lObj = pair.left[activeKind];
      const rObj = pair.right[activeKind];
      lObj.position.z = z;
      rObj.position.z = z;
      lObj.visible = !hide;
      rObj.visible = !hide;
    }

    // 6. Scroll rocks & grass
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

    // 7. Showcase train animation if Trains drawer is open
    if (this.showcaseGroup) {
      this.showcaseGroup.position.y = Math.sin(t * 2.2) * 0.03;
      this.showcaseGroup.rotation.y = Math.sin(t * 0.65) * 0.24;
      const scWheels = this.showcaseGroup.userData.wheels as THREE.Mesh[] | undefined;
      if (scWheels) {
        const spin = worldDist * 2.6;
        for (let wi = 0; wi < scWheels.length; wi++) scWheels[wi].rotation.x = spin;
      }
      const steam = this.showcaseGroup.userData.steamPuffs as THREE.Group | null;
      if (steam) {
        steam.children.forEach((p, idx) => {
          const ph = (t * 1.6 + idx * 0.25) % 1;
          p.position.y = 4.0 + ph * 2.2;
          p.position.z = -0.9 - ph * 2.0;
          p.scale.setScalar(0.6 + ph * 1.1);
        });
      }
    }

    // 8. Sync Dynamic Obstacles using Zero-GC Object Pool & Cached Refs
    this.aliveSet.clear();
    const wheelSpinBase = worldDist * 3.4;
    for (let oi = 0; oi < objs.length; oi++) {
      const o = objs[oi];
      if (showcaseTrainId && o.t === 'train') continue;
      this.aliveSet.add(o);
      let entry = this.objectMeshes.get(o);
      if (!entry) {
        entry = this.acquireObjectGroup(o);
        this.objectMeshes.set(o, entry);
      }
      const group = entry.group;
      const ud = group.userData;

      const wx = o.l * LANE_WIDTH;
      const wz = -o.z * Z_SCALE;
      if (o.t === 'coin') {
        group.position.set(wx, 1.15 + (o.y || 0) * 2.1 + Math.sin(t * 4.5 + o.z) * 0.14, wz);
        group.rotation.y = t * 3.8 + o.z;
      } else if (o.t === 'diamond') {
        group.position.set(wx, 1.45 + (o.y || 0) * 2.0 + Math.sin(t * 5.0 + o.z) * 0.22, wz);
        group.rotation.y = t * 2.8 + o.z;
        if (ud.diamondHalo) ud.diamondHalo.rotation.z = t * 3.6;
      } else if (o.t === 'spring') {
        group.position.set(wx, 0, wz);
        const bounce = Math.sin(t * 7.5 + o.z) * 0.08;
        if (ud.springTop) ud.springTop.position.y = 0.56 + bounce;
        if (ud.springRing) {
          ud.springRing.position.y = 0.64 + bounce;
          const sc = 0.92 + Math.sin(t * 7.5 + o.z) * 0.18;
          ud.springRing.scale.set(sc, sc, 1);
        }
      } else if (o.t === 'mystery') {
        group.position.set(wx, 1.48 + Math.sin(t * 4.2 + o.z) * 0.2, wz);
        group.rotation.y = t * 2.0 + o.z;
        if (ud.mysteryRing) ud.mysteryRing.rotation.z = t * 2.8;
      } else if (o.t === 'skyring') {
        group.position.set(wx, 1.35 + (o.y || 1.92) * 2.0 + Math.sin(t * 3.0 + o.z) * 0.22, wz);
        if (ud.ringSpinner) ud.ringSpinner.rotation.z = t * 2.6 + o.z;
        if (ud.innerRing) {
          const p = 0.94 + Math.sin(t * 6.0 + o.z) * 0.08;
          ud.innerRing.scale.set(p, p, 1);
        }
      } else if (o.t === 'powerup') {
        group.position.set(wx, 1.55 + Math.sin(t * 3.8 + o.z) * 0.18, wz);
        if (ud.r1) ud.r1.rotation.y = t * 2.4;
        if (ud.r2) ud.r2.rotation.z = -t * 3.2;
      } else if (o.t === 'train') {
        group.position.set(wx, 0, wz);
        const wheels = ud.wheels as THREE.Mesh[] | undefined;
        if (wheels && (o.speedBonus || 0) >= 0) {
          const rot = wheelSpinBase * (1 + (o.speedBonus || 0) * 0.08);
          for (let wi = 0; wi < wheels.length; wi++) wheels[wi].rotation.x = rot;
        }
        const steam = ud.steamPuffs as THREE.Group | null;
        if (steam) {
          steam.children.forEach((p, idx) => {
            const ph = (t * 2.2 + idx * 0.25 + o.z) % 1;
            p.position.y = 4.0 + ph * 2.5;
            p.position.z = -0.9 - ph * 2.2;
            p.scale.setScalar(0.6 + ph * 1.15);
          });
        }
      } else {
        group.position.set(wx, 0, wz);
      }
    }

    for (const [obj, entry] of this.objectMeshes.entries()) {
      if (!this.aliveSet.has(obj)) {
        this.releaseObjectGroup(entry);
        this.objectMeshes.delete(obj);
      }
    }

    // 9. Update Articulated Player Rig & AKANSHA Supreme Physics Sway
    if (this.activeCharId !== character.id) {
      this.activeCharId = character.id;
      this.playerRig.shirtMat.color.set(character.shirtColor);
      this.playerRig.pantMat.color.set(character.pantColor);
      this.playerRig.capMat.color.set(character.capColor);
      this.playerRig.leftShoeMat.color.set(character.shoeColor);
      this.playerRig.rightShoeMat.color.set(character.shoeColor);
      this.playerRig.shirtMat.metalness = character.isSupreme ? 0.45 : 0.1;
      this.playerRig.shirtMat.roughness = character.isSupreme ? 0.25 : 0.62;
      const rebuilt = populateCharacterAccessory(
        this.playerRig.accessoryGroup,
        character,
        this.mats,
        this.playerRig.capMat
      );
      this.playerRig.hairStrands = rebuilt.hairStrands;
      this.playerRig.capeSegments = rebuilt.capeSegments;
      this.playerRig.auraGroup = rebuilt.auraGroup;
      this.playerRig.auraDiamonds = rebuilt.auraDiamonds;
      this.playerRig.haloCrown = rebuilt.haloCrown;
    }

    const playerX = px * LANE_WIDTH;
    const playerY = jy * 2.55;
    this.playerRig.group.position.set(playerX, playerY, 0);
    this.playerRig.hoverboard.visible = hasShield;
    this.playerRig.jetpackGroup.visible = hasJetpack;
    this.playerRig.shieldBubble.visible = hasShieldBubble;
    if (hasJetpack) {
      const flick = 0.85 + Math.sin(t * 36) * 0.25;
      this.playerRig.jetpackFlames.forEach((f, idx) => f.scale.set(1, flick + (idx % 2) * 0.12, 1));
    }
    if (hasShieldBubble) {
      this.playerRig.shieldBubble.scale.setScalar(1 + Math.sin(t * 5.5) * 0.05);
      this.playerRig.shieldBubble.rotation.y = t * 1.4;
    }
    this.playerRig.shadow.position.y = -playerY + 0.04;
    this.playerRig.shadow.scale.setScalar(Math.max(0.4, 1 - jy * 0.35));

    // Cache boot color to avoid per-frame THREE.Color allocations
    const bootKey = `${character.id}:${hasBoots ? 1 : 0}`;
    if (this.activeBootKey !== bootKey) {
      this.activeBootKey = bootKey;
      this.cachedCharBootHex = new THREE.Color(character.shoeColor).getHex();
      const bootCol = hasBoots ? 0x22c55e : this.cachedCharBootHex;
      this.playerRig.leftShoeMat.color.setHex(bootCol);
      this.playerRig.leftShoeMat.emissive.setHex(hasBoots ? 0x16a34a : character.isSupreme ? 0xd4af37 : 0x000000);
      this.playerRig.leftShoeMat.emissiveIntensity = hasBoots ? 1.8 : character.isSupreme ? 0.8 : 0;
      this.playerRig.rightShoeMat.color.setHex(bootCol);
      this.playerRig.rightShoeMat.emissive.setHex(hasBoots ? 0x16a34a : character.isSupreme ? 0xd4af37 : 0x000000);
      this.playerRig.rightShoeMat.emissiveIntensity = hasBoots ? 1.8 : character.isSupreme ? 0.8 : 0;
    }

    const swing = hasJetpack ? 0.22 : jy > 0.05 ? 0.55 : Math.sin(run * 6.5) * 0.68;
    const stumbleWobble = stumble > 0 ? Math.sin(t * 36) * 0.22 : 0;
    if (sl > 0) {
      this.playerRig.bodyPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.bodyPivot.rotation.x, 1.18, 16, dt);
      this.playerRig.bodyPivot.position.y = THREE.MathUtils.damp(this.playerRig.bodyPivot.position.y, -0.58, 16, dt);
      this.playerRig.leftLegPivot.rotation.x = -0.35;
      this.playerRig.rightLegPivot.rotation.x = -0.15;
    } else {
      this.playerRig.bodyPivot.rotation.x = THREE.MathUtils.damp(
        this.playerRig.bodyPivot.rotation.x,
        hasJetpack ? -0.35 : stumble > 0 ? -0.26 : -0.1 - speedRatio * 0.08,
        12,
        dt
      );
      this.playerRig.bodyPivot.position.y = THREE.MathUtils.damp(
        this.playerRig.bodyPivot.position.y,
        hasJetpack ? Math.sin(t * 7) * 0.08 : jy > 0.05 ? 0.1 : Math.abs(Math.cos(run * 6.5)) * 0.09,
        14,
        dt
      );
      this.playerRig.leftLegPivot.rotation.x = swing;
      this.playerRig.rightLegPivot.rotation.x = -swing;
    }
    this.playerRig.bodyPivot.rotation.y = THREE.MathUtils.damp(
      this.playerRig.bodyPivot.rotation.y,
      sl > 0 ? 0 : Math.sin(run * 6.5) * 0.14 + stumbleWobble * 1.4,
      12,
      dt
    );
    this.playerRig.bodyPivot.rotation.z = THREE.MathUtils.damp(
      this.playerRig.bodyPivot.rotation.z,
      -tilt * 0.28 + stumbleWobble,
      12,
      dt
    );
    this.playerRig.leftArmPivot.rotation.x = -swing * 0.95;
    this.playerRig.rightArmPivot.rotation.x = swing * 0.95;

    if (this.playerRig.scarfTail) {
      this.playerRig.scarfTail.rotation.x = -0.35 - speedRatio * 0.25 + Math.sin(t * 14) * 0.18;
      this.playerRig.scarfTail.rotation.y = Math.cos(t * 9) * 0.24 - tilt * 0.3;
    }

    // Dynamic hair / cloth sway physics for AKANSHA
    if (this.playerRig.hairStrands && this.playerRig.hairStrands.length > 0) {
      const airLift = THREE.MathUtils.clamp(-vy * 0.08, -0.35, 0.45);
      this.playerRig.hairStrands.forEach((strand, idx) => {
        strand.rotation.x = THREE.MathUtils.damp(
          strand.rotation.x,
          0.18 + speedRatio * 0.42 + airLift + Math.sin(t * 11 + idx * 0.7) * 0.14,
          12,
          dt
        );
        strand.rotation.z = THREE.MathUtils.damp(
          strand.rotation.z,
          tilt * 0.38 + Math.cos(t * 7.5 + idx) * 0.09,
          10,
          dt
        );
      });
    }
    if (this.playerRig.capeSegments && this.playerRig.capeSegments.length > 0) {
      this.playerRig.capeSegments.forEach((seg, idx) => {
        const wave = Math.sin(t * 10 - idx * 0.85) * (0.12 + idx * 0.05);
        seg.rotation.x = THREE.MathUtils.damp(
          seg.rotation.x,
          0.22 + speedRatio * 0.35 + (idx * 0.14) - vy * 0.04 + wave,
          11,
          dt
        );
        seg.rotation.z = THREE.MathUtils.damp(seg.rotation.z, tilt * (0.28 + idx * 0.08), 10, dt);
      });
    }
    if (this.playerRig.auraGroup) {
      this.playerRig.auraGroup.rotation.y = t * 1.9;
      this.playerRig.auraDiamonds?.forEach((d, idx) => {
        d.position.y = Math.sin(t * 3.2 + idx * 0.9) * 0.55;
        d.rotation.x = t * 2.5 + idx;
        d.rotation.y = t * 3.1 + idx;
      });
    }
    if (this.playerRig.haloCrown) {
      this.playerRig.haloCrown.position.y = 2.26 + Math.sin(t * 3.6) * 0.04;
      this.playerRig.haloCrown.rotation.y = t * 1.1;
    }

    // Inspector chaser behind player
    const cZ = Math.min(8.2, chaserDist * 1.45);
    this.chaserRig.group.visible = cZ < 7.8 && !showcaseTrainId;
    this.chaserRig.group.position.set(chaserX * LANE_WIDTH, 0, cZ);
    const cSwing = Math.sin(run * 7.2 + 1.1) * 0.72;
    this.chaserRig.leftLegPivot.rotation.x = cSwing;
    this.chaserRig.rightLegPivot.rotation.x = -cSwing;
    this.chaserRig.leftArmPivot.rotation.x = -cSwing * 0.85;
    this.chaserRig.rightArmPivot.rotation.x = 0.6;
    this.chaserRig.bodyPivot.position.y = Math.abs(Math.cos(run * 7.2)) * 0.08;

    // 10. Update Weather Particle Animations
    if (this.auroraGroup.visible) {
      this.auroraGroup.children.forEach((r) => {
        r.position.y = (r.userData.baseY as number) + Math.sin(t * 0.8 + (r.userData.phase as number)) * 3.5;
        r.rotation.y = Math.sin(t * 0.35 + (r.userData.phase as number)) * 0.14;
      });
    }

    if (this.rainLines.visible) {
      const posAttr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < this.rainSeeds.length; i++) {
        const s = this.rainSeeds[i];
        s.y -= s.spd * dt;
        s.x -= 3.6 * dt;
        if (s.y < -0.5) {
          s.y = 20;
          s.x = (Math.random() - 0.5) * 36;
        }
        const j = i * 6;
        arr[j] = s.x; arr[j + 1] = s.y; arr[j + 2] = s.z;
        arr[j + 3] = s.x + 0.24; arr[j + 4] = s.y + s.len; arr[j + 5] = s.z;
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

    if (this.leafMesh.visible) {
      for (let i = 0; i < this.leafSeeds.length; i++) {
        const s = this.leafSeeds[i];
        const y = ((s.y - t * s.spd) % 14 + 14) % 14;
        _vec3.set(s.x + Math.sin(t * 2.0 + s.phase) * s.drift, y, s.z);
        _euler.set(t * 2.4 + s.phase, t * 1.9 + s.phase, Math.sin(t + s.phase));
        _quat.setFromEuler(_euler);
        _scale.set(1, 1, 1);
        _mat4.compose(_vec3, _quat, _scale);
        this.leafMesh.setMatrixAt(i, _mat4);
      }
      this.leafMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.driftPoints.visible) {
      const mode = theme.particleMode;
      const posAttr = this.driftPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const rising = mode === 'embers' || mode === 'neon' || mode === 'cosmic' || mode === 'aurora';
      const windy = mode === 'sand' || mode === 'snow';
      for (let i = 0; i < this.driftSeeds.length; i++) {
        const s = this.driftSeeds[i];
        if (rising) {
          s.y += s.spd * dt;
          if (s.y > 19) s.y = 0;
        } else {
          s.y -= (mode === 'sand' ? s.spd * 0.45 : s.spd) * dt;
          if (s.y < -0.5) s.y = 19;
        }
        if (windy) {
          s.x += (mode === 'sand' ? -9.5 : -2.8) * dt;
          if (s.x < -19) s.x = 19;
        }
        arr[i * 3] = s.x + Math.sin(t * 1.4 + s.phase) * (mode === 'sand' ? 0.6 : 1.1);
        arr[i * 3 + 1] = s.y;
        arr[i * 3 + 2] = s.z;
      }
      posAttr.needsUpdate = true;
    }

    // 11. Cinematic AAA Follow Camera (damped harmonic shake, natural banking roll, zero jitter!)
    const tb = this.tunnelCamBlend;
    const targetFov = showcaseTrainId ? 48 : 54 + speedRatio * 8.5 + (hasJetpack ? 6.5 : 0) + tb * 4.5;
    if (Math.abs(this.camera.fov - targetFov) > 0.08) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4.5, dt);
      this.camera.updateProjectionMatrix();
    }
    const camTargetX = showcaseTrainId ? 4.4 : playerX * (0.56 + tb * 0.18) + tb * 0.72;
    const camTargetY = showcaseTrainId ? 4.2 : THREE.MathUtils.lerp(5.05, 3.45, tb) + jy * (hasJetpack ? 1.38 : 1.05);
    const camTargetZ = showcaseTrainId ? 6.2 : THREE.MathUtils.lerp(9.15, 6.35, tb) + (hasJetpack ? 1.25 : 0);
    const shakeX = shake > 0.005 ? Math.sin(t * 42) * 0.55 * shake : 0;
    const shakeY = shake > 0.005 ? Math.cos(t * 53) * 0.4 * shake : 0;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camTargetX, 7.5, dt) + shakeX;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camTargetY, 7.5, dt) + shakeY;
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camTargetZ, 7.5, dt);
    this.camera.lookAt(
      showcaseTrainId ? 0 : playerX * (0.34 + tb * 0.22),
      showcaseTrainId ? 1.85 : THREE.MathUtils.lerp(1.85, 1.55, tb) + jy * (hasJetpack ? 0.92 : 0.5),
      showcaseTrainId ? -9 : THREE.MathUtils.lerp(-18, -22, tb)
    );
    this.camera.rotation.z = THREE.MathUtils.damp(this.camera.rotation.z, showcaseTrainId ? 0 : -tilt * 0.052, 8.5, dt);

    // Adaptive Resolution Scaling for steady frame pacing on lower-end PCs & mobile devices
    if (!this.isSoftwareGl && dt > 0.002 && dt < 0.25) {
      const instFps = 1 / dt;
      this.smoothFps = this.smoothFps * 0.94 + instFps * 0.06;
      this.fpsCheckTimer += dt;
      if (this.fpsCheckTimer >= 2.2) {
        this.fpsCheckTimer = 0;
        if (this.smoothFps < 38 && this.adaptiveDprScale > 0.72) {
          this.adaptiveDprScale = Math.max(0.72, this.adaptiveDprScale - 0.1);
          const nextDpr = Math.max(0.75, this.baseTargetDpr * this.adaptiveDprScale);
          this.renderer.setPixelRatio(nextDpr);
          this.renderer.setSize(this.W, this.H, false);
          if (this.composer) {
            this.composer.setPixelRatio(nextDpr);
            this.composer.setSize(this.W, this.H);
          }
        } else if (this.smoothFps > 57 && this.adaptiveDprScale < 1.0) {
          this.adaptiveDprScale = Math.min(1.0, this.adaptiveDprScale + 0.05);
          const nextDpr = this.baseTargetDpr * this.adaptiveDprScale;
          this.renderer.setPixelRatio(nextDpr);
          this.renderer.setSize(this.W, this.H, false);
          if (this.composer) {
            this.composer.setPixelRatio(nextDpr);
            this.composer.setSize(this.W, this.H);
          }
        }
      }
    }

    try {
      this.updateParticles(dt);
      if (this.composer && this.qualityMode === 'ultra') {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    } catch {
      this.activateFallback();
    }
  }

  afterDraw(cb: () => void): number {
    if (this.fallback) return this.fallback.afterDraw(cb);
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') return window.setTimeout(cb, 80);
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
      this.mats.shadowPlane, this.mats.darkSteel, this.mats.brushedSteel, this.mats.concrete,
      this.mats.windshield, this.mats.headlight, this.mats.tailLight, this.mats.lanternEmissive,
      this.mats.lowHazard, this.mats.highHazard, this.mats.amberBeacon, this.mats.goldRim,
      this.mats.goldFace, this.mats.windowLit, this.mats.windowDark, this.mats.yellowSafety,
      this.mats.woodBench, this.mats.neonSign, this.mats.neonTrimCyan, this.mats.neonTrimPink,
      this.mats.rustedSteel, this.mats.insulatorCeramic, this.mats.stationNameMat,
      this.mats.stationClockMat, this.mats.platformKerbMat, this.mats.chaiAwningMat,
      this.mats.boulderMat, this.mats.timberMat, this.mats.jerseyConcreteMat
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
    sounds.stopWeatherAmbience();
    sounds.setInTunnel(false);
    if (this.showcaseGroup) {
      this.scene.remove(this.showcaseGroup);
      this.disposeGroupUnique(this.showcaseGroup);
    }
    for (const entry of this.objectMeshes.values()) {
      this.scene.remove(entry.group);
      this.disposeGroupUnique(entry.group);
    }
    this.objectMeshes.clear();
    for (const bucket of this.meshPools.values()) {
      for (const grp of bucket) {
        this.scene.remove(grp);
        this.disposeGroupUnique(grp);
      }
    }
    this.meshPools.clear();
    this.dustGeo.dispose();
    this.sparkGeo.dispose();
    this.railSparkGeo.dispose();
    this.debrisGeo.dispose();
    this.sharedDustMat.dispose();
    this.sharedSparkMat.dispose();
    this.sharedRailSparkMat.dispose();
    this.sharedDebrisMat.dispose();
    for (const tex of this.skyCache.values()) tex.dispose();
    this.skyCache.clear();
    this.skyDome?.geometry.dispose();
    this.skyShaderMat?.dispose();
    this.waterMesh?.geometry.dispose();
    this.waterShaderMat?.dispose();
    this.cloudMat?.dispose();
    this.mats.dispose();
    this.textures.dispose();
    if (this.composer) this.composer.dispose();
    this.renderer.dispose();
  }
}
