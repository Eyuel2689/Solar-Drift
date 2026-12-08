import type { CraftUpgrades } from './types';

export type PlaneId =
  | 'STRIKER_MK1'
  | 'VALKYRIE_DELTA'
  | 'SCORPION_STING'
  | 'NEEDLE_X9'
  | 'TITAN_GUNSHIP'
  | 'PHANTOM_MANTA'
  | 'SERAPH_SOLAR'
  | 'APEX_VALHALLA';

export type TopographyId =
  | 'RED_MESA'
  | 'COBALT_DUNES'
  | 'DUSK_BADLANDS'
  | 'EMERALD_STEPPE'
  | 'GLACIAL_FJORD'
  | 'OBSIDIAN_CALDERA'
  | 'MARS_VALLES'
  | 'NEBULA_CITADEL';

export type TrailId =
  | 'LIVERY_DEFAULT'
  | 'PLASMA_SOLAR'
  | 'PLASMA_CYAN'
  | 'PLASMA_EMERALD'
  | 'PLASMA_CRIMSON'
  | 'PLASMA_VIOLET'
  | 'PLASMA_GOLD_NOVA'
  | 'PLASMA_PRISM';

export type HudThemeId =
  | 'HUD_AMBER'
  | 'HUD_EMERALD'
  | 'HUD_CRIMSON'
  | 'HUD_CYBER'
  | 'HUD_ARCTIC'
  | 'HUD_GOLD'
  | 'HUD_OBSIDIAN';

export type PremiumTier = 'Starter' | 'Standard' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

/**
 * Strict economy classification:
 * - FREE: included by default for all pilots
 * - CREDITS: purchasable ONLY with in-game Solar Credits (earned by playing & rewarded ads)
 * - IAP: premium exclusive — purchasable ONLY via real-money IAP checkout (never with Solar Credits)
 */
export type PurchaseType = 'FREE' | 'CREDITS' | 'IAP';

export type ModeAccessLevel = 'STANDARD' | 'PRO' | 'APEX_ELITE';

export interface PlanePreset {
  id: PlaneId;
  purchaseType: PurchaseType;
  productId: string;
  label: string;
  codename: string;
  tier: PremiumTier;
  powerRating: number;
  summary: string;
  perkLabel: string;
  accessBadge?: string;
  accessLevel: ModeAccessLevel;
  bonusShields: number;
  bonusCruiseSpeed: number; // e.g. 0.20 = +20% base cruise & max speed
  bonusNitroSurge: number; // added to boost multiplier
  bonusHandling: number; // added to steering response multiplier
  bonusMagnetRadius: number; // extra meters of shard/shield pull
  hullWearReduction: number; // 0..0.70 (e.g. 0.55 = -55% hull wear)
  creditMultiplier: number; // e.g. 2.6 = 2.6× SC earned
  scoreMultiplier: number; // e.g. 2.2 = 2.2× score earned
  startOverdriveSec: number; // automatic launch invulnerability + full nitro
  freeRevivesPerRun: number; // built-in emergency shield reboots per run
  shieldRegenSec: number; // 0 = none; >0 = auto-regenerates +1 shield every N seconds
  repairDiscount: number; // 0..0.50 SC repair discount when equipped
  priceCredits: number;
  priceUsd: string;
  amountCents: number;
  accent: string;
}

export const PLANE_PRESETS: Record<PlaneId, PlanePreset> = {
  STRIKER_MK1: {
    id: 'STRIKER_MK1',
    purchaseType: 'FREE',
    productId: '',
    label: 'Striker Mk.I',
    codename: 'GULL-WING',
    tier: 'Starter',
    powerRating: 100,
    summary: 'Balanced swept gull-wing canyon hovercraft with twin plasma bells.',
    perkLabel: 'Baseline Aero · 1.0× SC',
    accessLevel: 'STANDARD',
    bonusShields: 0,
    bonusCruiseSpeed: 0,
    bonusNitroSurge: 0,
    bonusHandling: 0,
    bonusMagnetRadius: 0,
    hullWearReduction: 0,
    creditMultiplier: 1.0,
    scoreMultiplier: 1.0,
    startOverdriveSec: 0,
    freeRevivesPerRun: 0,
    shieldRegenSec: 0,
    repairDiscount: 0,
    priceCredits: 0,
    priceUsd: 'Free',
    amountCents: 0,
    accent: '#94a3b8',
  },
  VALKYRIE_DELTA: {
    id: 'VALKYRIE_DELTA',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Valkyrie Delta',
    codename: 'STEALTH JET',
    tier: 'Rare',
    powerRating: 118,
    summary: 'Wide razor-sharp delta-wing stealth interceptor with canted twin tails.',
    perkLabel: '+3% Speed · +10% Agility · 1.05× SC',
    accessLevel: 'STANDARD',
    bonusShields: 0,
    bonusCruiseSpeed: 0.03,
    bonusNitroSurge: 0.04,
    bonusHandling: 0.1,
    bonusMagnetRadius: 0.5,
    hullWearReduction: 0.05,
    creditMultiplier: 1.05,
    scoreMultiplier: 1.05,
    startOverdriveSec: 0,
    freeRevivesPerRun: 0,
    shieldRegenSec: 0,
    repairDiscount: 0,
    priceCredits: 28000,
    priceUsd: '',
    amountCents: 0,
    accent: '#38bdf8',
  },
  SCORPION_STING: {
    id: 'SCORPION_STING',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Scorpion Sting',
    codename: 'TWIN-TAIL VIPER',
    tier: 'Epic',
    powerRating: 132,
    summary: 'Aggressive forward-pincer striker with dual upturned sting tails & ventral scoops.',
    perkLabel: '+5% Speed · +7% Surge · +12% Agility · 1.1× SC',
    accessLevel: 'STANDARD',
    bonusShields: 0,
    bonusCruiseSpeed: 0.05,
    bonusNitroSurge: 0.07,
    bonusHandling: 0.12,
    bonusMagnetRadius: 1.0,
    hullWearReduction: 0.1,
    creditMultiplier: 1.1,
    scoreMultiplier: 1.1,
    startOverdriveSec: 0,
    freeRevivesPerRun: 0,
    shieldRegenSec: 0,
    repairDiscount: 0.05,
    priceCredits: 48000,
    priceUsd: '',
    amountCents: 0,
    accent: '#2dd4bf',
  },
  NEEDLE_X9: {
    id: 'NEEDLE_X9',
    purchaseType: 'IAP',
    productId: 'plane_needle_x9',
    label: 'Needle X-9',
    codename: 'MACH FORMULA',
    tier: 'Epic',
    powerRating: 185,
    summary: 'Elongated forward-swept speed jet with triple rear turbine nacelles.',
    perkLabel: '+1 Shield · +14% Speed · +22% Surge · 1.35× SC · -20% Wear',
    accessBadge: 'Unlocks Hyper Mach',
    accessLevel: 'PRO',
    bonusShields: 1,
    bonusCruiseSpeed: 0.14,
    bonusNitroSurge: 0.22,
    bonusHandling: 0.16,
    bonusMagnetRadius: 2.0,
    hullWearReduction: 0.2,
    creditMultiplier: 1.35,
    scoreMultiplier: 1.25,
    startOverdriveSec: 0,
    freeRevivesPerRun: 0,
    shieldRegenSec: 0,
    repairDiscount: 0.15,
    priceCredits: 0,
    priceUsd: '$3.99',
    amountCents: 399,
    accent: '#fb7185',
  },
  TITAN_GUNSHIP: {
    id: 'TITAN_GUNSHIP',
    purchaseType: 'IAP',
    productId: 'plane_titan_gunship',
    label: 'Titan Twin-Boom',
    codename: 'HEAVY CATAMARAN',
    tier: 'Legendary',
    powerRating: 218,
    summary: 'Armored twin-fuselage interceptor with elevated bridge & quad thrusters.',
    perkLabel: '+2 Shields · +16% Speed · -35% Wear · 1.5× SC · 3s Launch Shield',
    accessBadge: 'Unlocks Hyper Mach',
    accessLevel: 'PRO',
    bonusShields: 2,
    bonusCruiseSpeed: 0.16,
    bonusNitroSurge: 0.2,
    bonusHandling: 0.14,
    bonusMagnetRadius: 2.5,
    hullWearReduction: 0.35,
    creditMultiplier: 1.5,
    scoreMultiplier: 1.35,
    startOverdriveSec: 3,
    freeRevivesPerRun: 0,
    shieldRegenSec: 0,
    repairDiscount: 0.25,
    priceCredits: 0,
    priceUsd: '$4.99',
    amountCents: 499,
    accent: '#f59e0b',
  },
  PHANTOM_MANTA: {
    id: 'PHANTOM_MANTA',
    purchaseType: 'IAP',
    productId: 'plane_phantom_manta',
    label: 'Phantom Manta',
    codename: 'FLYING WING',
    tier: 'Legendary',
    powerRating: 262,
    summary: 'Sculpted organic flying-wing manta ray with swept energy fins & triple rear diffuser.',
    perkLabel: '+2 Shields · +20% Speed · +28% Surge/Agility · 1.7× SC · 5s Overdrive',
    accessBadge: 'Unlocks Apex Overdrive (2.5×)',
    accessLevel: 'APEX_ELITE',
    bonusShields: 2,
    bonusCruiseSpeed: 0.2,
    bonusNitroSurge: 0.28,
    bonusHandling: 0.28,
    bonusMagnetRadius: 3.5,
    hullWearReduction: 0.4,
    creditMultiplier: 1.7,
    scoreMultiplier: 1.5,
    startOverdriveSec: 5,
    freeRevivesPerRun: 0,
    shieldRegenSec: 0,
    repairDiscount: 0.3,
    priceCredits: 0,
    priceUsd: '$5.99',
    amountCents: 599,
    accent: '#a855f7',
  },
  SERAPH_SOLAR: {
    id: 'SERAPH_SOLAR',
    purchaseType: 'IAP',
    productId: 'plane_seraph_solar',
    label: 'Seraph Halo',
    codename: 'ORBITAL WING',
    tier: 'Mythic',
    powerRating: 325,
    summary: 'Exotic split-blade racer encircled by a glowing gyro-stabilizer ring.',
    perkLabel: '+3 Shields · +26% Speed · 2.0× SC · -55% Wear · 1 Free Revive · 7s Overdrive',
    accessBadge: 'All Modes + Free Revive',
    accessLevel: 'APEX_ELITE',
    bonusShields: 3,
    bonusCruiseSpeed: 0.26,
    bonusNitroSurge: 0.35,
    bonusHandling: 0.32,
    bonusMagnetRadius: 4.5,
    hullWearReduction: 0.55,
    creditMultiplier: 2.0,
    scoreMultiplier: 1.75,
    startOverdriveSec: 7,
    freeRevivesPerRun: 1,
    shieldRegenSec: 0,
    repairDiscount: 0.4,
    priceCredits: 0,
    priceUsd: '$6.99',
    amountCents: 699,
    accent: '#facc15',
  },
  APEX_VALHALLA: {
    id: 'APEX_VALHALLA',
    purchaseType: 'IAP',
    productId: 'plane_apex_valhalla',
    label: 'Apex Valhalla',
    codename: 'TRI-WING FLAGSHIP',
    tier: 'Mythic',
    powerRating: 440,
    summary: 'Supreme tri-wing orbital flagship with dual counter-rotating plasma rings & quad nacelles.',
    perkLabel: '+4 Shields · +34% Speed · 2.6× SC · Auto-Regen Shield · 2 Free Revives · -70% Wear',
    accessBadge: 'Sovereign All-Access · 10s Overdrive',
    accessLevel: 'APEX_ELITE',
    bonusShields: 4,
    bonusCruiseSpeed: 0.34,
    bonusNitroSurge: 0.45,
    bonusHandling: 0.4,
    bonusMagnetRadius: 6.0,
    hullWearReduction: 0.7,
    creditMultiplier: 2.6,
    scoreMultiplier: 2.2,
    startOverdriveSec: 10,
    freeRevivesPerRun: 2,
    shieldRegenSec: 22,
    repairDiscount: 0.5,
    priceCredits: 0,
    priceUsd: '$9.99',
    amountCents: 999,
    accent: '#fde047',
  },
};

export const PLANE_ORDER: PlaneId[] = [
  'STRIKER_MK1',
  'VALKYRIE_DELTA',
  'SCORPION_STING',
  'NEEDLE_X9',
  'TITAN_GUNSHIP',
  'PHANTOM_MANTA',
  'SERAPH_SOLAR',
  'APEX_VALHALLA',
];

export interface TopographyPreset {
  id: TopographyId;
  purchaseType: PurchaseType;
  productId: string;
  label: string;
  regionTag: string;
  tier: PremiumTier;
  summary: string;
  elevationLabel: string;
  perkLabel: string;
  creditMultiplier: number;
  scoreMultiplier: number;
  nitroRechargeBonus: number; // e.g. 0.25 = +25% nitro recharge
  hullWearReduction: number; // e.g. 0.20 = -20% hull wear
  jumpBoostMult: number; // e.g. 1.15 = +15% ramp jump velocity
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
  rockTint: number;
  mesaTint: number;
  ringColor: number;
  mesaHeightScale: number;
  archVisible: boolean;
  priceCredits: number;
  priceUsd: string;
  amountCents: number;
}

export const TOPOGRAPHY_PRESETS: Record<TopographyId, TopographyPreset> = {
  RED_MESA: {
    id: 'RED_MESA',
    purchaseType: 'FREE',
    productId: '',
    label: 'Red Mesa Basin',
    regionTag: 'SONORAN CANYON',
    tier: 'Starter',
    summary: 'Classic sunlit sandstone canyon with terraced mesas & golden desert haze.',
    elevationLabel: '1.0× Mesa Relief',
    perkLabel: 'Standard Yield · 1.0× SC',
    creditMultiplier: 1.0,
    scoreMultiplier: 1.0,
    nitroRechargeBonus: 0,
    hullWearReduction: 0,
    jumpBoostMult: 1.0,
    swatch: 'linear-gradient(135deg, #f4a261, #9a3412)',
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
    rockTint: 0xb05d3a,
    mesaTint: 0xc26c44,
    ringColor: 0x2dd4bf,
    mesaHeightScale: 1.0,
    archVisible: true,
    priceCredits: 0,
    priceUsd: 'Free',
    amountCents: 0,
  },
  COBALT_DUNES: {
    id: 'COBALT_DUNES',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Cobalt Salt Dunes',
    regionTag: 'ALTIPLANO FLATS',
    tier: 'Standard',
    summary: 'Sun-bleached pale salt basin framed by crisp cobalt skies & wide low ridges.',
    elevationLabel: '0.85× Wide Flats',
    perkLabel: '1.05× SC & Score',
    creditMultiplier: 1.05,
    scoreMultiplier: 1.05,
    nitroRechargeBonus: 0.03,
    hullWearReduction: 0,
    jumpBoostMult: 1.0,
    swatch: 'linear-gradient(135deg, #38bdf8, #e9dfc8)',
    skyTop: '#0C4A6E',
    skyMid: '#38BDF8',
    skyHorizon: '#EFE7D2',
    sunColor: '#FFF9E6',
    fogColor: 0xc8ccd0,
    fogDensity: 0.004,
    keyLightColor: 0xfff4de,
    keyLightIntensity: 3.15,
    hemiSkyColor: 0x93c5fd,
    hemiGroundColor: 0xb09472,
    hemiIntensity: 1.25,
    rimLightColor: 0xf59e0b,
    sandTint: 0xe6d4b3,
    rockTint: 0x9ca3af,
    mesaTint: 0xb8a58b,
    ringColor: 0x06b6d4,
    mesaHeightScale: 0.85,
    archVisible: true,
    priceCredits: 18000,
    priceUsd: '',
    amountCents: 0,
  },
  DUSK_BADLANDS: {
    id: 'DUSK_BADLANDS',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Dusk Badlands',
    regionTag: 'CRIMSON GORGE',
    tier: 'Rare',
    summary: 'Steep crimson twilight chasms bathed in magenta sunset glow & golden arches.',
    elevationLabel: '1.25× Steep Gorge',
    perkLabel: '1.10× SC · 1.10× Score · +6% Recharge',
    creditMultiplier: 1.1,
    scoreMultiplier: 1.1,
    nitroRechargeBonus: 0.06,
    hullWearReduction: 0,
    jumpBoostMult: 1.0,
    swatch: 'linear-gradient(135deg, #e11d48, #3b1d4a)',
    skyTop: '#0B1026',
    skyMid: '#4C1D4B',
    skyHorizon: '#E06377',
    sunColor: '#FFC4B8',
    fogColor: 0x4a2448,
    fogDensity: 0.0051,
    keyLightColor: 0xffa69e,
    keyLightIntensity: 2.45,
    hemiSkyColor: 0x6366f1,
    hemiGroundColor: 0x451a2e,
    hemiIntensity: 0.95,
    rimLightColor: 0xfbbf24,
    sandTint: 0x8f4e5e,
    rockTint: 0x5c2b3d,
    mesaTint: 0x733749,
    ringColor: 0xfbbf24,
    mesaHeightScale: 1.25,
    archVisible: true,
    priceCredits: 32000,
    priceUsd: '',
    amountCents: 0,
  },
  EMERALD_STEPPE: {
    id: 'EMERALD_STEPPE',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Emerald Steppe',
    regionTag: 'JADE HIGHLANDS',
    tier: 'Epic',
    summary: 'Misty jade highland terraces, mossy slate outcrops, and cool turquoise skies.',
    elevationLabel: '1.15× Terraced',
    perkLabel: '1.15× SC · 1.15× Score · -6% Wear',
    creditMultiplier: 1.15,
    scoreMultiplier: 1.15,
    nitroRechargeBonus: 0.06,
    hullWearReduction: 0.06,
    jumpBoostMult: 1.0,
    swatch: 'linear-gradient(135deg, #10b981, #0f766e)',
    skyTop: '#063B3A',
    skyMid: '#1E7A72',
    skyHorizon: '#A7F3D0',
    sunColor: '#ECFDF5',
    fogColor: 0x4a9b8e,
    fogDensity: 0.0047,
    keyLightColor: 0xd1fae5,
    keyLightIntensity: 2.75,
    hemiSkyColor: 0x6ee7b7,
    hemiGroundColor: 0x1e4d3e,
    hemiIntensity: 1.15,
    rimLightColor: 0xfde047,
    sandTint: 0x4b7f6c,
    rockTint: 0x335449,
    mesaTint: 0x3f6b5a,
    ringColor: 0xfacc15,
    mesaHeightScale: 1.15,
    archVisible: true,
    priceCredits: 45000,
    priceUsd: '',
    amountCents: 0,
  },
  GLACIAL_FJORD: {
    id: 'GLACIAL_FJORD',
    purchaseType: 'IAP',
    productId: 'topo_glacial_fjord',
    label: 'Glacial Fjord',
    regionTag: 'ARCTIC RIFT',
    tier: 'Epic',
    summary: 'Towering blue-white ice cliffs, packed alpine snow basin, and aurora cyan glow.',
    elevationLabel: '1.45× Ice Cliffs',
    perkLabel: '1.40× SC · 1.25× Score · -15% Cryo Hull Wear',
    creditMultiplier: 1.4,
    scoreMultiplier: 1.25,
    nitroRechargeBonus: 0.1,
    hullWearReduction: 0.15,
    jumpBoostMult: 1.04,
    swatch: 'linear-gradient(135deg, #bae6fd, #0284c7)',
    skyTop: '#081F3D',
    skyMid: '#1D5E8C',
    skyHorizon: '#BAE6FD',
    sunColor: '#E0F2FE',
    fogColor: 0x7cb8d9,
    fogDensity: 0.0044,
    keyLightColor: 0xe0f2fe,
    keyLightIntensity: 3.1,
    hemiSkyColor: 0x7dd3fc,
    hemiGroundColor: 0x3b6c8c,
    hemiIntensity: 1.3,
    rimLightColor: 0x22d3ee,
    sandTint: 0xcbe8f6,
    rockTint: 0x649ec2,
    mesaTint: 0x89c2e0,
    ringColor: 0x38bdf8,
    mesaHeightScale: 1.45,
    archVisible: true,
    priceCredits: 0,
    priceUsd: '$2.49',
    amountCents: 249,
  },
  OBSIDIAN_CALDERA: {
    id: 'OBSIDIAN_CALDERA',
    purchaseType: 'IAP',
    productId: 'topo_obsidian_caldera',
    label: 'Obsidian Caldera',
    regionTag: 'VOLCANIC TRENCH',
    tier: 'Legendary',
    summary: 'Jagged basalt magma peaks, charred ash floor, and glowing ember-orange horizon.',
    elevationLabel: '1.60× Basalt Peaks',
    perkLabel: '1.60× SC · 1.40× Score · +20% Thermal Nitro Recharge',
    creditMultiplier: 1.6,
    scoreMultiplier: 1.4,
    nitroRechargeBonus: 0.2,
    hullWearReduction: 0.12,
    jumpBoostMult: 1.08,
    swatch: 'linear-gradient(135deg, #f97316, #1c1917)',
    skyTop: '#12080A',
    skyMid: '#4A1811',
    skyHorizon: '#F97316',
    sunColor: '#FDE047',
    fogColor: 0x3a1812,
    fogDensity: 0.0054,
    keyLightColor: 0xff8a4c,
    keyLightIntensity: 2.6,
    hemiSkyColor: 0xea580c,
    hemiGroundColor: 0x1c1917,
    hemiIntensity: 0.9,
    rimLightColor: 0xfef08a,
    sandTint: 0x2c2220,
    rockTint: 0x1c1917,
    mesaTint: 0x33221d,
    ringColor: 0xf97316,
    mesaHeightScale: 1.6,
    archVisible: true,
    priceCredits: 0,
    priceUsd: '$2.99',
    amountCents: 299,
  },
  MARS_VALLES: {
    id: 'MARS_VALLES',
    purchaseType: 'IAP',
    productId: 'topo_mars_valles',
    label: 'Mars Valles',
    regionTag: 'OFF-WORLD CHASM',
    tier: 'Legendary',
    summary: 'Colossal rust-oxide canyons under a thin salmon atmosphere & giant alien spires.',
    elevationLabel: '1.75× Mega Chasm',
    perkLabel: '1.85× SC · 1.60× Score · +16% Low-Grav Air Jump',
    creditMultiplier: 1.85,
    scoreMultiplier: 1.6,
    nitroRechargeBonus: 0.18,
    hullWearReduction: 0.16,
    jumpBoostMult: 1.16,
    swatch: 'linear-gradient(135deg, #dc2626, #fb923c)',
    skyTop: '#230D0B',
    skyMid: '#8C3123',
    skyHorizon: '#F29F74',
    sunColor: '#FFD5B8',
    fogColor: 0xa64b33,
    fogDensity: 0.0049,
    keyLightColor: 0xffb38a,
    keyLightIntensity: 2.8,
    hemiSkyColor: 0xfb923c,
    hemiGroundColor: 0x5c1d14,
    hemiIntensity: 1.0,
    rimLightColor: 0x38bdf8,
    sandTint: 0xa8432b,
    rockTint: 0x6e2718,
    mesaTint: 0x87321f,
    ringColor: 0x22d3ee,
    mesaHeightScale: 1.75,
    archVisible: false,
    priceCredits: 0,
    priceUsd: '$3.49',
    amountCents: 349,
  },
  NEBULA_CITADEL: {
    id: 'NEBULA_CITADEL',
    purchaseType: 'IAP',
    productId: 'topo_nebula_citadel',
    label: 'Nebula Citadel',
    regionTag: 'DEEP-SPACE RIFT',
    tier: 'Mythic',
    summary: 'Towering crystalline monoliths beneath an ultraviolet nebula sky & gold rings.',
    elevationLabel: '1.90× Monoliths',
    perkLabel: '2.25× SC · 1.90× Score · +28% Recharge · -22% Wear',
    creditMultiplier: 2.25,
    scoreMultiplier: 1.9,
    nitroRechargeBonus: 0.28,
    hullWearReduction: 0.22,
    jumpBoostMult: 1.2,
    swatch: 'linear-gradient(135deg, #a855f7, #ec4899, #1e1b4b)',
    skyTop: '#07051A',
    skyMid: '#3B0764',
    skyHorizon: '#C026D3',
    sunColor: '#FDE68A',
    fogColor: 0x271042,
    fogDensity: 0.0052,
    keyLightColor: 0xe879f9,
    keyLightIntensity: 2.55,
    hemiSkyColor: 0xa855f7,
    hemiGroundColor: 0x1e1b4b,
    hemiIntensity: 1.05,
    rimLightColor: 0xfacc15,
    sandTint: 0x2e1f4d,
    rockTint: 0x1e1638,
    mesaTint: 0x3b2366,
    ringColor: 0xfde047,
    mesaHeightScale: 1.9,
    archVisible: true,
    priceCredits: 0,
    priceUsd: '$4.99',
    amountCents: 499,
  },
};

export const TOPOGRAPHY_ORDER: TopographyId[] = [
  'RED_MESA',
  'COBALT_DUNES',
  'DUSK_BADLANDS',
  'EMERALD_STEPPE',
  'GLACIAL_FJORD',
  'OBSIDIAN_CALDERA',
  'MARS_VALLES',
  'NEBULA_CITADEL',
];

export interface TrailPreset {
  id: TrailId;
  purchaseType: PurchaseType;
  productId: string;
  label: string;
  tier: PremiumTier;
  summary: string;
  perkLabel: string;
  bonusNitroSurge: number;
  nitroDrainReduction: number; // e.g. 0.30 = -30% drain
  nitroRechargeBonus: number; // e.g. 0.35 = +35% recharge
  creditBonus: number; // additive e.g. 0.40 = +40% SC
  swatch: string;
  baseHex: number | null;
  boostHex: number | null;
  rainbow?: boolean;
  priceCredits: number;
  priceUsd: string;
  amountCents: number;
}

export const TRAIL_PRESETS: Record<TrailId, TrailPreset> = {
  LIVERY_DEFAULT: {
    id: 'LIVERY_DEFAULT',
    purchaseType: 'FREE',
    productId: '',
    label: 'Livery Sync',
    tier: 'Starter',
    summary: 'Automatically matches your active craft livery color.',
    perkLabel: 'Standard Afterburner',
    bonusNitroSurge: 0,
    nitroDrainReduction: 0,
    nitroRechargeBonus: 0,
    creditBonus: 0,
    swatch: 'linear-gradient(135deg, #38bdf8, #f59e0b)',
    baseHex: null,
    boostHex: null,
    priceCredits: 0,
    priceUsd: 'Free',
    amountCents: 0,
  },
  PLASMA_SOLAR: {
    id: 'PLASMA_SOLAR',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Solar Flare',
    tier: 'Standard',
    summary: 'Molten golden-amber afterburner & warm engine glow.',
    perkLabel: '-4% Nitro Drain',
    bonusNitroSurge: 0.01,
    nitroDrainReduction: 0.04,
    nitroRechargeBonus: 0,
    creditBonus: 0,
    swatch: 'linear-gradient(135deg, #fef08a, #f97316)',
    baseHex: 0xf59e0b,
    boostHex: 0xfef08a,
    priceCredits: 12000,
    priceUsd: '',
    amountCents: 0,
  },
  PLASMA_CYAN: {
    id: 'PLASMA_CYAN',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Cryo Ion',
    tier: 'Standard',
    summary: 'Sub-zero electric ice-cyan ion exhaust plumes.',
    perkLabel: '+6% Nitro Recharge',
    bonusNitroSurge: 0.01,
    nitroDrainReduction: 0.02,
    nitroRechargeBonus: 0.06,
    creditBonus: 0,
    swatch: 'linear-gradient(135deg, #a5f3fc, #0284c7)',
    baseHex: 0x06b6d4,
    boostHex: 0x67e8f9,
    priceCredits: 15000,
    priceUsd: '',
    amountCents: 0,
  },
  PLASMA_EMERALD: {
    id: 'PLASMA_EMERALD',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Venom Reactor',
    tier: 'Rare',
    summary: 'Toxic emerald-lime ionized plasma turbine cones.',
    perkLabel: '-6% Drain · +8% Recharge',
    bonusNitroSurge: 0.02,
    nitroDrainReduction: 0.06,
    nitroRechargeBonus: 0.08,
    creditBonus: 0.04,
    swatch: 'linear-gradient(135deg, #bef264, #059669)',
    baseHex: 0x10b981,
    boostHex: 0xbef264,
    priceCredits: 22000,
    priceUsd: '',
    amountCents: 0,
  },
  PLASMA_CRIMSON: {
    id: 'PLASMA_CRIMSON',
    purchaseType: 'IAP',
    productId: 'trail_plasma_crimson',
    label: 'Crimson Overburn',
    tier: 'Epic',
    summary: 'Aggressive ruby-red military jet afterburner cone.',
    perkLabel: '+10% Surge · -16% Drain · +12% SC',
    bonusNitroSurge: 0.1,
    nitroDrainReduction: 0.16,
    nitroRechargeBonus: 0.1,
    creditBonus: 0.12,
    swatch: 'linear-gradient(135deg, #fda4af, #dc2626)',
    baseHex: 0xf43f5e,
    boostHex: 0xffedd5,
    priceCredits: 0,
    priceUsd: '$1.49',
    amountCents: 149,
  },
  PLASMA_VIOLET: {
    id: 'PLASMA_VIOLET',
    purchaseType: 'IAP',
    productId: 'trail_plasma_violet',
    label: 'Void Hyperdrive',
    tier: 'Epic',
    summary: 'Deep ultraviolet quantum warp-core exhaust.',
    perkLabel: '+22% Recharge · -16% Drain · +12% SC',
    bonusNitroSurge: 0.06,
    nitroDrainReduction: 0.16,
    nitroRechargeBonus: 0.22,
    creditBonus: 0.12,
    swatch: 'linear-gradient(135deg, #d8b4fe, #6d28d9)',
    baseHex: 0xa855f7,
    boostHex: 0x38bdf8,
    priceCredits: 0,
    priceUsd: '$1.49',
    amountCents: 149,
  },
  PLASMA_GOLD_NOVA: {
    id: 'PLASMA_GOLD_NOVA',
    purchaseType: 'IAP',
    productId: 'trail_plasma_gold_nova',
    label: 'Supernova Gold',
    tier: 'Legendary',
    summary: 'Blinding molten white-gold royal jet thruster plume.',
    perkLabel: '+16% Surge · -25% Drain · +25% SC',
    bonusNitroSurge: 0.16,
    nitroDrainReduction: 0.25,
    nitroRechargeBonus: 0.22,
    creditBonus: 0.25,
    swatch: 'linear-gradient(135deg, #ffffff, #fde047, #d97706)',
    baseHex: 0xfacc15,
    boostHex: 0xffffff,
    priceCredits: 0,
    priceUsd: '$2.49',
    amountCents: 249,
  },
  PLASMA_PRISM: {
    id: 'PLASMA_PRISM',
    purchaseType: 'IAP',
    productId: 'trail_plasma_prism',
    label: 'Prismatic Spectrum',
    tier: 'Mythic',
    summary: 'Continuously shifting full-spectrum rainbow plasma & lighting.',
    perkLabel: '+24% Surge · -34% Drain · +35% Recharge · +40% SC',
    bonusNitroSurge: 0.24,
    nitroDrainReduction: 0.34,
    nitroRechargeBonus: 0.35,
    creditBonus: 0.4,
    swatch: 'linear-gradient(135deg, #f43f5e, #f59e0b, #10b981, #38bdf8, #a855f7)',
    baseHex: 0x38bdf8,
    boostHex: 0xfef08a,
    rainbow: true,
    priceCredits: 0,
    priceUsd: '$2.99',
    amountCents: 299,
  },
};

export const TRAIL_ORDER: TrailId[] = [
  'LIVERY_DEFAULT',
  'PLASMA_SOLAR',
  'PLASMA_CYAN',
  'PLASMA_EMERALD',
  'PLASMA_CRIMSON',
  'PLASMA_VIOLET',
  'PLASMA_GOLD_NOVA',
  'PLASMA_PRISM',
];

export interface HudThemePreset {
  id: HudThemeId;
  purchaseType: PurchaseType;
  productId: string;
  label: string;
  tier: PremiumTier;
  summary: string;
  perkLabel: string;
  comboHoldBonusSec: number; // extra seconds before combo decays
  bonusMagnetRadius: number; // extra targeting lock-on shard pull
  scoreBonus: number; // additive e.g. 0.35 = +35% score
  creditBonus: number; // additive e.g. 0.35 = +35% SC
  swatch: string;
  scoreClass: string;
  comboClass: string;
  shieldActiveClass: string;
  nitroBarClass: string;
  nitroBoostClass: string;
  ctaClass: string;
  priceCredits: number;
  priceUsd: string;
  amountCents: number;
}

export const HUD_THEME_PRESETS: Record<HudThemeId, HudThemePreset> = {
  HUD_AMBER: {
    id: 'HUD_AMBER',
    purchaseType: 'FREE',
    productId: '',
    label: 'Solar Amber',
    tier: 'Starter',
    summary: 'Classic warm desert gold & teal telemetry.',
    perkLabel: 'Standard Avionics',
    comboHoldBonusSec: 0,
    bonusMagnetRadius: 0,
    scoreBonus: 0,
    creditBonus: 0,
    swatch: '#f59e0b',
    scoreClass: 'text-white',
    comboClass: 'text-amber-300',
    shieldActiveClass: 'bg-emerald-400',
    nitroBarClass: 'bg-teal-400',
    nitroBoostClass: 'bg-amber-300',
    ctaClass: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
    priceCredits: 0,
    priceUsd: 'Free',
    amountCents: 0,
  },
  HUD_EMERALD: {
    id: 'HUD_EMERALD',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Tactical Radar',
    tier: 'Standard',
    summary: 'Night-vision emerald fighter cockpit readout.',
    perkLabel: '+0.4s Combo Hold',
    comboHoldBonusSec: 0.4,
    bonusMagnetRadius: 0.3,
    scoreBonus: 0.03,
    creditBonus: 0,
    swatch: '#10b981',
    scoreClass: 'text-emerald-200',
    comboClass: 'text-lime-300',
    shieldActiveClass: 'bg-lime-400',
    nitroBarClass: 'bg-emerald-400',
    nitroBoostClass: 'bg-lime-300',
    ctaClass: 'bg-emerald-400 text-slate-950 hover:bg-emerald-300',
    priceCredits: 14000,
    priceUsd: '',
    amountCents: 0,
  },
  HUD_CRIMSON: {
    id: 'HUD_CRIMSON',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Redline Race',
    tier: 'Rare',
    summary: 'High-contrast crimson motorsport pit-wall HUD.',
    perkLabel: '+0.6s Combo · +5% Score',
    comboHoldBonusSec: 0.6,
    bonusMagnetRadius: 0.5,
    scoreBonus: 0.05,
    creditBonus: 0.03,
    swatch: '#f43f5e',
    scoreClass: 'text-rose-100',
    comboClass: 'text-rose-400',
    shieldActiveClass: 'bg-rose-400',
    nitroBarClass: 'bg-orange-400',
    nitroBoostClass: 'bg-rose-400',
    ctaClass: 'bg-rose-400 text-slate-950 hover:bg-rose-300',
    priceCredits: 19000,
    priceUsd: '',
    amountCents: 0,
  },
  HUD_CYBER: {
    id: 'HUD_CYBER',
    purchaseType: 'IAP',
    productId: 'hud_cyber_violet',
    label: 'Violet Synth',
    tier: 'Epic',
    summary: 'Electric ultraviolet & sky-cyan twilight telemetry.',
    perkLabel: '+1.4s Combo · +1.5m Magnet · +12% Score · +10% SC',
    comboHoldBonusSec: 1.4,
    bonusMagnetRadius: 1.5,
    scoreBonus: 0.12,
    creditBonus: 0.1,
    swatch: '#a855f7',
    scoreClass: 'text-fuchsia-100',
    comboClass: 'text-cyan-300',
    shieldActiveClass: 'bg-cyan-400',
    nitroBarClass: 'bg-violet-400',
    nitroBoostClass: 'bg-fuchsia-300',
    ctaClass: 'bg-violet-400 text-slate-950 hover:bg-violet-300',
    priceCredits: 0,
    priceUsd: '$1.99',
    amountCents: 199,
  },
  HUD_ARCTIC: {
    id: 'HUD_ARCTIC',
    purchaseType: 'IAP',
    productId: 'hud_arctic_glass',
    label: 'Arctic Pulse',
    tier: 'Epic',
    summary: 'Crisp glacier ice-blue cockpit instrumentation.',
    perkLabel: '+1.8s Combo · +2.0m Magnet · +18% Score · +15% SC',
    comboHoldBonusSec: 1.8,
    bonusMagnetRadius: 2.0,
    scoreBonus: 0.18,
    creditBonus: 0.15,
    swatch: '#38bdf8',
    scoreClass: 'text-sky-100',
    comboClass: 'text-cyan-200',
    shieldActiveClass: 'bg-sky-300',
    nitroBarClass: 'bg-cyan-400',
    nitroBoostClass: 'bg-white',
    ctaClass: 'bg-sky-300 text-slate-950 hover:bg-sky-200',
    priceCredits: 0,
    priceUsd: '$2.49',
    amountCents: 249,
  },
  HUD_GOLD: {
    id: 'HUD_GOLD',
    purchaseType: 'IAP',
    productId: 'hud_imperial_gold',
    label: 'Imperial Gold',
    tier: 'Legendary',
    summary: 'Luxury champagne-gold VIP telemetry bars & accents.',
    perkLabel: '+2.4s Combo · +2.8m Magnet · +25% Score · +22% SC',
    comboHoldBonusSec: 2.4,
    bonusMagnetRadius: 2.8,
    scoreBonus: 0.25,
    creditBonus: 0.22,
    swatch: '#facc15',
    scoreClass: 'text-yellow-100',
    comboClass: 'text-yellow-300',
    shieldActiveClass: 'bg-yellow-300',
    nitroBarClass: 'bg-amber-300',
    nitroBoostClass: 'bg-yellow-200',
    ctaClass: 'bg-yellow-300 text-slate-950 hover:bg-yellow-200',
    priceCredits: 0,
    priceUsd: '$2.99',
    amountCents: 299,
  },
  HUD_OBSIDIAN: {
    id: 'HUD_OBSIDIAN',
    purchaseType: 'IAP',
    productId: 'hud_obsidian_rose',
    label: 'Obsidian Rose',
    tier: 'Mythic',
    summary: 'Stealth rose-gold & copper luxury interceptor HUD.',
    perkLabel: '+3.2s Combo · +3.8m Magnet · +35% Score · +35% SC',
    comboHoldBonusSec: 3.2,
    bonusMagnetRadius: 3.8,
    scoreBonus: 0.35,
    creditBonus: 0.35,
    swatch: '#fb7185',
    scoreClass: 'text-orange-100',
    comboClass: 'text-rose-300',
    shieldActiveClass: 'bg-amber-300',
    nitroBarClass: 'bg-rose-400',
    nitroBoostClass: 'bg-amber-200',
    ctaClass: 'bg-rose-300 text-slate-950 hover:bg-rose-200',
    priceCredits: 0,
    priceUsd: '$3.49',
    amountCents: 349,
  },
};

export const HUD_THEME_ORDER: HudThemeId[] = [
  'HUD_AMBER',
  'HUD_EMERALD',
  'HUD_CRIMSON',
  'HUD_CYBER',
  'HUD_ARCTIC',
  'HUD_GOLD',
  'HUD_OBSIDIAN',
];

export interface LoadoutBonuses {
  powerRating: number;
  maxShields: number;
  cruiseSpeedMult: number;
  nitroSurgeBonus: number;
  nitroDrainMult: number;
  nitroRechargeMult: number;
  handlingBonus: number;
  magnetRadius: number;
  hullWearMult: number;
  creditMult: number;
  scoreMult: number;
  comboHoldSec: number;
  jumpBoostMult: number;
  startOverdriveSec: number;
  freeRevivesPerRun: number;
  shieldRegenSec: number;
  repairDiscount: number;
  accessLabel: string;
}

/**
 * Single source of truth for combined aircraft + topography + plasma trail +
 * HUD avionics + hangar upgrades + Solar Pass VIP bonuses.
 */
export function computeLoadoutBonuses(params: {
  planeId: PlaneId;
  topographyId: TopographyId;
  trailId: TrailId;
  hudThemeId: HudThemeId;
  upgrades: CraftUpgrades;
  hasSolarPass: boolean;
}): LoadoutBonuses {
  const plane = PLANE_PRESETS[params.planeId] ?? PLANE_PRESETS.STRIKER_MK1;
  const topo = TOPOGRAPHY_PRESETS[params.topographyId] ?? TOPOGRAPHY_PRESETS.RED_MESA;
  const trail = TRAIL_PRESETS[params.trailId] ?? TRAIL_PRESETS.LIVERY_DEFAULT;
  const hud = HUD_THEME_PRESETS[params.hudThemeId] ?? HUD_THEME_PRESETS.HUD_AMBER;
  const u = params.upgrades;

  const maxShields = 3 + u.shield + plane.bonusShields;
  const cruiseSpeedMult = 1 + plane.bonusCruiseSpeed;
  const nitroSurgeBonus = u.nitro * 0.04 + plane.bonusNitroSurge + trail.bonusNitroSurge;
  const nitroDrainMult = Math.max(
    0.32,
    (1 - u.nitro * 0.07) * (1 - trail.nitroDrainReduction)
  );
  const nitroRechargeMult =
    1 + u.nitro * 0.12 + topo.nitroRechargeBonus + trail.nitroRechargeBonus;
  const handlingBonus = u.handling * 0.06 + plane.bonusHandling;

  const baseUpgradeMagnet = u.magnet > 0 ? 2.8 + u.magnet * 1.45 : 0;
  const magnetRadius = baseUpgradeMagnet + plane.bonusMagnetRadius + hud.bonusMagnetRadius;

  const rawWearMult =
    (1 - plane.hullWearReduction) *
    (1 - topo.hullWearReduction) *
    (params.hasSolarPass ? 0.65 : 1);
  const hullWearMult = Math.max(0.14, rawWearMult);

  const additiveCreditBoost = 1 + trail.creditBonus + hud.creditBonus;
  const creditMult = Number(
    (
      plane.creditMultiplier *
      topo.creditMultiplier *
      additiveCreditBoost *
      (params.hasSolarPass ? 2.0 : 1.0)
    ).toFixed(2)
  );

  const scoreMult = Number(
    (plane.scoreMultiplier * topo.scoreMultiplier * (1 + hud.scoreBonus)).toFixed(2)
  );

  const comboHoldSec = 4.6 + hud.comboHoldBonusSec;
  const jumpBoostMult = topo.jumpBoostMult;
  const startOverdriveSec = plane.startOverdriveSec;
  const freeRevivesPerRun = Math.min(
    3,
    plane.freeRevivesPerRun + (params.hasSolarPass ? 1 : 0)
  );
  const shieldRegenSec = plane.shieldRegenSec;
  const repairDiscount = Math.min(
    0.65,
    plane.repairDiscount + (params.hasSolarPass ? 0.2 : 0)
  );

  const upgradePower = (u.nitro + u.shield * 1.5 + u.magnet + u.handling) * 6;
  const topoPower = Math.round((topo.creditMultiplier - 1) * 55);
  const trailPower = Math.round(
    (trail.bonusNitroSurge + trail.nitroDrainReduction + trail.creditBonus) * 75
  );
  const hudPower = Math.round(
    (hud.scoreBonus + hud.creditBonus) * 65 + hud.comboHoldBonusSec * 8
  );
  const vipPower = params.hasSolarPass ? 65 : 0;
  const powerRating = Math.round(
    plane.powerRating + upgradePower + topoPower + trailPower + hudPower + vipPower
  );

  const accessLabel =
    plane.accessLevel === 'APEX_ELITE'
      ? 'Apex Sovereign'
      : plane.accessLevel === 'PRO' || params.hasSolarPass
        ? 'Hyper Pro'
        : 'Standard';

  return {
    powerRating,
    maxShields,
    cruiseSpeedMult,
    nitroSurgeBonus,
    nitroDrainMult,
    nitroRechargeMult,
    handlingBonus,
    magnetRadius,
    hullWearMult,
    creditMult,
    scoreMult,
    comboHoldSec,
    jumpBoostMult,
    startOverdriveSec,
    freeRevivesPerRun,
    shieldRegenSec,
    repairDiscount,
    accessLabel,
  };
}

export interface PremiumBundle {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  priceUsd: string;
  amountCents: number;
  credits: number;
  planes?: PlaneId[];
  topographies?: TopographyId[];
  trails?: TrailId[];
  hudThemes?: HudThemeId[];
  restoresHull?: boolean;
  highlights: string[];
}

export const PREMIUM_BUNDLES: PremiumBundle[] = [
  {
    id: 'bundle_apex_fleet',
    name: 'Apex Fleet Pack',
    tagline: 'All 5 premium IAP aircraft + 15,000 SC',
    badge: 'Save 52%',
    priceUsd: '$14.99',
    amountCents: 1499,
    credits: 15000,
    planes: ['NEEDLE_X9', 'TITAN_GUNSHIP', 'PHANTOM_MANTA', 'SERAPH_SOLAR', 'APEX_VALHALLA'],
    highlights: [
      'Apex Valhalla flagship (+4 Shields, 2.6× SC, Auto-Regen, 2 Free Revives)',
      'Seraph Halo, Phantom Manta, Titan Twin-Boom & Needle X-9',
      'Instant access to Apex Overdrive (2.5× SC), Hyper Mach & Solar Rush',
      '-70% hull wear & 50% cheaper SC repairs + 15,000 bonus SC',
    ],
  },
  {
    id: 'bundle_world_atlas',
    name: 'World Atlas Topography',
    tagline: 'All 4 high-yield 3D landscapes + 8,000 SC',
    badge: 'Save 36%',
    priceUsd: '$8.99',
    amountCents: 899,
    credits: 8000,
    topographies: ['GLACIAL_FJORD', 'OBSIDIAN_CALDERA', 'MARS_VALLES', 'NEBULA_CITADEL'],
    highlights: [
      'Nebula Citadel (2.25× SC, +28% Nitro Recharge, -22% Wear)',
      'Mars Valles (1.85× SC, +16% Low-Grav Jump)',
      'Obsidian Caldera (1.60× SC) & Glacial Fjord (1.40× SC)',
      'Multipliers stack with your aircraft & Solar Pass VIP + 8,000 SC',
    ],
  },
  {
    id: 'bundle_fx_cockpit',
    name: 'FX & Cockpit Ultimate',
    tagline: 'All premium thruster trails & avionics HUDs',
    badge: 'Save 58%',
    priceUsd: '$7.99',
    amountCents: 799,
    credits: 6000,
    trails: ['PLASMA_CRIMSON', 'PLASMA_VIOLET', 'PLASMA_GOLD_NOVA', 'PLASMA_PRISM'],
    hudThemes: ['HUD_CYBER', 'HUD_ARCTIC', 'HUD_GOLD', 'HUD_OBSIDIAN'],
    highlights: [
      'Prismatic Spectrum (+24% Surge, -34% Drain, +40% SC)',
      'Supernova Gold, Crimson Overburn & Void Hyperdrive trails',
      'Obsidian Rose HUD (+3.2s Combo, +3.8m Magnet, +35% SC & Score)',
      'All 4 tactical avionics HUDs + 6,000 bonus SC',
    ],
  },
  {
    id: 'bundle_repair_overhaul',
    name: 'Emergency Overhaul Kit',
    tagline: 'Instant 100% hull restore + 5,000 SC',
    badge: 'Instant Fix',
    priceUsd: '$1.99',
    amountCents: 199,
    credits: 5000,
    restoresHull: true,
    highlights: [
      'Immediately restores aircraft Hull to 100%',
      'Clears grounded & damaged shield penalties',
      'Skip waiting for repair ads or spending 24k SC',
      '+5,000 bonus Solar Credits',
    ],
  },
];

export const TIER_BADGE_CLASSES: Record<PremiumTier, string> = {
  Starter: 'text-slate-400',
  Standard: 'text-teal-300',
  Rare: 'text-sky-300',
  Epic: 'text-fuchsia-300',
  Legendary: 'text-amber-300',
  Mythic: 'text-yellow-200',
};
