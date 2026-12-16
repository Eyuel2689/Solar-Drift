import {
  HudThemeId,
  PLANE_PRESETS,
  PlaneId,
  TopographyId,
  TrailId,
} from './premium';
import {
  BlitzMedal,
  CraftUpgrades,
  GAME_MODE_SPECS,
  GameMode,
  getDailySpotlightMode,
  LiveryId,
} from './types';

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
  hullIntegrity: number; // 0..100 — degrades on runs/impacts; <= 25 grounds the craft
  repairAdsProgress: number; // 0..3 — watched ads accumulated toward multi-ad repair
  ownedLiveries: LiveryId[];
  selectedLivery: LiveryId;
  ownedPlanes: PlaneId[];
  selectedPlane: PlaneId;
  ownedTopographies: TopographyId[];
  selectedTopography: TopographyId;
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

export interface PurchaseRecord {
  uid: string;
  productId: string;
  mode: 'stripe' | 'rewarded';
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
    costs: [12000, 22000, 38000, 58000, 85000],
    statLabel: (lv) => `+${lv * 4}% surge · -${lv * 7}% drain`,
  },
  {
    key: 'shield',
    profileField: 'upgradeShield',
    name: 'Shield Matrix',
    summary: 'Adds extra impact barrier bars & reduces hull wear per hit.',
    maxLevel: 3,
    costs: [18000, 42000, 78000],
    statLabel: (lv) => `${3 + lv} max shields`,
  },
  {
    key: 'magnet',
    profileField: 'upgradeMagnet',
    name: 'Shard Magnet',
    summary: 'Pulls nearby golden shards toward your craft.',
    maxLevel: 5,
    costs: [10000, 19000, 32000, 50000, 75000],
    statLabel: (lv) => (lv === 0 ? 'No pull radius' : `${(2.8 + lv * 1.45).toFixed(1)}m pull`),
  },
  {
    key: 'handling',
    profileField: 'upgradeHandling',
    name: 'Aero Thrusters',
    summary: 'Sharper lateral carving & faster drift recovery.',
    maxLevel: 5,
    costs: [12000, 22000, 36000, 55000, 80000],
    statLabel: (lv) => `+${lv * 6}% steer response`,
  },
];

// === HULL INTEGRITY & MULTI-AD REPAIR CONSTANTS ===
export const HULL_CRITICAL_THRESHOLD = 25; // <= 25% grounds the aircraft until repaired
export const HULL_DAMAGED_THRESHOLD = 65; // < 65% incurs -1 starting shield & -8% speed penalty
export const REPAIR_PARTIAL_AMOUNT = 45; // +45% hull restored
export const REPAIR_PARTIAL_COST_SC = 400;
export const REPAIR_PARTIAL_ADS = 2; // Watch 2 rewarded ads for partial repair
export const REPAIR_FULL_COST_SC = 800;
export const REPAIR_FULL_ADS = 3; // Watch 3 rewarded ads for full 100% overhaul

// === IN-RUN EMERGENCY REVIVE & REWARDED AD PAYOUTS ===
export const REVIVE_COST_CREDITS = 2500;
export const REVIVE_AD_COUNT = 2; // Watch 2 rewarded ads for emergency shield reboot
export const SPONSOR_REWARD_CREDITS = 1200; // More SC when watching rewarded ads
export const RUN_AD_MULTIPLIER = 3;

export function getTotalUpgradeLevel(profile: PlayerProfile): number {
  return (
    profile.upgradeNitro +
    profile.upgradeShield +
    profile.upgradeMagnet +
    profile.upgradeHandling
  );
}

export function hasAnyPremiumIapPlane(profile: PlayerProfile): boolean {
  return profile.ownedPlanes.some((id) => {
    const level = PLANE_PRESETS[id]?.accessLevel;
    return level === 'PRO' || level === 'APEX_ELITE';
  });
}

export function hasApexElitePlane(profile: PlayerProfile): boolean {
  return profile.ownedPlanes.some((id) => PLANE_PRESETS[id]?.accessLevel === 'APEX_ELITE');
}

export function getEffectiveRepairCosts(profile: PlayerProfile): {
  partialCostSc: number;
  fullCostSc: number;
  discountPct: number;
} {
  const plane = PLANE_PRESETS[profile.selectedPlane] ?? PLANE_PRESETS.STRIKER_MK1;
  const discount = Math.min(0.65, plane.repairDiscount + (profile.hasSolarPass ? 0.2 : 0));
  return {
    partialCostSc: Math.round((REPAIR_PARTIAL_COST_SC * (1 - discount)) / 10) * 10,
    fullCostSc: Math.round((REPAIR_FULL_COST_SC * (1 - discount)) / 10) * 10,
    discountPct: Math.round(discount * 100),
  };
}

export function getModeLockReason(_mode: GameMode, _profile: PlayerProfile): string | null {
  return null;
}

export function getHullCondition(hullIntegrity: number): {
  status: 'OPTIMAL' | 'WORN' | 'DAMAGED' | 'CRITICAL';
  label: string;
  barClass: string;
  textClass: string;
  penaltyText: string;
} {
  if (hullIntegrity <= HULL_CRITICAL_THRESHOLD) {
    return {
      status: 'CRITICAL',
      label: 'GROUNDED',
      barClass: 'bg-rose-500',
      textClass: 'text-rose-400',
      penaltyText: 'Flight locked — repair aircraft before launching.',
    };
  }
  if (hullIntegrity < HULL_DAMAGED_THRESHOLD) {
    return {
      status: 'DAMAGED',
      label: 'DAMAGED',
      barClass: 'bg-amber-400',
      textClass: 'text-amber-300',
      penaltyText: '-1 Starting Shield & -8% top speed until repaired.',
    };
  }
  if (hullIntegrity < 90) {
    return {
      status: 'WORN',
      label: 'WORN',
      barClass: 'bg-sky-400',
      textClass: 'text-sky-300',
      penaltyText: 'Minor canyon abrasion. Full performance active.',
    };
  }
  return {
    status: 'OPTIMAL',
    label: 'OPTIMAL',
    barClass: 'bg-emerald-400',
    textClass: 'text-emerald-300',
    penaltyText: 'Airframe nominal. Full shields & velocity active.',
  };
}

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
  const spotlightMode = getDailySpotlightMode(dateKey);
  const spotlightSpec = GAME_MODE_SPECS[spotlightMode];
  return [
    {
      id: `daily_spotlight_${spotlightMode}_${dateKey}`,
      scope: 'DAILY',
      title: `Daily Spotlight: ${spotlightSpec.shortLabel}`,
      description: `Fly 1,500 m in today's featured ${spotlightSpec.shortLabel} mode (+25% SC payout).`,
      target: 1500,
      rewardCredits: 550,
      getProgress: () => getDailySpotlightDistance(dateKey),
    },
    {
      id: `daily_rings_${dateKey}`,
      scope: 'DAILY',
      title: 'Ring Runner',
      description: 'Thread 12 Solar Rings today.',
      target: 12,
      rewardCredits: 350,
      getProgress: (p) => (p.dailyDate === dateKey ? p.dailyRings : 0),
    },
    {
      id: `daily_nearmiss_${dateKey}`,
      scope: 'DAILY',
      title: 'Razor Margin',
      description: 'Score 8 Near Misses today.',
      target: 8,
      rewardCredits: 450,
      getProgress: (p) => (p.dailyDate === dateKey ? p.dailyNearMisses : 0),
    },
    {
      id: `daily_dist_${dateKey}`,
      scope: 'DAILY',
      title: 'Canyon Patrol',
      description: 'Fly 2,500 meters total today.',
      target: 2500,
      rewardCredits: 600,
      getProgress: (p) => (p.dailyDate === dateKey ? p.dailyDistance : 0),
    },
    {
      id: 'career_rings_50',
      scope: 'CAREER',
      title: 'Solar Specialist',
      description: 'Thread 50 Solar Rings across all runs.',
      target: 50,
      rewardCredits: 1200,
      getProgress: (p) => p.totalRings,
    },
    {
      id: 'career_dist_3000',
      scope: 'CAREER',
      title: 'Deep Gorge Ace',
      description: 'Reach 3,000 meters in a single run.',
      target: 3000,
      rewardCredits: 1800,
      getProgress: (p) => p.bestDistance,
    },
    {
      id: 'career_nearmiss_40',
      scope: 'CAREER',
      title: 'Fearless Drifter',
      description: 'Pull off 40 Near Misses lifetime.',
      target: 40,
      rewardCredits: 1500,
      getProgress: (p) => p.totalNearMisses,
    },
    {
      id: 'career_speed_620',
      scope: 'CAREER',
      title: 'Mach Chaser',
      description: 'Hit 620 km/h peak speed.',
      target: 620,
      rewardCredits: 2200,
      getProgress: (p) => p.peakSpeedKmh,
    },
  ];
}

export const DAILY_STREAK_REWARDS = [200, 350, 500, 750, 1000, 1400, 2200];

export interface StoreProduct {
  id: string;
  name: string;
  tagline: string;
  priceCredits?: number;
  adsRequired?: number;
  priceUsd: string;
  amountCents: number;
  credits: number;
  grantsSolarPass?: boolean;
  restoresHull?: boolean;
  planes?: PlaneId[];
  topographies?: TopographyId[];
  trails?: TrailId[];
  hudThemes?: HudThemeId[];
  badge?: string;
  perks?: string[];
}

export const SOLAR_PASS_COST_SC = 350000;

export const STORE_CATALOG: StoreProduct[] = [
  {
    id: 'solar_pass_vip',
    name: 'Solar Pass VIP',
    tagline: 'Lifetime arcade upgrade with instant gold craft & 2× SC payouts',
    priceCredits: SOLAR_PASS_COST_SC,
    priceUsd: '',
    amountCents: 0,
    credits: 0,
    grantsSolarPass: true,
    restoresHull: true,
    badge: 'VIP Pass',
    perks: [
      '2× Solar Credits on every run forever',
      'Instant Phantom Gold livery + 100% hull restore',
      '1 Free Emergency Revive per run & -35% hull wear',
      '20% SC repair discount & +65 Pilot Power Rating',
    ],
  },
  {
    id: 'pack_starter_15k',
    name: 'Starter Cell Pack',
    tagline: 'Watch 5 rewarded ads to unlock 15,000 SC',
    adsRequired: 5,
    priceUsd: '',
    amountCents: 0,
    credits: 15000,
    badge: '3,000 SC / Ad',
  },
  {
    id: 'pack_vault_45k',
    name: 'Canyon Vault',
    tagline: 'Watch 12 rewarded ads to unlock 45,000 SC',
    adsRequired: 12,
    priceUsd: '',
    amountCents: 0,
    credits: 45000,
    badge: 'Popular · 3,750/Ad',
  },
  {
    id: 'pack_treasury_120k',
    name: 'Apex Treasury',
    tagline: 'Watch 25 rewarded ads to unlock 120,000 SC',
    adsRequired: 25,
    priceUsd: '',
    amountCents: 0,
    credits: 120000,
    badge: 'Best Yield · 4,800/Ad',
  },
];

export function createDefaultProfile(uid = 'guest', displayName = 'Guest Pilot'): PlayerProfile {
  const today = getUtcDateKey();
  return {
    uid,
    displayName: sanitizeCallsign(displayName),
    credits: 500,
    totalCreditsEarned: 500,
    bestScore: 0,
    bestDistance: 0,
    peakSpeedKmh: 0,
    totalRuns: 0,
    totalRings: 0,
    totalNearMisses: 0,
    hasSolarPass: false,
    hullIntegrity: 100,
    repairAdsProgress: 0,
    ownedLiveries: ['ALPINE_WHITE'],
    selectedLivery: 'ALPINE_WHITE',
    ownedPlanes: ['STRIKER_MK1'],
    selectedPlane: 'STRIKER_MK1',
    ownedTopographies: ['RED_MESA'],
    selectedTopography: 'RED_MESA',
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
    const hull =
      typeof parsed.hullIntegrity === 'number' && Number.isFinite(parsed.hullIntegrity)
        ? Math.max(0, Math.min(100, Math.round(parsed.hullIntegrity)))
        : 100;
    const repairAds =
      typeof parsed.repairAdsProgress === 'number' && Number.isFinite(parsed.repairAdsProgress)
        ? Math.max(0, Math.min(3, Math.round(parsed.repairAdsProgress)))
        : 0;
    const merged: PlayerProfile = {
      ...base,
      ...parsed,
      uid: 'guest',
      displayName: sanitizeCallsign(parsed.displayName || 'Guest Pilot'),
      hullIntegrity: hull,
      repairAdsProgress: repairAds,
      ownedLiveries:
        Array.isArray(parsed.ownedLiveries) && parsed.ownedLiveries.length > 0
          ? (Array.from(new Set(['ALPINE_WHITE', ...parsed.ownedLiveries])) as LiveryId[])
          : ['ALPINE_WHITE'],
      ownedPlanes:
        Array.isArray(parsed.ownedPlanes) && parsed.ownedPlanes.length > 0
          ? (Array.from(new Set(['STRIKER_MK1', ...parsed.ownedPlanes])) as PlaneId[])
          : ['STRIKER_MK1'],
      selectedPlane: parsed.selectedPlane || 'STRIKER_MK1',
      ownedTopographies:
        Array.isArray(parsed.ownedTopographies) && parsed.ownedTopographies.length > 0
          ? (Array.from(new Set(['RED_MESA', ...parsed.ownedTopographies])) as TopographyId[])
          : ['RED_MESA'],
      selectedTopography: parsed.selectedTopography || 'RED_MESA',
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

export interface ModeRecordEntry {
  bestScore: number;
  bestDistance: number;
  bestMedal?: Exclude<BlitzMedal, null>;
}

export type ModeRecords = Record<GameMode, ModeRecordEntry>;

const MODE_RECORDS_KEY = 'solar_drift_mode_records_v1';
const SPOTLIGHT_DAILY_KEY = 'solar_drift_spotlight_daily_v1';
const MEDAL_RANK: Record<Exclude<BlitzMedal, null>, number> = {
  BRONZE: 1,
  SILVER: 2,
  GOLD: 3,
};

function defaultModeRecords(): ModeRecords {
  return {
    ENDLESS: { bestScore: 0, bestDistance: 0 },
    SOLAR_RUSH: { bestScore: 0, bestDistance: 0 },
    HYPER_MACH: { bestScore: 0, bestDistance: 0 },
    APEX_OVERDRIVE: { bestScore: 0, bestDistance: 0 },
  };
}

export function loadModeRecords(): ModeRecords {
  const base = defaultModeRecords();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(MODE_RECORDS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<ModeRecords>;
    (Object.keys(base) as GameMode[]).forEach((mode) => {
      const entry = parsed[mode];
      if (entry && typeof entry === 'object') {
        base[mode] = {
          bestScore:
            typeof entry.bestScore === 'number' && Number.isFinite(entry.bestScore)
              ? Math.max(0, Math.floor(entry.bestScore))
              : 0,
          bestDistance:
            typeof entry.bestDistance === 'number' && Number.isFinite(entry.bestDistance)
              ? Math.max(0, Math.floor(entry.bestDistance))
              : 0,
          bestMedal:
            entry.bestMedal === 'GOLD' || entry.bestMedal === 'SILVER' || entry.bestMedal === 'BRONZE'
              ? entry.bestMedal
              : undefined,
        };
      }
    });
  } catch {
    // Ignore storage errors
  }
  return base;
}

export function recordModeResult(
  mode: GameMode,
  score: number,
  distance: number,
  medal: BlitzMedal = null
): ModeRecords {
  const records = loadModeRecords();
  const prev = records[mode];
  let bestMedal = prev.bestMedal;
  if (medal && (!bestMedal || MEDAL_RANK[medal] > MEDAL_RANK[bestMedal])) {
    bestMedal = medal;
  }
  records[mode] = {
    bestScore: Math.max(prev.bestScore, Math.floor(score)),
    bestDistance: Math.max(prev.bestDistance, Math.floor(distance)),
    ...(bestMedal ? { bestMedal } : {}),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MODE_RECORDS_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage errors
    }
  }
  return records;
}

export function getDailySpotlightDistance(dateKey = getUtcDateKey()): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(SPOTLIGHT_DAILY_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { dateKey?: string; distance?: number };
    if (parsed.dateKey === dateKey && typeof parsed.distance === 'number') {
      return Math.max(0, Math.floor(parsed.distance));
    }
  } catch {
    // Ignore storage errors
  }
  return 0;
}

export function addDailySpotlightDistance(
  deltaMeters: number,
  dateKey = getUtcDateKey()
): number {
  const next = getDailySpotlightDistance(dateKey) + Math.max(0, Math.floor(deltaMeters));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        SPOTLIGHT_DAILY_KEY,
        JSON.stringify({ dateKey, distance: next })
      );
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export type AdPackProgress = Record<string, number>;

const AD_PACK_PROGRESS_KEY = 'solar_drift_ad_pack_ads_v1';

export function loadAdPackProgress(): AdPackProgress {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(AD_PACK_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: AdPackProgress = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        clean[k] = Math.floor(v);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveAdPackProgress(progress: AdPackProgress) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AD_PACK_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}

