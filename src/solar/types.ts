export type GameState = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type BiomeId = 'GOLDEN_MESA' | 'TWILIGHT_GORGE' | 'COBALT_NOON';

export type LiveryId =
  | 'ALPINE_WHITE'
  | 'SOLAR_COPPER'
  | 'STEALTH_OBSIDIAN'
  | 'CRIMSON_APEX'
  | 'AURORA_CHROME'
  | 'PHANTOM_GOLD';

export type CameraMode = 'CHASE' | 'LOW_WING';

export type GameMode = 'ENDLESS' | 'SOLAR_RUSH' | 'HYPER_MACH' | 'APEX_OVERDRIVE';

export interface GameModeSpec {
  id: GameMode;
  label: string;
  shortLabel: string;
  description: string;
  payoutLabel: string;
  creditMultiplier: number;
  scoreMultiplier: number;
  requirementLabel?: string;
  premiumOnly?: boolean;
}

export const GAME_MODE_SPECS: Record<GameMode, GameModeSpec> = {
  ENDLESS: {
    id: 'ENDLESS',
    label: 'Endless Drift',
    shortLabel: 'Endless',
    description: 'Classic infinite canyon run with progressive speed & rising hull wear.',
    payoutLabel: '1.0× SC',
    creditMultiplier: 1.0,
    scoreMultiplier: 1.0,
  },
  SOLAR_RUSH: {
    id: 'SOLAR_RUSH',
    label: 'Solar Rush (90s)',
    shortLabel: 'Rush 90s',
    description: 'Beat the clock! Solar rings +4s, Sky rings +7s, Near misses +2s.',
    payoutLabel: '1.3× SC',
    creditMultiplier: 1.3,
    scoreMultiplier: 1.25,
    requirementLabel: 'Requires 3+ Upgrades, New Plane, or VIP',
  },
  HYPER_MACH: {
    id: 'HYPER_MACH',
    label: 'Hyper Mach',
    shortLabel: 'Hyper',
    description: 'High-velocity start (460+ km/h) for elite reflexes & boosted payouts.',
    payoutLabel: '1.65× SC',
    creditMultiplier: 1.65,
    scoreMultiplier: 1.55,
    requirementLabel: 'Requires 8+ Upgrades, Any Premium Plane ($3.99+), or VIP',
  },
  APEX_OVERDRIVE: {
    id: 'APEX_OVERDRIVE',
    label: 'Apex Overdrive',
    shortLabel: 'Apex VIP',
    description: 'Blistering 540+ km/h sovereign circuit with huge SC & score multipliers.',
    payoutLabel: '2.5× SC',
    creditMultiplier: 2.5,
    scoreMultiplier: 2.2,
    requirementLabel: 'Exclusive: $5.99+ Premium Plane (Manta / Seraph / Valhalla)',
    premiumOnly: true,
  },
};

export const GAME_MODE_ORDER: GameMode[] = [
  'ENDLESS',
  'SOLAR_RUSH',
  'HYPER_MACH',
  'APEX_OVERDRIVE',
];

export interface CraftUpgrades {
  nitro: number; // 0..5
  shield: number; // 0..3
  magnet: number; // 0..5
  handling: number; // 0..5
}

export interface RunReport {
  score: number;
  distance: number;
  peakSpeedKmh: number;
  ringsPassed: number;
  nearMisses: number;
  shardsCollected: number;
  creditsEarned: number;
  hullDamage: number;
  impactsTaken: number;
  livery: LiveryId;
}

export interface BiomePreset {
  id: BiomeId;
  label: string;
  swatch: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunColor: string;
  fogColor: number;
  fogDensity: number;
  keyLightColor: number;
  keyLightIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  rimLightColor: number;
  sandTint: number;
  ringColor: number;
  accentHex: string;
}

export interface LiveryPreset {
  id: LiveryId;
  label: string;
  tier: 'Starter' | 'Rare' | 'Epic' | 'VIP';
  priceCredits: number;
  passIncluded?: boolean;
  swatch: string;
  primaryColor: number;
  primaryRoughness: number;
  primaryMetalness: number;
  secondaryColor: number;
  trimColor: number;
  trimMetalness: number;
  canopyColor: number;
  engineColor: number;
}

export interface CalloutEvent {
  id: number;
  label: string;
  points: string;
  tone: 'amber' | 'cyan' | 'emerald' | 'rose';
}

export interface HudState {
  gameState: GameState;
  score: number;
  highScore: number;
  distance: number;
  speedKmh: number;
  peakSpeedKmh: number;
  boost: number; // 0 to 100
  isBoosting: boolean;
  shields: number;
  maxShields: number;
  combo: number;
  maxCombo: number;
  comboTimer: number; // 0 to 1
  ringsPassed: number;
  nearMisses: number;
  shardsCollected: number;
  creditsEarnedRun: number;
  reviveUsedThisRun: boolean;
  freeRevivesRemaining: number;
  powerRating: number;
  creditMult: number;
  gameMode: GameMode;
  timeRemaining: number; // used in SOLAR_RUSH mode
  overdriveTimer: number; // seconds left of Overdrive Headstart
  endReason: 'SHIELDS' | 'TIME' | null;
  sector: number;
  biome: BiomeId;
  livery: LiveryId;
  cameraMode: CameraMode;
  autoBiome: boolean;
  webglError: string | null;
  hitFlash: number;
}

export const BIOME_PRESETS: Record<BiomeId, BiomePreset> = {
  GOLDEN_MESA: {
    id: 'GOLDEN_MESA',
    label: 'Golden Mesa',
    swatch: '#F59E0B',
    skyTop: '#1A2444',
    skyMid: '#7C3E4A',
    skyHorizon: '#F4A261',
    sunColor: '#FFE8B6',
    fogColor: 0xd98a5f,
    fogDensity: 0.0046,
    keyLightColor: 0xffd29d,
    keyLightIntensity: 2.9,
    hemiSkyColor: 0x6b8cae,
    hemiGroundColor: 0x8f4729,
    hemiIntensity: 1.05,
    rimLightColor: 0x38bdf8,
    sandTint: 0xd98e62,
    ringColor: 0x2dd4bf,
    accentHex: '#F59E0B',
  },
  TWILIGHT_GORGE: {
    id: 'TWILIGHT_GORGE',
    label: 'Twilight Gorge',
    swatch: '#E11D48',
    skyTop: '#0B1026',
    skyMid: '#3B1D4A',
    skyHorizon: '#D96073',
    sunColor: '#FFC2B4',
    fogColor: 0x432347,
    fogDensity: 0.0052,
    keyLightColor: 0xffa69e,
    keyLightIntensity: 2.4,
    hemiSkyColor: 0x5c6bc0,
    hemiGroundColor: 0x3d1c2e,
    hemiIntensity: 0.95,
    rimLightColor: 0xf59e0b,
    sandTint: 0x8a4d5c,
    ringColor: 0xfbbf24,
    accentHex: '#FB7185',
  },
  COBALT_NOON: {
    id: 'COBALT_NOON',
    label: 'Cobalt Noon',
    swatch: '#0EA5E9',
    skyTop: '#104B7A',
    skyMid: '#4A9CC7',
    skyHorizon: '#E9DFC8',
    sunColor: '#FFF7E0',
    fogColor: 0xc9c6b8,
    fogDensity: 0.0042,
    keyLightColor: 0xfff1d6,
    keyLightIntensity: 3.1,
    hemiSkyColor: 0x8fd3f4,
    hemiGroundColor: 0x9c6e44,
    hemiIntensity: 1.2,
    rimLightColor: 0xf59e0b,
    sandTint: 0xe3b888,
    ringColor: 0x06b6d4,
    accentHex: '#0EA5E9',
  },
};

export const BIOME_ORDER: BiomeId[] = ['GOLDEN_MESA', 'TWILIGHT_GORGE', 'COBALT_NOON'];

export const LIVERY_PRESETS: Record<LiveryId, LiveryPreset> = {
  ALPINE_WHITE: {
    id: 'ALPINE_WHITE',
    label: 'Alpine White',
    tier: 'Starter',
    priceCredits: 0,
    swatch: '#F1F5F9',
    primaryColor: 0xf1f5f9,
    primaryRoughness: 0.24,
    primaryMetalness: 0.25,
    secondaryColor: 0x1e293b,
    trimColor: 0xd97706,
    trimMetalness: 0.85,
    canopyColor: 0x0e2a3d,
    engineColor: 0x38bdf8,
  },
  SOLAR_COPPER: {
    id: 'SOLAR_COPPER',
    label: 'Solar Copper',
    tier: 'Rare',
    priceCredits: 14000,
    swatch: '#D97706',
    primaryColor: 0xc86428,
    primaryRoughness: 0.22,
    primaryMetalness: 0.82,
    secondaryColor: 0x1c1917,
    trimColor: 0xfef08a,
    trimMetalness: 0.9,
    canopyColor: 0x10202e,
    engineColor: 0x2dd4bf,
  },
  STEALTH_OBSIDIAN: {
    id: 'STEALTH_OBSIDIAN',
    label: 'Obsidian',
    tier: 'Rare',
    priceCredits: 22000,
    swatch: '#334155',
    primaryColor: 0x1e2430,
    primaryRoughness: 0.36,
    primaryMetalness: 0.65,
    secondaryColor: 0x0f172a,
    trimColor: 0xf43f5e,
    trimMetalness: 0.72,
    canopyColor: 0x2b1322,
    engineColor: 0xf59e0b,
  },
  CRIMSON_APEX: {
    id: 'CRIMSON_APEX',
    label: 'Crimson Apex',
    tier: 'Epic',
    priceCredits: 36000,
    swatch: '#DC2626',
    primaryColor: 0xb91c1c,
    primaryRoughness: 0.2,
    primaryMetalness: 0.72,
    secondaryColor: 0x18181b,
    trimColor: 0xf8fafc,
    trimMetalness: 0.88,
    canopyColor: 0x091926,
    engineColor: 0x38bdf8,
  },
  AURORA_CHROME: {
    id: 'AURORA_CHROME',
    label: 'Aurora Chrome',
    tier: 'Epic',
    priceCredits: 55000,
    swatch: '#2DD4BF',
    primaryColor: 0x99f6e4,
    primaryRoughness: 0.14,
    primaryMetalness: 0.94,
    secondaryColor: 0x132030,
    trimColor: 0x818cf8,
    trimMetalness: 0.9,
    canopyColor: 0x1e1b4b,
    engineColor: 0x2dd4bf,
  },
  PHANTOM_GOLD: {
    id: 'PHANTOM_GOLD',
    label: 'Phantom Gold',
    tier: 'VIP',
    priceCredits: 0,
    passIncluded: true,
    swatch: '#FACC15',
    primaryColor: 0xeab308,
    primaryRoughness: 0.16,
    primaryMetalness: 0.95,
    secondaryColor: 0x0c0a09,
    trimColor: 0xfef9c3,
    trimMetalness: 0.96,
    canopyColor: 0x1c1406,
    engineColor: 0xfde047,
  },
};

export const LIVERY_ORDER: LiveryId[] = [
  'ALPINE_WHITE',
  'SOLAR_COPPER',
  'STEALTH_OBSIDIAN',
  'CRIMSON_APEX',
  'AURORA_CHROME',
  'PHANTOM_GOLD',
];
