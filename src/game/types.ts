export type CharacterAccessory =
  | 'cap'
  | 'beanie'
  | 'bandana'
  | 'visor'
  | 'headband'
  | 'headphones'
  | 'ninja_mask'
  | 'pilot_goggles'
  | 'welder_goggles'
  | 'star_mic'
  | 'astro_helmet'
  | 'hood'
  | 'knight_crest'
  | 'crown'
  | 'akansha_supreme';

export interface CharacterStats {
  speed: number;  // 1 - 10
  jump: number;   // 1 - 10
  magnet: number; // 1 - 10
}

export interface Character {
  id: string;
  name: string;
  subtitle: string;
  shirtColor: string;
  accentColor: string;
  capColor: string;
  pantColor: string;
  skinColor: string;
  hairColor: string;
  shoeColor: string;
  accessory: CharacterAccessory;
  cost: number;
  unlocked: boolean;
  perk: string;
  stats: CharacterStats;
  isSupreme?: boolean;
}

export type TrainId =
  | 'city_metro'
  | 'bullet_train'
  | 'cargo_freight'
  | 'steam_loco'
  | 'double_decker'
  | 'neon_maglev'
  | 'royal_gold'
  | 'military_armored'
  | 'hazard_tanker'
  | 'solar_hypertrain';

export interface TrainConfig {
  id: TrainId;
  name: string;
  subtitle: string;
  category: string;
  speedRating: number; // 1 - 10
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  roofColor: string;
  glowColor: string;
  lengthFactor: number;
  heightFactor: number;
}

export type WeatherId =
  | 'sunny_day'
  | 'monsoon_rain'
  | 'thunderstorm'
  | 'winter_fog'
  | 'arctic_blizzard'
  | 'desert_sandstorm'
  | 'neon_night'
  | 'autumn_leaves'
  | 'volcanic_ash'
  | 'aurora_borealis'
  | 'blood_moon'
  | 'rainbow_mist'
  | 'acid_rain'
  | 'cherry_blossom'
  | 'cosmic_starfall';

export type WeatherParticleMode =
  | 'clear'
  | 'rain'
  | 'thunder'
  | 'fog'
  | 'snow'
  | 'sand'
  | 'neon'
  | 'leaves'
  | 'embers'
  | 'aurora'
  | 'blood'
  | 'rainbow'
  | 'acid'
  | 'petals'
  | 'cosmic';

export type ThemeId = WeatherId;

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra';

export interface WeatherConfig {
  id: WeatherId;
  name: string;
  shortName: string;
  stationName: string;
  mood: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogHex: number;
  fogDensity: number;
  sunHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  dirColorHex: number;
  dirIntensity: number;
  groundHex: number;
  ballastHex: number;
  ballastRoughness: number;
  buildingPalette: number[];
  particleMode: WeatherParticleMode;
  wetRails: boolean;
  ambience: 'none' | 'rain' | 'wind' | 'thunder' | 'cosmic';
  swatchColors: [string, string, string];
  exposure: number;
}

export type ThemeConfig = WeatherConfig;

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

export interface Award {
  id: string;
  name: string;
  desc: string;
  icon: string;
  points: number;
  rupees: number;
  unlocked: boolean;
}

export type MissionMetric =
  | 'coins'
  | 'nearmiss'
  | 'dist'
  | 'sky_coins'
  | 'sky_rings'
  | 'jumps'
  | 'slides'
  | 'powerups'
  | 'trains_dodged'
  | 'diamonds'
  | 'level'
  | 'combo';

export interface Mission {
  id: string;
  metric?: MissionMetric;
  label: string;
  target: number;
  progress: number;
  reward: number;
  completed: boolean;
  icon: string;
}

export type WorldZoneId =
  | 'delhi_central'
  | 'konkan_coast'
  | 'thar_desert'
  | 'himalayan_pass'
  | 'mumbai_harbour';

export interface WorldZoneConfig {
  id: WorldZoneId;
  levelMin: number;
  name: string;
  hindiName: string;
  stationCode: string;
  tagline: string;
  bannerColor: string;
  groundHex: number;
  ballastHex: number;
  fogTintHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  dirTintHex: number;
  waterVisible: boolean;
  waterHex: number;
  mountainHex: number;
  snowCaps: boolean;
  foliageKind: 'broadleaf' | 'palm' | 'cactus' | 'pine' | 'city_light';
  buildingPalette: number[];
  buildingOpacity: number; // lower = open vista with sparse landmarks
  skylineTint: number;
  accentHex: number;
  nightBias: number; // 0 = day, 1 = night atmosphere boost
  lowObstacleName: string;
  highObstacleName: string;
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
  level?: number;
  zoneName?: string;
  skyCoins?: number;
  skyRings?: number;
  trainsDodged?: number;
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
  | 'mystery'
  | 'skyring';

export interface GameObject {
  t: GameObjectType;
  l: number; // lane: -1 (left), 0 (center), 1 (right)
  z: number; // distance ahead
  len: number; // length
  y?: number; // optional elevation for jump-arc coins
  d?: number; // collected / destroyed
  nm?: number; // near-miss already awarded
  pb?: number; // pass-by audio/shake triggered
  c?: number; // color variant
  variant?: number; // level/zone-specific real-world obstacle variant (0..4)
  trainId?: TrainId;
  trainType?: string;
  speedBonus?: number;
  pType?: 'magnet' | 'multiplier' | 'boots' | 'jetpack' | 'shield';
  icon?: string;
  color?: string;
}
