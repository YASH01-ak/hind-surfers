import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameRenderer } from './game/renderer';
import { GameEngine } from './game/engine';
import { sounds } from './game/audio';
import { CHARACTERS, DIFFICULTIES, RANKS, THEME_LIST } from './game/constants';
import { Award, Character, Difficulty, Mission, PowerupState, RunStats, ThemeId, Upgrade } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // UI State
  const [gameState, setGameState] = useState<'ready' | 'play' | 'pause' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [distMeters, setDistMeters] = useState(0);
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

  const [selectedTheme, setSelectedTheme] = useState<ThemeId>('delhi');
  const [selectedCharacter, setSelectedCharacter] = useState<Character>(CHARACTERS[0]);
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>(DIFFICULTIES.normal);
  const [upgrades, setUpgrades] = useState<Upgrade[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [awards, setAwards] = useState<Award[]>([]);
  const [awardPoints, setAwardPoints] = useState(0);
  const [banner, setBanner] = useState<{ text: string; color: string; id: number } | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  // Modals
  const [showShop, setShowShop] = useState(false);
  const [showMissions, setShowMissions] = useState(false);
  const [showAwards, setShowAwards] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [touchControlsEnabled, setTouchControlsEnabled] = useState(false);

  // Initialize Engine
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new GameRenderer(mount);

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
    setSelectedTheme(engine.themeId);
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      fxCanvas.width = window.innerWidth * dpr;
      fxCanvas.height = window.innerHeight * dpr;
      if (fxCtx) fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeFx();

    const handleResize = () => {
      renderer.resize();
      resizeFx();
    };
    window.addEventListener('resize', handleResize);

    // Game Animation Loop (paced with afterDraw on software WebGL per Three.js guidelines)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const loop = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
      lastTime = now;

      engine.t += dt;
      if (engine.shake > 0) engine.shake -= dt;
      engine.run += dt * (engine.state === 'over' ? 0 : engine.speed * 0.35);

      engine.update(dt);
      engine.draw(dt);

      if (fxCtx && fxCanvas) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        fxCtx.clearRect(0, 0, vw, vh);

        // Edge speed streaks during fast runs or Jetpack flight
        if (engine.state === 'play') {
          const speedSpan = Math.max(1, engine.difficulty.speedMax - engine.difficulty.speedBase);
          const sRatio = Math.max(0, Math.min(1, (engine.speed - engine.difficulty.speedBase) / speedSpan));
          const boost = engine.activePowerups.jetpack > 0 ? 0.65 : Math.max(0, sRatio - 0.35);
          if (boost > 0.02) {
            fxCtx.save();
            fxCtx.strokeStyle =
              engine.activePowerups.jetpack > 0
                ? `rgba(125,211,252,${0.28 + boost * 0.2})`
                : `rgba(255,232,175,${boost * 0.28})`;
            fxCtx.lineWidth = engine.activePowerups.jetpack > 0 ? 2.2 : 1.5;
            const cx = vw * 0.5;
            const cy = vh * 0.4;
            for (let i = 0; i < 10; i++) {
              const ang = (i / 10) * Math.PI * 2 + Math.sin(engine.t * 4 + i) * 0.05;
              const phase = (engine.t * 3.8 + i * 0.37) % 1;
              const r1 = Math.min(vw, vh) * (0.34 + phase * 0.16);
              const r2 = r1 + 60 + boost * 75;
              fxCtx.beginPath();
              fxCtx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1 * 0.72);
              fxCtx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2 * 0.72);
              fxCtx.stroke();
            }
            fxCtx.restore();
          }
        }

        // Screen flash pulse for Near-Miss, Milestones, Shield Break & Crash
        if (engine.flashAlpha > 0.01) {
          fxCtx.save();
          fxCtx.globalAlpha = Math.min(0.45, engine.flashAlpha);
          fxCtx.fillStyle = engine.flashColor;
          fxCtx.fillRect(0, 0, vw, vh);
          fxCtx.restore();
        }

        engine.particles.draw(fxCtx);
      }

      if (renderer.isSoftwareGl) {
        frameId = renderer.afterDraw(loop);
      } else {
        frameId = requestAnimationFrame(loop);
      }
    };

    frameId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      window.removeEventListener('resize', handleResize);
      sounds.stopBackgroundMusic();
      renderer.dispose();
    };
  }, []);

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      const k = e.key;

      if (engine.state !== 'play') {
        if (k === 'Enter' || k === ' ') {
          if (!showShop && !showSettings && !showMissions && !showAwards) {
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
  }, [showShop, showSettings, showMissions, showAwards]);

  // Touch & Swipe Controls
  const touchStartRef = useRef<{ x: number; y: number; time: number }>({ x: 0, y: 0, time: 0 });

  const handlePointerDown = (e: React.PointerEvent) => {
    sounds.init();
    const now = performance.now();
    const prevTime = touchStartRef.current.time;
    const interval = now - prevTime;

    touchStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: now
    };

    // Double tap triggers hoverboard
    if (interval > 40 && interval < 320) {
      if (engineRef.current && engineRef.current.state === 'play') {
        engineRef.current.activateHoverboard();
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const engine = engineRef.current;
    if (!engine || engine.state !== 'play') return;
    if (!touchStartRef.current.time) return;

    const dx = e.clientX - touchStartRef.current.x;
    const dy = e.clientY - touchStartRef.current.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (Math.max(absX, absY) > 28) {
      touchStartRef.current.time = 0; // consume gesture
      if (absX > absY) {
        engine.moveLane(dx > 0 ? 1 : -1);
      } else {
        if (dy < 0) {
          engine.jump();
        } else {
          engine.slide();
        }
      }
    }
  };

  const handlePointerUp = () => {
    touchStartRef.current.time = 0;
  };

  // Actions
  const startGame = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setShowShop(false);
    setShowMissions(false);
    setShowAwards(false);
    setShowSettings(false);
    setIsNewBest(false);
    setLastStats(null);
    setDistMeters(0);
    setCombo(1);
    setComboRatio(0);
    engine.start();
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

  const handleSelectTheme = (themeId: ThemeId) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setTheme(themeId);
    setSelectedTheme(themeId);
    sounds.playLaneSwitch();
  };

  const handleSelectCharacter = (char: Character) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!char.unlocked && engine.totalRupees < char.cost) {
      sounds.playCrash();
      return;
    }

    if (!char.unlocked) {
      engine.totalRupees -= char.cost;
      char.unlocked = true;
      setTotalRupees(engine.totalRupees);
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
        ? upg.cost || 50
        : Math.round(upg.baseCost * Math.pow(upg.costMultiplier, upg.level - 1));

    const isMax = upg.id !== 'hoverboard_item' && upg.level >= upg.maxLevel;

    if (engine.totalRupees >= cost && !isMax) {
      engine.totalRupees -= cost;
      if (upg.id === 'hoverboard_item') {
        upg.count = (upg.count || 0) + 1;
      } else {
        upg.level += 1;
      }
      engine.saveData();
      sounds.playPowerup();
      setTotalRupees(engine.totalRupees);
      setUpgrades([...engine.upgrades]);
    } else {
      sounds.playCrash();
    }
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

  return (
    <div
      className="relative w-screen h-screen overflow-hidden select-none touch-none bg-slate-950 font-['Baloo_2'] text-white"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* 3D WebGL Mount Container (auto-falls back to 2D on older GPUs) + floating text overlay */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />
      <canvas ref={fxCanvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />

      {/* Flagship Arcade HUD (Active during play & pause) */}
      {gameState !== 'ready' && (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 sm:p-6 z-10">
          {/* Top Badges */}
          <div className="flex items-start justify-between pointer-events-auto gap-2">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                {/* Score */}
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-950/85 border-2 border-yellow-400/80 shadow-lg">
                  <span className="text-lg">⚡</span>
                  <span className="font-titan text-lg sm:text-xl text-yellow-300 tracking-wider">
                    {score}
                  </span>
                </div>

                {/* Distance */}
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/80 border border-sky-400/60 shadow-lg">
                  <span className="text-xs font-bold text-sky-300 uppercase">Dist</span>
                  <span className="font-titan text-base sm:text-lg text-white">
                    {distMeters}m
                  </span>
                </div>

                {/* Rupee Coins */}
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/85 border-2 border-amber-500/80 shadow-lg">
                  <span className="text-lg font-black text-amber-400">₹</span>
                  <span className="font-titan text-lg sm:text-xl text-amber-300 tracking-wider">
                    {coins}
                  </span>
                </div>
              </div>

              {/* Active Combo Streak Bar */}
              {combo > 1 && (
                <div
                  key={combo}
                  className="combo-badge-pop inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-amber-950/90 border border-yellow-300/80 shadow-lg"
                >
                  <span className="font-titan text-xs text-yellow-300 tracking-wider">
                    🔥 CLOSE CALL x{combo}
                  </span>
                  <div className="w-16 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-400 to-yellow-300 rounded-full"
                      style={{ width: `${comboRatio * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Clickable Hoverboard Quick Trigger Chip */}
              {gameState === 'play' && !activePowerups.hoverboard && (
                <button
                  onClick={() => {
                    engineRef.current?.activateHoverboard();
                    if (engineRef.current) setUpgrades([...engineRef.current.upgrades]);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-950/90 border border-emerald-400/80 text-xs font-titan text-emerald-200 active:scale-95 shadow-md"
                  title="Activate Hoverboard (H / Double Tap)"
                >
                  <span>🛹</span>
                  <span>
                    {upgrades.find((u) => u.id === 'hoverboard_item')?.count || 0}
                  </span>
                </button>
              )}

              {/* Multiplier Badge */}
              <div className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-amber-500 border border-yellow-200 font-titan text-sm text-yellow-100 shadow-md">
                {activePowerups.multiplier > 0 ? '4X' : '2X'}
              </div>

              {/* Pause Button */}
              {gameState === 'play' && (
                <button
                  onClick={togglePause}
                  className="w-10 h-10 rounded-full bg-slate-950/85 border-2 border-slate-500 flex items-center justify-center text-lg active:scale-95 shadow-md transition-transform"
                  title="Pause (Esc / P)"
                >
                  ⏸
                </button>
              )}
            </div>
          </div>

          {/* Animated Center Milestone / Mystery Box Banner Toast */}
          {banner && (
            <div className="flex justify-center -mt-4 pointer-events-none">
              <div
                key={banner.id}
                className="banner-toast px-5 py-2 rounded-full bg-slate-950/92 border-2 shadow-2xl font-titan text-sm sm:text-base tracking-wider uppercase"
                style={{ borderColor: banner.color, color: banner.color }}
              >
                {banner.text}
              </div>
            </div>
          )}

        {/* Center Notifications: Active Powerups & Hoverboard */}
        <div className="flex flex-col items-center gap-2">
          {/* Active Hoverboard Shield Alert */}
          {activePowerups.hoverboard && (
            <div className="hoverboard-active-banner px-4 py-1.5 rounded-full bg-emerald-700/90 border-2 border-emerald-300 text-emerald-100 font-titan text-xs sm:text-sm tracking-wider flex items-center gap-2 shadow-xl">
              <span>🛹</span>
              <span>TEJAS HOVERBOARD ACTIVE</span>
            </div>
          )}

          {/* Active Powerups Countdown Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {activePowerups.magnet > 0 && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-orange-500 text-xs text-orange-300 shadow">
                <span>🧲 Chumbak</span>
                <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-orange-500 rounded-full"
                    style={{ width: `${(activePowerups.magnet / 10) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {activePowerups.multiplier > 0 && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-yellow-500 text-xs text-yellow-300 shadow">
                <span>🪙 2X Sona</span>
                <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-yellow-400 rounded-full"
                    style={{ width: `${(activePowerups.multiplier / 10) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {activePowerups.boots > 0 && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-green-500 text-xs text-green-300 shadow">
                <span>👟 Super Boots</span>
                <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500 rounded-full"
                    style={{ width: `${(activePowerups.boots / 10) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {activePowerups.jetpack > 0 && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-sky-400 text-xs text-sky-300 shadow">
                <span>🚀 Jetpack</span>
                <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-400 rounded-full"
                    style={{ width: `${(activePowerups.jetpack / 7) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {activePowerups.shield > 0 && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-purple-400 text-xs text-purple-300 shadow">
                <span>🛡️ Shield</span>
                <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-400 rounded-full"
                    style={{ width: `${(activePowerups.shield / 12) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile On-Screen Virtual Controls */}
        {touchControlsEnabled && gameState === 'play' && (
          <div className="pointer-events-auto flex items-center justify-between pb-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => engineRef.current?.moveLane(-1)}
                className="w-14 h-14 rounded-2xl bg-slate-900/80 border-2 border-slate-600 active:bg-orange-600 flex items-center justify-center text-2xl font-bold shadow-lg"
              >
                ←
              </button>
              <button
                onClick={() => engineRef.current?.moveLane(1)}
                className="w-14 h-14 rounded-2xl bg-slate-900/80 border-2 border-slate-600 active:bg-orange-600 flex items-center justify-center text-2xl font-bold shadow-lg"
              >
                →
              </button>
            </div>

            {/* Quick Hoverboard Button */}
            <button
              onClick={() => engineRef.current?.activateHoverboard()}
              className="w-12 h-12 rounded-full bg-emerald-800/80 border-2 border-emerald-400 active:bg-emerald-600 flex items-center justify-center text-xl shadow-lg"
              title="Activate Hoverboard"
            >
              🛹
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={() => engineRef.current?.jump()}
                className="w-14 h-14 rounded-2xl bg-slate-900/80 border-2 border-slate-600 active:bg-blue-600 flex items-center justify-center text-2xl font-bold shadow-lg"
              >
                ↑
              </button>
              <button
                onClick={() => engineRef.current?.slide()}
                className="w-14 h-14 rounded-2xl bg-slate-900/80 border-2 border-slate-600 active:bg-blue-600 flex items-center justify-center text-2xl font-bold shadow-lg"
              >
                ↓
              </button>
            </div>
          </div>
          )}
        </div>
      )}

      {/* Floating Hero Start Stage — lets the live 3D railway world breathe! */}
      {gameState === 'ready' && !showShop && !showMissions && !showAwards && !showSettings && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
          {/* Top Bar: Best Score, Rank/AP & Rupee Vault */}
          <div className="flex items-center justify-between gap-2 pointer-events-auto">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/80 border border-yellow-400/50 shadow-lg">
                <span>👑</span>
                <span className="text-[11px] font-bold text-slate-300 uppercase">Best</span>
                <span className="font-titan text-sm sm:text-base text-yellow-300">{highScore}</span>
              </div>

              <button
                onClick={() => {
                  sounds.init();
                  setShowAwards(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/80 border border-sky-400/60 hover:border-yellow-300 transition-colors shadow-lg"
                title="View Rank & Trophies"
              >
                <span className="text-sm">{currentRank.badge}</span>
                <span className="text-[11px] font-bold text-sky-200 hidden sm:inline">
                  {currentRank.title}
                </span>
                <span className="font-titan text-xs sm:text-sm text-sky-300">{awardPoints} AP</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-950/80 border border-amber-500/60 shadow-lg">
                <span className="font-black text-amber-400">₹</span>
                <span className="font-titan text-base sm:text-lg text-amber-300">{totalRupees}</span>
              </div>
              <button
                onClick={() => {
                  sounds.init();
                  setShowSettings(true);
                }}
                className="w-10 h-10 rounded-full bg-slate-950/80 border border-slate-600 flex items-center justify-center text-base hover:border-yellow-400 transition-colors shadow-lg"
                title="Settings"
              >
                ⚙️
              </button>
            </div>
          </div>

          {/* Center-Upper Floating Title Crest */}
          <div className="text-center -mt-4 sm:-mt-10 pointer-events-none">
            <div className="inline-block px-3 py-0.5 mb-2 rounded-full bg-slate-950/70 border border-orange-400/50 text-[11px] font-bold tracking-[0.22em] text-orange-300 uppercase">
              Express Edition
            </div>
            <h1 className="hero-title-glow font-titan text-5xl sm:text-6xl text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-orange-500 tracking-wide leading-none">
              HIND SURFER
            </h1>
            <div className="max-w-[220px] mx-auto tiranga-strip mt-2 mb-1">
              <span />
              <span />
              <span />
            </div>
          </div>

          {/* Bottom Sleek Launch Dock */}
          <div className="hero-dock w-full max-w-lg mx-auto p-3.5 sm:p-4 rounded-3xl pointer-events-auto">
            {/* Theme Tabs (Live 3D Preview — 5 Weather Stations!) */}
            <div className="grid grid-cols-5 gap-1 mb-2.5">
              {THEME_LIST.map((theme) => {
                const isSelected = selectedTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    onClick={() => handleSelectTheme(theme.id)}
                    title={theme.name}
                    className={`py-1.5 px-1 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-0.5 ${
                      isSelected
                        ? 'border-sky-400 bg-sky-500/25 text-white font-bold shadow-md'
                        : 'border-slate-700/90 bg-slate-900/65 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    <span className="text-sm leading-none">{theme.emoji}</span>
                    <span className="text-[10px] font-bold truncate w-full">{theme.shortName}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Runner Grid (6 Characters with Perks!) */}
            <div className="grid grid-cols-3 gap-1.5 mb-2">
              {CHARACTERS.map((char) => {
                const isSelected = selectedCharacter.id === char.id;
                return (
                  <button
                    key={char.id}
                    onClick={() => handleSelectCharacter(char)}
                    title={char.perk}
                    className={`py-1 px-1.5 rounded-xl border text-left transition-all flex items-center gap-1.5 ${
                      isSelected
                        ? 'border-yellow-400 bg-yellow-500/20 text-white shadow-md'
                        : 'border-slate-700/90 bg-slate-900/60 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="text-base leading-none">{char.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold truncate">{char.name.split(' ')[0]}</div>
                      <div className="text-[9px] font-bold truncate text-amber-300">
                        {char.unlocked ? '✓' : `₹${char.cost}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="text-[10px] text-center text-sky-200/90 mb-2 truncate">
              {selectedCharacter.emoji} <span className="font-bold">{selectedCharacter.name}:</span> {selectedCharacter.perk}
            </div>

            <div className="grid grid-cols-3 gap-1.5 mb-3">
              {Object.values(DIFFICULTIES).map((diff) => {
                const isSelected = selectedDifficulty.id === diff.id;
                return (
                  <button
                    key={diff.id}
                    onClick={() => handleSelectDifficulty(diff.id)}
                    className={`py-1.5 px-1 rounded-lg border text-center text-[11px] font-bold transition-all ${
                      isSelected
                        ? 'border-orange-500 bg-orange-600/30 text-white'
                        : 'border-slate-700/90 bg-slate-900/55 text-slate-400 hover:text-white'
                    }`}
                  >
                    {diff.name}
                  </button>
                );
              })}
            </div>

            {/* Primary CTA + Quick Action Buttons */}
            <button
              onClick={startGame}
              style={{ color: '#0a0602' }}
              className="arcade-btn-primary w-full py-3 px-6 rounded-2xl font-titan text-xl tracking-wider uppercase flex items-center justify-center gap-2 mb-2.5"
            >
              <span>▶</span> PLAY • DAUDNA SHURU KARO
            </button>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => {
                  sounds.init();
                  setShowShop(true);
                }}
                className="arcade-btn-secondary py-2 px-2 rounded-xl font-bold text-[11px] text-white flex items-center justify-center gap-1"
              >
                <span>🛒</span> DUKAN
              </button>
              <button
                onClick={() => {
                  sounds.init();
                  setShowMissions(true);
                }}
                className="py-2 px-2 rounded-xl font-bold text-[11px] text-yellow-200 bg-purple-900/80 border border-purple-400/70 hover:bg-purple-800/80 transition-colors flex items-center justify-center gap-1"
              >
                <span>🎯</span> {missions.filter((m) => m.completed).length}/{missions.length} TASKS
              </button>
              <button
                onClick={() => {
                  sounds.init();
                  setShowAwards(true);
                }}
                className="py-2 px-2 rounded-xl font-bold text-[11px] text-amber-200 bg-amber-900/70 border border-amber-400/70 hover:bg-amber-800/80 transition-colors flex items-center justify-center gap-1"
              >
                <span>🏆</span> {awards.filter((a) => a.unlocked).length}/{awards.length} AWARDS
              </button>
            </div>

            <p className="text-[11px] text-slate-400 text-center mt-2">
              <span className="text-slate-200 font-semibold">← →</span> Lane •{' '}
              <span className="text-slate-200 font-semibold">↑</span> Jump •{' '}
              <span className="text-slate-200 font-semibold">↓</span> Slide •{' '}
              <span className="text-slate-200 font-semibold">H</span> Hoverboard
            </p>
          </div>
        </div>
      )}

      {/* Game Over Screen */}
      {gameState === 'over' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-slate-950/75">
          <div className="glass-panel w-full max-w-sm p-6 sm:p-7 rounded-3xl text-center relative animate-in fade-in zoom-in-95 duration-200">
            <h2 className="font-titan text-3xl sm:text-4xl text-rose-500 drop-shadow">
              💥 TAKRA GAYE!
            </h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            {isNewBest && (
              <div className="inline-block px-3 py-1 mb-4 rounded-full bg-yellow-500/20 border border-yellow-400 text-yellow-300 font-titan text-xs tracking-wider animate-bounce">
                🎉 NAYA HIGH SCORE!
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-700">
                <div className="text-xs font-bold text-slate-400">SCORE</div>
                <div className="font-titan text-2xl text-yellow-300">{score}</div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-900/80 border border-amber-600/40">
                <div className="text-xs font-bold text-amber-400">RUPEES</div>
                <div className="font-titan text-2xl text-amber-300">₹ {coins}</div>
              </div>
            </div>

            {lastStats && (
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="p-2 rounded-xl bg-slate-900/70 border border-slate-700/70">
                  <div className="text-[10px] font-bold text-sky-300">DISTANCE</div>
                  <div className="font-titan text-sm text-white">{lastStats.distance}m</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900/70 border border-slate-700/70">
                  <div className="text-[10px] font-bold text-yellow-300">CLOSE CALLS</div>
                  <div className="font-titan text-sm text-white">{lastStats.nearMisses}</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900/70 border border-slate-700/70">
                  <div className="text-[10px] font-bold text-orange-300">MAX COMBO</div>
                  <div className="font-titan text-sm text-white">x{lastStats.maxCombo}</div>
                </div>
              </div>
            )}

            <p className="text-sm text-slate-300 mb-5 font-medium">
              All-time Best: <strong className="text-yellow-400 font-titan">{highScore}</strong>
            </p>

            <button
              onClick={startGame}
              className="arcade-btn-primary w-full py-3.5 px-6 rounded-2xl font-titan text-xl tracking-wider text-white uppercase flex items-center justify-center gap-2 mb-3"
            >
              <span>🔄</span> PHIR SE DAUDO
            </button>

            <button
              onClick={returnToMenu}
              className="arcade-btn-secondary w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-1.5"
            >
              <span>🏠</span> MAIN MENU
            </button>
          </div>
        </div>
      )}

      {/* Pause Screen */}
      {gameState === 'pause' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-slate-950/75">
          <div className="glass-panel w-full max-w-sm p-6 sm:p-7 rounded-3xl text-center relative">
            <h2 className="font-titan text-3xl text-yellow-400">GAME PAUSED</h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>
            <p className="text-sm text-slate-300 mb-6 font-medium">
              Thoda aaram lo aur wapas daudo!
            </p>

            <button
              onClick={togglePause}
              className="arcade-btn-primary w-full py-3.5 px-6 rounded-2xl font-titan text-lg tracking-wider text-white uppercase flex items-center justify-center gap-2 mb-3"
            >
              <span>▶️</span> RESUME
            </button>

            <button
              onClick={returnToMenu}
              className="arcade-btn-secondary w-full py-2.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-1.5"
            >
              <span>🏠</span> MAIN MENU
            </button>
          </div>
        </div>
      )}

      {/* Station Dukan (Shop Modal) */}
      {showShop && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-none">
          <div className="glass-panel w-full max-w-md p-6 rounded-3xl relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setShowShop(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
            >
              ✕
            </button>

            <h2 className="font-titan text-2xl sm:text-3xl text-yellow-400">STATION DUKAN</h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            <div className="text-sm font-bold text-amber-300 mb-4 bg-amber-950/60 p-2 rounded-xl border border-amber-700/50 flex items-center justify-between">
              <span>Aapka Balance:</span>
              <span className="font-titan text-base">₹ {totalRupees}</span>
            </div>

            <div className="overflow-y-auto space-y-3 flex-1 pr-1">
              {upgrades.map((upg) => {
                const cost =
                  upg.id === 'hoverboard_item'
                    ? upg.cost || 50
                    : Math.round(upg.baseCost * Math.pow(upg.costMultiplier, upg.level - 1));

                const isMax = upg.id !== 'hoverboard_item' && upg.level >= upg.maxLevel;
                const canAfford = totalRupees >= cost;

                return (
                  <div
                    key={upg.id}
                    className="p-3 rounded-2xl bg-slate-900/80 border border-slate-700/80 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-800/80 border border-slate-600 flex items-center justify-center text-2xl">
                        {upg.icon}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-white">
                          {upg.name}{' '}
                          {upg.id === 'hoverboard_item'
                            ? `(${upg.count || 0})`
                            : `(Lvl ${upg.level})`}
                        </div>
                        <div className="text-xs text-slate-400">{upg.desc}</div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleBuyUpgrade(upg)}
                      disabled={isMax || !canAfford}
                      className={`px-3 py-2 rounded-xl font-titan text-xs whitespace-nowrap transition-all ${
                        isMax
                          ? 'bg-slate-800 text-slate-500 border border-slate-700'
                          : canAfford
                          ? 'arcade-btn-primary text-white'
                          : 'bg-slate-800 text-slate-400 border border-slate-700 opacity-60'
                      }`}
                    >
                      {isMax ? 'MAXED' : `₹ ${cost}`}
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
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80">
          <div className="glass-panel w-full max-w-md p-6 rounded-3xl relative">
            <button
              onClick={() => setShowMissions(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
            >
              ✕
            </button>

            <h2 className="font-titan text-2xl sm:text-3xl text-yellow-400">MISSIONS</h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            <div className="space-y-3 mb-5">
              {missions.map((m) => {
                const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                return (
                  <div
                    key={m.id}
                    className={`p-3 rounded-2xl border ${
                      m.completed
                        ? 'bg-emerald-950/50 border-emerald-400/70'
                        : 'bg-slate-900/80 border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2 font-bold text-sm text-white">
                        <span>{m.icon}</span>
                        <span>{m.label}</span>
                      </div>
                      <span className="text-xs font-titan text-amber-300">
                        {m.completed ? 'CLAIMED ✓' : `+₹${m.reward}`}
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

            {missions.every((m) => m.completed) ? (
              <button
                onClick={() => engineRef.current?.resetMissions()}
                className="arcade-btn-primary w-full py-2.5 rounded-xl font-titan text-sm text-black"
              >
                🔄 NEW MISSIONS
              </button>
            ) : (
              <button
                onClick={() => setShowMissions(false)}
                className="arcade-btn-secondary w-full py-2.5 rounded-xl font-titan text-sm text-white"
              >
                BACK TO TRACK
              </button>
            )}
          </div>
        </div>
      )}

      {/* Awards & Trophies Modal */}
      {showAwards && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85">
          <div className="glass-panel w-full max-w-md p-6 rounded-3xl relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setShowAwards(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
            >
              ✕
            </button>

            <h2 className="font-titan text-2xl sm:text-3xl text-yellow-400">AWARDS & RANK</h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            {/* Rank Progress Card */}
            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-sky-400/60 mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{currentRank.badge}</span>
                  <div>
                    <div className="font-titan text-base text-white">{currentRank.title}</div>
                    <div className="text-[11px] text-sky-300 font-bold">{awardPoints} Award Points (AP)</div>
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
              {!nextRank && (
                <div className="text-[11px] text-yellow-300 font-bold text-center mt-1">
                  👑 MAX RANK ACHIEVED!
                </div>
              )}
            </div>

            {/* Trophy Cards List */}
            <div className="overflow-y-auto space-y-2.5 flex-1 pr-1 mb-4">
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
                        +{a.points} AP · +₹{a.rupees}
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
                    {a.unlocked ? 'UNLOCKED ✓' : 'LOCKED'}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowAwards(false)}
              className="arcade-btn-secondary w-full py-2.5 rounded-xl font-titan text-sm text-white"
            >
              BACK TO TRACK
            </button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-none">
          <div className="glass-panel w-full max-w-sm p-6 rounded-3xl relative">
            <button
              onClick={() => setShowSettings(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
            >
              ✕
            </button>

            <h2 className="font-titan text-2xl text-yellow-400">SETTINGS</h2>
            <div className="tiranga-strip">
              <span />
              <span />
              <span />
            </div>

            <div className="space-y-4 mb-6">
              {/* Sound Effects */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-700">
                <span className="font-medium text-sm">🔊 Sound Effects</span>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => {
                    sounds.init();
                    sounds.soundEnabled = e.target.checked;
                    setSoundEnabled(e.target.checked);
                  }}
                  className="w-5 h-5 accent-orange-500 cursor-pointer"
                />
              </div>

              {/* Desi Dholak Music */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-700">
                <span className="font-medium text-sm">🪘 Desi Dholak Beats</span>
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
              </div>

              {/* On-Screen Touch Buttons */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-700">
                <span className="font-medium text-sm">📱 On-Screen Touch Buttons</span>
                <input
                  type="checkbox"
                  checked={touchControlsEnabled}
                  onChange={(e) => setTouchControlsEnabled(e.target.checked)}
                  className="w-5 h-5 accent-orange-500 cursor-pointer"
                />
              </div>
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="arcade-btn-primary w-full py-2.5 rounded-xl font-titan text-sm text-white"
            >
              THEEK HAI (DONE)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
