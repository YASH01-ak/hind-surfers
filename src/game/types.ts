export interface Character {
  id: string;
  name: string;
  subtitle: string;
  emoji: string;
  shirtColor: string;
  capColor: string;
  pantColor: string;
  cost: number;
  unlocked: boolean;
  perk: string;
}

export interface Difficulty {
  id: 'easy' | 'normal' | 'hard';
  name: string;
  speedBase: number;
  speedMax: number;
  accel: number;
  trainSpeed: number;
  multi: number;
  desc: string;
}

export interface Upgrade {
  id: string;
  name: string;
  desc: string;
  icon: string;
  level: number;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  count?: number;
  cost?: number;
}

export interface PowerupState {
  magnet: number;
  multiplier: number;
  boots: number;
  jetpack: number;
  shield: number;
  hoverboard: boolean;
}

export type ThemeId = 'delhi' | 'mumbai' | 'fiesta' | 'himalaya' | 'cyber';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  shortName: string;
  stationName: string;
  emoji: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogHex: number;
  fogCss: string;
  sunColor: string;
  sunHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  dirColorHex: number;
  dirIntensity: number;
  buildingPalette: number[];
  buildingCss: Array<{ front: string; side: string; rim: string }>;
  weather: 'kites' | 'rain' | 'confetti' | 'snow' | 'neon';
  wetRails: boolean;
  bunting: boolean;
}

export interface Award {
  id: string;
  name: string;
  desc: string;
  icon: string;
  points: number;
  rupees: number;
  unlocked: boolean;
}

export interface Mission {
  id: string;
  label: string;
  target: number;
  progress: number;
  reward: number;
  completed: boolean;
  icon: string;
}

export interface RunStats {
  distance: number;
  nearMisses: number;
  maxCombo: number;
  combo: number;
  comboTimer: number;
  passedBest: boolean;
  flashAlpha: number;
  flashColor: string;
}

export type GameObjectType =
  | 'train'
  | 'low'
  | 'high'
  | 'signal'
  | 'coin'
  | 'diamond'
  | 'spring'
  | 'powerup'
  | 'mystery';

export interface GameObject {
  t: GameObjectType;
  l: number; // lane: -1 (left), 0 (center), 1 (right)
  z: number; // distance ahead
  len: number; // length
  y?: number; // optional elevation for jump-arc coins
  d?: number; // collected / destroyed
  nm?: number; // near-miss already awarded
  c?: number; // color variant
  trainType?: 'vande_bharat' | 'rajdhani';
  speedBonus?: number;
  pType?: 'magnet' | 'multiplier' | 'boots' | 'jetpack' | 'shield';
  icon?: string;
  color?: string;
}
