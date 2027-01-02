import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  CloudRain,
  Coins,
  Crown,
  Pause,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  Target,
  TrainFront,
  Trophy,
  Users,
  X
} from 'lucide-react';
import { GameRenderer } from './game/renderer';
import { GameEngine } from './game/engine';
import { sounds } from './game/audio';
import {
  CHARACTERS,
  DIFFICULTIES,
  RANKS,
  TRAINS,
  TRAIN_BRANDING,
  WEATHER_LIST,
  WEATHERS
} from './game/constants';
import {
  Award,
  Character,
  Difficulty,
  GraphicsPreset,
  Mission,
  PowerupState,
  RunStats,
  TrainId,
  Upgrade,
  WeatherId
} from './game/types';
import { CharacterThumb, TrainLogo, TrainThumb, WeatherThumb } from './components/Thumbnails';
import { getZoneForLevel } from './game/worldZones';

type DrawerTab = 'characters' | 'trains' | 'weather' | null;

const formatCoins = (n: number): string => {
  try {
    return n.toLocaleString('en-US');
  } catch {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
};

const nowMs = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

const safeRaf = (cb: () => void): number =>
  typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
    ? window.requestAnimationFrame(cb)
    : window.setTimeout(cb, 16);

const safeCancelRaf = (id: number): void => {
  if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(id);
  }
  clearTimeout(id);
};

const stopEvt = (e: React.SyntheticEvent) => {
  e.stopPropagation();
};

const StatBar: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color
}) => (
  <div className="flex items-center gap-1.5">
    <span className="text-[9px] font-bold tracking-wider text-slate-400 w-7 shrink-0">
      {label}
    </span>
    <div className="flex-1 h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${Math.min(100, value * 10)}%`, backgroundColor: color }}
      />
    </div>
    <span className="text-[9px] font-bold text-slate-300 w-4 text-right tabular-nums">
      {value}
    </span>
  </div>
);

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // UI State
  const [gameState, setGameState] = useState<'ready' | 'play' | 'pause' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [distMeters, setDistMeters] = useState(0);
  const [level, setLevel] = useState(1);
  const [combo, setCombo] = useState(1);
  const [comboRatio, setComboRatio] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [totalRupees, setTotalRupees] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [lastStats, setLastStats] = useState<RunStats | null>(null);

  const [activePowerups, setActivePowerups] = useState<PowerupState>({
    magnet: 0,
    multiplier: 0,
    boots: 0,
    jetpack: 0,
    shield: 0,
    hoverboard: false
  });

  const [selectedWeather, setSelectedWeather] = useState<WeatherId>('sunny_day');
  const [selectedTrainId, setSelectedTrainId] = useState<TrainId>('bullet_train');
  const [selectedCharacter, setSelectedCharacter] = useState<Character>(CHARACTERS[0]);
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>(DIFFICULTIES.normal);
  const [upgrades, setUpgrades] = useState<Upgrade[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [awards, setAwards] = useState<Award[]>([]);
  const [awardPoints, setAwardPoints] = useState(0);
  const [banner, setBanner] = useState<{ text: string; color: string; id: number } | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const [charVersion, setCharVersion] = useState(0);

  // Categorized Lobby Drawer (only one open at a time)
  const [activeDrawer, setActiveDrawer] = useState<DrawerTab>(null);

  // Modals
  const [showShop, setShowShop] = useState(false);
  const [showMissions, setShowMissions] = useState(false);
  const [showAwards, setShowAwards] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [touchControlsEnabled, setTouchControlsEnabled] = useState(false);
  const [autoDayNight, setAutoDayNight] = useState(true);
  const [trainSpawnMode, setTrainSpawnMode] = useState<'favorite' | 'mix'>('favorite');
  const [qualityMode, setQualityMode] = useState<GraphicsPreset>('high');

  // Selection phase rule: NEVER spawn or show train models in the main gameplay area during selection.
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setShowcaseTrain(null);
  }, [activeDrawer, selectedTrainId, gameState]);

  // Initialize Engine
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new GameRenderer(mount);
    setQualityMode(renderer.qualityMode);

    const engine = new GameEngine(
      renderer,
      (finalScore, earnedCoins, best, newBest, stats) => {
        setScore(finalScore);
        setCoins(earnedCoins);
        setHighScore(best);
        setIsNewBest(newBest);
        setLastStats(stats);
        setTotalRupees(engine.totalRupees);
        setGameState('over');
      },
      (curScore, curCoins, curDist, curCombo, curComboRatio) => {
        setScore(curScore);
        setCoins(curCoins);
        setDistMeters(curDist);
        setLevel(engine.level);
        setCombo(curCombo);
        setComboRatio(curComboRatio);
      },
      (pUps) => {
        setActivePowerups({ ...pUps });
      },
      (ms) => {
        setMissions(ms);
        setTotalRupees(engine.totalRupees);
      },
      (text, color) => {
        setBanner({ text, color, id: Date.now() });
        if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = window.setTimeout(() => setBanner(null), 2200);
      },
      (newAwards, pts) => {
        setAwards(newAwards);
        setAwardPoints(pts);
        setTotalRupees(engine.totalRupees);
      }
    );

    engineRef.current = engine;
    setHighScore(engine.highScore);
    setTotalRupees(engine.totalRupees);
    setSelectedWeather(engine.weatherId);
    setSelectedTrainId(engine.selectedTrainId);
    setTrainSpawnMode(engine.trainSpawnMode);
    setSelectedCharacter(engine.character);
    setSelectedDifficulty(engine.difficulty);
    setUpgrades([...engine.upgrades]);
    setMissions(engine.missions.map((m) => ({ ...m })));
    setAwards(engine.awards.map((a) => ({ ...a })));
    setAwardPoints(engine.awardPoints);

    const fxCanvas = fxCanvasRef.current;
    const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
    const resizeFx = () => {
      if (!fxCanvas) return;
      // Keep soft 2D streaks/text at 1x DPR for butter-smooth Chrome compositing
      fxCanvas.width = window.innerWidth;
      fxCanvas.height = window.innerHeight;
      if (fxCtx) fxCtx.setTransform(1, 0, 0, 1, 0, 0);
    };
    resizeFx();
    let fxHadContent = false;

    const handleResize = () => {
      renderer.resize();
      resizeFx();
    };
    window.addEventListener('resize', handleResize);

    // Game Animation Loop (paced with afterDraw on software WebGL)
    let frameId = 0;
    let disposed = false;
    let lastTime = nowMs();

    const loop = () => {
      if (disposed) return;
      const now = nowMs();
      const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
      lastTime = now;

      engine.t += dt;
      if (engine.shake > 0) engine.shake -= dt;
      engine.run += dt * (engine.state === 'over' ? 0 : engine.speed * 0.35);

      engine.update(dt);
      engine.draw(dt);

      if (fxCtx && fxCanvas) {
        let boost = 0;
        const isFlying = engine.state === 'play' && engine.activePowerups.jetpack > 0;
        if (engine.state === 'play') {
          const speedSpan = Math.max(1, engine.difficulty.speedMax - engine.difficulty.speedBase);
          const sRatio = Math.max(
            0,
            Math.min(1, (engine.speed - engine.difficulty.speedBase) / speedSpan)
          );
          boost = isFlying ? 0.85 : Math.max(0, sRatio - 0.35);
        }
        const hasParticles = engine.particles.particles.length > 0;
        const hasFlash = engine.flashAlpha > 0.01;
        const needsDraw = boost > 0.02 || hasParticles || hasFlash;

        if (needsDraw || fxHadContent) {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          fxCtx.clearRect(0, 0, vw, vh);

          if (isFlying) {
            fxCtx.save();
            const skyGlow = fxCtx.createRadialGradient(
              vw * 0.5,
              vh * 0.38,
              Math.min(vw, vh) * 0.22,
              vw * 0.5,
              vh * 0.5,
              Math.max(vw, vh) * 0.72
            );
            skyGlow.addColorStop(0, 'rgba(56, 189, 248, 0)');
            skyGlow.addColorStop(1, 'rgba(56, 189, 248, 0.2)');
            fxCtx.fillStyle = skyGlow;
            fxCtx.fillRect(0, 0, vw, vh);
            fxCtx.restore();
          }

          if (boost > 0.02) {
            fxCtx.save();
            fxCtx.strokeStyle = isFlying
              ? 'rgba(186,230,253,' + (0.28 + boost * 0.22).toFixed(2) + ')'
              : 'rgba(255,232,175,' + (boost * 0.28).toFixed(2) + ')';
            fxCtx.lineWidth = isFlying ? 2.4 : 1.5;
            const cx = vw * 0.5;
            const cy = vh * (isFlying ? 0.44 : 0.4);
            const streakCount = isFlying ? 14 : 10;
            for (let i = 0; i < streakCount; i++) {
              const ang = (i / streakCount) * Math.PI * 2 + Math.sin(engine.t * 4 + i) * 0.05;
              const phase = (engine.t * (isFlying ? 4.8 : 3.8) + i * 0.37) % 1;
              const r1 = Math.min(vw, vh) * (0.3 + phase * 0.18);
              const r2 = r1 + 60 + boost * (isFlying ? 95 : 75);
              fxCtx.beginPath();
              fxCtx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1 * 0.72);
              fxCtx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2 * 0.72);
              fxCtx.stroke();
            }
            fxCtx.restore();
          }

          if (hasFlash) {
            fxCtx.save();
            fxCtx.globalAlpha = Math.min(0.45, engine.flashAlpha);
            fxCtx.fillStyle = engine.flashColor;
            fxCtx.fillRect(0, 0, vw, vh);
            fxCtx.restore();
          }

          if (hasParticles) {
            engine.particles.draw(fxCtx);
          }
          fxHadContent = needsDraw;
        }
      }

      if (renderer.isSoftwareGl) {
        frameId = renderer.afterDraw(loop);
      } else {
        frameId = safeRaf(loop);
      }
    };

    frameId = safeRaf(loop);

    return () => {
      disposed = true;
      safeCancelRaf(frameId);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      window.removeEventListener('resize', handleResize);
      sounds.stopBackgroundMusic();
      sounds.stopWeatherAmbience();
      renderer.dispose();
    };
  }, []);

  // Actions
  const startGame = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setActiveDrawer(null);
    setShowShop(false);
    setShowMissions(false);
    setShowAwards(false);
    setShowSettings(false);
    setIsNewBest(false);
    setLastStats(null);
    setDistMeters(0);
    setLevel(1);
    setCombo(1);
    setComboRatio(0);
    engine.start();
    sounds.setWeatherAmbience(WEATHERS[engine.weatherId].ambience);
    setGameState('play');
    setScore(0);
    setCoins(0);
  }, []);

  const togglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.state === 'play') {
      engine.pause();
      setGameState('pause');
    } else if (engine.state === 'pause') {
      engine.pause();
      setGameState('play');
    }
  }, []);

  const returnToMenu = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    sounds.stopBackgroundMusic();
    engine.state = 'ready';
    engine.seedPreviewScene();
    setGameState('ready');
    setHighScore(engine.highScore);
    setTotalRupees(engine.totalRupees);
  }, []);

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      const k = e.key;

      if (engine.state !== 'play') {
        if (k === 'Escape') {
          setActiveDrawer(null);
          setShowShop(false);
          setShowMissions(false);
          setShowAwards(false);
          setShowSettings(false);
        } else if (k === 'Enter' || k === ' ') {
          if (!showShop && !showSettings && !showMissions && !showAwards && !activeDrawer) {
            e.preventDefault();
            startGame();
          }
        }
        return;
      }

      if (k === 'ArrowLeft' || k === 'a' || k === 'A') {
        engine.moveLane(-1);
      } else if (k === 'ArrowRight' || k === 'd' || k === 'D') {
        engine.moveLane(1);
      } else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') {
        e.preventDefault();
        engine.jump();
      } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
        e.preventDefault();
        engine.slide();
      } else if (k === 'h' || k === 'H') {
        engine.activateHoverboard();
      } else if (k === 'Escape' || k === 'p' || k === 'P') {
        togglePause();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showShop, showSettings, showMissions, showAwards, activeDrawer, startGame, togglePause]);

  // Touch & Swipe Controls (PointerEvent + older TouchEvent fallback)
  const touchStartRef = useRef<{ x: number; y: number; time: number }>({ x: 0, y: 0, time: 0 });
  const lastTouchEventRef = useRef<number>(0);

  const startInputAt = (clientX: number, clientY: number) => {
    sounds.init();
    if (engineRef.current?.state !== 'play') return;
    const now = nowMs();
    const prevTime = touchStartRef.current.time;
    const interval = now - prevTime;
    touchStartRef.current = { x: clientX, y: clientY, time: now };

    if (interval > 40 && interval < 320) {
      engineRef.current.activateHoverboard();
    }
  };

  const moveInputAt = (clientX: number, clientY: number) => {
    const engine = engineRef.current;
    if (!engine || engine.state !== 'play' || !touchStartRef.current.time) return;

    const dx = clientX - touchStartRef.current.x;
    const dy = clientY - touchStartRef.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 28) {
      touchStartRef.current.time = 0;
      if (Math.abs(dx) > Math.abs(dy)) {
        engine.moveLane(dx > 0 ? 1 : -1);
      } else {
        if (dy < 0) engine.jump();
        else engine.slide();
      }
    }
  };

  const endInput = () => {
    touchStartRef.current.time = 0;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' && nowMs() - lastTouchEventRef.current < 400) return;
    startInputAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch' && nowMs() - lastTouchEventRef.current < 400) return;
    moveInputAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    endInput();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    lastTouchEventRef.current = nowMs();
    const t = e.touches && e.touches[0];
    if (!t) return;
    startInputAt(t.clientX, t.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    lastTouchEventRef.current = nowMs();
    const t = e.touches && e.touches[0];
    if (!t) return;
    moveInputAt(t.clientX, t.clientY);
  };

  const handleTouchEnd = () => {
    endInput();
  };

  const handleSelectWeather = (weatherId: WeatherId) => {
    const engine = engineRef.current;
    if (!engine) return;
    sounds.init();
    engine.setWeather(weatherId);
    setSelectedWeather(weatherId);
    sounds.setWeatherAmbience(WEATHERS[weatherId].ambience);
    sounds.playLaneSwitch();
  };

  const handleSelectTrain = (trainId: TrainId) => {
    const engine = engineRef.current;
    if (!engine) return;
    sounds.init();
    engine.setSelectedTrain(trainId);
    engine.setShowcaseTrain(null);
    setSelectedTrainId(trainId);
    sounds.playLaneSwitch();
  };

  const handleSelectCharacter = (char: Character) => {
    const engine = engineRef.current;
    if (!engine) return;
    sounds.init();
    if (!char.unlocked && engine.totalRupees < char.cost) {
      sounds.playCrash();
      return;
    }

    if (!char.unlocked) {
      engine.totalRupees -= char.cost;
      char.unlocked = true;
      setTotalRupees(engine.totalRupees);
      setCharVersion((v) => v + 1);
      sounds.playPowerup();
    }

    engine.setCharacter(char.id);
    setSelectedCharacter(char);
    sounds.playLaneSwitch();
  };

  const handleSelectDifficulty = (diffKey: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setDifficulty(diffKey);
    setSelectedDifficulty(engine.difficulty);
    sounds.playLaneSwitch();
  };

  const handleBuyUpgrade = (upg: Upgrade) => {
    const engine = engineRef.current;
    if (!engine) return;
    const cost =
      upg.id === 'hoverboard_item'
        ? upg.cost || 120
        : Math.round(upg.baseCost * Math.pow(upg.costMultiplier, upg.level - 1));
    const isMax = upg.id !== 'hoverboard_item' && upg.level >= upg.maxLevel;

    if (engine.totalRupees >= cost && !isMax) {
      engine.totalRupees -= cost;
      if (upg.id === 'hoverboard_item') upg.count = (upg.count || 0) + 1;
      else upg.level += 1;
      engine.saveData();
      sounds.playPowerup();
      setTotalRupees(engine.totalRupees);
      setUpgrades([...engine.upgrades]);
    } else {
      sounds.playCrash();
    }
  };

  const toggleDrawer = (tab: Exclude<DrawerTab, null>) => {
    sounds.init();
    setActiveDrawer((prev) => (prev === tab ? null : tab));
    sounds.playLaneSwitch();
  };

  const currentRankIndex = Math.max(
    0,
    RANKS.reduce((acc, r, idx) => (awardPoints >= r.min ? idx : acc), 0)
  );
  const currentRank = RANKS[currentRankIndex];
  const nextRank = RANKS[currentRankIndex + 1] || null;
  const rankPct = nextRank
    ? Math.min(100, Math.round(((awardPoints - currentRank.min) / (nextRank.min - currentRank.min)) * 100))
    : 100;

  const anyModalOpen = showShop || showMissions || showAwards || showSettings;
  const activeWeather = WEATHERS[selectedWeather];
  const activeTrain = TRAINS.find((t) => t.id === selectedTrainId) || TRAINS[0];
  const activeZone = getZoneForLevel(level);
  const activeMission = missions.find((m) => !m.completed) || null;
  const getUpgLvl = (id: string) => upgrades.find((u) => u.id === id)?.level || 1;
  const magnetMax = Math.max(10, 10 + (getUpgLvl('magnet_upgrade') - 1) * 2.5);
  const multMax = Math.max(10, 10 + (getUpgLvl('multiplier_upgrade') - 1) * 2.5);
  const bootsMax = Math.max(10, 10 + (getUpgLvl('boots_upgrade') - 1) * 2.5);
  const jetpackMax = Math.max(
    7.5,
    (selectedCharacter.id === 'tara' ? 10 : 7.5) + (getUpgLvl('jetpack_upgrade') - 1) * 1.5
  );
  const shieldMax = Math.max(
    12,
    (selectedCharacter.id === 'karan' ? 20 : selectedCharacter.isSupreme ? 18 : 12) +
      (getUpgLvl('shield_upgrade') - 1) * 2
  );

  return (
    <div
      className="relative w-screen h-screen overflow-hidden select-none bg-slate-950 font-['Baloo_2'] text-white"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Live 3D WebGL Canvas Mount + 2D FX Overlay */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full touch-none" />
      <canvas ref={fxCanvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />

      {/* Active Gameplay HUD */}
      {gameState !== 'ready' && (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 sm:p-6 z-10">
          <div className="flex items-start justify-between pointer-events-auto gap-2">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-950/88 border-2 border-yellow-400/80 shadow-lg">
                  <Sparkles className="w-4 h-4 text-yellow-300" />
                  <span className="font-titan text-lg sm:text-xl text-yellow-300 tracking-wider tabular-nums">
                    {formatCoins(score)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/85 border border-sky-400/60 shadow-lg">
                  <span className="text-[11px] font-bold text-sky-300 uppercase">Dist</span>
                  <span className="font-titan text-base sm:text-lg text-white tabular-nums">
                    {distMeters}m
                  </span>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/88 border border-cyan-400/70 shadow-lg">
                  <span className="text-[11px] font-bold text-cyan-300 uppercase">LVL</span>
                  <span className="font-titan text-base sm:text-lg text-cyan-100 tabular-nums">
                    {level}
                  </span>
                </div>

                <div
                  className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/90 border shadow-lg"
                  style={{ borderColor: `${activeZone.bannerColor}aa` }}
                >
                  <span
                    className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-900/90 tracking-wider"
                    style={{ color: activeZone.bannerColor }}
                  >
                    {activeZone.stationCode}
                  </span>
                  <span className="text-xs font-extrabold tracking-wide text-slate-100 uppercase">
                    {activeZone.name}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/88 border-2 border-amber-500/80 shadow-lg">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span className="font-titan text-lg sm:text-xl text-amber-300 tracking-wider tabular-nums">
                    {formatCoins(coins)}
                  </span>
                </div>
              </div>

              {combo > 1 && (
                <div
                  key={combo}
                  className="combo-badge-pop inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-amber-950/92 border border-yellow-300/80 shadow-lg"
                >
                  <span className="font-titan text-xs text-yellow-300 tracking-wider">
                    CLOSE CALL x{combo}
                  </span>
                  <div className="w-16 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-400 to-yellow-300 rounded-full"
                      style={{ width: `${comboRatio * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {activeMission && (
                <div className="inline-flex items-center gap-2 self-start px-2.5 py-1 rounded-full bg-slate-950/85 border border-purple-400/60 shadow-lg">
                  <span className="text-xs leading-none">{activeMission.icon}</span>
                  <span className="text-[10px] font-bold text-slate-200 truncate max-w-[140px] sm:max-w-[180px]">
                    {activeMission.label}
                  </span>
                  <div className="w-10 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-400 rounded-full"
                      style={{
                        width: `${Math.min(100, Math.round((activeMission.progress / activeMission.target) * 100))}%`
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-titan text-purple-200 tabular-nums">
                    {activeMission.progress}/{activeMission.target}
                  </span>
                </div>
              )}
            </div>

            <div
              className="flex items-center gap-2 sm:gap-3"
              onPointerDown={stopEvt}
              onTouchStart={stopEvt}
            >
              {gameState === 'play' && !activePowerups.hoverboard && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    engineRef.current?.activateHoverboard();
                    if (engineRef.current) setUpgrades([...engineRef.current.upgrades]);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/92 border border-emerald-400/80 text-xs font-titan text-emerald-200 active:scale-95 shadow-md"
                  title="Activate Hoverboard (H / Double Tap)"
                >
                  <span>🛹</span>
                  <span>{upgrades.find((u) => u.id === 'hoverboard_item')?.count || 0}</span>
                </button>
              )}

              <div className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-amber-500 border border-yellow-200 font-titan text-sm text-yellow-100 shadow-md">
                {activePowerups.multiplier > 0 ? '4X' : selectedCharacter.isSupreme ? '3X' : '2X'}
              </div>

              {gameState === 'play' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePause();
                  }}
                  className="w-10 h-10 rounded-full bg-slate-950/88 border-2 border-slate-500 flex items-center justify-center active:scale-95 shadow-md transition-transform"
                  title="Pause (Esc / P)"
                >
                  <Pause className="w-4 h-4 text-white" />
                </button>
              )}
            </div>
          </div>

          {banner && (
            <div className="flex justify-center -mt-4 pointer-events-none">
              <div
                key={banner.id}
                className="banner-toast px-5 py-2 rounded-full bg-slate-950/94 border-2 shadow-2xl font-titan text-sm sm:text-base tracking-wider uppercase"
                style={{ borderColor: banner.color, color: banner.color }}
              >
                {banner.text}
              </div>
            </div>
          )}

          <div className="flex flex-col items-center gap-2">
            {activePowerups.jetpack > 0 && (
              <div className="px-4 py-1.5 rounded-full bg-sky-900/90 border-2 border-sky-300 text-sky-100 font-titan text-xs sm:text-sm tracking-wider flex items-center gap-2 shadow-xl">
                <span>🚀</span>
                <span>SKY FLIGHT · GRAB COINS &amp; RINGS</span>
              </div>
            )}

            {activePowerups.hoverboard && (
              <div className="hoverboard-active-banner px-4 py-1.5 rounded-full bg-emerald-800/92 border-2 border-emerald-300 text-emerald-100 font-titan text-xs sm:text-sm tracking-wider flex items-center gap-2 shadow-xl">
                <span>🛹</span>
                <span>TEJAS HOVERBOARD ACTIVE</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              {activePowerups.magnet > 0 && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/92 border border-orange-500 text-xs text-orange-300 shadow">
                  <span>🧲 Magnet</span>
                  <div className="w-14 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-500 rounded-full"
                      style={{ width: `${Math.min(100, (activePowerups.magnet / magnetMax) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {activePowerups.multiplier > 0 && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/92 border border-yellow-500 text-xs text-yellow-300 shadow">
                  <span>🪙 2X Gold</span>
                  <div className="w-14 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-yellow-400 rounded-full"
                      style={{ width: `${Math.min(100, (activePowerups.multiplier / multMax) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {activePowerups.boots > 0 && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/92 border border-green-500 text-xs text-green-300 shadow">
                  <span>👟 Boots</span>
                  <div className="w-14 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full"
                      style={{ width: `${Math.min(100, (activePowerups.boots / bootsMax) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {activePowerups.jetpack > 0 && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/92 border border-sky-400 text-xs text-sky-300 shadow">
                  <span>🚀 Jetpack</span>
                  <div className="w-14 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-400 rounded-full"
                      style={{ width: `${Math.min(100, (activePowerups.jetpack / jetpackMax) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {activePowerups.shield > 0 && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/92 border border-purple-400 text-xs text-purple-300 shadow">
                  <span>🛡️ Shield</span>
                  <div className="w-14 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-400 rounded-full"
                      style={{ width: `${Math.min(100, (activePowerups.shield / shieldMax) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {touchControlsEnabled && gameState === 'play' && (
            <div
              className="pointer-events-auto flex items-center justify-between pb-2"
              onPointerDown={stopEvt}
              onTouchStart={stopEvt}
            >
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    engineRef.current?.moveLane(-1);
                  }}
                  className="w-14 h-14 rounded-2xl bg-slate-900/88 border-2 border-slate-600 active:bg-orange-600 flex items-center justify-center text-2xl font-bold shadow-lg"
                >
                  ←
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    engineRef.current?.moveLane(1);
                  }}
                  className="w-14 h-14 rounded-2xl bg-slate-900/88 border-2 border-slate-600 active:bg-orange-600 flex items-center justify-center text-2xl font-bold shadow-lg"
                >
                  →
                </button>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  engineRef.current?.activateHoverboard();
                }}
                className="w-12 h-12 rounded-full bg-emerald-800/88 border-2 border-emerald-400 active:bg-emerald-600 flex items-center justify-center text-xl shadow-lg"
                title="Activate Hoverboard"
              >
                🛹
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    engineRef.current?.jump();
                  }}
                  className="w-14 h-14 rounded-2xl bg-slate-900/88 border-2 border-slate-600 active:bg-blue-600 flex items-center justify-center text-2xl font-bold shadow-lg"
                >
                  ↑
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    engineRef.current?.slide();
                  }}
                  className="w-14 h-14 rounded-2xl bg-slate-900/88 border-2 border-slate-600 active:bg-blue-600 flex items-center justify-center text-2xl font-bold shadow-lg"
                >
                  ↓
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sleek Lobby Overlay — Click Anywhere Outside Brackets to Start */}
      {gameState === 'ready' && !anyModalOpen && (
        <div
          className="absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 cursor-pointer"
          onClick={() => {
            sounds.init();
            startGame();
          }}
        >
          {/* Top Minimal Bar */}
          <div
            className="flex items-center justify-between gap-2 cursor-default"
            onClick={stopEvt}
            onPointerDown={stopEvt}
            onTouchStart={stopEvt}
          >
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/86 border border-yellow-400/50 shadow-lg">
                <Crown className="w-3.5 h-3.5 text-yellow-400" />
                <span className="text-[11px] font-bold text-slate-300 uppercase">Best</span>
                <span className="font-titan text-sm sm:text-base text-yellow-300 tabular-nums">
                  {formatCoins(highScore)}
                </span>
              </div>

              <button
                onClick={() => {
                  sounds.init();
                  setShowAwards(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/86 border border-sky-400/50 hover:border-yellow-300 transition-colors shadow-lg"
                title="Rank & Awards"
              >
                <span className="text-sm">{currentRank.badge}</span>
                <span className="text-[11px] font-bold text-sky-200 hidden sm:inline">
                  {currentRank.title}
                </span>
                <span className="font-titan text-xs text-sky-300 tabular-nums">{awardPoints} AP</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-950/86 border border-amber-500/60 shadow-lg">
                <Coins className="w-4 h-4 text-amber-400" />
                <span className="font-titan text-base sm:text-lg text-amber-300 tabular-nums">
                  {formatCoins(totalRupees)}
                </span>
              </div>
              <button
                onClick={() => {
                  sounds.init();
                  setShowSettings(true);
                }}
                className="w-10 h-10 rounded-full bg-slate-950/86 border border-slate-600/80 flex items-center justify-center hover:border-yellow-400 transition-colors shadow-lg"
                title="Settings"
              >
                <Settings className="w-4 h-4 text-slate-200" />
              </button>
            </div>
          </div>

          {/* Centered Title Crest + Centered Selection Dock (clicking title/outside starts game) */}
          <div
            className={`my-auto flex flex-col items-center justify-center gap-4 sm:gap-5 transition-all duration-300 ${
              activeDrawer ? 'sm:pr-[410px]' : ''
            }`}
          >
            {/* Title Crest — intentionally bubbles click up to start game */}
            <div className="text-center select-none">
              <h1 className="hero-title-glow font-titan text-5xl sm:text-7xl text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-orange-500 tracking-wide leading-none">
                HIND SURFER
              </h1>
              <div className="max-w-[200px] mx-auto tiranga-strip mt-2 mb-1.5">
                <span />
                <span />
                <span />
              </div>
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-slate-200/90 drop-shadow">
                {activeWeather.shortName} · {activeTrain.category} · {selectedCharacter.name}
              </p>
              <div className="tap-hint inline-block mt-2.5 px-4 py-1 rounded-full bg-slate-950/70 border border-amber-300/60 font-titan text-[11px] sm:text-xs tracking-[0.22em] text-yellow-200 uppercase shadow-lg">
                TAP ANYWHERE TO START
              </div>
            </div>

            {/* Centered Selection Bracket Bar + Utility Strip — clicks here stay in controls */}
            <div
              className="w-full max-w-2xl mx-auto flex flex-col gap-2.5 cursor-default"
              onClick={stopEvt}
              onPointerDown={stopEvt}
              onTouchStart={stopEvt}
            >
              <div
                className="hero-dock p-2 rounded-3xl grid grid-cols-2 sm:grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center"
                style={{ background: 'rgba(11, 13, 25, 0.92)' }}
              >
                <button
                  onClick={() => toggleDrawer('characters')}
                  className={`py-2.5 px-3 rounded-2xl border flex items-center justify-center gap-2 font-titan text-xs sm:text-sm tracking-wider transition-all ${
                    activeDrawer === 'characters'
                      ? 'border-yellow-400 bg-yellow-500/25 text-yellow-200'
                      : 'border-slate-700/90 bg-slate-900/75 text-slate-200 hover:border-yellow-400/60'
                  }`}
                >
                  <Users className="w-4 h-4 text-yellow-400" />
                  <span>CHARACTERS</span>
                </button>

                <button
                  onClick={() => toggleDrawer('trains')}
                  className={`py-2.5 px-3 rounded-2xl border flex items-center justify-center gap-2 font-titan text-xs sm:text-sm tracking-wider transition-all ${
                    activeDrawer === 'trains'
                      ? 'border-sky-400 bg-sky-500/25 text-sky-200'
                      : 'border-slate-700/90 bg-slate-900/75 text-slate-200 hover:border-sky-400/60'
                  }`}
                >
                  <TrainFront className="w-4 h-4 text-sky-400" />
                  <span>TRAINS</span>
                </button>

                <button
                  onClick={() => toggleDrawer('weather')}
                  className={`py-2.5 px-3 rounded-2xl border flex items-center justify-center gap-2 font-titan text-xs sm:text-sm tracking-wider transition-all ${
                    activeDrawer === 'weather'
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                      : 'border-slate-700/90 bg-slate-900/75 text-slate-200 hover:border-emerald-400/60'
                  }`}
                >
                  <CloudRain className="w-4 h-4 text-emerald-400" />
                  <span>SEASON</span>
                </button>

                <button
                  onClick={startGame}
                  style={{ color: '#0a0602' }}
                  className="arcade-btn-primary py-2.5 px-6 rounded-2xl font-titan text-base sm:text-lg tracking-wider uppercase flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>PLAY</span>
                </button>
              </div>

              {/* Subtle Secondary Utility Strip */}
              <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {Object.keys(DIFFICULTIES).map((key) => {
                    const diff = DIFFICULTIES[key];
                    const isSel = selectedDifficulty.id === diff.id;
                    return (
                      <button
                        key={diff.id}
                        onClick={() => handleSelectDifficulty(diff.id)}
                        className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold transition-all ${
                          isSel
                            ? 'border-orange-400 bg-orange-500/30 text-white'
                            : 'border-slate-700/80 bg-slate-950/80 text-slate-400 hover:text-white'
                        }`}
                      >
                        {diff.name}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      sounds.init();
                      setShowShop(true);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/85 border border-slate-700/80 hover:border-sky-400 text-[10px] font-bold text-sky-200"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>SHOP</span>
                  </button>
                  <button
                    onClick={() => {
                      sounds.init();
                      setShowMissions(true);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/85 border border-slate-700/80 hover:border-purple-400 text-[10px] font-bold text-purple-200"
                  >
                    <Target className="w-3 h-3" />
                    <span>
                      {missions.filter((m) => m.completed).length}/{missions.length}
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      sounds.init();
                      setShowAwards(true);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/85 border border-slate-700/80 hover:border-amber-400 text-[10px] font-bold text-amber-200"
                  >
                    <Trophy className="w-3 h-3" />
                    <span>
                      {awards.filter((a) => a.unlocked).length}/{awards.length}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom spacer keeps center group visually balanced */}
          <div className="h-2 sm:h-4 pointer-events-none" />

          {/* Right-Side / Mobile-Center Categorized Drawer (NO backdrop-filter over WebGL) */}
          {activeDrawer && (
            <aside
              key={charVersion}
              onClick={stopEvt}
              onPointerDown={stopEvt}
              onTouchStart={stopEvt}
              className="pointer-events-auto cursor-default fixed z-30 right-3 left-3 top-16 bottom-6 sm:left-auto sm:right-5 sm:top-20 sm:bottom-12 sm:w-[390px] min-h-0 rounded-3xl flex flex-col overflow-hidden shadow-2xl border border-amber-300/35"
              style={{ background: 'rgba(11, 13, 25, 0.95)' }}
            >
              {/* Drawer Header */}
              <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-700/80">
                <div className="flex items-center gap-2">
                  {activeDrawer === 'characters' && <Users className="w-4 h-4 text-yellow-400" />}
                  {activeDrawer === 'trains' && <TrainFront className="w-4 h-4 text-sky-400" />}
                  {activeDrawer === 'weather' && <CloudRain className="w-4 h-4 text-emerald-400" />}
                  <h2 className="font-titan text-lg tracking-wider text-white uppercase">
                    {activeDrawer === 'characters' && `CHARACTERS (${CHARACTERS.length})`}
                    {activeDrawer === 'trains' && `TRAINS (${TRAINS.length})`}
                    {activeDrawer === 'weather' && `WEATHER (${WEATHER_LIST.length})`}
                  </h2>
                </div>
                <button
                  onClick={() => setActiveDrawer(null)}
                  className="w-8 h-8 rounded-full bg-slate-800/90 border border-slate-600/80 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
                  title="Close drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Scrollable Content */}
              <div
                className="flex-1 min-h-0 overflow-y-auto touch-pan-y overscroll-contain p-3 pb-5 space-y-2"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                {activeDrawer === 'characters' &&
                  CHARACTERS.map((char) => {
                    const isEquipped = selectedCharacter.id === char.id;
                    const isSupreme = Boolean(char.isSupreme);
                    const canAfford = totalRupees >= char.cost;
                    return (
                      <button
                        key={char.id}
                        onClick={() => handleSelectCharacter(char)}
                        className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center gap-3 ${
                          isSupreme
                            ? isEquipped
                              ? 'border-yellow-300 shadow-[0_0_24px_rgba(255,215,0,0.28)]'
                              : 'border-amber-400/80 hover:border-yellow-300'
                            : isEquipped
                            ? 'border-yellow-400 bg-yellow-500/15'
                            : 'border-slate-700/80 bg-slate-900/70 hover:border-slate-500'
                        }`}
                        style={
                          isSupreme
                            ? {
                                background:
                                  'linear-gradient(135deg, rgba(49,46,129,0.92) 0%, rgba(120,53,15,0.88) 100%)'
                              }
                            : undefined
                        }
                      >
                        <CharacterThumb character={char} size={50} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-titan text-sm truncate ${
                                isSupreme ? 'text-yellow-300 tracking-wider' : 'text-white'
                              }`}
                            >
                              {char.name}
                            </span>
                            {isSupreme && (
                              <span className="px-1.5 py-0.5 rounded bg-yellow-400/20 border border-yellow-300/70 text-[9px] font-bold text-yellow-200 uppercase">
                                Supreme
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-300 truncate mb-1">
                            {char.subtitle} · {char.perk}
                          </div>
                          <div className="space-y-0.5">
                            <StatBar label="SPD" value={char.stats.speed} color="#38bdf8" />
                            <StatBar label="JMP" value={char.stats.jump} color="#34d399" />
                            <StatBar label="MAG" value={char.stats.magnet} color="#f59e0b" />
                          </div>
                        </div>
                        <div className="shrink-0 text-right pl-1">
                          {isEquipped ? (
                            <span className="inline-block px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/80 text-[10px] font-titan text-emerald-300">
                              EQUIPPED
                            </span>
                          ) : char.unlocked ? (
                            <span className="inline-block px-2.5 py-1 rounded-xl bg-sky-500/20 border border-sky-400/70 text-[10px] font-titan text-sky-200">
                              EQUIP
                            </span>
                          ) : (
                            <span
                              className={`inline-block px-2 py-1 rounded-xl border text-[10px] font-titan tabular-nums ${
                                canAfford
                                  ? 'bg-amber-500/25 border-yellow-400 text-yellow-200'
                                  : 'bg-slate-800/90 border-slate-700 text-slate-400'
                              }`}
                            >
                              {char.cost === 0 ? 'FREE' : formatCoins(char.cost)}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}

                {activeDrawer === 'trains' && (
                  <>
                    <div className="px-2.5 py-2 rounded-xl bg-sky-950/70 border border-sky-400/45 space-y-2">
                      <div className="flex items-center gap-2.5">
                        <TrainLogo train={activeTrain} size={36} />
                        <div className="flex-1 min-w-0">
                          <div className="font-titan text-xs text-white truncate">
                            {activeTrain.name}
                          </div>
                          <div className="text-[10px] text-sky-200 truncate">
                            {TRAIN_BRANDING[activeTrain.id].code} · {TRAIN_BRANDING[activeTrain.id].motto}
                          </div>
                        </div>
                        <button
                          onClick={startGame}
                          className="shrink-0 px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-titan text-[11px] tracking-wider shadow-md hover:bg-emerald-300 transition-colors cursor-pointer"
                        >
                          GO LIVE
                        </button>
                      </div>
                      <div className="text-[10px] text-sky-200/90 text-center">
                        Every train in Live gameplay strictly matches your selected model & logo.
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          onClick={() => {
                            setTrainSpawnMode('favorite');
                            engineRef.current?.setTrainSpawnMode('favorite');
                          }}
                          className={`py-1 rounded-lg text-[10px] font-titan border transition-colors ${
                            trainSpawnMode === 'favorite'
                              ? 'bg-sky-500/30 border-sky-300 text-sky-100'
                              : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          SELECTED ONLY (100%)
                        </button>
                        <button
                          onClick={() => {
                            setTrainSpawnMode('mix');
                            engineRef.current?.setTrainSpawnMode('mix');
                          }}
                          className={`py-1 rounded-lg text-[10px] font-titan border transition-colors ${
                            trainSpawnMode === 'mix'
                              ? 'bg-amber-500/30 border-amber-300 text-amber-100'
                              : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          LEVEL MIX
                        </button>
                      </div>
                    </div>
                    {TRAINS.map((train) => {
                      const isActive = selectedTrainId === train.id;
                      const brand = TRAIN_BRANDING[train.id];
                      return (
                        <button
                          key={train.id}
                          onClick={() => handleSelectTrain(train.id)}
                          className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center gap-2.5 ${
                            isActive
                              ? 'border-sky-400 bg-sky-500/18 shadow-md'
                              : 'border-slate-700/80 bg-slate-900/70 hover:border-slate-500'
                          }`}
                        >
                          <TrainLogo train={train} size={32} />
                          <TrainThumb train={train} width={68} height={42} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-titan text-xs text-white truncate">
                                {train.name}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-300 truncate mb-1">
                              {brand.code} · {brand.motto}
                            </div>
                            <StatBar label="SPD" value={train.speedRating} color={train.accentColor} />
                          </div>
                          {isActive && (
                            <span className="shrink-0 px-2 py-1 rounded-xl bg-sky-500/25 border border-sky-400 text-[8px] font-titan text-sky-200">
                              READY
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </>
                )}

                {activeDrawer === 'weather' &&
                  WEATHER_LIST.map((wx) => {
                    const isActive = selectedWeather === wx.id;
                    return (
                      <button
                        key={wx.id}
                        onClick={() => handleSelectWeather(wx.id)}
                        className={`w-full text-left p-2.5 rounded-2xl border transition-all flex items-center gap-3 ${
                          isActive
                            ? 'border-emerald-400 bg-emerald-500/18 shadow-md'
                            : 'border-slate-700/80 bg-slate-900/70 hover:border-slate-500'
                        }`}
                      >
                        <WeatherThumb weather={wx} size={48} />
                        <div className="flex-1 min-w-0">
                          <div className="font-titan text-sm text-white truncate">{wx.name}</div>
                          <div className="text-[10px] text-slate-300 truncate">
                            {wx.mood} · {wx.stationName}
                            {wx.wetRails ? ' · Wet Reflections' : ''}
                          </div>
                        </div>
                        <div className="shrink-0 flex flex-col items-end gap-1">
                          <div className="flex gap-1">
                            {wx.swatchColors.map((col, idx) => (
                              <span
                                key={idx}
                                className="w-2.5 h-2.5 rounded-full border border-white/25"
                                style={{ backgroundColor: col }}
                              />
                            ))}
                          </div>
                          {isActive && (
                            <span className="text-[9px] font-titan text-emerald-300">ACTIVE</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </aside>
          )}

        </div>
      )}

      {/* Game Over Screen */}
      {gameState === 'over' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/78">
          <div className="glass-panel w-full max-w-sm p-6 sm:p-7 rounded-3xl text-center relative">
            <h2 className="font-titan text-3xl sm:text-4xl text-rose-500 drop-shadow">
              RUN OVER
            </h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            {isNewBest && (
              <div className="inline-block px-3 py-1 mb-4 rounded-full bg-yellow-500/20 border border-yellow-400 text-yellow-300 font-titan text-xs tracking-wider">
                NEW HIGH SCORE
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="p-3 rounded-2xl bg-slate-900/85 border border-slate-700">
                <div className="text-xs font-bold text-slate-400">SCORE</div>
                <div className="font-titan text-2xl text-yellow-300 tabular-nums">
                  {formatCoins(score)}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-900/85 border border-amber-600/40">
                <div className="text-xs font-bold text-amber-400">COINS</div>
                <div className="font-titan text-2xl text-amber-300 tabular-nums">
                  +{formatCoins(coins)}
                </div>
              </div>
            </div>

            {lastStats && (
              <div className="space-y-2 mb-4">
                {lastStats.zoneName && (
                  <div className="px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/70 text-[11px] font-bold tracking-wider text-slate-200 uppercase">
                    Zone Reached:{' '}
                    <span className="text-amber-300 font-extrabold">{lastStats.zoneName}</span>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 rounded-xl bg-slate-900/75 border border-slate-700/70">
                    <div className="text-[10px] font-bold text-sky-300">DIST</div>
                    <div className="font-titan text-sm text-white">{lastStats.distance}m</div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/75 border border-slate-700/70">
                    <div className="text-[10px] font-bold text-yellow-300">CLOSE CALLS</div>
                    <div className="font-titan text-sm text-white">{lastStats.nearMisses}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/75 border border-slate-700/70">
                    <div className="text-[10px] font-bold text-orange-300">MAX COMBO</div>
                    <div className="font-titan text-sm text-white">x{lastStats.maxCombo}</div>
                  </div>
                </div>
                {((lastStats.skyCoins || 0) > 0 ||
                  (lastStats.skyRings || 0) > 0 ||
                  (lastStats.trainsDodged || 0) > 0) && (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2 rounded-xl bg-sky-950/55 border border-sky-500/40">
                      <div className="text-[10px] font-bold text-sky-300">SKY COINS</div>
                      <div className="font-titan text-sm text-white">{lastStats.skyCoins || 0}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-amber-950/55 border border-amber-400/40">
                      <div className="text-[10px] font-bold text-amber-300">SKY RINGS</div>
                      <div className="font-titan text-sm text-white">{lastStats.skyRings || 0}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-emerald-950/55 border border-emerald-400/40">
                      <div className="text-[10px] font-bold text-emerald-300">TRAINS</div>
                      <div className="font-titan text-sm text-white">{lastStats.trainsDodged || 0}</div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <p className="text-sm text-slate-300 mb-5 font-medium">
              All-time Best:{' '}
              <strong className="text-yellow-400 font-titan">{formatCoins(highScore)}</strong>
            </p>

            <button
              onClick={startGame}
              style={{ color: '#0a0602' }}
              className="arcade-btn-primary w-full py-3.5 px-6 rounded-2xl font-titan text-xl tracking-wider uppercase flex items-center justify-center gap-2 mb-3"
            >
              <Play className="w-5 h-5 fill-current" /> PLAY AGAIN
            </button>

            <button
              onClick={returnToMenu}
              className="arcade-btn-secondary w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white"
            >
              MAIN MENU
            </button>
          </div>
        </div>
      )}

      {/* Pause Screen */}
      {gameState === 'pause' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/78">
          <div className="glass-panel w-full max-w-sm p-6 sm:p-7 rounded-3xl text-center relative">
            <h2 className="font-titan text-3xl text-yellow-400">PAUSED</h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>
            <p className="text-sm text-slate-300 mb-6">Ready to get back on the rails?</p>

            <button
              onClick={togglePause}
              style={{ color: '#0a0602' }}
              className="arcade-btn-primary w-full py-3.5 px-6 rounded-2xl font-titan text-lg tracking-wider uppercase flex items-center justify-center gap-2 mb-3"
            >
              <Play className="w-4 h-4 fill-current" /> RESUME
            </button>

            <button
              onClick={returnToMenu}
              className="arcade-btn-secondary w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white"
            >
              MAIN MENU
            </button>
          </div>
        </div>
      )}

      {/* Upgrades Shop Modal */}
      {showShop && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/82">
          <div className="glass-panel w-full max-w-md p-6 rounded-3xl relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setShowShop(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="font-titan text-2xl sm:text-3xl text-yellow-400">UPGRADE SHOP</h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            <div className="text-sm font-bold text-amber-300 mb-4 bg-amber-950/60 p-2.5 rounded-xl border border-amber-700/50 flex items-center justify-between">
              <span>Balance</span>
              <span className="font-titan text-base tabular-nums">
                {formatCoins(totalRupees)} coins
              </span>
            </div>

            <div
              className="overflow-y-auto min-h-0 touch-pan-y overscroll-contain space-y-3 flex-1 pr-1"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {upgrades.map((upg) => {
                const isItem = upg.id === 'hoverboard_item';
                const cost = isItem
                  ? upg.cost || 120
                  : Math.round(upg.baseCost * Math.pow(upg.costMultiplier, upg.level - 1));
                const isMax = !isItem && upg.level >= upg.maxLevel;
                const canAfford = totalRupees >= cost;
                return (
                  <div
                    key={upg.id}
                    className="p-3 rounded-2xl bg-slate-900/85 border border-slate-700/80 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-12 h-12 rounded-xl bg-slate-800/80 border border-slate-600 flex items-center justify-center text-2xl shrink-0">
                        {upg.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm text-white truncate">
                          {upg.name}{' '}
                          {isItem ? `(${upg.count || 0})` : `(Lvl ${upg.level}/${upg.maxLevel})`}
                        </div>
                        <div className="text-xs text-slate-400 leading-tight">{upg.desc}</div>
                        {!isItem && (
                          <div className="flex items-center gap-1 mt-1.5">
                            {Array.from({ length: upg.maxLevel }).map((_, idx) => (
                              <span
                                key={idx}
                                className={`h-1.5 flex-1 rounded-full ${
                                  idx < upg.level ? 'bg-amber-400' : 'bg-slate-800'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleBuyUpgrade(upg)}
                      disabled={isMax || !canAfford}
                      style={canAfford && !isMax ? { color: '#0a0602' } : undefined}
                      className={`px-3 py-2 rounded-xl font-titan text-xs whitespace-nowrap shrink-0 transition-all ${
                        isMax
                          ? 'bg-slate-800 text-slate-500 border border-slate-700'
                          : canAfford
                          ? 'arcade-btn-primary'
                          : 'bg-slate-800 text-slate-400 border border-slate-700 opacity-60'
                      }`}
                    >
                      {isMax ? 'MAXED' : formatCoins(cost)}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Missions Modal */}
      {showMissions && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/82">
          <div className="glass-panel w-full max-w-md p-6 rounded-3xl relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setShowMissions(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-between pr-10">
              <h2 className="font-titan text-2xl sm:text-3xl text-yellow-400">MISSIONS</h2>
              <span className="px-2.5 py-1 rounded-full bg-purple-950/80 border border-purple-400/60 text-xs font-titan text-purple-200">
                {missions.filter((m) => m.completed).length}/{missions.length}
              </span>
            </div>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            <div
              className="overflow-y-auto min-h-0 touch-pan-y overscroll-contain space-y-2.5 flex-1 pr-1 mb-4"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {missions.map((m) => {
                const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                return (
                  <div
                    key={m.id}
                    className={`p-3 rounded-2xl border ${
                      m.completed
                        ? 'bg-emerald-950/50 border-emerald-400/70'
                        : 'bg-slate-900/85 border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2 font-bold text-sm text-white">
                        <span>{m.icon}</span>
                        <span>{m.label}</span>
                      </div>
                      <span className="text-xs font-titan text-amber-300">
                        {m.completed ? 'CLAIMED' : `+${m.reward}`}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-1">
                      <div
                        className={`h-full rounded-full ${m.completed ? 'bg-emerald-400' : 'bg-yellow-400'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {m.progress} / {m.target}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="shrink-0">
              {missions.every((m) => m.completed) ? (
                <button
                  onClick={() => engineRef.current?.resetMissions()}
                  style={{ color: '#0a0602' }}
                  className="arcade-btn-primary w-full py-2.5 rounded-xl font-titan text-sm"
                >
                  NEW MISSIONS
                </button>
              ) : (
                <button
                  onClick={() => setShowMissions(false)}
                  className="arcade-btn-secondary w-full py-2.5 rounded-xl font-titan text-sm text-white"
                >
                  DONE
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Awards & Rank Modal */}
      {showAwards && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85">
          <div className="glass-panel w-full max-w-md p-6 rounded-3xl relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setShowAwards(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="font-titan text-2xl sm:text-3xl text-yellow-400">AWARDS & RANK</h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-sky-400/60 mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{currentRank.badge}</span>
                  <div>
                    <div className="font-titan text-base text-white">{currentRank.title}</div>
                    <div className="text-[11px] text-sky-300 font-bold">
                      {awardPoints} Award Points
                    </div>
                  </div>
                </div>
                {nextRank && (
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Next Rank</div>
                    <div className="text-xs font-bold text-yellow-300">
                      {nextRank.badge} {nextRank.min} AP
                    </div>
                  </div>
                )}
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 via-cyan-300 to-yellow-300 rounded-full transition-all"
                  style={{ width: `${rankPct}%` }}
                />
              </div>
            </div>

            <div
              className="overflow-y-auto min-h-0 touch-pan-y overscroll-contain space-y-2.5 flex-1 pr-1 mb-4"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {awards.map((a) => (
                <div
                  key={a.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                    a.unlocked
                      ? 'bg-amber-950/45 border-yellow-400/80'
                      : 'bg-slate-900/75 border-slate-700/80 opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0 border ${
                        a.unlocked
                          ? 'bg-yellow-500/20 border-yellow-400'
                          : 'bg-slate-800 border-slate-600 grayscale'
                      }`}
                    >
                      {a.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate">{a.name}</div>
                      <div className="text-[11px] text-slate-400 leading-tight">{a.desc}</div>
                      <div className="text-[10px] font-bold text-sky-300 mt-0.5">
                        +{a.points} AP · +{formatCoins(a.rupees)} coins
                      </div>
                    </div>
                  </div>
                  <div
                    className={`text-[10px] font-titan px-2.5 py-1 rounded-full shrink-0 ${
                      a.unlocked
                        ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                        : 'bg-slate-800 border border-slate-600 text-slate-400'
                    }`}
                  >
                    {a.unlocked ? 'DONE' : 'LOCKED'}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowAwards(false)}
              className="arcade-btn-secondary w-full py-2.5 rounded-xl font-titan text-sm text-white"
            >
              DONE
            </button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/82">
          <div className="glass-panel w-full max-w-sm p-6 rounded-3xl relative">
            <button
              onClick={() => setShowSettings(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="font-titan text-2xl text-yellow-400">SETTINGS</h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            <div className="space-y-3 mb-6">
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/85 border border-slate-700 cursor-pointer">
                <span className="font-medium text-sm">Sound Effects & Weather Audio</span>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => {
                    sounds.init();
                    sounds.soundEnabled = e.target.checked;
                    setSoundEnabled(e.target.checked);
                    if (!e.target.checked) sounds.stopWeatherAmbience();
                    else sounds.setWeatherAmbience(WEATHERS[selectedWeather].ambience, true);
                  }}
                  className="w-5 h-5 accent-orange-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/85 border border-slate-700 cursor-pointer">
                <span className="font-medium text-sm">Rhythm Dholak Beats</span>
                <input
                  type="checkbox"
                  checked={musicEnabled}
                  onChange={(e) => {
                    sounds.init();
                    sounds.musicEnabled = e.target.checked;
                    setMusicEnabled(e.target.checked);
                    if (gameState === 'play') {
                      if (e.target.checked) sounds.startBackgroundMusic();
                      else sounds.stopBackgroundMusic();
                    }
                  }}
                  className="w-5 h-5 accent-orange-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/85 border border-slate-700 cursor-pointer">
                <span className="font-medium text-sm">On-Screen Touch Buttons</span>
                <input
                  type="checkbox"
                  checked={touchControlsEnabled}
                  onChange={(e) => setTouchControlsEnabled(e.target.checked)}
                  className="w-5 h-5 accent-orange-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/85 border border-slate-700 cursor-pointer">
                <span className="font-medium text-sm">Dynamic Day/Night Cycle</span>
                <input
                  type="checkbox"
                  checked={autoDayNight}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setAutoDayNight(next);
                    if (engineRef.current) {
                      engineRef.current.r.autoDayNight = next;
                    }
                  }}
                  className="w-5 h-5 accent-cyan-400 cursor-pointer"
                />
              </label>

              <div className="p-3 rounded-xl bg-slate-900/85 border border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">Graphics Preset</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Adaptive Res
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'low', label: 'LOW', active: 'bg-amber-500/30 border-amber-300 text-amber-100' },
                      { id: 'medium', label: 'MED', active: 'bg-emerald-500/30 border-emerald-300 text-emerald-100' },
                      { id: 'high', label: 'HIGH', active: 'bg-sky-500/30 border-sky-300 text-sky-100' },
                      { id: 'ultra', label: 'ULTRA', active: 'bg-cyan-500/30 border-cyan-300 text-cyan-100' }
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => {
                        setQualityMode(preset.id);
                        engineRef.current?.r.setQualityMode(preset.id);
                      }}
                      className={`py-1.5 rounded-lg text-[11px] font-titan border transition-colors ${
                        qualityMode === preset.id
                          ? preset.active
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowSettings(false)}
              style={{ color: '#0a0602' }}
              className="arcade-btn-primary w-full py-2.5 rounded-xl font-titan text-sm"
            >
              DONE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
