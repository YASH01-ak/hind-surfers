import { Award, Character, Difficulty, ThemeConfig, ThemeId, Upgrade } from './types';

export const THEMES: Record<ThemeId, ThemeConfig> = {
  delhi: {
    id: 'delhi',
    name: 'Sunset Delhi',
    shortName: 'Delhi',
    stationName: 'DELHI JN',
    emoji: '🕌',
    skyTop: '#16112e',
    skyMid: '#8f3b4a',
    skyHorizon: '#f8cc82',
    fogHex: 0xdd8f5c,
    fogCss: 'rgba(232,148,92,',
    sunColor: '#fff6d6',
    sunHex: 0xffe4a8,
    hemiSkyHex: 0x88aad9,
    hemiGroundHex: 0x5c3c2a,
    dirColorHex: 0xffd6a0,
    dirIntensity: 3.0,
    buildingPalette: [0xc99156, 0xb85f70, 0x3b8c87, 0xc77757, 0x7961a3, 0xcfa958],
    buildingCss: [
      { front: '#b88246', side: '#7d502a', rim: '#f2c179' },
      { front: '#a84f63', side: '#6e2e40', rim: '#e8958a' },
      { front: '#347d7a', side: '#205254', rim: '#8fc9b8' },
      { front: '#b56a4e', side: '#753f2f', rim: '#efb084' },
      { front: '#6d5594', side: '#443361', rim: '#c4a6d8' },
      { front: '#be9a4c', side: '#7d622d', rim: '#f5d88e' }
    ],
    weather: 'kites',
    wetRails: false,
    bunting: false
  },
  mumbai: {
    id: 'mumbai',
    name: 'Monsoon Mumbai',
    shortName: 'Mumbai',
    stationName: 'MUMBAI CST',
    emoji: '🌧️',
    skyTop: '#0d1b2a',
    skyMid: '#1f445c',
    skyHorizon: '#6da2b8',
    fogHex: 0x588598,
    fogCss: 'rgba(92,138,158,',
    sunColor: '#d9f0fa',
    sunHex: 0xcbe8f5,
    hemiSkyHex: 0x8cb8d6,
    hemiGroundHex: 0x263844,
    dirColorHex: 0xbddff2,
    dirIntensity: 2.3,
    buildingPalette: [0x4c6b78, 0x3a7a6e, 0x8d8270, 0x5c6678, 0x3d5c66, 0x6f7f7e],
    buildingCss: [
      { front: '#4f6e7c', side: '#2a3d47', rim: '#8ecae6' },
      { front: '#3f7d72', side: '#224743', rim: '#90e0ef' },
      { front: '#877d6c', side: '#4a4339', rim: '#cbd5e1' },
      { front: '#5a6578', side: '#2e3542', rim: '#94a3b8' },
      { front: '#3f5f6b', side: '#21343d', rim: '#7ec4cf' },
      { front: '#667a7d', side: '#354346', rim: '#a9d6e5' }
    ],
    weather: 'rain',
    wetRails: true,
    bunting: false
  },
  fiesta: {
    id: 'fiesta',
    name: 'Fiesta Nights',
    shortName: 'Fiesta',
    stationName: 'FIESTA JN',
    emoji: '🎉',
    skyTop: '#1b1145',
    skyMid: '#b5179e',
    skyHorizon: '#ffb703',
    fogHex: 0xc8649e,
    fogCss: 'rgba(204,102,158,',
    sunColor: '#ffe9a8',
    sunHex: 0xffe066,
    hemiSkyHex: 0xff8fab,
    hemiGroundHex: 0x3a1c5c,
    dirColorHex: 0xffd166,
    dirIntensity: 3.1,
    buildingPalette: [0xe63946, 0xff9f1c, 0x2ec4b6, 0xf15bb5, 0x00bbf9, 0xfee440],
    buildingCss: [
      { front: '#d63e4a', side: '#801c2a', rim: '#ffd166' },
      { front: '#eb8f1c', side: '#8c4c08', rim: '#ffe08a' },
      { front: '#21b0a3', side: '#115e5d', rim: '#80ffdb' },
      { front: '#d94fa0', side: '#7d205e', rim: '#ff9ebb' },
      { front: '#00a3dc', side: '#055482', rim: '#90e0ef' },
      { front: '#e8c426', side: '#8c6d0a', rim: '#fff3b0' }
    ],
    weather: 'confetti',
    wetRails: false,
    bunting: true
  },
  himalaya: {
    id: 'himalaya',
    name: 'Himalaya Snow',
    shortName: 'Snow',
    stationName: 'SHIMLA JN',
    emoji: '❄️',
    skyTop: '#0b2545',
    skyMid: '#3a7ca5',
    skyHorizon: '#e0f2fe',
    fogHex: 0xb7d9ee,
    fogCss: 'rgba(183,217,238,',
    sunColor: '#ffffff',
    sunHex: 0xf0f9ff,
    hemiSkyHex: 0xe0f2fe,
    hemiGroundHex: 0x475569,
    dirColorHex: 0xf8fafc,
    dirIntensity: 2.8,
    buildingPalette: [0x64748b, 0x475569, 0x94a3b8, 0x3b82f6, 0x5b6b7c, 0xcbd5e1],
    buildingCss: [
      { front: '#7c93a8', side: '#465868', rim: '#ffffff' },
      { front: '#5f768c', side: '#334454', rim: '#e0f2fe' },
      { front: '#9fb4c7', side: '#5a6e80', rim: '#ffffff' },
      { front: '#517da6', side: '#2b4763', rim: '#bae6fd' },
      { front: '#6c8094', side: '#3a4b5c', rim: '#f8fafc' },
      { front: '#b4c6d6', side: '#6b7d8e', rim: '#ffffff' }
    ],
    weather: 'snow',
    wetRails: true,
    bunting: false
  },
  cyber: {
    id: 'cyber',
    name: 'Neon Night',
    shortName: 'Neon',
    stationName: 'CYBER JN',
    emoji: '⚡',
    skyTop: '#050114',
    skyMid: '#240046',
    skyHorizon: '#00f5d4',
    fogHex: 0x480ca8,
    fogCss: 'rgba(72,12,168,',
    sunColor: '#00f5d4',
    sunHex: 0xf72585,
    hemiSkyHex: 0x00f5d4,
    hemiGroundHex: 0x3a0ca3,
    dirColorHex: 0xf72585,
    dirIntensity: 2.7,
    buildingPalette: [0x1f1147, 0x3a0ca3, 0x480ca8, 0x162447, 0x560bad, 0x0f3460],
    buildingCss: [
      { front: '#1b1145', side: '#0b0624', rim: '#00f5d4' },
      { front: '#2c125c', side: '#150733', rim: '#f72585' },
      { front: '#152a5c', side: '#091433', rim: '#4cc9f0' },
      { front: '#3c096c', side: '#1b0236', rim: '#ff9e00' },
      { front: '#1c2541', side: '#0b132b', rim: '#72efdd' },
      { front: '#240046', side: '#10002b', rim: '#f15bb5' }
    ],
    weather: 'neon',
    wetRails: true,
    bunting: false
  }
};

export const THEME_LIST: ThemeConfig[] = [
  THEMES.delhi,
  THEMES.mumbai,
  THEMES.fiesta,
  THEMES.himalaya,
  THEMES.cyber
];

export const DEFAULT_AWARDS: Award[] = [
  { id: 'first_run', name: 'Track Debut', desc: 'Complete your first sprint', icon: '🥉', points: 100, rupees: 50, unlocked: false },
  { id: 'coin_100', name: 'Rupee Baron', desc: 'Reach ₹100 total rupees', icon: '💰', points: 200, rupees: 80, unlocked: false },
  { id: 'close_5', name: 'Daredevil', desc: 'Pull off 5 Close Calls in one run', icon: '⚡', points: 300, rupees: 120, unlocked: false },
  { id: 'jet_pilot', name: 'Sky Pilot', desc: 'Fly with the Jetpack power-up', icon: '🚀', points: 250, rupees: 100, unlocked: false },
  { id: 'diamond_gem', name: 'Gem Hunter', desc: 'Collect a rare Diamond Star', icon: '💎', points: 350, rupees: 150, unlocked: false },
  { id: 'legend_1000', name: 'Express Legend', desc: 'Sprint 1,000 meters in one run', icon: '👑', points: 500, rupees: 250, unlocked: false }
];

export const RANKS = [
  { min: 0, title: 'Rookie Runner', badge: '🎫' },
  { min: 200, title: 'Track Sprinter', badge: '⚡' },
  { min: 550, title: 'Express Pro', badge: '🚆' },
  { min: 1000, title: 'Vande Captain', badge: '🏆' },
  { min: 1600, title: 'Railway Legend', badge: '👑' }
];

export const CHARACTERS: Character[] = [
  {
    id: 'veer',
    name: 'Veer',
    subtitle: 'The Railway Surfer',
    emoji: '🏃‍♂️',
    shirtColor: '#ff9933',
    capColor: '#138808',
    pantColor: '#f4ede2',
    cost: 0,
    unlocked: true,
    perk: 'Classic balanced speed'
  },
  {
    id: 'ananya',
    name: 'Ananya',
    subtitle: 'Techie Runner',
    emoji: '👩‍💻',
    shirtColor: '#06b6d4',
    capColor: '#ec4899',
    pantColor: '#1e1b4b',
    cost: 150,
    unlocked: false,
    perk: '+20% Rupee Magnet range'
  },
  {
    id: 'sheru',
    name: 'Sheru',
    subtitle: 'Desi Pahalwan',
    emoji: '🦁',
    shirtColor: '#dc2626',
    capColor: '#f59e0b',
    pantColor: '#fef08a',
    cost: 350,
    unlocked: false,
    perk: 'Longer super slide duration'
  },
  {
    id: 'babu',
    name: 'Babu Bhaiya',
    subtitle: 'Dhoti King',
    emoji: '🧔',
    shirtColor: '#eab308',
    capColor: '#ffffff',
    pantColor: '#ffffff',
    cost: 600,
    unlocked: false,
    perk: '+20% Score points multiplier'
  },
  {
    id: 'rani',
    name: 'Rani',
    subtitle: 'Royal Sprinter',
    emoji: '👸',
    shirtColor: '#ec4899',
    capColor: '#facc15',
    pantColor: '#fdf2f8',
    cost: 250,
    unlocked: false,
    perk: '+5 bonus ₹ on Milestones & Gems'
  },
  {
    id: 'vikram',
    name: 'Vikram-X',
    subtitle: 'Cyber Striker',
    emoji: '🤖',
    shirtColor: '#00f5d4',
    capColor: '#f72585',
    pantColor: '#1e1b4b',
    cost: 850,
    unlocked: false,
    perk: 'Starts every run with Shield Bubble!'
  }
];

export const DIFFICULTIES: Record<string, Difficulty> = {
  easy: {
    id: 'easy',
    name: 'Passenger',
    speedBase: 15,
    speedMax: 26,
    accel: 0.0028,
    trainSpeed: 6,
    multi: 1.0,
    desc: 'Slow & easy dodging'
  },
  normal: {
    id: 'normal',
    name: 'Express',
    speedBase: 18,
    speedMax: 33,
    accel: 0.0042,
    trainSpeed: 9,
    multi: 1.25,
    desc: 'Classic Indian railway rush'
  },
  hard: {
    id: 'hard',
    name: 'Vande Bharat',
    speedBase: 22,
    speedMax: 42,
    accel: 0.0065,
    trainSpeed: 14,
    multi: 1.6,
    desc: 'Fast & lightning reflexes'
  }
};

export const UPGRADES: Upgrade[] = [
  {
    id: 'magnet_upgrade',
    name: 'Chumbak Magnet',
    desc: 'Pulls nearby rupees towards you automatically',
    icon: '🧲',
    level: 1,
    maxLevel: 5,
    baseCost: 80,
    costMultiplier: 1.8
  },
  {
    id: 'multiplier_upgrade',
    name: '2X Sona Booster',
    desc: 'Doubles all score and rupee coin rewards',
    icon: '🪙',
    level: 1,
    maxLevel: 5,
    baseCost: 100,
    costMultiplier: 2.0
  },
  {
    id: 'boots_upgrade',
    name: 'Super Jump Boots',
    desc: 'Leap extra high above oncoming express trains',
    icon: '👟',
    level: 1,
    maxLevel: 5,
    baseCost: 120,
    costMultiplier: 2.0
  },
  {
    id: 'hoverboard_item',
    name: 'Tejas Hoverboard',
    desc: 'Double tap or press H for 1 crash shield protection!',
    icon: '🛹',
    level: 1,
    maxLevel: 99,
    baseCost: 50,
    costMultiplier: 1,
    count: 2,
    cost: 50
  }
];
