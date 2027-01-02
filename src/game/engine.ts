import { sounds } from './audio';
import { ParticleSystem } from './particles';
import { CHARACTERS, DEFAULT_AWARDS, DIFFICULTIES, TRAINS, UPGRADES, WEATHERS } from './constants';
import {
  Award,
  Character,
  Difficulty,
  GameObject,
  Mission,
  MissionMetric,
  PowerupState,
  RunStats,
  TrainId,
  Upgrade,
  WeatherConfig,
  WeatherId
} from './types';
import { GameRenderer } from './renderer';
import { getObstacleVariantForLevel, getZoneForLevel } from './worldZones';

const MISSION_POOL: Mission[] = [
  { id: 'coins_60', metric: 'coins', label: 'Collect 60 Coins', target: 60, progress: 0, reward: 260, completed: false, icon: '🪙' },
  { id: 'nearmiss_3', metric: 'nearmiss', label: 'Pull off 3 Close Calls', target: 3, progress: 0, reward: 320, completed: false, icon: '⚡' },
  { id: 'dist_500', metric: 'dist', label: 'Sprint 500 Meters', target: 500, progress: 0, reward: 480, completed: false, icon: '🏁' },
  { id: 'sky_coins_15', metric: 'sky_coins', label: 'Grab 15 Sky Coins', target: 15, progress: 0, reward: 420, completed: false, icon: '☁️' },
  { id: 'sky_rings_3', metric: 'sky_rings', label: 'Fly through 3 Sky Rings', target: 3, progress: 0, reward: 550, completed: false, icon: '⭕' },
  { id: 'trains_dodged_10', metric: 'trains_dodged', label: 'Dodge 10 Trains', target: 10, progress: 0, reward: 380, completed: false, icon: '🚆' },
  { id: 'jumps_12', metric: 'jumps', label: 'Jump 12 Times', target: 12, progress: 0, reward: 240, completed: false, icon: '🦘' },
  { id: 'slides_8', metric: 'slides', label: 'Slide 8 Barriers', target: 8, progress: 0, reward: 240, completed: false, icon: '⬇️' },
  { id: 'powerups_4', metric: 'powerups', label: 'Pick 4 Power-Ups', target: 4, progress: 0, reward: 360, completed: false, icon: '✨' },
  { id: 'diamonds_2', metric: 'diamonds', label: 'Find 2 Diamond Stars', target: 2, progress: 0, reward: 520, completed: false, icon: '💎' },
  { id: 'combo_3', metric: 'combo', label: 'Reach x3 Close Call Combo', target: 3, progress: 0, reward: 400, completed: false, icon: '🔥' },
  { id: 'level_3', metric: 'level', label: 'Reach Zone Level 3', target: 3, progress: 0, reward: 600, completed: false, icon: '🗺️' }
];

const DEFAULT_MISSIONS: Mission[] = MISSION_POOL.slice(0, 6).map((m) => ({ ...m }));

function pickRandomMissions(count = 6): Mission[] {
  const pool = MISSION_POOL.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, count).map((m) => ({ ...m, progress: 0, completed: false }));
}

export class GameEngine {
  public r: GameRenderer;
  public onGameOver: (score: number, coins: number, bestScore: number, isNewBest: boolean, stats: RunStats) => void;
  public onScoreUpdate: (score: number, coins: number, distMeters: number, combo: number, comboRatio: number) => void;
  public onPowerupChange: (powerups: PowerupState) => void;
  public onMissionsChange?: (missions: Mission[]) => void;
  public onBanner?: (text: string, color: string) => void;
  public onAwardsChange?: (awards: Award[], points: number) => void;

  public particles: ParticleSystem;
  public state: 'ready' | 'play' | 'pause' | 'over' = 'ready';
  public dist = 0;
  public coins = 0;
  public bonusScore = 0;
  public score = 0;
  public speed = 19;
  public lane = 0;
  public px = 0;
  public pxVel = 0; // Spring-inertia lane velocity
  public jy = 0;
  public vy = 0;
  public sl = 0;
  public tilt = 0;
  public objs: GameObject[] = [];
  public spawnTimer = 5;
  public jetpackCoinTimer = 0;
  public jetpackWaveStep = 0;
  public wasJetpackActive = false;
  public landingGrace = 0;
  public skyRingsTotal = 0;
  public powerupUiTimer = 0;
  public hudUiTimer = 0;
  public footstepTimer = 0;
  public shake = 0;
  public hitStop = 0;
  public flashAlpha = 0;
  public flashColor = '#ffffff';
  public jumpBuffer = 0;
  public slideBuffer = 0;
  public nextMilestone = 250;
  public chaserDist = 2.6;
  public chaserX = 0;
  public t = 0;
  public run = 0;
  public level = 1;
  public stumble = 0;
  public inTunnel = false;
  public firstTrainSpawned = false;
  public trainSpawnMode: 'favorite' | 'mix' = 'favorite';

  public weatherId: WeatherId = 'sunny_day';
  public selectedTrainId: TrainId = 'bullet_train';
  public showcaseTrainId: TrainId | null = null;
  public difficulty: Difficulty = DIFFICULTIES.normal;
  public character: Character = CHARACTERS[0];
  public upgrades: Upgrade[] = JSON.parse(JSON.stringify(UPGRADES));
  public missions: Mission[] = JSON.parse(JSON.stringify(DEFAULT_MISSIONS));
  public awards: Award[] = JSON.parse(JSON.stringify(DEFAULT_AWARDS));
  public awardPoints = 0;

  public activePowerups: PowerupState = {
    magnet: 0,
    multiplier: 0,
    boots: 0,
    jetpack: 0,
    shield: 0,
    hoverboard: false
  };

  public runStats: RunStats = {
    distance: 0,
    nearMisses: 0,
    maxCombo: 1,
    combo: 1,
    comboTimer: 0,
    passedBest: false,
    flashAlpha: 0,
    flashColor: '#ffffff',
    level: 1,
    zoneName: getZoneForLevel(1).name,
    skyCoins: 0,
    skyRings: 0,
    trainsDodged: 0
  };

  public highScore = 0;
  public totalRupees = 0;

  public get theme(): WeatherConfig {
    return WEATHERS[this.weatherId];
  }

  constructor(
    renderer: GameRenderer,
    onGameOver: (score: number, coins: number, bestScore: number, isNewBest: boolean, stats: RunStats) => void,
    onScoreUpdate: (score: number, coins: number, distMeters: number, combo: number, comboRatio: number) => void,
    onPowerupChange: (powerups: PowerupState) => void,
    onMissionsChange?: (missions: Mission[]) => void,
    onBanner?: (text: string, color: string) => void,
    onAwardsChange?: (awards: Award[], points: number) => void
  ) {
    this.r = renderer;
    this.onGameOver = onGameOver;
    this.onScoreUpdate = onScoreUpdate;
    this.onPowerupChange = onPowerupChange;
    this.onMissionsChange = onMissionsChange;
    this.onBanner = onBanner;
    this.onAwardsChange = onAwardsChange;
    this.particles = new ParticleSystem();
    this.loadSaveData();
    this.seedPreviewScene();
  }

  seedPreviewScene() {
    // Showcase flanking trains on left & right tracks with a clear coin-lined center gap!
    const cfg = TRAINS.find((t) => t.id === this.selectedTrainId) || TRAINS[0];
    const tLen = 12 * cfg.lengthFactor;
    this.objs = [
      { t: 'train', l: -1, z: 14, len: tLen, trainId: cfg.id, speedBonus: 0 },
      { t: 'train', l: 1, z: 18, len: tLen, trainId: cfg.id, speedBonus: 0 },
      { t: 'coin', l: 0, z: 11, len: 0 },
      { t: 'coin', l: 0, z: 14, len: 0 },
      { t: 'coin', l: 0, z: 17, len: 0 },
      { t: 'coin', l: 0, z: 20, len: 0 },
      { t: 'coin', l: 0, z: 23, len: 0 },
      { t: 'diamond', l: 0, z: 28, len: 0.8, y: 0.45 },
      { t: 'powerup', pType: 'jetpack', icon: '🚀', color: '#38bdf8', l: 0, z: 36, len: 0.8 }
    ];
  }

  loadSaveData() {
    try {
      this.highScore = +(localStorage.getItem('hs_highscore') || 0);
      this.totalRupees = +(localStorage.getItem('hs_rupees') || 0);
      const savedWeather = localStorage.getItem('hs_weather') as WeatherId | null;
      if (savedWeather && WEATHERS[savedWeather]) {
        this.weatherId = savedWeather;
      }
      const savedTrain = localStorage.getItem('hs_train') as TrainId | null;
      if (savedTrain && TRAINS.some((t) => t.id === savedTrain)) {
        this.selectedTrainId = savedTrain;
      }
      const savedMode = localStorage.getItem('hs_train_mode');
      if (savedMode === 'favorite' || savedMode === 'mix') {
        this.trainSpawnMode = savedMode;
      }
      const savedUnlocks = localStorage.getItem('hs_unlocked_chars');
      if (savedUnlocks) {
        const ids = JSON.parse(savedUnlocks);
        if (Array.isArray(ids)) {
          CHARACTERS.forEach((c) => {
            if (ids.includes(c.id)) c.unlocked = true;
          });
        }
      }
      const savedChar = localStorage.getItem('hs_character');
      if (savedChar) {
        const found = CHARACTERS.find((c) => c.id === savedChar);
        if (found) this.character = found;
      }
      const savedDiff = localStorage.getItem('hs_difficulty');
      if (savedDiff && DIFFICULTIES[savedDiff]) {
        this.difficulty = DIFFICULTIES[savedDiff];
      }
      const savedUpgrades = localStorage.getItem('hs_upgrades');
      if (savedUpgrades) {
        const parsed = JSON.parse(savedUpgrades);
        if (Array.isArray(parsed)) {
          parsed.forEach((u: Upgrade) => {
            const match = this.upgrades.find((orig) => orig.id === u.id);
            if (match) {
              if (u.level) match.level = u.level;
              if (u.count !== undefined) match.count = u.count;
            }
          });
        }
      }
      const savedMissions = localStorage.getItem('hs_missions');
      if (savedMissions) {
        const parsed = JSON.parse(savedMissions);
        if (Array.isArray(parsed) && parsed.length === DEFAULT_MISSIONS.length) {
          this.missions = parsed.map((m: Mission) => {
            const def = MISSION_POOL.find((p) => p.id === m.id);
            return def ? { ...def, ...m, metric: m.metric || def.metric } : m;
          });
        }
      }
      this.skyRingsTotal = +(localStorage.getItem('hs_sky_rings_total') || 0);
      this.awardPoints = +(localStorage.getItem('hs_award_points') || 0);
      const savedAwards = localStorage.getItem('hs_awards');
      if (savedAwards) {
        const parsed = JSON.parse(savedAwards);
        if (Array.isArray(parsed)) {
          parsed.forEach((sa: Award) => {
            const match = this.awards.find((a) => a.id === sa.id);
            if (match && sa.unlocked) match.unlocked = true;
          });
        }
      }
    } catch {
      // ignore storage failure
    }
  }

  saveData() {
    try {
      localStorage.setItem('hs_highscore', this.highScore.toString());
      localStorage.setItem('hs_rupees', this.totalRupees.toString());
      localStorage.setItem('hs_award_points', this.awardPoints.toString());
      localStorage.setItem('hs_weather', this.weatherId);
      localStorage.setItem('hs_train', this.selectedTrainId);
      localStorage.setItem('hs_train_mode', this.trainSpawnMode);
      localStorage.setItem('hs_character', this.character.id);
      localStorage.setItem('hs_difficulty', this.difficulty.id);
      localStorage.setItem('hs_upgrades', JSON.stringify(this.upgrades));
      localStorage.setItem(
        'hs_unlocked_chars',
        JSON.stringify(CHARACTERS.filter((c) => c.unlocked).map((c) => c.id))
      );
      localStorage.setItem('hs_missions', JSON.stringify(this.missions));
      localStorage.setItem('hs_awards', JSON.stringify(this.awards));
      localStorage.setItem('hs_sky_rings_total', this.skyRingsTotal.toString());
    } catch {
      // ignore
    }
  }

  private getUpgradeLevel(upgradeId: string): number {
    const upg = this.upgrades.find((u) => u.id === upgradeId);
    return upg ? upg.level : 1;
  }

  private getUpgradeDuration(upgradeId: string, base: number): number {
    const lvl = this.getUpgradeLevel(upgradeId);
    const charBonus = (this.character.stats.magnet - 3) * 0.5;
    return base + (lvl - 1) * 1.6 + (upgradeId === 'magnet_upgrade' ? charBonus : 0);
  }

  private getComboDuration(): number {
    return 4.5 + (this.getUpgradeLevel('combo_upgrade') - 1) * 0.9;
  }

  private advanceMission(metric: MissionMetric, amount: number, isMax = false) {
    let changed = false;
    for (const m of this.missions) {
      const mMetric = m.metric || (m.id.startsWith('coins') ? 'coins' : m.id.startsWith('nearmiss') ? 'nearmiss' : m.id.startsWith('dist') ? 'dist' : undefined);
      if (mMetric === metric && !m.completed) {
        const next = isMax ? Math.max(m.progress, amount) : Math.min(m.target, m.progress + amount);
        if (next !== m.progress) {
          m.progress = next;
          changed = true;
        }
        if (m.progress >= m.target) {
          m.completed = true;
          this.totalRupees += m.reward;
          sounds.playMilestone();
          this.onBanner?.(`MISSION DONE! +${m.reward} COINS`, '#34d399');
          this.particles.addFloatingText(`MISSION DONE! +${m.reward}`, this.r.W / 2, this.r.base - 175, '#fde047');
          this.saveData();
        }
      }
    }
    if (changed && this.onMissionsChange) {
      this.onMissionsChange(this.missions.map((m) => ({ ...m })));
    }
  }

  private unlockAward(id: string) {
    const a = this.awards.find((item) => item.id === id);
    if (!a || a.unlocked) return;
    a.unlocked = true;
    this.awardPoints += a.points;
    this.totalRupees += a.rupees;
    sounds.playMilestone();
    this.onBanner?.(`AWARD: ${a.name} (+${a.points} AP)`, '#fde047');
    this.saveData();
    this.onAwardsChange?.(
      this.awards.map((item) => ({ ...item })),
      this.awardPoints
    );
  }

  resetMissions() {
    this.missions = pickRandomMissions(6);
    this.saveData();
    this.onMissionsChange?.(this.missions.map((m) => ({ ...m })));
  }

  setWeather(weatherId: WeatherId) {
    if (WEATHERS[weatherId]) {
      this.weatherId = weatherId;
      this.saveData();
    }
  }

  setSelectedTrain(trainId: TrainId) {
    const cfg = TRAINS.find((t) => t.id === trainId);
    if (!cfg) return;
    this.selectedTrainId = trainId;
    if (this.state === 'ready') {
      // Immediately replace the train right on the LEFT steel track with the exact selected model!
      this.objs = this.objs.filter((o) => o.t !== 'train');
      this.objs.unshift({
        t: 'train',
        l: -1,
        z: 12,
        len: 12 * cfg.lengthFactor,
        trainId: cfg.id,
        speedBonus: 0
      });
    }
    this.saveData();
  }

  setTrainSpawnMode(mode: 'favorite' | 'mix') {
    this.trainSpawnMode = mode;
    this.saveData();
  }

  setShowcaseTrain(trainId: TrainId | null) {
    this.showcaseTrainId = trainId;
  }

  setDifficulty(diffKey: string) {
    if (DIFFICULTIES[diffKey]) {
      this.difficulty = DIFFICULTIES[diffKey];
      this.saveData();
    }
  }

  setCharacter(charId: string) {
    const found = CHARACTERS.find((c) => c.id === charId);
    if (found) {
      this.character = found;
      this.saveData();
    }
  }

  reset(includePreview = true) {
    this.dist = 0;
    this.coins = 0;
    this.bonusScore = 0;
    this.score = 0;
    this.speed = this.difficulty.speedBase + (this.character.stats.speed - 4) * 0.45;
    this.lane = 0;
    this.px = 0;
    this.pxVel = 0;
    this.jy = 0;
    this.vy = 0;
    this.sl = 0;
    this.tilt = 0;
    this.jetpackCoinTimer = 0;
    this.jetpackWaveStep = 0;
    this.wasJetpackActive = false;
    this.landingGrace = 0;
    this.powerupUiTimer = 0;
    this.hudUiTimer = 0;
    this.footstepTimer = 0;
    this.hitStop = 0;
    this.flashAlpha = 0;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.nextMilestone = 250;
    this.level = 1;
    this.stumble = 0;
    this.inTunnel = false;
    this.firstTrainSpawned = false;
    this.chaserDist = 1.8;
    this.chaserX = 0;
    this.objs = [];
    this.spawnTimer = 6;
    if (includePreview) this.seedPreviewScene();
    this.shake = 0;
    this.activePowerups = { magnet: 0, multiplier: 0, boots: 0, jetpack: 0, shield: 0, hoverboard: false };
    this.runStats = {
      distance: 0,
      nearMisses: 0,
      maxCombo: 1,
      combo: 1,
      comboTimer: 0,
      passedBest: false,
      flashAlpha: 0,
      flashColor: '#ffffff',
      level: 1,
      zoneName: getZoneForLevel(1).name,
      skyCoins: 0,
      skyRings: 0,
      trainsDodged: 0
    };
    this.particles.reset();
    this.onPowerupChange(this.activePowerups);
  }

  start() {
    sounds.init();
    this.showcaseTrainId = null;
    // FIX: Never seed preview objects into a live gameplay run (avoids overlapping trains & barricades!)
    this.reset(false);
    this.state = 'play';

    // Opening coin ribbon straight down the open center gap between two flanking trains!
    this.spawnCoinLine(0, 10, 7);

    // Dynamically load and spawn twin selected trains immediately on outer tracks with a clean center pass-through gap
    const selectedCfg = TRAINS.find((t) => t.id === this.selectedTrainId) || TRAINS[0];
    const openTrainLen = 11 * selectedCfg.lengthFactor;
    const openSpeedBonus = this.difficulty.trainSpeed * 0.45 * (selectedCfg.speedRating / 7);
    this.objs.push({
      t: 'train',
      l: -1,
      z: 36,
      len: openTrainLen,
      trainId: selectedCfg.id,
      speedBonus: openSpeedBonus
    });
    this.objs.push({
      t: 'train',
      l: 1,
      z: 36,
      len: openTrainLen,
      trainId: selectedCfg.id,
      speedBonus: openSpeedBonus
    });
    // Friendly follow-up barricade well past the train gap so player gets an instant smooth rush
    const v0 = getObstacleVariantForLevel(this.level);
    const afterGapZ = 36 + openTrainLen + 14;
    this.objs.push({ t: 'low', l: -1, z: afterGapZ, len: 0.8, variant: v0 });
    this.objs.push({ t: 'high', l: 1, z: afterGapZ, len: 0.8, variant: v0 });
    this.spawnCoinLine(0, afterGapZ - 4, 4);

    this.spawnTimer = Math.max(20, this.speed * 0.85) + openTrainLen * 0.4;
    this.firstTrainSpawned = true;
    sounds.playTrainHorn();

    if (this.character.id === 'arjun' || this.character.isSupreme) {
      const shieldBonus = (this.getUpgradeLevel('shield_upgrade') - 1) * 2;
      this.activePowerups.shield = (this.character.isSupreme ? 18 : 12) + shieldBonus;
      this.onBanner?.(
        this.character.isSupreme ? 'AKANSHA SUPREME AURA ACTIVE' : 'CYBER SHIELD ACTIVE',
        this.character.isSupreme ? '#ffd700' : '#c084fc'
      );
      this.onPowerupChange({ ...this.activePowerups });
    }
    sounds.startBackgroundMusic();
  }

  pause() {
    if (this.state === 'play') {
      this.state = 'pause';
      sounds.stopBackgroundMusic();
    } else if (this.state === 'pause') {
      this.state = 'play';
      sounds.startBackgroundMusic();
    }
  }

  activateHoverboard() {
    if (this.state !== 'play' || this.activePowerups.hoverboard) return;
    const item = this.upgrades.find((u) => u.id === 'hoverboard_item');
    if (item && (item.count || 0) > 0) {
      item.count = (item.count || 0) - 1;
      this.activePowerups.hoverboard = true;
      this.flashAlpha = 0.25;
      this.flashColor = '#34d399';
      this.saveData();
      sounds.playHoverboard();
      this.particles.addFloatingText('HOVERBOARD ON', this.r.W / 2, this.r.base - 80, '#10b981');
      this.onPowerupChange(this.activePowerups);
    }
  }

  private isLaneClear(lane: number, startZ: number, endZ: number): boolean {
    for (let i = 0; i < this.objs.length; i++) {
      const o = this.objs[i];
      if (o.d || o.l !== lane) continue;
      if (o.t !== 'train' && o.t !== 'low' && o.t !== 'high' && o.t !== 'signal') continue;
      if (o.z < endZ && o.z + o.len > startZ) return false;
    }
    return true;
  }

  spawn() {
    const L = [-1, 0, 1].sort(() => Math.random() - 0.5);
    const r = Math.random();
    const z = 74;
    const obsVariant = getObstacleVariantForLevel(this.level);
    let maxLen = 1;

    // Level-based train progression: newer, faster, more complex trains unlock as you advance!
    const allowedIds: TrainId[] =
      this.level >= 4
        ? ['city_metro', 'double_decker', 'cargo_freight', 'steam_loco', 'hazard_tanker', 'military_armored', 'royal_gold', 'bullet_train', 'neon_maglev', 'solar_hypertrain']
        : this.level === 3
        ? ['city_metro', 'double_decker', 'cargo_freight', 'steam_loco', 'hazard_tanker', 'military_armored', 'royal_gold']
        : this.level === 2
        ? ['city_metro', 'double_decker', 'cargo_freight', 'steam_loco', 'hazard_tanker']
        : ['city_metro', 'double_decker'];
    const levelPool = TRAINS.filter((t) => allowedIds.indexOf(t.id) !== -1);

    // Speed-scaled minimum gap so player always has clean room to pass through or jump/slide
    const minJumpGap = Math.max(18, this.speed * 0.8 + 3.5);
    const pickTrainCfg = (forceSelected: boolean) => {
      const selectedCfg = TRAINS.find((t) => t.id === this.selectedTrainId) || TRAINS[0];
      if (this.trainSpawnMode === 'favorite' || forceSelected || levelPool.length === 0) {
        return selectedCfg;
      }
      return levelPool[Math.floor(Math.random() * levelPool.length)];
    };

    // High train frequency with GUARANTEED open pass-through gap (no 3-lane deadlocks!)
    const trainChance = Math.min(0.8, 0.62 + (this.level - 1) * 0.04);
    const forceFirstTrain = !this.firstTrainSpawned;
    if (forceFirstTrain || r < trainChance) {
      const patternRoll = Math.random();
      const useCenterGap = patternRoll < 0.45;
      const useSideGap = !useCenterGap && patternRoll < 0.72;
      const trainCount = !forceFirstTrain && (useCenterGap || useSideGap) ? 2 : 1;

      if (trainCount === 2) {
        // Choose flanking outer tracks (-1, 1) for a center gap, or adjacent pair for a side gap
        const gapLane = useCenterGap ? 0 : Math.random() < 0.5 ? -1 : 1;
        const trainLanes = [-1, 0, 1].filter((ln) => ln !== gapLane);
        const pickedA = pickTrainCfg(false);
        const pickedB = this.trainSpawnMode === 'favorite' ? pickedA : pickTrainCfg(false);
        const isMoving = Math.random() < 0.55;
        // Synchronize speed on twin trains so one doesn't swallow the gap prematurely
        const sharedSpeed = isMoving
          ? this.difficulty.trainSpeed *
            0.78 *
            (pickedA.speedRating / 7) *
            (1 + (this.level - 1) * 0.06)
          : 0;
        const lenA = (8.5 + Math.random() * 6.5) * pickedA.lengthFactor;
        const lenB = (8.5 + Math.random() * 6.5) * pickedB.lengthFactor;
        let placed = 0;

        const candidates: Array<{ lane: number; cfg: typeof pickedA; len: number }> = [
          { lane: trainLanes[0], cfg: pickedA, len: lenA },
          { lane: trainLanes[1], cfg: pickedB, len: lenB }
        ];
        for (let ci = 0; ci < candidates.length; ci++) {
          const c = candidates[ci];
          if (this.isLaneClear(c.lane, z - 8, z + c.len + 10)) {
            this.objs.push({
              t: 'train',
              l: c.lane,
              z,
              len: c.len,
              trainId: c.cfg.id,
              speedBonus: sharedSpeed
            });
            maxLen = Math.max(maxLen, c.len);
            placed++;
          }
        }
        if (placed > 0) {
          this.firstTrainSpawned = true;
          if (Math.random() < 0.42) sounds.playTrainHorn();
          // Keep the gap lane 100% OPEN and line it with coins so the path is unmistakable!
          this.spawnCoinLine(gapLane, z - 2, Math.min(7, Math.max(4, Math.floor(maxLen / 2.6))));
        }
      } else {
        // Single train + guaranteed open middle/gap lane + optional jump/slide barricade on the 3rd lane
        const trainLane = L[0];
        const gapLane = L[1];
        const extraLane = L[2];
        const picked = pickTrainCfg(forceFirstTrain);
        const len = (9 + Math.random() * 7) * picked.lengthFactor;
        const speedBonus =
          Math.random() < 0.55
            ? this.difficulty.trainSpeed *
              0.72 *
              (picked.speedRating / 7) *
              (1 + (this.level - 1) * 0.06)
            : 0;
        if (this.isLaneClear(trainLane, z - 8, z + len + 10)) {
          this.objs.push({
            t: 'train',
            l: trainLane,
            z,
            len,
            trainId: picked.id,
            speedBonus
          });
          maxLen = Math.max(maxLen, len);
          this.firstTrainSpawned = true;
          if (Math.random() < 0.4) sounds.playTrainHorn();
        }
        // Always keep gapLane completely clear with coins guiding the player through!
        this.spawnCoinLine(gapLane, z, Math.min(6, Math.max(4, Math.floor(len / 2.8))));
        if (Math.random() < 0.65 && this.isLaneClear(extraLane, z - 5, z + 6)) {
          const bType: 'low' | 'high' = Math.random() < 0.55 ? 'low' : 'high';
          this.objs.push({ t: bType, l: extraLane, z, len: 0.8, variant: obsVariant });
          if (bType === 'low') this.spawnCoinArc(extraLane, z - 3.2);
        }
      }
    } else if (r < 0.86) {
      // Barricade wave: ALWAYS leave 1 open pass-through gap lane with coins!
      const openLane = L[0];
      const b1: 'low' | 'high' = Math.random() < 0.55 ? 'low' : 'high';
      const b2: 'low' | 'high' = Math.random() < 0.5 ? 'low' : 'high';
      if (this.isLaneClear(L[1], z - 4, z + 4)) {
        this.objs.push({ t: b1, l: L[1], z, len: 0.8, variant: obsVariant });
      }
      if (this.isLaneClear(L[2], z - 4, z + 4)) {
        this.objs.push({ t: b2, l: L[2], z, len: 0.8, variant: obsVariant });
      }
      this.spawnCoinLine(openLane, z - 1, 5);
      if (Math.random() < 0.5) {
        const z2 = z + minJumpGap;
        this.objs.push({ t: 'low', l: openLane, z: z2, len: 0.8, variant: obsVariant });
        this.objs.push({ t: 'high', l: L[1], z: z2, len: 0.8, variant: obsVariant });
        this.spawnCoinArc(openLane, z2 - 3.2);
        maxLen = Math.max(maxLen, minJumpGap);
      }
    } else if (r < 0.91) {
      // Signal post slalom + guaranteed open coin gap lane
      this.objs.push({ t: 'signal', l: L[0], z, len: 0.75 });
      this.objs.push({ t: Math.random() < 0.55 ? 'low' : 'high', l: L[2], z, len: 0.8, variant: obsVariant });
      this.spawnCoinLine(L[1], z - 1, 5);
    } else if (r < 0.95) {
      const pTypes: Array<{ type: 'magnet' | 'multiplier' | 'boots' | 'jetpack' | 'shield'; icon: string; color: string }> = [
        { type: 'magnet', icon: '🧲', color: '#ff9933' },
        { type: 'multiplier', icon: '🪙', color: '#f59e0b' },
        { type: 'boots', icon: '👟', color: '#10b981' },
        { type: 'jetpack', icon: '🚀', color: '#38bdf8' },
        { type: 'shield', icon: '🛡️', color: '#a855f7' }
      ];
      const pChoice = pTypes[Math.floor(Math.random() * pTypes.length)];
      this.objs.push({ t: 'powerup', pType: pChoice.type, icon: pChoice.icon, color: pChoice.color, l: L[0], z, len: 0.8 });
      this.objs.push({ t: 'low', l: L[1], z, len: 0.8, variant: obsVariant });
      this.spawnCoinLine(L[2], z, 4);
    } else if (r < 0.975) {
      this.objs.push({ t: 'mystery', l: L[0], z, len: 0.9, icon: '🎁', color: '#facc15' });
      this.objs.push({ t: 'high', l: L[1], z, len: 0.8, variant: obsVariant });
      this.spawnCoinLine(L[2], z, 4);
    } else if (r < 0.99) {
      this.objs.push({ t: 'spring', l: L[0], z, len: 0.95 });
      this.objs.push({ t: 'low', l: L[1], z, len: 0.8, variant: obsVariant });
      this.spawnCoinArc(L[0], z + 2);
    } else {
      this.objs.push({ t: 'diamond', l: L[0], z, len: 0.8, y: 0.45 });
      this.objs.push({ t: 'high', l: L[1], z, len: 0.8, variant: obsVariant });
      this.spawnCoinLine(L[2], z, 4);
    }

    // Always preserve a clear pass-through gap after every train/obstacle wave
    const levelPace = Math.max(0.86, 1 - (this.level - 1) * 0.03);
    const minPassGap = Math.max(15, this.speed * 0.72);
    this.spawnTimer = maxLen + (minPassGap + Math.random() * 5.0) * levelPace;
  }

  spawnCoinLine(lane: number, startZ: number, count: number, elevation = 0) {
    for (let i = 0; i < count; i++) {
      this.objs.push({ t: 'coin', l: lane, z: startZ + i * 2.4, len: 0, y: elevation });
    }
  }

  spawnSkyWave(startZ: number) {
    // Creative multi-lane aerial coin trails + golden boost rings + occasional sky diamonds!
    const pattern = this.jetpackWaveStep % 4;
    this.jetpackWaveStep += 1;
    const skyY = 1.92;
    if (pattern === 0) {
      const lanes = [-1, 0, 1];
      const mainLane = lanes[Math.floor(Math.random() * 3)];
      this.spawnCoinLine(mainLane, startZ, 5, skyY);
      this.objs.push({ t: 'skyring', l: mainLane, z: startZ + 12.5, len: 1.0, y: skyY });
    } else if (pattern === 1) {
      // Diagonal sky zig-zag ribbon
      const seq = [-1, -1, 0, 0, 1, 1];
      for (let i = 0; i < seq.length; i++) {
        this.objs.push({ t: 'coin', l: seq[i], z: startZ + i * 2.5, len: 0, y: skyY + Math.sin(i * 0.7) * 0.14 });
      }
      this.objs.push({ t: 'diamond', l: 1, z: startZ + seq.length * 2.5 + 1.5, len: 0.9, y: skyY });
    } else if (pattern === 2) {
      // Twin-lane festival coins + center boost ring
      this.spawnCoinLine(-1, startZ, 4, skyY);
      this.spawnCoinLine(1, startZ, 4, skyY);
      this.objs.push({ t: 'skyring', l: 0, z: startZ + 6, len: 1.0, y: skyY });
    } else {
      // Reverse diagonal sky sweep into double boost ring
      const seq = [1, 1, 0, 0, -1, -1];
      for (let i = 0; i < seq.length; i++) {
        this.objs.push({ t: 'coin', l: seq[i], z: startZ + i * 2.4, len: 0, y: skyY + Math.cos(i * 0.8) * 0.14 });
      }
      this.objs.push({ t: 'skyring', l: -1, z: startZ + 13, len: 1.0, y: skyY });
    }
  }

  spawnCoinArc(lane: number, startZ: number) {
    const heights = [0.25, 0.72, 1.05, 0.72, 0.25];
    for (let i = 0; i < heights.length; i++) {
      this.objs.push({ t: 'coin', l: lane, z: startZ + i * 1.85, len: 0, y: heights[i] });
    }
  }

  moveLane(dir: number) {
    if (this.state !== 'play') return;
    const oldLane = this.lane;
    this.lane = Math.max(-1, Math.min(1, this.lane + dir));
    if (this.lane !== oldLane) {
      this.pxVel += dir * 2.6; // Initial lateral impulse for snappy weight
      sounds.playLaneSwitch(this.lane * 0.6);
      if (this.jy < 0.2) this.r.spawnDust(this.px, this.jy, 4);
    }
  }

  jump() {
    if (this.state !== 'play' || this.activePowerups.jetpack > 0) return;
    if (this.jy === 0 && this.vy === 0) {
      const charJumpBoost = (this.character.stats.jump - 4) * 0.14;
      const jumpPower = (this.activePowerups.boots > 0 ? 5.6 : 4.45) + charJumpBoost;
      this.vy = jumpPower;
      this.jy = 0.0001;
      this.sl = 0;
      this.jumpBuffer = 0;
      sounds.playJump();
      this.advanceMission('jumps', 1);
    } else {
      this.jumpBuffer = 0.16;
    }
  }

  slide() {
    if (this.state !== 'play' || this.activePowerups.jetpack > 0) return;
    this.sl = this.character.id === 'meera' ? 0.58 : 0.78;
    if (this.jy > 0) this.vy = -9.6; // High-gravity fast-dive slam
    this.slideBuffer = 0;
    sounds.playSlide();
    this.advanceMission('slides', 1);
    this.r.spawnDust(this.px, this.jy, 6, true);
  }

  private triggerNearMiss() {
    this.runStats.nearMisses += 1;
    this.runStats.combo = Math.min(5, this.runStats.combo + 1);
    this.runStats.maxCombo = Math.max(this.runStats.maxCombo, this.runStats.combo);
    this.runStats.comboTimer = this.getComboDuration();
    const pts = 50 * this.runStats.combo;
    this.bonusScore += pts;
    this.shake = Math.max(this.shake, 0.16);
    this.stumble = Math.max(this.stumble, 0.28);
    this.chaserDist = Math.max(1.5, this.chaserDist - 0.8);
    this.flashAlpha = 0.14;
    this.flashColor = '#fde047';
    sounds.playNearMiss(this.runStats.combo);
    this.r.spawnCoinBurst(this.px, this.jy + 0.35);
    this.r.spawnRailSparks(this.px, 4);
    this.particles.addFloatingText(`CLOSE CALL x${this.runStats.combo}! +${pts}`, this.r.W / 2, this.r.base - 145, '#fef08a');
    this.advanceMission('nearmiss', 1);
    this.advanceMission('combo', this.runStats.combo, true);
    if (this.runStats.nearMisses >= 5) this.unlockAward('close_5');
  }

  private clearOverlappingHazards() {
    // FIX: Properly remove any long train or barrier overlapping the player while keeping collectibles!
    this.objs = this.objs.filter((o) => {
      if (o.t === 'coin' || o.t === 'diamond' || o.t === 'powerup' || o.t === 'mystery' || o.t === 'skyring') {
        return true;
      }
      return o.z + o.len < -2.0 || o.z > 5.2;
    });
  }

  crash(): boolean {
    if (this.landingGrace > 0) {
      return false;
    }

    if (this.activePowerups.shield > 0) {
      this.activePowerups.shield = 0;
      this.shake = 0.36;
      this.stumble = 0.55;
      this.hitStop = 0.055;
      this.flashAlpha = 0.42;
      this.flashColor = '#c084fc';
      sounds.playShieldBreak();
      this.r.spawnExplosion(this.px, this.jy);
      this.particles.addFloatingText('SHIELD BLOCKED', this.r.W / 2, this.r.base - 105, '#c084fc');
      this.onPowerupChange({ ...this.activePowerups });
      this.clearOverlappingHazards();
      return false;
    }

    if (this.activePowerups.hoverboard) {
      this.activePowerups.hoverboard = false;
      this.shake = 0.38;
      this.stumble = 0.55;
      this.hitStop = 0.055;
      this.flashAlpha = 0.36;
      this.flashColor = '#34d399';
      sounds.playShieldBreak();
      this.r.spawnExplosion(this.px, this.jy);
      this.particles.addFloatingText('HOVERBOARD SAVED YOU', this.r.W / 2, this.r.base - 100, '#10b981');
      this.onPowerupChange({ ...this.activePowerups });
      this.clearOverlappingHazards();
      return false;
    }

    this.state = 'over';
    this.shake = 0.65;
    this.hitStop = 0.07;
    this.flashAlpha = 0.52;
    this.flashColor = '#ef4444';
    sounds.playCrash();
    sounds.stopBackgroundMusic();
    this.r.spawnExplosion(this.px, this.jy);

    const finalScore = this.calculateScore();
    let isNewBest = false;
    if (finalScore > this.highScore) {
      this.highScore = finalScore;
      isNewBest = true;
    }
    this.totalRupees += this.coins;
    this.runStats.distance = Math.floor(this.dist / 2);
    this.runStats.zoneName = getZoneForLevel(this.level).name;
    this.unlockAward('first_run');
    if (this.totalRupees >= 100) this.unlockAward('coin_100');
    this.saveData();

    this.onGameOver(finalScore, this.coins, this.highScore, isNewBest, { ...this.runStats });
    return true;
  }

  calculateScore(): number {
    const charMulti =
      this.character.isSupreme
        ? 1.6
        : this.character.id === 'ishaan'
        ? 1.4
        : this.character.id === 'ananya'
        ? 1.25
        : this.character.id === 'zoya'
        ? 1.1
        : 1.0;
    const multi = (this.activePowerups.multiplier > 0 ? 2 : 1) * this.difficulty.multi * charMulti;
    return Math.floor((this.dist / 2 + this.coins * 10 + this.bonusScore) * multi);
  }

  update(dt: number) {
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.9);
      this.runStats.flashAlpha = this.flashAlpha;
      this.runStats.flashColor = this.flashColor;
    }

    if (this.state === 'ready') {
      this.dist += 12 * dt;
      this.tilt = Math.sin(this.t * 0.7) * 0.08;
      return;
    }
    if (this.state !== 'play') return;

    if (this.hitStop > 0) {
      this.hitStop -= dt;
      this.particles.update(dt * 0.25);
      return;
    }

    const basePlusStats = this.difficulty.speedBase + (this.character.stats.speed - 4) * 0.45 + (this.level - 1) * 0.7;
    this.speed = Math.min(this.difficulty.speedMax + 8, basePlusStats + this.dist * this.difficulty.accel);
    const jetpackActive = this.activePowerups.jetpack > 0;
    const effectiveSpeed = jetpackActive ? this.speed * 1.22 : this.speed;
    const prevDistM = Math.floor(this.dist / 2);
    this.dist += effectiveSpeed * dt;
    const curDistM = Math.floor(this.dist / 2);
    this.runStats.distance = curDistM;
    this.inTunnel = this.r.isInTunnel;
    if (this.inTunnel) {
      // Very gentle high-speed tunnel pressure vibration (no harsh jitter)
      this.shake = Math.max(this.shake, 0.012);
    }
    if (this.stumble > 0) this.stumble = Math.max(0, this.stumble - dt);

    const newLevel = 1 + Math.floor(curDistM / 250);
    if (newLevel > this.level) {
      this.level = newLevel;
      const zone = getZoneForLevel(newLevel);
      this.runStats.level = newLevel;
      this.runStats.zoneName = zone.name;
      this.flashAlpha = 0.22;
      this.flashColor = zone.bannerColor;
      sounds.playMilestone();
      this.onBanner?.(`LVL ${newLevel} · ${zone.name}`, zone.bannerColor);
      this.advanceMission('level', newLevel, true);
    }

    if (curDistM > prevDistM) this.advanceMission('dist', curDistM - prevDistM);
    if (curDistM >= 1000) this.unlockAward('legend_1000');

    if (curDistM >= this.nextMilestone) {
      const reward = this.character.isSupreme ? 120 : 60;
      this.coins += reward;
      this.bonusScore += 180;
      this.flashAlpha = 0.22;
      this.flashColor = '#fde047';
      sounds.playMilestone();
      this.onBanner?.(`${this.nextMilestone}m MILESTONE! +${reward} COINS`, '#fde047');
      this.nextMilestone += this.nextMilestone < 1000 ? 250 : 500;
    }

    // Second-order spring-damper inertia for silky-smooth lane switching
    const stiffness = this.character.isSupreme ? 240 : 190;
    const damping = this.character.isSupreme ? 24 : 20;
    const force = (this.lane - this.px) * stiffness - this.pxVel * damping;
    this.pxVel += force * dt;
    this.px += this.pxVel * dt;

    this.chaserX += (this.px - this.chaserX) * Math.min(1, dt * 6.5);
    const chaserTarget = jetpackActive ? 5.2 : 2.3 + Math.min(1.6, this.dist * 0.002);
    this.chaserDist += (chaserTarget - this.chaserDist) * Math.min(1, dt * 1.4);
    const targetTilt = Math.max(-1, Math.min(1, this.pxVel * 0.24));
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 14);

    if (this.jumpBuffer > 0) this.jumpBuffer -= dt;
    if (this.slideBuffer > 0) this.slideBuffer -= dt;
    if (this.landingGrace > 0) this.landingGrace = Math.max(0, this.landingGrace - dt);
    if (this.runStats.combo > 1) {
      this.runStats.comboTimer -= dt;
      if (this.runStats.comboTimer <= 0) {
        this.runStats.combo = 1;
        this.runStats.comboTimer = 0;
      }
    }

    // Accurate Gravity + Air Resistance vertical physics + Creative Sky Flight
    if (jetpackActive) {
      if (!this.wasJetpackActive) {
        this.wasJetpackActive = true;
        this.jetpackCoinTimer = 0.05;
        this.spawnSkyWave(26);
        this.onBanner?.('SKY FLIGHT! FLY THROUGH RINGS', '#38bdf8');
      }
      this.jy += (1.92 - this.jy) * Math.min(1, dt * 6);
      this.vy = 0;
      this.sl = 0;
      this.jetpackCoinTimer -= dt;
      if (this.jetpackCoinTimer <= 0) {
        this.jetpackCoinTimer = 0.72;
        this.spawnSkyWave(54);
      }
    } else if (this.wasJetpackActive) {
      // Safe landing cushion when descending from the sky!
      this.wasJetpackActive = false;
      this.landingGrace = 1.5;
      this.flashAlpha = 0.16;
      this.flashColor = '#7dd3fc';
      this.onBanner?.('SAFE LANDING', '#7dd3fc');
      this.vy = -1.2;
    } else if (this.jy > 0 || this.vy > 0) {
      const baseGrav = this.character.id === 'rohan' || this.weatherId === 'cosmic_starfall' ? 7.8 : 11.2;
      // Slightly heavier crisp air-resistance & gravity feel inside tunnels
      const gravity = this.inTunnel ? baseGrav * 1.1 : baseGrav;
      const airDrag = this.inTunnel ? 0.28 : 0.18;
      this.vy -= (gravity + this.vy * airDrag) * dt;
      this.jy += this.vy * dt;
      if (this.jy <= 0) {
        const impact = Math.min(0.22, Math.abs(this.vy) * 0.024);
        this.shake = Math.max(this.shake, impact);
        this.jy = 0;
        this.vy = 0;
        this.r.spawnDust(this.px, 0, 6);
        sounds.playFootstep(this.theme.wetRails);
        if (this.jumpBuffer > 0) this.jump();
      }
    } else {
      // Ground footstep rhythm audio
      this.footstepTimer -= dt * (effectiveSpeed / 18);
      if (this.footstepTimer <= 0 && this.sl <= 0) {
        this.footstepTimer = 0.28;
        sounds.playFootstep(this.theme.wetRails);
      }
    }

    if (this.sl > 0) {
      this.sl -= dt;
      if (Math.random() < 0.42) this.r.spawnDust(this.px, 0, 1, true);
      if (Math.random() < 0.35) this.r.spawnRailSparks(this.px, 1);
    } else if (!jetpackActive && this.jy === 0 && Math.random() < 0.22) {
      this.r.spawnDust(this.px, 0, 1);
    }

    // Power-ups countdown
    let powerupChanged = false;
    let anyActive = false;
    for (const key of ['magnet', 'multiplier', 'boots', 'jetpack', 'shield'] as const) {
      if (this.activePowerups[key] > 0) {
        this.activePowerups[key] -= dt;
        if (this.activePowerups[key] <= 0) {
          this.activePowerups[key] = 0;
          powerupChanged = true;
        } else {
          anyActive = true;
        }
      }
    }
    this.powerupUiTimer += dt;
    if ((powerupChanged || (anyActive && this.powerupUiTimer >= 0.12)) && this.onPowerupChange) {
      this.powerupUiTimer = 0;
      this.onPowerupChange({ ...this.activePowerups });
    }

    this.spawnTimer -= effectiveSpeed * dt;
    if (this.spawnTimer <= 0) this.spawn();

    const magnetActive = this.activePowerups.magnet > 0 || this.character.isSupreme;
    const magnetReach = this.character.isSupreme
      ? 24 + (this.activePowerups.magnet > 0 ? 18 : 0)
      : 22 + this.character.stats.magnet * 2.2;

    for (const o of this.objs) {
      const objSpeed = effectiveSpeed + (o.speedBonus || 0);
      o.z -= objSpeed * dt;

      // High-speed train pass-by camera shake, rail sparks & Doppler whoosh
      if (o.t === 'train' && !o.pb && o.z < 2 && o.z + o.len > 0 && Math.abs(this.px - o.l) > 0.72) {
        o.pb = 1;
        this.shake = Math.max(this.shake, 0.12);
        this.r.spawnRailSparks(o.l, 5);
        sounds.playTrainPassBy(Math.max(-1, Math.min(1, (o.l - this.px) * 0.75)));
        this.runStats.trainsDodged = (this.runStats.trainsDodged || 0) + 1;
        this.advanceMission('trains_dodged', 1);
      }

      if (o.t === 'coin' && !o.d && magnetActive && o.z < magnetReach && o.z > -0.5) {
        const isSkyCoin = (o.y || 0) > 1.3;
        if (jetpackActive ? isSkyCoin : !isSkyCoin) {
          o.l += (this.px - o.l) * Math.min(1, dt * 12);
        }
      }

      const laneDist = Math.abs(this.px - o.l);
      if (laneDist < 0.62 && o.z < 0.75 && o.z + o.len > -0.75) {
        if (o.t === 'coin') {
          const isSkyCoin = (o.y || 0) > 1.3;
          const heightMatch = jetpackActive ? isSkyCoin || magnetActive : !isSkyCoin;
          if (!o.d && heightMatch) {
            o.d = 1;
            const coinGain = (this.activePowerups.multiplier > 0 ? 2 : 1) * (this.character.isSupreme ? 3 : 1);
            this.coins += coinGain;
            sounds.playCoin();
            this.r.spawnCoinBurst(this.px, this.jy);
            this.advanceMission('coins', coinGain);
            if (isSkyCoin) {
              this.runStats.skyCoins = (this.runStats.skyCoins || 0) + coinGain;
              this.advanceMission('sky_coins', coinGain);
            }
            if (this.totalRupees + this.coins >= 100) this.unlockAward('coin_100');
          }
        } else if (o.t === 'skyring') {
          if (!o.d && (jetpackActive || this.jy > 1.25)) {
            o.d = 1;
            const gain = this.character.isSupreme ? 50 : 25;
            this.coins += gain;
            this.bonusScore += 200;
            this.runStats.combo = Math.min(5, this.runStats.combo + 1);
            this.runStats.maxCombo = Math.max(this.runStats.maxCombo, this.runStats.combo);
            this.runStats.comboTimer = this.getComboDuration();
            this.runStats.skyRings = (this.runStats.skyRings || 0) + 1;
            this.skyRingsTotal += 1;
            this.shake = Math.max(this.shake, 0.14);
            this.flashAlpha = 0.24;
            this.flashColor = '#fde047';
            sounds.playSkyRing(this.runStats.combo);
            this.r.spawnCoinBurst(this.px, this.jy + 0.35);
            this.particles.addFloatingText(`SKY RING! +${gain}`, this.r.W / 2, this.r.base - 175, '#fde047');
            this.advanceMission('sky_rings', 1);
            this.advanceMission('coins', gain);
            this.advanceMission('combo', this.runStats.combo, true);
            if (this.skyRingsTotal >= 5) this.unlockAward('sky_master');
          }
        } else if (o.t === 'diamond') {
          const isSkyGem = (o.y || 0) > 1.3;
          if (!o.d && (jetpackActive ? isSkyGem : !isSkyGem)) {
            o.d = 1;
            const gain = this.character.isSupreme ? 80 : 35;
            this.coins += gain;
            this.bonusScore += 280;
            this.awardPoints += 50;
            sounds.playMysteryBox();
            this.flashAlpha = 0.26;
            this.flashColor = '#38bdf8';
            this.r.spawnCoinBurst(this.px, this.jy + 0.45);
            this.onBanner?.(`DIAMOND +${gain} COINS`, '#38bdf8');
            this.advanceMission('coins', gain);
            this.advanceMission('diamonds', 1);
            this.unlockAward('diamond_gem');
            this.onAwardsChange?.(this.awards.map((item) => ({ ...item })), this.awardPoints);
          }
        } else if (o.t === 'spring') {
          if (!o.d && !jetpackActive && this.jy < 0.75) {
            o.d = 1;
            this.vy = 6.8;
            this.jy = Math.max(0.05, this.jy);
            this.sl = 0;
            sounds.playJump();
            this.flashAlpha = 0.2;
            this.flashColor = '#10b981';
            this.r.spawnDust(this.px, 0, 8);
            this.onBanner?.('SUPER SPRING BOOST', '#34d399');
            this.advanceMission('jumps', 1);
          }
        } else if (o.t === 'powerup') {
          if (!o.d) {
            o.d = 1;
            this.advanceMission('powerups', 1);
            if (o.pType) {
              const dur =
                o.pType === 'jetpack'
                  ? (this.character.id === 'tara' ? 10 : 7.5) + (this.getUpgradeLevel('jetpack_upgrade') - 1) * 1.5
                  : o.pType === 'shield'
                  ? (this.character.id === 'karan' ? 20 : 12) + (this.getUpgradeLevel('shield_upgrade') - 1) * 2
                  : this.getUpgradeDuration(`${o.pType}_upgrade`, 10);
              this.activePowerups[o.pType] = dur;
              if (o.pType === 'jetpack') {
                sounds.playJetpackTakeoff();
                this.unlockAward('jet_pilot');
              } else {
                sounds.playPowerup();
              }
            } else {
              sounds.playPowerup();
            }
            this.flashAlpha = 0.2;
            this.flashColor = o.color || '#ffd700';
            this.r.spawnCoinBurst(this.px, this.jy + 0.3);
            this.onPowerupChange({ ...this.activePowerups });
          }
        } else if (o.t === 'mystery') {
          if (!o.d) {
            o.d = 1;
            sounds.playMysteryBox();
            this.advanceMission('powerups', 1);
            this.flashAlpha = 0.28;
            this.flashColor = '#fde047';
            this.r.spawnCoinBurst(this.px, this.jy + 0.4);
            const roll = Math.random();
            if (roll < 0.45) {
              this.coins += 200;
              this.advanceMission('coins', 200);
              this.onBanner?.('MYSTERY BOX +200 COINS', '#fde047');
            } else if (roll < 0.7) {
              this.activePowerups.shield = 14 + (this.getUpgradeLevel('shield_upgrade') - 1) * 2;
              this.onBanner?.('MYSTERY SHIELD BUBBLE', '#c084fc');
            } else {
              this.activePowerups.jetpack = 8.5 + (this.getUpgradeLevel('jetpack_upgrade') - 1) * 1.5;
              sounds.playJetpackTakeoff();
              this.onBanner?.('MYSTERY JETPACK', '#38bdf8');
              this.unlockAward('jet_pilot');
            }
            this.onPowerupChange({ ...this.activePowerups });
          }
        } else if (
          !jetpackActive &&
          this.landingGrace <= 0 &&
          laneDist < 0.56 &&
          o.z < 0.6 &&
          o.z + o.len > -0.6 &&
          (o.t === 'train' ||
            (o.t === 'low' && this.jy < 0.48) ||
            (o.t === 'high' && this.sl <= 0) ||
            (o.t === 'signal' && laneDist < 0.44 && this.jy < 1.35))
        ) {
          if (this.crash()) break;
        }
      } else if (
        !jetpackActive &&
        !o.nm &&
        (o.t === 'train' || o.t === 'low' || o.t === 'signal') &&
        o.z <= 0.15 &&
        o.z + o.len > -1.0 &&
        laneDist >= 0.62 &&
        laneDist <= 1.24
      ) {
        o.nm = 1;
        this.triggerNearMiss();
      }
    }

    this.objs = this.objs.filter((o) => !o.d && o.z + o.len > -4);
    this.particles.update(dt);
    this.score = this.calculateScore();

    if (this.highScore > 0 && !this.runStats.passedBest && this.score > this.highScore) {
      this.runStats.passedBest = true;
      this.flashAlpha = 0.25;
      this.flashColor = '#fde047';
      sounds.playMilestone();
      this.onBanner?.('NEW HIGH SCORE', '#fde047');
    }

    this.hudUiTimer += dt;
    if (this.hudUiTimer >= 0.06 && this.onScoreUpdate) {
      this.hudUiTimer = 0;
      const comboDur = this.getComboDuration();
      const comboRatio = this.runStats.combo > 1 ? Math.max(0, this.runStats.comboTimer / comboDur) : 0;
      this.onScoreUpdate(this.score, this.coins, curDistM, this.runStats.combo, comboRatio);
    }
  }

  draw(dt = 0.016) {
    const speedSpan = Math.max(1, this.difficulty.speedMax - this.difficulty.speedBase);
    const speedRatio = Math.max(0, Math.min(1, (this.speed - this.difficulty.speedBase) / speedSpan));
    this.r.renderFrame({
      dist: this.dist,
      t: this.t,
      dt,
      speedRatio,
      px: this.px,
      jy: this.jy,
      vy: this.vy,
      sl: this.sl,
      tilt: this.tilt,
      run: this.run,
      shake: this.shake,
      chaserX: this.chaserX,
      chaserDist: this.chaserDist,
      objs: this.objs,
      character: this.character,
      theme: this.theme,
      hasShield: this.activePowerups.hoverboard,
      hasBoots: this.activePowerups.boots > 0,
      hasJetpack: this.activePowerups.jetpack > 0,
      hasShieldBubble: this.activePowerups.shield > 0,
      stumble: this.stumble,
      showcaseTrainId: this.showcaseTrainId,
      zone: getZoneForLevel(this.level)
    });
  }
}
