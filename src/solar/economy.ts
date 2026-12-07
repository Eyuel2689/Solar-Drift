import {
  FontPackId,
  HudThemeId,
  PlaneId,
  TrailId,
} from './premium';
import { CraftUpgrades, LiveryId } from './types';

export interface PlayerProfile {
  uid: string;
  displayName: string;
  credits: number;
  totalCreditsEarned: number;
  bestScore: number;
  bestDistance: number;
  peakSpeedKmh: number;
  totalRuns: number;
  totalRings: number;
  totalNearMisses: number;
  hasSolarPass: boolean;
  ownedLiveries: LiveryId[];
  selectedLivery: LiveryId;
  ownedPlanes: PlaneId[];
  selectedPlane: PlaneId;
  ownedFonts: FontPackId[];
  selectedFont: FontPackId;
  ownedTrails: TrailId[];
  selectedTrail: TrailId;
  ownedHudThemes: HudThemeId[];
  selectedHudTheme: HudThemeId;
  upgradeNitro: number;
  upgradeShield: number;
  upgradeMagnet: number;
  upgradeHandling: number;
  claimedMissions: string[];
  dailyStreak: number;
  lastDailyClaimDate: string;
  dailyDate: string;
  dailyRings: number;
  dailyNearMisses: number;
  dailyDistance: number;
  updatedAt: number;
}

export interface LeaderboardEntry {
  uid: string;
  pilotName: string;
  score: number;
  distance: number;
  peakSpeedKmh: number;
  ringsPassed: number;
  nearMisses: number;
  livery: LiveryId;
  hasSolarPass: boolean;
  updatedAt: number;
}

export interface PurchaseRecord {
  uid: string;
  productId: string;
  mode: 'stripe' | 'sandbox' | 'rewarded';
  creditsGranted: number;
  amountCents: number;
  sessionId: string;
  createdAt: number;
}

export type UpgradeKey = 'nitro' | 'shield' | 'magnet' | 'handling';

export interface UpgradeSpec {
  key: UpgradeKey;
  profileField: 'upgradeNitro' | 'upgradeShield' | 'upgradeMagnet' | 'upgradeHandling';
  name: string;
  summary: string;
  maxLevel: number;
  costs: number[];
  statLabel: (level: number) => string;
}

export const UPGRADE_SPECS: UpgradeSpec[] = [
  {
    key: 'nitro',
    profileField: 'upgradeNitro',
    name: 'Nitro Core',
    summary: 'Boosts top surge velocity & slows afterburner drain.',
    maxLevel: 5,
    costs: [150, 300, 520, 820, 1250],
    statLabel: (lv) => `+${lv * 4}% surge · -${lv * 7}% drain`,
  },
  {
    key: 'shield',
    profileField: 'upgradeShield',
    name: 'Shield Matrix',
    summary: 'Adds extra impact barrier bars & longer recovery.',
    maxLevel: 3,
    costs: [280, 650, 1200],
    statLabel: (lv) => `${3 + lv} max shields`,
  },
  {
    key: 'magnet',
    profileField: 'upgradeMagnet',
    name: 'Shard Magnet',
    summary: 'Pulls nearby golden shards & shield cells toward your craft.',
    maxLevel: 5,
    costs: [140, 260, 440, 700, 1050],
    statLabel: (lv) => (lv === 0 ? 'No pull radius' : `${(2.8 + lv * 1.45).toFixed(1)}m pull`),
  },
  {
    key: 'handling',
    profileField: 'upgradeHandling',
    name: 'Aero Thrusters',
    summary: 'Sharper lateral carving & faster drift recovery.',
    maxLevel: 5,
    costs: [140, 280, 480, 760, 1150],
    statLabel: (lv) => `+${lv * 6}% steer response`,
  },
];

export interface MissionDef {
  id: string;
  scope: 'DAILY' | 'CAREER';
  title: string;
  description: string;
  target: number;
  rewardCredits: number;
  getProgress: (p: PlayerProfile) => number;
}

export function getUtcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getYesterdayUtcKey(now = new Date()): string {
  const prev = new Date(now.getTime() - 86400000);
  return prev.toISOString().slice(0, 10);
}

export function buildMissionsForDate(dateKey: string): MissionDef[] {
  return [
    {
      id: `daily_rings_${dateKey}`,
      scope: 'DAILY',
      title: 'Ring Runner',
      description: 'Thread 12 Solar Rings today.',
      target: 12,
      rewardCredits: 45,
      getProgress: (p) => (p.dailyDate === dateKey ? p.dailyRings : 0),
    },
    {
      id: `daily_nearmiss_${dateKey}`,
      scope: 'DAILY',
      title: 'Razor Margin',
      description: 'Score 8 Near Misses today.',
      target: 8,
      rewardCredits: 55,
      getProgress: (p) => (p.dailyDate === dateKey ? p.dailyNearMisses : 0),
    },
    {
      id: `daily_dist_${dateKey}`,
      scope: 'DAILY',
      title: 'Canyon Patrol',
      description: 'Fly 2,500 meters total today.',
      target: 2500,
      rewardCredits: 70,
      getProgress: (p) => (p.dailyDate === dateKey ? p.dailyDistance : 0),
    },
    {
      id: 'career_rings_50',
      scope: 'CAREER',
      title: 'Solar Specialist',
      description: 'Thread 50 Solar Rings across all runs.',
      target: 50,
      rewardCredits: 120,
      getProgress: (p) => p.totalRings,
    },
    {
      id: 'career_dist_3000',
      scope: 'CAREER',
      title: 'Deep Gorge Ace',
      description: 'Reach 3,000 meters in a single run.',
      target: 3000,
      rewardCredits: 150,
      getProgress: (p) => p.bestDistance,
    },
    {
      id: 'career_nearmiss_40',
      scope: 'CAREER',
      title: 'Fearless Drifter',
      description: 'Pull off 40 Near Misses lifetime.',
      target: 40,
      rewardCredits: 140,
      getProgress: (p) => p.totalNearMisses,
    },
    {
      id: 'career_speed_620',
      scope: 'CAREER',
      title: 'Mach Chaser',
      description: 'Hit 620 km/h peak speed.',
      target: 620,
      rewardCredits: 180,
      getProgress: (p) => p.peakSpeedKmh,
    },
  ];
}

export const DAILY_STREAK_REWARDS = [25, 35, 50, 65, 80, 100, 150];

export interface StoreProduct {
  id: string;
  name: string;
  tagline: string;
  priceUsd: string;
  amountCents: number;
  credits: number;
  grantsSolarPass?: boolean;
  planes?: PlaneId[];
  fonts?: FontPackId[];
  trails?: TrailId[];
  hudThemes?: HudThemeId[];
  badge?: string;
  perks?: string[];
}

export const STORE_CATALOG: StoreProduct[] = [
  {
    id: 'solar_pass_vip',
    name: 'Solar Pass VIP',
    tagline: 'Lifetime arcade upgrade & instant gold craft',
    priceUsd: '$4.99',
    amountCents: 499,
    credits: 500,
    grantsSolarPass: true,
    badge: 'Best Value',
    perks: [
      '2× Solar Credits on every run forever',
      'Instant Phantom Gold livery unlock',
      '1 Free Emergency Revive per run',
      'VIP gold callsign tag on global leaderboard',
      '+500 bonus Solar Credits immediately',
    ],
  },
  {
    id: 'pack_starter_600',
    name: 'Starter Cell Pack',
    tagline: 'Quick boost for your first craft upgrades',
    priceUsd: '$1.99',
    amountCents: 199,
    credits: 600,
  },
  {
    id: 'pack_vault_1800',
    name: 'Canyon Vault',
    tagline: 'Includes +20% bonus Solar Credits',
    priceUsd: '$4.99',
    amountCents: 499,
    credits: 1800,
    badge: 'Popular',
  },
  {
    id: 'pack_treasury_4200',
    name: 'Apex Treasury',
    tagline: 'Includes +40% bonus Solar Credits',
    priceUsd: '$9.99',
    amountCents: 999,
    credits: 4200,
  },
];

export const REVIVE_COST_CREDITS = 80;
export const SPONSOR_REWARD_CREDITS = 250;
export const RUN_AD_MULTIPLIER = 3;

export function createDefaultProfile(uid = 'guest', displayName = 'Guest Pilot'): PlayerProfile {
  const today = getUtcDateKey();
  return {
    uid,
    displayName: sanitizeCallsign(displayName),
    credits: 50,
    totalCreditsEarned: 50,
    bestScore: 0,
    bestDistance: 0,
    peakSpeedKmh: 0,
    totalRuns: 0,
    totalRings: 0,
    totalNearMisses: 0,
    hasSolarPass: false,
    ownedLiveries: ['ALPINE_WHITE'],
    selectedLivery: 'ALPINE_WHITE',
    ownedPlanes: ['STRIKER_MK1'],
    selectedPlane: 'STRIKER_MK1',
    ownedFonts: ['OXANIUM_STD'],
    selectedFont: 'OXANIUM_STD',
    ownedTrails: ['LIVERY_DEFAULT'],
    selectedTrail: 'LIVERY_DEFAULT',
    ownedHudThemes: ['HUD_AMBER'],
    selectedHudTheme: 'HUD_AMBER',
    upgradeNitro: 0,
    upgradeShield: 0,
    upgradeMagnet: 0,
    upgradeHandling: 0,
    claimedMissions: [],
    dailyStreak: 0,
    lastDailyClaimDate: '',
    dailyDate: today,
    dailyRings: 0,
    dailyNearMisses: 0,
    dailyDistance: 0,
    updatedAt: Date.now(),
  };
}

export function extractUpgrades(profile: PlayerProfile): CraftUpgrades {
  return {
    nitro: profile.upgradeNitro,
    shield: profile.upgradeShield,
    magnet: profile.upgradeMagnet,
    handling: profile.upgradeHandling,
  };
}

export function sanitizeCallsign(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9 _\-.]/g, '').trim().slice(0, 28);
  return cleaned.length > 0 ? cleaned : 'Canyon Pilot';
}

export function normalizeDailyCounters(profile: PlayerProfile): PlayerProfile {
  const today = getUtcDateKey();
  if (profile.dailyDate === today) return profile;
  // Prune old daily mission IDs to keep array strictly bounded
  const keptClaims = profile.claimedMissions
    .filter((id) => !id.startsWith('daily_') || id.endsWith(today))
    .slice(0, 36);
  return {
    ...profile,
    dailyDate: today,
    dailyRings: 0,
    dailyNearMisses: 0,
    dailyDistance: 0,
    claimedMissions: keptClaims,
  };
}

export const LOCAL_PROFILE_KEY = 'solar_drift_profile_v1';

export function loadLocalProfile(): PlayerProfile {
  if (typeof window === 'undefined') return createDefaultProfile();
  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const base = createDefaultProfile('guest', parsed.displayName || 'Guest Pilot');
    const merged: PlayerProfile = {
      ...base,
      ...parsed,
      uid: 'guest',
      displayName: sanitizeCallsign(parsed.displayName || 'Guest Pilot'),
      ownedLiveries:
        Array.isArray(parsed.ownedLiveries) && parsed.ownedLiveries.length > 0
          ? (Array.from(new Set(['ALPINE_WHITE', ...parsed.ownedLiveries])) as LiveryId[])
          : ['ALPINE_WHITE'],
      ownedPlanes:
        Array.isArray(parsed.ownedPlanes) && parsed.ownedPlanes.length > 0
          ? (Array.from(new Set(['STRIKER_MK1', ...parsed.ownedPlanes])) as PlaneId[])
          : ['STRIKER_MK1'],
      selectedPlane: parsed.selectedPlane || 'STRIKER_MK1',
      ownedFonts:
        Array.isArray(parsed.ownedFonts) && parsed.ownedFonts.length > 0
          ? (Array.from(new Set(['OXANIUM_STD', ...parsed.ownedFonts])) as FontPackId[])
          : ['OXANIUM_STD'],
      selectedFont: parsed.selectedFont || 'OXANIUM_STD',
      ownedTrails:
        Array.isArray(parsed.ownedTrails) && parsed.ownedTrails.length > 0
          ? (Array.from(new Set(['LIVERY_DEFAULT', ...parsed.ownedTrails])) as TrailId[])
          : ['LIVERY_DEFAULT'],
      selectedTrail: parsed.selectedTrail || 'LIVERY_DEFAULT',
      ownedHudThemes:
        Array.isArray(parsed.ownedHudThemes) && parsed.ownedHudThemes.length > 0
          ? (Array.from(new Set(['HUD_AMBER', ...parsed.ownedHudThemes])) as HudThemeId[])
          : ['HUD_AMBER'],
      selectedHudTheme: parsed.selectedHudTheme || 'HUD_AMBER',
      claimedMissions: Array.isArray(parsed.claimedMissions)
        ? parsed.claimedMissions.slice(0, 38)
        : [],
    };
    return normalizeDailyCounters(merged);
  } catch {
    return createDefaultProfile();
  }
}

export function saveLocalProfile(profile: PlayerProfile) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors
  }
}
