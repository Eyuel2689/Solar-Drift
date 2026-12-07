export type PlaneId =
  | 'STRIKER_MK1'
  | 'VALKYRIE_DELTA'
  | 'NEEDLE_X9'
  | 'TITAN_GUNSHIP'
  | 'SERAPH_SOLAR';

export type FontPackId =
  | 'OXANIUM_STD'
  | 'ORBITRON_CHROME'
  | 'AUDIOWIDE_NEON'
  | 'SYNE_AVANT'
  | 'CINZEL_APEX'
  | 'PRESS_START_RETRO';

export type TrailId =
  | 'LIVERY_DEFAULT'
  | 'PLASMA_SOLAR'
  | 'PLASMA_CYAN'
  | 'PLASMA_CRIMSON'
  | 'PLASMA_VIOLET'
  | 'PLASMA_PRISM';

export type HudThemeId =
  | 'HUD_AMBER'
  | 'HUD_EMERALD'
  | 'HUD_CRIMSON'
  | 'HUD_CYBER'
  | 'HUD_GOLD';

export type PremiumTier = 'Starter' | 'Standard' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

/**
 * Strict economy classification:
 * - FREE: included by default for all pilots
 * - CREDITS: purchasable ONLY with in-game Solar Credits (earned by playing & rewarded ads)
 * - IAP: premium exclusive — purchasable ONLY via real-money IAP checkout (never with Solar Credits)
 */
export type PurchaseType = 'FREE' | 'CREDITS' | 'IAP';

export interface PlanePreset {
  id: PlaneId;
  purchaseType: PurchaseType;
  productId: string;
  label: string;
  codename: string;
  tier: PremiumTier;
  summary: string;
  perkLabel: string;
  bonusShields: number;
  bonusNitroSurge: number;
  bonusHandling: number;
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
    summary: 'Balanced swept gull-wing canyon hovercraft with twin plasma bells.',
    perkLabel: 'Standard Balanced Aero',
    bonusShields: 0,
    bonusNitroSurge: 0,
    bonusHandling: 0,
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
    summary: 'Wide razor-sharp delta-wing stealth interceptor with canted twin tails.',
    perkLabel: '+10% Drift Agility',
    bonusShields: 0,
    bonusNitroSurge: 0.02,
    bonusHandling: 0.1,
    priceCredits: 1200,
    priceUsd: '',
    amountCents: 0,
    accent: '#38bdf8',
  },
  NEEDLE_X9: {
    id: 'NEEDLE_X9',
    purchaseType: 'IAP',
    productId: 'plane_needle_x9',
    label: 'Needle X-9',
    codename: 'MACH FORMULA',
    tier: 'Epic',
    summary: 'Elongated forward-swept speed jet with triple rear turbine nacelles.',
    perkLabel: '+10% Nitro Top Surge',
    bonusShields: 0,
    bonusNitroSurge: 0.1,
    bonusHandling: 0.04,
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
    summary: 'Armored twin-fuselage interceptor with elevated bridge & quad thrusters.',
    perkLabel: '+1 Max Shield Slot',
    bonusShields: 1,
    bonusNitroSurge: 0.04,
    bonusHandling: 0.02,
    priceCredits: 0,
    priceUsd: '$4.99',
    amountCents: 499,
    accent: '#f59e0b',
  },
  SERAPH_SOLAR: {
    id: 'SERAPH_SOLAR',
    purchaseType: 'IAP',
    productId: 'plane_seraph_solar',
    label: 'Seraph Halo',
    codename: 'ORBITAL WING',
    tier: 'Mythic',
    summary: 'Exotic split-blade racer encircled by a glowing gyro-stabilizer ring.',
    perkLabel: '+1 Shield · +10% Surge · +10% Agility',
    bonusShields: 1,
    bonusNitroSurge: 0.1,
    bonusHandling: 0.1,
    priceCredits: 0,
    priceUsd: '$6.99',
    amountCents: 699,
    accent: '#facc15',
  },
};

export const PLANE_ORDER: PlaneId[] = [
  'STRIKER_MK1',
  'VALKYRIE_DELTA',
  'NEEDLE_X9',
  'TITAN_GUNSHIP',
  'SERAPH_SOLAR',
];

export interface FontPackPreset {
  id: FontPackId;
  purchaseType: PurchaseType;
  productId: string;
  label: string;
  tier: PremiumTier;
  sample: string;
  summary: string;
  displayStack: string;
  monoStack: string;
  letterSpacing: string;
  gradientTitle?: boolean;
  priceCredits: number;
  priceUsd: string;
  amountCents: number;
}

export const FONT_PACK_PRESETS: Record<FontPackId, FontPackPreset> = {
  OXANIUM_STD: {
    id: 'OXANIUM_STD',
    purchaseType: 'FREE',
    productId: '',
    label: 'Oxanium Aero',
    tier: 'Starter',
    sample: 'SOLAR DRIFT 482',
    summary: 'Default crisp geometric motorsport sans-serif.',
    displayStack: '"Oxanium", ui-sans-serif, system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
    letterSpacing: '-0.02em',
    priceCredits: 0,
    priceUsd: 'Free',
    amountCents: 0,
  },
  ORBITRON_CHROME: {
    id: 'ORBITRON_CHROME',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Orbitron Mach',
    tier: 'Standard',
    sample: 'SOLAR DRIFT 482',
    summary: 'Wide sci-fi cockpit stencil display with supersonic tracking.',
    displayStack: '"Orbitron", ui-sans-serif, system-ui, sans-serif',
    monoStack: '"Orbitron", "JetBrains Mono", ui-monospace, monospace',
    letterSpacing: '0.06em',
    priceCredits: 350,
    priceUsd: '',
    amountCents: 0,
  },
  AUDIOWIDE_NEON: {
    id: 'AUDIOWIDE_NEON',
    purchaseType: 'CREDITS',
    productId: '',
    label: 'Audiowide Horizon',
    tier: 'Rare',
    sample: 'SOLAR DRIFT 482',
    summary: 'Smooth retro-futuristic synthwave arcade headline lettering.',
    displayStack: '"Audiowide", ui-sans-serif, system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
    letterSpacing: '0.03em',
    priceCredits: 450,
    priceUsd: '',
    amountCents: 0,
  },
  SYNE_AVANT: {
    id: 'SYNE_AVANT',
    purchaseType: 'IAP',
    productId: 'font_syne_avant',
    label: 'Syne Motorsport',
    tier: 'Epic',
    sample: 'SOLAR DRIFT 482',
    summary: 'Ultra-wide avant-garde Swiss poster & F1 broadcast styling.',
    displayStack: '"Syne", ui-sans-serif, system-ui, sans-serif',
    monoStack: '"Space Mono", "JetBrains Mono", ui-monospace, monospace',
    letterSpacing: '-0.03em',
    priceCredits: 0,
    priceUsd: '$1.99',
    amountCents: 199,
  },
  PRESS_START_RETRO: {
    id: 'PRESS_START_RETRO',
    purchaseType: 'IAP',
    productId: 'font_press_start_retro',
    label: 'Arcade 8-Bit',
    tier: 'Epic',
    sample: 'SOLAR DRIFT 482',
    summary: 'Authentic coin-op cabinet pixel typography for score & callouts.',
    displayStack: '"Press Start 2P", ui-monospace, monospace',
    monoStack: '"Press Start 2P", ui-monospace, monospace',
    letterSpacing: '0.02em',
    priceCredits: 0,
    priceUsd: '$1.99',
    amountCents: 199,
  },
  CINZEL_APEX: {
    id: 'CINZEL_APEX',
    purchaseType: 'IAP',
    productId: 'font_cinzel_apex',
    label: 'Cinzel Royal Gold',
    tier: 'Legendary',
    sample: 'SOLAR DRIFT 482',
    summary: 'Chiseled luxury Roman serif paired with gold-leaf title sheen.',
    displayStack: '"Cinzel", Georgia, serif',
    monoStack: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
    letterSpacing: '0.08em',
    gradientTitle: true,
    priceCredits: 0,
    priceUsd: '$2.49',
    amountCents: 249,
  },
};

export const FONT_PACK_ORDER: FontPackId[] = [
  'OXANIUM_STD',
  'ORBITRON_CHROME',
  'AUDIOWIDE_NEON',
  'SYNE_AVANT',
  'PRESS_START_RETRO',
  'CINZEL_APEX',
];

export interface TrailPreset {
  id: TrailId;
  purchaseType: PurchaseType;
  productId: string;
  label: string;
  tier: PremiumTier;
  summary: string;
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
    swatch: 'linear-gradient(135deg, #fef08a, #f97316)',
    baseHex: 0xf59e0b,
    boostHex: 0xfef08a,
    priceCredits: 250,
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
    swatch: 'linear-gradient(135deg, #a5f3fc, #0284c7)',
    baseHex: 0x06b6d4,
    boostHex: 0x67e8f9,
    priceCredits: 250,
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
    swatch: 'linear-gradient(135deg, #d8b4fe, #6d28d9)',
    baseHex: 0xa855f7,
    boostHex: 0x38bdf8,
    priceCredits: 0,
    priceUsd: '$1.49',
    amountCents: 149,
  },
  PLASMA_PRISM: {
    id: 'PLASMA_PRISM',
    purchaseType: 'IAP',
    productId: 'trail_plasma_prism',
    label: 'Prismatic Spectrum',
    tier: 'Mythic',
    summary: 'Continuously shifting full-spectrum rainbow plasma & lighting.',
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
  'PLASMA_CRIMSON',
  'PLASMA_VIOLET',
  'PLASMA_PRISM',
];

export interface HudThemePreset {
  id: HudThemeId;
  purchaseType: PurchaseType;
  productId: string;
  label: string;
  tier: PremiumTier;
  summary: string;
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
    swatch: '#10b981',
    scoreClass: 'text-emerald-200',
    comboClass: 'text-lime-300',
    shieldActiveClass: 'bg-lime-400',
    nitroBarClass: 'bg-emerald-400',
    nitroBoostClass: 'bg-lime-300',
    ctaClass: 'bg-emerald-400 text-slate-950 hover:bg-emerald-300',
    priceCredits: 350,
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
    swatch: '#f43f5e',
    scoreClass: 'text-rose-100',
    comboClass: 'text-rose-400',
    shieldActiveClass: 'bg-rose-400',
    nitroBarClass: 'bg-orange-400',
    nitroBoostClass: 'bg-rose-400',
    ctaClass: 'bg-rose-400 text-slate-950 hover:bg-rose-300',
    priceCredits: 400,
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
  HUD_GOLD: {
    id: 'HUD_GOLD',
    purchaseType: 'IAP',
    productId: 'hud_imperial_gold',
    label: 'Imperial Gold',
    tier: 'Legendary',
    summary: 'Luxury champagne-gold VIP telemetry bars & accents.',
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
};

export const HUD_THEME_ORDER: HudThemeId[] = [
  'HUD_AMBER',
  'HUD_EMERALD',
  'HUD_CRIMSON',
  'HUD_CYBER',
  'HUD_GOLD',
];

export interface PremiumBundle {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  priceUsd: string;
  amountCents: number;
  credits: number;
  planes?: PlaneId[];
  fonts?: FontPackId[];
  trails?: TrailId[];
  hudThemes?: HudThemeId[];
  highlights: string[];
}

export const PREMIUM_BUNDLES: PremiumBundle[] = [
  {
    id: 'bundle_apex_fleet',
    name: 'Apex Fleet Pack',
    tagline: 'All 3 premium IAP aircraft + bonus SC',
    badge: 'Save 38%',
    priceUsd: '$9.99',
    amountCents: 999,
    credits: 1000,
    planes: ['NEEDLE_X9', 'TITAN_GUNSHIP', 'SERAPH_SOLAR'],
    highlights: [
      'Needle X-9 Mach formula jet',
      'Titan Twin-Boom (+1 Shield)',
      'Seraph Halo Mythic ring-wing',
      '+1,000 bonus Solar Credits',
    ],
  },
  {
    id: 'bundle_typography_studio',
    name: 'Master Typography Pack',
    tagline: 'All 3 premium IAP display font packs',
    badge: 'Save 30%',
    priceUsd: '$4.49',
    amountCents: 449,
    credits: 300,
    fonts: ['SYNE_AVANT', 'PRESS_START_RETRO', 'CINZEL_APEX'],
    highlights: [
      'Syne Motorsport wide poster',
      'Arcade 8-Bit retro pixel',
      'Cinzel Royal Gold w/ gold sheen',
      '+300 bonus Solar Credits',
    ],
  },
  {
    id: 'bundle_fx_cockpit',
    name: 'FX & Cockpit Ultimate',
    tagline: 'All premium IAP trails & HUD themes',
    badge: 'Save 45%',
    priceUsd: '$5.99',
    amountCents: 599,
    credits: 400,
    trails: ['PLASMA_CRIMSON', 'PLASMA_VIOLET', 'PLASMA_PRISM'],
    hudThemes: ['HUD_CYBER', 'HUD_GOLD'],
    highlights: [
      'Prismatic Spectrum rainbow trail',
      'Crimson Overburn & Void trails',
      'Violet Synth & Imperial Gold HUDs',
      '+400 bonus Solar Credits',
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
