import { sounds } from './audio';
import { ParticleSystem } from './particles';
import { CHARACTERS, DEFAULT_AWARDS, DIFFICULTIES, THEMES, UPGRADES } from './constants';
import {
  Award,
  Character,
  Difficulty,
  GameObject,
  Mission,
  PowerupState,
  RunStats,
  ThemeConfig,
  ThemeId,
  Upgrade
} from './types';
import { GameRenderer } from './renderer';

const DEFAULT_MISSIONS: Mission[] = [
  { id: 'coins_50', label: 'Collect 50 Rupees', target: 50, progress: 0, reward: 75, completed: false, icon: '₹' },
  { id: 'nearmiss_3', label: '3 Close Calls', target: 3, progress: 0, reward: 100, completed: false, icon: '⚡' },
  { id: 'dist_500', label: 'Sprint 500 Meters', target: 500, progress: 0, reward: 120, completed: false, icon: '🏁' }
];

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
  public speed = 18;
  public lane = 0;
  public px = 0;
  public jy = 0;
  public vy = 0;
  public sl = 0;
  public tilt = 0;
  public objs: GameObject[] = [];
  public spawnTimer = 5;
  public jetpackCoinTimer = 0;
  public powerupUiTimer = 0;
  public hudUiTimer = 0;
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

  public themeId: ThemeId = 'delhi';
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
    flashColor: '#ffffff'
  };

  public highScore = 0;
  public totalRupees = 0;

  public get theme(): ThemeConfig {
    return THEMES[this.themeId];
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
    this.objs = [
      { t: 'train', l: -1, z: 26, len: 12, c: 0, trainType: 'vande_bharat', speedBonus: 0 },
      { t: 'train', l: 1, z: 42, len: 13, c: 1, trainType: 'rajdhani', speedBonus: 0 },
      { t: 'low', l: 0, z: 34, len: 0.8 },
      { t: 'signal', l: -1, z: 14, len: 0.7 },
      { t: 'coin', l: 0, z: 12, len: 0 },
      { t: 'coin', l: 0, z: 15, len: 0 },
      { t: 'coin', l: 0, z: 18, len: 0 },
      { t: 'coin', l: 0, z: 21, len: 0 },
      { t: 'coin', l: 0, z: 24, len: 0 },
      { t: 'diamond', l: 0, z: 29, len: 0.8, y: 0.45 },
      { t: 'spring', l: 1, z: 16, len: 0.9 },
      { t: 'mystery', l: -1, z: 19, len: 0.9 },
      { t: 'powerup', pType: 'jetpack', icon: '🚀', color: '#38bdf8', l: 1, z: 22, len: 0.8 }
    ];
  }

  loadSaveData() {
    try {
      this.highScore = +(localStorage.getItem('hs_highscore') || 0);
      this.totalRupees = +(localStorage.getItem('hs_rupees') || 0);
      const savedTheme = localStorage.getItem('hs_theme') as ThemeId | null;
      if (savedTheme && THEMES[savedTheme]) {
        this.themeId = savedTheme;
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
          this.missions = parsed;
        }
      }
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
      // LocalStorage access fallback
    }
  }

  saveData() {
    try {
      localStorage.setItem('hs_highscore', this.highScore.toString());
      localStorage.setItem('hs_rupees', this.totalRupees.toString());
      localStorage.setItem('hs_award_points', this.awardPoints.toString());
      localStorage.setItem('hs_theme', this.themeId);
      localStorage.setItem('hs_character', this.character.id);
      localStorage.setItem('hs_difficulty', this.difficulty.id);
      localStorage.setItem('hs_upgrades', JSON.stringify(this.upgrades));
      localStorage.setItem(
        'hs_unlocked_chars',
        JSON.stringify(CHARACTERS.filter((c) => c.unlocked).map((c) => c.id))
      );
      localStorage.setItem('hs_missions', JSON.stringify(this.missions));
      localStorage.setItem('hs_awards', JSON.stringify(this.awards));
    } catch {
      // LocalStorage access fallback
    }
  }

  private getUpgradeDuration(upgradeId: string, base: number): number {
    const upg = this.upgrades.find((u) => u.id === upgradeId);
    const lvl = upg ? upg.level : 1;
    return base + (lvl - 1) * 1.5;
  }

  private advanceMission(id: string, amount: number) {
    let changed = false;
    for (const m of this.missions) {
      if (m.id === id && !m.completed) {
        m.progress = Math.min(m.target, m.progress + amount);
        changed = true;
        if (m.progress >= m.target) {
          m.completed = true;
          this.totalRupees += m.reward;
          sounds.playMilestone();
          this.particles.addFloatingText(
            `MISSION DONE! +₹${m.reward}`,
            this.r.W / 2,
            this.r.base - 175,
            '#fde047'
          );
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
    this.particles.addFloatingText(
      `🏆 ${a.name}! +${a.points} AP`,
      this.r.W / 2,
      this.r.base - 205,
      '#fde047'
    );
    this.onBanner?.(`🏆 AWARD: ${a.name} (+${a.points} AP · +₹${a.rupees})`, '#fde047');
    this.saveData();
    this.onAwardsChange?.(
      this.awards.map((item) => ({ ...item })),
      this.awardPoints
    );
  }

  resetMissions() {
    this.missions = JSON.parse(JSON.stringify(DEFAULT_MISSIONS));
    this.saveData();
    if (this.onMissionsChange) this.onMissionsChange(this.missions.map((m) => ({ ...m })));
  }

  setTheme(themeId: ThemeId) {
    if (THEMES[themeId]) {
      this.themeId = themeId;
      this.saveData();
    }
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

  reset() {
    this.dist = 0;
    this.coins = 0;
    this.bonusScore = 0;
    this.score = 0;
    this.speed = this.difficulty.speedBase;
    this.lane = 0;
    this.px = 0;
    this.jy = 0;
    this.vy = 0;
    this.sl = 0;
    this.tilt = 0;
    this.jetpackCoinTimer = 0;
    this.powerupUiTimer = 0;
    this.hudUiTimer = 0;
    this.hitStop = 0;
    this.flashAlpha = 0;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.nextMilestone = 250;
    this.chaserDist = 1.6;
    this.chaserX = 0;
    this.objs = [];
    this.spawnTimer = 6;
    this.seedPreviewScene();
    this.shake = 0;
    this.activePowerups = {
      magnet: 0,
      multiplier: 0,
      boots: 0,
      jetpack: 0,
      shield: 0,
      hoverboard: false
    };
    this.runStats = {
      distance: 0,
      nearMisses: 0,
      maxCombo: 1,
      combo: 1,
      comboTimer: 0,
      passedBest: false,
      flashAlpha: 0,
      flashColor: '#ffffff'
    };
    this.particles.reset();
    if (this.onPowerupChange) this.onPowerupChange(this.activePowerups);
  }

  start() {
    sounds.init();
    this.reset();
    this.state = 'play';
    if (this.character.id === 'vikram') {
      this.activePowerups.shield = 12;
      this.onBanner?.('🤖 VIKRAM SHIELD ACTIVE!', '#c084fc');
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
      this.particles.addFloatingText('🛹 HOVERBOARD ON!', this.r.W / 2, this.r.base - 80, '#10b981');
      if (this.onPowerupChange) this.onPowerupChange(this.activePowerups);
    }
  }

  spawn() {
    const L = [-1, 0, 1].sort(() => Math.random() - 0.5);
    const r = Math.random();
    const z = 74;
    let maxLen = 1;

    if (r < 0.36) {
      const trainCount = Math.random() < 0.38 ? 2 : 1;
      for (let i = 0; i < trainCount; i++) {
        const len = 8 + Math.random() * 9;
        maxLen = Math.max(maxLen, len);
        const isVande = Math.random() < 0.42;
        this.objs.push({
          t: 'train',
          l: L[i],
          z,
          len,
          c: Math.random() < 0.5 ? 0 : 1,
          trainType: isVande ? 'vande_bharat' : 'rajdhani',
          speedBonus: this.difficulty.trainSpeed * (Math.random() < 0.62 ? 1 : 0)
        });
        if (Math.random() < 0.3) sounds.playTrainHorn();
      }
      if (trainCount === 1 && Math.random() < 0.78) {
        this.spawnCoinLine(L[1], z, 6);
      }
    } else if (r < 0.56) {
      const barrierCount = Math.random() < 0.45 ? 2 : 1;
      for (let i = 0; i < barrierCount; i++) {
        this.objs.push({ t: 'low', l: L[i], z, len: 0.8 });
      }
      // Classic jump coin arc guiding player cleanly over the first low barrier!
      this.spawnCoinArc(L[0], z - 3.6);
      this.spawnCoinLine(L[2], z, 5);
    } else if (r < 0.7) {
      [-1, 0, 1].forEach((l) => {
        if (Math.random() < 0.85) this.objs.push({ t: 'high', l, z, len: 0.8 });
      });
    } else if (r < 0.82) {
      const sigCount = Math.random() < 0.45 ? 2 : 1;
      for (let i = 0; i < sigCount; i++) {
        this.objs.push({ t: 'signal', l: L[i], z, len: 0.75 });
      }
      this.spawnCoinLine(L[2], z, 6);
    } else if (r < 0.87) {
      const pTypes: Array<{
        type: 'magnet' | 'multiplier' | 'boots' | 'jetpack' | 'shield';
        icon: string;
        color: string;
      }> = [
        { type: 'magnet', icon: '🧲', color: '#ff9933' },
        { type: 'multiplier', icon: '🪙', color: '#f59e0b' },
        { type: 'boots', icon: '👟', color: '#10b981' },
        { type: 'jetpack', icon: '🚀', color: '#38bdf8' },
        { type: 'shield', icon: '🛡️', color: '#a855f7' }
      ];
      const pChoice = pTypes[Math.floor(Math.random() * pTypes.length)];
      this.objs.push({
        t: 'powerup',
        pType: pChoice.type,
        icon: pChoice.icon,
        color: pChoice.color,
        l: L[0],
        z,
        len: 0.8
      });
      this.spawnCoinLine(L[0], z + 3, 5);
    } else if (r < 0.92) {
      // Mystery Surprise Gift Box!
      this.objs.push({ t: 'mystery', l: L[0], z, len: 0.9, icon: '🎁', color: '#facc15' });
      this.spawnCoinLine(L[1], z, 5);
    } else if (r < 0.96) {
      // Glowing Spring Trampoline Pad launching player high above tracks into arc coins!
      this.objs.push({ t: 'spring', l: L[0], z, len: 0.95 });
      this.spawnCoinArc(L[0], z + 2);
      this.spawnCoinLine(L[2], z, 5);
    } else {
      // Rare high-value Diamond Star Gem!
      this.objs.push({ t: 'diamond', l: L[0], z, len: 0.8, y: 0.45 });
      this.spawnCoinLine(L[1], z, 5);
    }

    this.spawnTimer = this.speed * 1.02 + 7.5 + Math.random() * 6.5 + maxLen;
  }

  spawnCoinLine(lane: number, startZ: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.objs.push({ t: 'coin', l: lane, z: startZ + i * 2.4, len: 0 });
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
      sounds.playLaneSwitch();
      if (this.jy < 0.2) this.r.spawnDust(this.px, this.jy, 4);
    }
  }

  jump() {
    if (this.state !== 'play' || this.activePowerups.jetpack > 0) return;
    if (this.jy === 0 && this.vy === 0) {
      const jumpPower = this.activePowerups.boots > 0 ? 5.3 : 4.15;
      this.vy = jumpPower;
      this.jy = 0.0001;
      this.sl = 0;
      this.jumpBuffer = 0;
      sounds.playJump();
    } else {
      // Input buffer: fire jump immediately upon touchdown
      this.jumpBuffer = 0.15;
    }
  }

  slide() {
    if (this.state !== 'play' || this.activePowerups.jetpack > 0) return;
    const slideDuration = this.character.id === 'sheru' ? 0.95 : 0.75;
    this.sl = slideDuration;
    if (this.jy > 0) this.vy = -8.8; // Crisp fast-dive slam
    this.slideBuffer = 0;
    sounds.playSlide();
    this.r.spawnDust(this.px, this.jy, 6, true);
  }

  private triggerNearMiss() {
    this.runStats.nearMisses += 1;
    this.runStats.combo = Math.min(5, this.runStats.combo + 1);
    this.runStats.maxCombo = Math.max(this.runStats.maxCombo, this.runStats.combo);
    this.runStats.comboTimer = 4.5;
    const pts = 40 * this.runStats.combo;
    this.bonusScore += pts;
    this.shake = Math.max(this.shake, 0.12);
    this.chaserDist = Math.max(1.5, this.chaserDist - 0.8);
    this.flashAlpha = 0.14;
    this.flashColor = '#fde047';
    sounds.playNearMiss(this.runStats.combo);
    this.r.spawnCoinBurst(this.px, this.jy + 0.35);
    this.particles.addFloatingText(
      `⚡ CLOSE CALL x${this.runStats.combo}! +${pts}`,
      this.r.W / 2,
      this.r.base - 145,
      '#fef08a'
    );
    this.advanceMission('nearmiss_3', 1);
    if (this.runStats.nearMisses >= 5) {
      this.unlockAward('close_5');
    }
  }

  crash(): boolean {
    if (this.activePowerups.shield > 0) {
      this.activePowerups.shield = 0;
      this.shake = 0.34;
      this.hitStop = 0.055;
      this.flashAlpha = 0.42;
      this.flashColor = '#c084fc';
      sounds.playShieldBreak();
      this.r.spawnExplosion(this.px, this.jy);
      this.particles.addFloatingText('🛡️ SHIELD BLOCKED!', this.r.W / 2, this.r.base - 105, '#c084fc');
      if (this.onPowerupChange) this.onPowerupChange({ ...this.activePowerups });
      this.objs = this.objs.filter((o) => o.z > 3.5 || o.z < -2.5 || o.t === 'coin' || o.t === 'powerup');
      return false;
    }

    if (this.activePowerups.hoverboard) {
      this.activePowerups.hoverboard = false;
      this.shake = 0.38;
      this.hitStop = 0.055;
      this.flashAlpha = 0.36;
      this.flashColor = '#34d399';
      sounds.playShieldBreak();
      this.r.spawnExplosion(this.px, this.jy);
      this.particles.addFloatingText('🛹 HOVERBOARD SAVED YOU!', this.r.W / 2, this.r.base - 100, '#10b981');
      if (this.onPowerupChange) this.onPowerupChange({ ...this.activePowerups });
      this.objs = this.objs.filter((o) => o.z > 3 || o.z < -2);
      return false;
    }

    this.state = 'over';
    this.shake = 0.6;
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
    this.unlockAward('first_run');
    if (this.totalRupees >= 100) {
      this.unlockAward('coin_100');
    }
    this.saveData();

    if (this.onGameOver) {
      this.onGameOver(finalScore, this.coins, this.highScore, isNewBest, { ...this.runStats });
    }
    return true;
  }

  calculateScore(): number {
    const multi =
      (this.activePowerups.multiplier > 0 ? 2 : 1) *
      this.difficulty.multi *
      (this.character.id === 'babu' ? 1.2 : 1.0);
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

    this.speed = Math.min(
      this.difficulty.speedMax,
      this.difficulty.speedBase + this.dist * this.difficulty.accel
    );
    const jetpackActive = this.activePowerups.jetpack > 0;
    const effectiveSpeed = jetpackActive ? this.speed * 1.2 : this.speed;
    const prevDistM = Math.floor(this.dist / 2);
    this.dist += effectiveSpeed * dt;
    const curDistM = Math.floor(this.dist / 2);
    this.runStats.distance = curDistM;

    if (curDistM > prevDistM) {
      this.advanceMission('dist_500', curDistM - prevDistM);
    }

    if (curDistM >= 1000) {
      this.unlockAward('legend_1000');
    }

    // Distance milestones with Rupee bonus & fanfare
    if (curDistM >= this.nextMilestone) {
      const raniBonus = this.character.id === 'rani' ? 5 : 0;
      const reward = 25 + raniBonus;
      this.coins += reward;
      this.bonusScore += 150;
      this.flashAlpha = 0.22;
      this.flashColor = '#fde047';
      sounds.playMilestone();
      this.particles.addFloatingText(
        `🏁 ${this.nextMilestone}m! +₹${reward}`,
        this.r.W / 2,
        this.r.base - 165,
        '#fde047'
      );
      this.onBanner?.(`🏁 ${this.nextMilestone}m MILESTONE! +₹${reward}`, '#fde047');
      this.nextMilestone += this.nextMilestone < 1000 ? 250 : 500;
    }

    this.px += (this.lane - this.px) * Math.min(1, dt * 16);
    this.chaserX += (this.px - this.chaserX) * Math.min(1, dt * 6.5);
    const chaserTarget = jetpackActive ? 5.2 : 2.3 + Math.min(1.6, this.dist * 0.002);
    this.chaserDist += (chaserTarget - this.chaserDist) * Math.min(1, dt * 1.4);
    const targetTilt = Math.max(-1, Math.min(1, (this.lane - this.px) * 1.85));
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 12);

    // Input buffer countdown
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt;
    if (this.slideBuffer > 0) this.slideBuffer -= dt;

    // Combo decay countdown
    if (this.runStats.combo > 1) {
      this.runStats.comboTimer -= dt;
      if (this.runStats.comboTimer <= 0) {
        this.runStats.combo = 1;
        this.runStats.comboTimer = 0;
      }
    }

    // Vertical Physics (Jetpack flight vs Gravity jump)
    if (jetpackActive) {
      this.jy += (1.92 - this.jy) * Math.min(1, dt * 6);
      this.vy = 0;
      this.sl = 0;
      this.jetpackCoinTimer -= dt;
      if (this.jetpackCoinTimer <= 0) {
        this.jetpackCoinTimer = 0.52;
        const lanePick = [-1, 0, 1][Math.floor(Math.random() * 3)];
        this.spawnCoinLine(lanePick, 56, 3);
      }
    } else if (this.jy > 0 || this.vy > 0) {
      this.vy -= 9.8 * dt;
      this.jy += this.vy * dt;
      if (this.jy <= 0) {
        this.jy = 0;
        this.vy = 0;
        this.r.spawnDust(this.px, 0, 5);
        if (this.jumpBuffer > 0) {
          this.jump();
        }
      }
    }

    // Sliding timer
    if (this.sl > 0) {
      this.sl -= dt;
      if (Math.random() < 0.4) {
        this.r.spawnDust(this.px, 0, 1, true);
      }
    } else if (!jetpackActive && this.jy === 0 && Math.random() < 0.22) {
      this.r.spawnDust(this.px, 0, 1);
    }

    // Powerups Countdown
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

    // Obstacle Spawning
    this.spawnTimer -= effectiveSpeed * dt;
    if (this.spawnTimer <= 0) this.spawn();

    // Magnet Attraction Distance
    const magnetActive = this.activePowerups.magnet > 0;
    const magnetReach = this.character.id === 'ananya' ? 35 : 28;

    // Update Obstacles, Collisions & Near-Misses
    for (const o of this.objs) {
      const objSpeed = effectiveSpeed + (o.speedBonus || 0);
      o.z -= objSpeed * dt;

      // Magnet pull
      if (o.t === 'coin' && !o.d && magnetActive && o.z < magnetReach && o.z > 0) {
        o.l += (this.px - o.l) * Math.min(1, dt * 11);
      }

      const laneDist = Math.abs(this.px - o.l);
      // Direct Hitbox
      if (laneDist < 0.58 && o.z < 0.65 && o.z + o.len > -0.65) {
        if (o.t === 'coin') {
          if (!o.d) {
            o.d = 1;
            const coinGain = this.activePowerups.multiplier > 0 ? 2 : 1;
            this.coins += coinGain;
            sounds.playCoin();
            this.r.spawnCoinBurst(this.px, this.jy);
            this.advanceMission('coins_50', coinGain);
            if (coinGain > 1) {
              this.particles.addFloatingText('+₹2', this.r.W / 2, this.r.base - 110, '#ffd15c');
            }
            if (this.totalRupees + this.coins >= 100) {
              this.unlockAward('coin_100');
            }
          }
        } else if (o.t === 'diamond') {
          if (!o.d) {
            o.d = 1;
            const raniBonus = this.character.id === 'rani' ? 5 : 0;
            const gain = 15 + raniBonus;
            this.coins += gain;
            this.bonusScore += 250;
            this.awardPoints += 50;
            sounds.playMysteryBox();
            this.flashAlpha = 0.26;
            this.flashColor = '#38bdf8';
            this.r.spawnCoinBurst(this.px, this.jy + 0.45);
            this.particles.addFloatingText(
              `💎 DIAMOND +₹${gain}! +50 AP`,
              this.r.W / 2,
              this.r.base - 135,
              '#38bdf8'
            );
            this.onBanner?.(`💎 DIAMOND +₹${gain}! (+50 AP)`, '#38bdf8');
            this.advanceMission('coins_50', gain);
            this.unlockAward('diamond_gem');
            if (this.totalRupees + this.coins >= 100) {
              this.unlockAward('coin_100');
            }
            this.onAwardsChange?.(
              this.awards.map((item) => ({ ...item })),
              this.awardPoints
            );
          }
        } else if (o.t === 'spring') {
          if (!o.d && this.jy < 0.75) {
            o.d = 1;
            this.vy = 6.2;
            this.jy = Math.max(0.05, this.jy);
            this.sl = 0;
            sounds.playJump();
            this.flashAlpha = 0.2;
            this.flashColor = '#10b981';
            this.r.spawnDust(this.px, 0, 8);
            this.r.spawnCoinBurst(this.px, 0.2);
            this.particles.addFloatingText(
              '🌀 SUPER SPRING!',
              this.r.W / 2,
              this.r.base - 130,
              '#34d399'
            );
            this.onBanner?.('🌀 SUPER SPRING!', '#34d399');
          }
        } else if (o.t === 'powerup') {
          if (!o.d) {
            o.d = 1;
            sounds.playPowerup();
            if (o.pType) {
              const dur =
                o.pType === 'jetpack'
                  ? 7
                  : o.pType === 'shield'
                  ? 12
                  : this.getUpgradeDuration(`${o.pType}_upgrade`, 10);
              this.activePowerups[o.pType] = dur;
              if (o.pType === 'jetpack') {
                this.unlockAward('jet_pilot');
              }
            }
            this.flashAlpha = 0.2;
            this.flashColor = o.color || '#ffd700';
            this.r.spawnCoinBurst(this.px, this.jy + 0.3);
            this.particles.addFloatingText(
              `${o.icon} ${o.pType === 'jetpack' ? 'JETPACK!' : o.pType === 'shield' ? 'SHIELD ON!' : 'POWER-UP!'}`,
              this.r.W / 2,
              this.r.base - 120,
              o.color || '#ffd700'
            );
            if (this.onPowerupChange) this.onPowerupChange({ ...this.activePowerups });
          }
        } else if (o.t === 'mystery') {
          if (!o.d) {
            o.d = 1;
            sounds.playMysteryBox();
            this.flashAlpha = 0.28;
            this.flashColor = '#fde047';
            this.r.spawnCoinBurst(this.px, this.jy + 0.4);
            const roll = Math.random();
            let msg = '🎁 +₹50 JACKPOT!';
            let col = '#fde047';
            if (roll < 0.3) {
              this.coins += 50;
              this.advanceMission('coins_50', 50);
            } else if (roll < 0.5) {
              this.coins += 100;
              msg = '💎 MEGA BOX +₹100!';
              col = '#38bdf8';
              this.advanceMission('coins_50', 100);
            } else if (roll < 0.7) {
              this.activePowerups.shield = 12;
              msg = '🎁 FREE SHIELD BUBBLE!';
              col = '#c084fc';
            } else if (roll < 0.85) {
              this.activePowerups.jetpack = 7;
              msg = '🎁 FREE JETPACK!';
              col = '#38bdf8';
              this.unlockAward('jet_pilot');
            } else {
              this.activePowerups.multiplier = this.getUpgradeDuration('multiplier_upgrade', 10);
              msg = '🎁 2X SONA BOOST!';
              col = '#fbbf24';
            }
            if (this.totalRupees + this.coins >= 100) {
              this.unlockAward('coin_100');
            }
            this.onPowerupChange?.({ ...this.activePowerups });
            this.particles.addFloatingText(msg, this.r.W / 2, this.r.base - 140, col);
            this.onBanner?.(msg, col);
          }
        } else if (
          !jetpackActive &&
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
        // Thrilling side-swipe near miss!
        o.nm = 1;
        this.triggerNearMiss();
      }
    }

    this.objs = this.objs.filter((o) => !o.d && o.z + o.len > -4);
    this.particles.update(dt);
    this.score = this.calculateScore();

    // Live mid-run New Best celebration
    if (this.highScore > 0 && !this.runStats.passedBest && this.score > this.highScore) {
      this.runStats.passedBest = true;
      this.flashAlpha = 0.25;
      this.flashColor = '#fde047';
      sounds.playMilestone();
      this.particles.addFloatingText('👑 NEW HIGH SCORE!', this.r.W / 2, this.r.base - 190, '#fde047');
      this.onBanner?.('👑 NEW HIGH SCORE!', '#fde047');
    }

    this.hudUiTimer += dt;
    if (this.hudUiTimer >= 0.06 && this.onScoreUpdate) {
      this.hudUiTimer = 0;
      const comboRatio = this.runStats.combo > 1 ? Math.max(0, this.runStats.comboTimer / 4.5) : 0;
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
      hasShieldBubble: this.activePowerups.shield > 0
    });
  }
}
