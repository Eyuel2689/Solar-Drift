import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Flame,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { GameHubModal, HubTab } from './components/GameHubModal';
import { RewardedAdModal } from './components/RewardedAdModal';
import { RewardedAdRequest, tryShowNativeRewardedAd } from './solar/ads';
import {
  buildMissionsForDate,
  DAILY_STREAK_REWARDS,
  extractUpgrades,
  getEffectiveRepairCosts,
  getHullCondition,
  getModeLockReason,
  getUtcDateKey,
  getYesterdayUtcKey,
  HULL_CRITICAL_THRESHOLD,
  loadLocalProfile,
  normalizeDailyCounters,
  PlayerProfile,
  REPAIR_FULL_ADS,
  REPAIR_PARTIAL_ADS,
  REPAIR_PARTIAL_AMOUNT,
  REVIVE_AD_COUNT,
  REVIVE_COST_CREDITS,
  RUN_AD_MULTIPLIER,
  saveLocalProfile,
  SPONSOR_REWARD_CREDITS,
  STORE_CATALOG,
  StoreProduct,
  UPGRADE_SPECS,
  UpgradeKey,
} from './solar/economy';
import { SolarDriftEngine } from './solar/engine';
import {
  applyRestoredProductIds,
  rememberEntitlementSku,
  restoreGooglePlayPurchases,
} from './solar/billing';
import {
  loadOrCreateCloudProfile,
  recordCloudPurchase,
  saveCloudProfile,
  subscribeAuth,
} from './solar/firebase';
import {
  HUD_THEME_PRESETS,
  HudThemeId,
  PLANE_PRESETS,
  PlaneId,
  TOPOGRAPHY_PRESETS,
  TopographyId,
  TRAIL_PRESETS,
  TrailId,
} from './solar/premium';
import {
  BIOME_ORDER,
  BIOME_PRESETS,
  BiomeId,
  CalloutEvent,
  CameraMode,
  GAME_MODE_ORDER,
  GAME_MODE_SPECS,
  GameMode,
  HudState,
  LIVERY_PRESETS,
  LiveryId,
  RunReport,
} from './solar/types';

const INITIAL_HUD: HudState = {
  gameState: 'TITLE',
  score: 0,
  highScore: 0,
  distance: 0,
  speedKmh: 0,
  peakSpeedKmh: 0,
  boost: 65,
  isBoosting: false,
  shields: 3,
  maxShields: 3,
  combo: 1,
  maxCombo: 1,
  comboTimer: 0,
  ringsPassed: 0,
  nearMisses: 0,
  shardsCollected: 0,
  creditsEarnedRun: 0,
  reviveUsedThisRun: false,
  freeRevivesRemaining: 0,
  powerRating: 100,
  creditMult: 1,
  gameMode: 'ENDLESS',
  timeRemaining: 90,
  overdriveTimer: 0,
  endReason: null,
  sector: 1,
  biome: 'GOLDEN_MESA',
  livery: 'ALPINE_WHITE',
  cameraMode: 'CHASE',
  autoBiome: true,
  webglError: null,
  hitFlash: 0,
};

const TONE_CLASSES: Record<CalloutEvent['tone'], string> = {
  amber: 'text-amber-300',
  cyan: 'text-teal-300',
  emerald: 'text-emerald-300',
  rose: 'text-rose-400',
};

const REDEEMED_SESSIONS_KEY = 'solar_drift_redeemed_sessions_v1';
const WHEEL_DATE_KEY = 'solar_drift_wheel_date_v1';

function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function loadLastWheelDate(): string {
  try {
    return window.localStorage.getItem(WHEEL_DATE_KEY) || '';
  } catch {
    return '';
  }
}

function saveLastWheelDate(dateKey: string) {
  try {
    window.localStorage.setItem(WHEEL_DATE_KEY, dateKey);
  } catch {
    // Ignore storage errors
  }
}

function hasRedeemedSession(sessionId: string): boolean {
  try {
    const raw = window.localStorage.getItem(REDEEMED_SESSIONS_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(sessionId);
  } catch {
    return false;
  }
}

function markSessionRedeemed(sessionId: string) {
  try {
    const raw = window.localStorage.getItem(REDEEMED_SESSIONS_KEY);
    const prev = raw ? (JSON.parse(raw) as string[]) : [];
    const next = Array.from(new Set([...prev, sessionId])).slice(-25);
    window.localStorage.setItem(REDEEMED_SESSIONS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SolarDriftEngine | null>(null);

  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const [callout, setCallout] = useState<CalloutEvent | null>(null);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [sfxMuted, setSfxMuted] = useState<boolean>(false);
  const [musicMuted, setMusicMuted] = useState<boolean>(false);

  // Pilot progression, cloud sync & restore state
  const [user, setUser] = useState<User | null>(null);
  const [restoreBusy, setRestoreBusy] = useState<boolean>(false);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadLocalProfile());
  const profileRef = useRef<PlayerProfile>(profile);
  const userRef = useRef<User | null>(null);

  // Pilot Hub modal & repair/revive state
  const [hubTab, setHubTab] = useState<HubTab | null>(null);
  const [groundedPromptOpen, setGroundedPromptOpen] = useState<boolean>(false);
  const [reviveAdsWatched, setReviveAdsWatched] = useState<number>(0);
  const [lastHullDamage, setLastHullDamage] = useState<number | null>(null);
  const [checkoutBusyId, setCheckoutBusyId] = useState<string | null>(null);
  const [hubNotice, setHubNotice] = useState<string | null>(null);
  const [lastSettledCredits, setLastSettledCredits] = useState<number | null>(null);
  const [runDoubled, setRunDoubled] = useState<boolean>(false);
  const [lastWheelDate, setLastWheelDate] = useState<string>(() => loadLastWheelDate());
  const [wheelAdSpinToken, setWheelAdSpinToken] = useState<number>(0);
  const [activeAd, setActiveAd] = useState<{
    request: RewardedAdRequest;
    onReward: () => void;
  } | null>(null);

  const calloutTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const showNotice = useCallback((msg: string) => {
    setHubNotice(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setHubNotice(null), 4500);
  }, []);

  const persistProfile = useCallback((next: PlayerProfile) => {
    const normalized = normalizeDailyCounters({ ...next, updatedAt: Date.now() });
    setProfile(normalized);
    profileRef.current = normalized;
    saveLocalProfile(normalized);
    engineRef.current?.setPlayerLoadout(
      extractUpgrades(normalized),
      normalized.hasSolarPass,
      normalized.bestScore,
      normalized.hullIntegrity
    );
    if (userRef.current) {
      void saveCloudProfile(normalized).catch((err) => {
        console.error('Failed to sync profile to Firestore:', err);
      });
    }
  }, []);

  // Apply completed run report to profile, missions, wallet, and hull wear
  const handleRunComplete = useCallback(
    (report: RunReport) => {
      const base = normalizeDailyCounters(profileRef.current);
      const nextHull = Math.max(0, Math.min(100, base.hullIntegrity - report.hullDamage));
      const next: PlayerProfile = {
        ...base,
        credits: base.credits + report.creditsEarned,
        totalCreditsEarned: base.totalCreditsEarned + report.creditsEarned,
        bestScore: Math.max(base.bestScore, report.score),
        bestDistance: Math.max(base.bestDistance, report.distance),
        peakSpeedKmh: Math.max(base.peakSpeedKmh, report.peakSpeedKmh),
        totalRuns: base.totalRuns + 1,
        totalRings: base.totalRings + report.ringsPassed,
        totalNearMisses: base.totalNearMisses + report.nearMisses,
        hullIntegrity: nextHull,
        dailyRings: base.dailyRings + report.ringsPassed,
        dailyNearMisses: base.dailyNearMisses + report.nearMisses,
        dailyDistance: base.dailyDistance + report.distance,
        updatedAt: Date.now(),
      };
      setLastSettledCredits(report.creditsEarned);
      setLastHullDamage(report.hullDamage);
      persistProfile(next);
    },
    [persistProfile]
  );

  // Initialize Three.js game engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new SolarDriftEngine(
      container,
      (snapshot) => {
        setHud(snapshot);
      },
      (ev) => {
        setCallout(ev);
        if (calloutTimerRef.current !== null) {
          window.clearTimeout(calloutTimerRef.current);
        }
        calloutTimerRef.current = window.setTimeout(() => {
          setCallout(null);
        }, 1050);
      },
      (report) => {
        handleRunComplete(report);
      }
    );
    engineRef.current = engine;

    // Apply initial saved craft finish, 3D plane chassis, plasma trail, topography & upgrades
    const initial = profileRef.current;
    engine.setPlane(initial.selectedPlane);
    engine.setLivery(initial.selectedLivery);
    engine.setTrail(initial.selectedTrail);
    engine.setTopography(initial.selectedTopography);
    engine.setHudTheme(initial.selectedHudTheme);
    engine.setPlayerLoadout(
      extractUpgrades(initial),
      initial.hasSolarPass,
      initial.bestScore,
      initial.hullIntegrity
    );

    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'h') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleRunComplete]);

  // Block game keyboard shortcuts whenever Pilot Hub, Grounded prompt, or Rewarded Ad modal is open
  useEffect(() => {
    engineRef.current?.setKeyboardBlocked(
      hubTab !== null || activeAd !== null || groundedPromptOpen
    );
  }, [hubTab, activeAd, groundedPromptOpen]);

  // Subscribe to Firebase Google Auth state
  useEffect(() => {
    const unsubscribe = subscribeAuth((firebaseUser) => {
      setUser(firebaseUser);
      userRef.current = firebaseUser;
      if (firebaseUser) {
        void loadOrCreateCloudProfile(firebaseUser, profileRef.current)
          .then((cloudProfile) => {
            setProfile(cloudProfile);
            profileRef.current = cloudProfile;
            saveLocalProfile(cloudProfile);
            engineRef.current?.setPlane(cloudProfile.selectedPlane);
            engineRef.current?.setLivery(cloudProfile.selectedLivery);
            engineRef.current?.setTrail(cloudProfile.selectedTrail);
            engineRef.current?.setTopography(cloudProfile.selectedTopography);
            engineRef.current?.setHudTheme(cloudProfile.selectedHudTheme);
            engineRef.current?.setPlayerLoadout(
              extractUpgrades(cloudProfile),
              cloudProfile.hasSolarPass,
              cloudProfile.bestScore,
              cloudProfile.hullIntegrity
            );
          })
          .catch((err) => {
            console.error('Could not load cloud profile:', err);
          });
      }
    });
    return unsubscribe;
  }, []);

  // Handle Stripe redirect verification on return
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('checkout_session_id');
    const canceled = params.get('checkout_canceled');

    if (canceled === '1') {
      setHubTab('STORE');
      showNotice('Checkout was canceled. No charge was made.');
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    if (sessionId && !hasRedeemedSession(sessionId)) {
      window.history.replaceState({}, '', window.location.pathname);
      void fetch('/api/checkout/verify-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => r.json())
        .then(
          (res: {
            verified?: boolean;
            sessionId?: string;
            product?: {
              id: string;
              name: string;
              credits: number;
              amountCents: number;
              grantsSolarPass: boolean;
              restoresHull?: boolean;
              planes?: PlaneId[];
              topographies?: TopographyId[];
              trails?: TrailId[];
              hudThemes?: HudThemeId[];
            };
          }) => {
            if (!res.verified || !res.product) return;
            markSessionRedeemed(sessionId);
            const cur = profileRef.current;
            const p = res.product;
            const nextOwnedLiveries = p.grantsSolarPass
              ? (Array.from(new Set([...cur.ownedLiveries, 'PHANTOM_GOLD'])) as LiveryId[])
              : cur.ownedLiveries;
            const nextOwnedPlanes = p.planes?.length
              ? (Array.from(new Set([...cur.ownedPlanes, ...p.planes])) as PlaneId[])
              : cur.ownedPlanes;
            const nextOwnedTopos = p.topographies?.length
              ? (Array.from(new Set([...cur.ownedTopographies, ...p.topographies])) as TopographyId[])
              : cur.ownedTopographies;
            const nextOwnedTrails = p.trails?.length
              ? (Array.from(new Set([...cur.ownedTrails, ...p.trails])) as TrailId[])
              : cur.ownedTrails;
            const nextOwnedHud = p.hudThemes?.length
              ? (Array.from(new Set([...cur.ownedHudThemes, ...p.hudThemes])) as HudThemeId[])
              : cur.ownedHudThemes;

            const nextSelectedPlane =
              p.planes && p.planes.length === 1 ? p.planes[0] : cur.selectedPlane;
            const nextSelectedTopo =
              p.topographies && p.topographies.length === 1
                ? p.topographies[0]
                : cur.selectedTopography;
            const nextSelectedTrail =
              p.trails && p.trails.length === 1 ? p.trails[0] : cur.selectedTrail;
            const nextSelectedHud =
              p.hudThemes && p.hudThemes.length === 1 ? p.hudThemes[0] : cur.selectedHudTheme;

            const updated: PlayerProfile = {
              ...cur,
              credits: cur.credits + p.credits,
              totalCreditsEarned: cur.totalCreditsEarned + p.credits,
              hasSolarPass: cur.hasSolarPass || p.grantsSolarPass,
              hullIntegrity: p.restoresHull ? 100 : cur.hullIntegrity,
              repairAdsProgress: p.restoresHull ? 0 : cur.repairAdsProgress,
              ownedLiveries: nextOwnedLiveries,
              selectedLivery: p.grantsSolarPass ? 'PHANTOM_GOLD' : cur.selectedLivery,
              ownedPlanes: nextOwnedPlanes,
              selectedPlane: nextSelectedPlane,
              ownedTopographies: nextOwnedTopos,
              selectedTopography: nextSelectedTopo,
              ownedTrails: nextOwnedTrails,
              selectedTrail: nextSelectedTrail,
              ownedHudThemes: nextOwnedHud,
              selectedHudTheme: nextSelectedHud,
            };
            persistProfile(updated);
            if (p.restoresHull) setGroundedPromptOpen(false);
            if (
              !p.restoresHull &&
              (p.grantsSolarPass ||
                p.planes?.length ||
                p.topographies?.length ||
                p.trails?.length ||
                p.hudThemes?.length)
            ) {
              rememberEntitlementSku(p.id);
            } else if (p.grantsSolarPass) {
              rememberEntitlementSku(p.id);
            }
            if (p.grantsSolarPass) engineRef.current?.setLivery('PHANTOM_GOLD');
            if (nextSelectedPlane !== cur.selectedPlane) {
              engineRef.current?.setPlane(nextSelectedPlane);
            }
            if (nextSelectedTopo !== cur.selectedTopography) {
              engineRef.current?.setTopography(nextSelectedTopo);
            }
            if (nextSelectedTrail !== cur.selectedTrail) {
              engineRef.current?.setTrail(nextSelectedTrail);
            }
            if (nextSelectedHud !== cur.selectedHudTheme) {
              engineRef.current?.setHudTheme(nextSelectedHud);
            }
            if (userRef.current) {
              void recordCloudPurchase({
                productId: p.id,
                mode: 'stripe',
                creditsGranted: p.credits,
                amountCents: p.amountCents,
                sessionId,
              }).catch(() => {});
            }
            setHubTab('STORE');
            showNotice(`Payment confirmed! Unlocked ${p.name}.`);
          }
        )
        .catch(() => {});
    }
  }, [persistProfile, showNotice]);

  // Unified Google AdMob rewarded ad trigger (uses native SDK when wrapped, web fallback in browser)
  const triggerRewardedAd = useCallback(
    async (request: RewardedAdRequest, onReward: () => void) => {
      const outcome = await tryShowNativeRewardedAd(request.placement);
      if (outcome === 'rewarded') {
        onReward();
        return;
      }
      if (outcome === 'dismissed') {
        showNotice('Rewarded video closed before completion. No reward granted.');
        return;
      }
      setActiveAd({ request, onReward });
    },
    [showNotice]
  );

  // Handlers
  const handleRestorePurchases = async () => {
    if (restoreBusy) return;
    setRestoreBusy(true);
    try {
      const result = await restoreGooglePlayPurchases();
      if (result.status === 'restored' && result.productIds.length > 0) {
        const { profile: restoredProfile, newlyUnlockedCount } = applyRestoredProductIds(
          profileRef.current,
          result.productIds
        );
        persistProfile(restoredProfile);
        if (newlyUnlockedCount > 0) {
          engineRef.current?.audio.playShieldRepair();
          showNotice(
            `Restored ${newlyUnlockedCount} Google Play purchase${newlyUnlockedCount === 1 ? '' : 's'}!`
          );
        } else {
          showNotice('All Google Play purchases are already unlocked on this device.');
        }
      } else {
        showNotice(result.message);
      }
    } finally {
      setRestoreBusy(false);
    }
  };


  const handleBuyUpgrade = (key: UpgradeKey) => {
    const spec = UPGRADE_SPECS.find((s) => s.key === key);
    if (!spec) return;
    const cur = profileRef.current;
    const level = cur[spec.profileField];
    if (level >= spec.maxLevel) return;
    const cost = spec.costs[level];
    if (cur.credits < cost) {
      showNotice(`Need ${cost - cur.credits} more SC for ${spec.name}.`);
      return;
    }
    const updated: PlayerProfile = {
      ...cur,
      credits: cur.credits - cost,
      [spec.profileField]: level + 1,
    };
    persistProfile(updated);
    engineRef.current?.audio.playShieldRepair();
    showNotice(`${spec.name} upgraded to Level ${level + 1}!`);
  };

  const handleSelectOrBuyLivery = (id: LiveryId) => {
    const preset = LIVERY_PRESETS[id];
    const cur = profileRef.current;
    const owned = cur.ownedLiveries.includes(id) || (preset.passIncluded && cur.hasSolarPass);

    if (owned) {
      const nextOwned = Array.from(new Set([...cur.ownedLiveries, id])) as LiveryId[];
      persistProfile({ ...cur, ownedLiveries: nextOwned, selectedLivery: id });
      engineRef.current?.setLivery(id);
      return;
    }

    if (preset.passIncluded && !cur.hasSolarPass) {
      setHubTab('STORE');
      showNotice(`${preset.label} is exclusive to Solar Pass VIP in the Store.`);
      return;
    }

    if (cur.credits < preset.priceCredits) {
      showNotice(`Need ${preset.priceCredits - cur.credits} more SC to unlock ${preset.label}.`);
      return;
    }

    const updated: PlayerProfile = {
      ...cur,
      credits: cur.credits - preset.priceCredits,
      ownedLiveries: Array.from(new Set([...cur.ownedLiveries, id])) as LiveryId[],
      selectedLivery: id,
    };
    persistProfile(updated);
    engineRef.current?.setLivery(id);
    engineRef.current?.audio.playShieldRepair();
    showNotice(`Unlocked & equipped ${preset.label}!`);
  };

  const handleClaimMission = (missionId: string, reward: number) => {
    const cur = profileRef.current;
    if (cur.claimedMissions.includes(missionId)) return;
    const updated: PlayerProfile = {
      ...cur,
      credits: cur.credits + reward,
      totalCreditsEarned: cur.totalCreditsEarned + reward,
      claimedMissions: [...cur.claimedMissions, missionId].slice(-38),
    };
    persistProfile(updated);
    engineRef.current?.audio.playRing(4);
    showNotice(`Mission claimed! +${reward} SC added to your wallet.`);
  };

  const handleClaimDailyStreak = () => {
    const today = getUtcDateKey();
    const yesterday = getYesterdayUtcKey();
    const cur = profileRef.current;
    if (cur.lastDailyClaimDate === today) return;

    const continued = cur.lastDailyClaimDate === yesterday;
    const nextStreak = continued ? cur.dailyStreak + 1 : 1;
    const reward = DAILY_STREAK_REWARDS[(nextStreak - 1) % DAILY_STREAK_REWARDS.length];

    persistProfile({
      ...cur,
      credits: cur.credits + reward,
      totalCreditsEarned: cur.totalCreditsEarned + reward,
      dailyStreak: nextStreak,
      lastDailyClaimDate: today,
    });
    engineRef.current?.audio.playShieldRepair();
    showNotice(`Day ${nextStreak} supply drop claimed! +${reward} SC.`);
  };

  const handleEquipOrBuyPlane = (id: PlaneId) => {
    const spec = PLANE_PRESETS[id];
    const cur = profileRef.current;
    if (cur.ownedPlanes.includes(id)) {
      persistProfile({ ...cur, selectedPlane: id });
      engineRef.current?.setPlane(id);
      showNotice(`Equipped ${spec.label} aircraft.`);
      return;
    }
    if (spec.purchaseType === 'IAP') {
      setHubTab('STORE');
      showNotice(`${spec.label} is a Premium IAP item available in Store & Pass.`);
      return;
    }
    if (cur.credits < spec.priceCredits) {
      showNotice(`Need ${(spec.priceCredits - cur.credits).toLocaleString()} more SC for ${spec.label}.`);
      return;
    }
    persistProfile({
      ...cur,
      credits: cur.credits - spec.priceCredits,
      ownedPlanes: Array.from(new Set([...cur.ownedPlanes, id])) as PlaneId[],
      selectedPlane: id,
    });
    engineRef.current?.setPlane(id);
    engineRef.current?.audio.playShieldRepair();
    showNotice(`Unlocked & equipped ${spec.label}!`);
  };

  const handleEquipOrBuyTopography = (id: TopographyId) => {
    const spec = TOPOGRAPHY_PRESETS[id];
    const cur = profileRef.current;
    if (cur.ownedTopographies.includes(id)) {
      persistProfile({ ...cur, selectedTopography: id });
      engineRef.current?.setTopography(id);
      showNotice(`Deployed ${spec.label} 3D landscape.`);
      return;
    }
    if (spec.purchaseType === 'IAP') {
      setHubTab('STORE');
      showNotice(`${spec.label} is a Premium IAP landscape available in Store & Pass.`);
      return;
    }
    if (cur.credits < spec.priceCredits) {
      showNotice(
        `Need ${(spec.priceCredits - cur.credits).toLocaleString()} more SC for ${spec.label}.`
      );
      return;
    }
    persistProfile({
      ...cur,
      credits: cur.credits - spec.priceCredits,
      ownedTopographies: Array.from(new Set([...cur.ownedTopographies, id])) as TopographyId[],
      selectedTopography: id,
    });
    engineRef.current?.setTopography(id);
    engineRef.current?.audio.playShieldRepair();
    showNotice(`Unlocked & deployed ${spec.label} landscape!`);
  };

  const handleRepairWithCredits = (tier: 'PARTIAL' | 'FULL') => {
    const cur = profileRef.current;
    if (cur.hullIntegrity >= 100) return;
    const { partialCostSc, fullCostSc } = getEffectiveRepairCosts(cur);
    const cost = tier === 'FULL' ? fullCostSc : partialCostSc;
    if (cur.credits < cost) {
      showNotice(`Need ${(cost - cur.credits).toLocaleString()} more SC, or watch rewarded ads to repair.`);
      return;
    }
    const nextHull =
      tier === 'FULL' ? 100 : Math.min(100, cur.hullIntegrity + REPAIR_PARTIAL_AMOUNT);
    persistProfile({
      ...cur,
      credits: cur.credits - cost,
      hullIntegrity: nextHull,
      repairAdsProgress: 0,
    });
    if (nextHull > HULL_CRITICAL_THRESHOLD) {
      setGroundedPromptOpen(false);
    }
    engineRef.current?.audio.playShieldRepair();
    showNotice(
      tier === 'FULL'
        ? `Full overhaul complete! Hull restored to 100% (-${cost.toLocaleString()} SC).`
        : `Field patch applied! Hull restored to ${nextHull}% (-${cost.toLocaleString()} SC).`
    );
  };

  const handleWatchRepairAd = (targetTier: 'PARTIAL' | 'FULL') => {
    const cur = profileRef.current;
    const requiredAds = targetTier === 'FULL' ? REPAIR_FULL_ADS : REPAIR_PARTIAL_ADS;
    const nextStep = Math.min(requiredAds, cur.repairAdsProgress + 1);
    void triggerRewardedAd(
      {
        placement: 'HULL_REPAIR',
        title:
          targetTier === 'FULL'
            ? `Full Hull Overhaul (${nextStep}/${requiredAds})`
            : `Field Patch Repair (${nextStep}/${requiredAds})`,
        rewardSummary:
          nextStep >= requiredAds
            ? targetTier === 'FULL'
              ? 'Completes 100% Hull Overhaul!'
              : `Completes +${REPAIR_PARTIAL_AMOUNT}% Hull Patch!`
            : `Ad ${nextStep} of ${requiredAds} toward aircraft repair`,
        durationSec: 5,
      },
      () => {
        const latest = profileRef.current;
        const watched = latest.repairAdsProgress + 1;
        if (watched >= requiredAds) {
          const nextHull =
            targetTier === 'FULL'
              ? 100
              : Math.min(100, latest.hullIntegrity + REPAIR_PARTIAL_AMOUNT);
          persistProfile({
            ...latest,
            hullIntegrity: nextHull,
            repairAdsProgress: 0,
          });
          if (nextHull > HULL_CRITICAL_THRESHOLD) {
            setGroundedPromptOpen(false);
          }
          engineRef.current?.audio.playShieldRepair();
          showNotice(
            targetTier === 'FULL'
              ? 'Full 3-Ad Overhaul complete! Hull restored to 100%.'
              : `2-Ad Field Patch complete! Hull restored to ${nextHull}%.`
          );
        } else {
          persistProfile({
            ...latest,
            repairAdsProgress: Math.min(3, watched),
          });
          engineRef.current?.audio.playRing(3);
          const remaining = requiredAds - watched;
          showNotice(
            `Repair progress: ${watched}/${requiredAds} ads watched. Watch ${remaining} more ad${remaining === 1 ? '' : 's'} to finish repair.`
          );
        }
      }
    );
  };

  const handleEquipOrBuyTrail = (id: TrailId) => {
    const spec = TRAIL_PRESETS[id];
    const cur = profileRef.current;
    if (cur.ownedTrails.includes(id)) {
      persistProfile({ ...cur, selectedTrail: id });
      engineRef.current?.setTrail(id);
      showNotice(`Equipped ${spec.label} plasma trail.`);
      return;
    }
    if (spec.purchaseType === 'IAP') {
      setHubTab('STORE');
      showNotice(`${spec.label} is a Premium IAP trail available in Store & Pass.`);
      return;
    }
    if (cur.credits < spec.priceCredits) {
      showNotice(`Need ${(spec.priceCredits - cur.credits).toLocaleString()} more SC for ${spec.label}.`);
      return;
    }
    persistProfile({
      ...cur,
      credits: cur.credits - spec.priceCredits,
      ownedTrails: Array.from(new Set([...cur.ownedTrails, id])) as TrailId[],
      selectedTrail: id,
    });
    engineRef.current?.setTrail(id);
    engineRef.current?.audio.playShieldRepair();
    showNotice(`Unlocked & equipped ${spec.label} trail!`);
  };

  const handleEquipOrBuyHudTheme = (id: HudThemeId) => {
    const spec = HUD_THEME_PRESETS[id];
    const cur = profileRef.current;
    if (cur.ownedHudThemes.includes(id)) {
      persistProfile({ ...cur, selectedHudTheme: id });
      engineRef.current?.setHudTheme(id);
      showNotice(`Applied ${spec.label} HUD avionics (${spec.perkLabel}).`);
      return;
    }
    if (spec.purchaseType === 'IAP') {
      setHubTab('STORE');
      showNotice(`${spec.label} is a Premium IAP HUD theme available in Store & Pass.`);
      return;
    }
    if (cur.credits < spec.priceCredits) {
      showNotice(`Need ${(spec.priceCredits - cur.credits).toLocaleString()} more SC for ${spec.label}.`);
      return;
    }
    persistProfile({
      ...cur,
      credits: cur.credits - spec.priceCredits,
      ownedHudThemes: Array.from(new Set([...cur.ownedHudThemes, id])) as HudThemeId[],
      selectedHudTheme: id,
    });
    engineRef.current?.setHudTheme(id);
    engineRef.current?.audio.playShieldRepair();
    showNotice(`Unlocked & applied ${spec.label} HUD theme!`);
  };

  const handlePurchaseProduct = async (product: StoreProduct) => {
    setCheckoutBusyId(product.id);
    try {
      const resp = await fetch('/api/checkout/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          uid: userRef.current?.uid || 'guest',
        }),
      });
      const data = (await resp.json()) as {
        configured?: boolean;
        url?: string;
        message?: string;
        error?: string;
      };

      if (data.configured && data.url) {
        window.location.assign(data.url);
        return;
      }

      showNotice(
        data.error ||
          data.message ||
          'Live payment checkout is temporarily unavailable. Please try again shortly.'
      );
    } catch {
      showNotice('Could not reach the payment checkout service. Please check your connection.');
    } finally {
      setCheckoutBusyId(null);
    }
  };

  const handleClaimSponsorReward = useCallback(() => {
    const cur = profileRef.current;
    persistProfile({
      ...cur,
      credits: cur.credits + SPONSOR_REWARD_CREDITS,
      totalCreditsEarned: cur.totalCreditsEarned + SPONSOR_REWARD_CREDITS,
    });
    engineRef.current?.audio.playRing(5);
    if (userRef.current) {
      void recordCloudPurchase({
        productId: 'sponsor_fuel_drop',
        mode: 'rewarded',
        creditsGranted: SPONSOR_REWARD_CREDITS,
        amountCents: 0,
        sessionId: `reward_${Date.now()}`,
      }).catch(() => {});
    }
    showNotice(`Sponsor drop received! +${SPONSOR_REWARD_CREDITS} SC.`);
  }, [persistProfile, showNotice]);

  const handleRequestStoreAd = useCallback(() => {
    void triggerRewardedAd(
      {
        placement: 'STORE_FUEL_DROP',
        title: 'Sponsor Fuel Drop',
        rewardSummary: `+${SPONSOR_REWARD_CREDITS} Solar Credits`,
        durationSec: 5,
      },
      handleClaimSponsorReward
    );
  }, [triggerRewardedAd, handleClaimSponsorReward]);

  const handleWheelSpinReward = useCallback(
    (amount: number, source: 'free' | 'ad') => {
      if (source === 'free') {
        const today = getUtcDateKey();
        setLastWheelDate(today);
        saveLastWheelDate(today);
      }
      const cur = profileRef.current;
      persistProfile({
        ...cur,
        credits: cur.credits + amount,
        totalCreditsEarned: cur.totalCreditsEarned + amount,
      });
      engineRef.current?.audio.playRing(amount >= 540 ? 6 : 4);
      if (source === 'ad' && userRef.current) {
        void recordCloudPurchase({
          productId: 'lucky_wheel_ad_spin',
          mode: 'rewarded',
          creditsGranted: amount,
          amountCents: 0,
          sessionId: `wheel_${Date.now()}`,
        }).catch(() => {});
      }
      const isJackpot = amount >= 900 || (source === 'free' && amount >= 300);
      showNotice(
        isJackpot
          ? `JACKPOT! Won +${amount.toLocaleString()} SC on the Solar Supply Wheel!`
          : `Lucky Spin won +${amount.toLocaleString()} SC${source === 'ad' ? ' (3× Ad Bonus)' : ''}!`
      );
    },
    [persistProfile, showNotice]
  );

  const handleRequestWheelAdSpin = useCallback(() => {
    void triggerRewardedAd(
      {
        placement: 'LUCKY_WHEEL_SPIN',
        title: '3× Bonus Lucky Spin',
        rewardSummary: 'Win 90 – 900 SC (3× Bonus)',
        durationSec: 5,
      },
      () => {
        setWheelAdSpinToken((t) => t + 1);
      }
    );
  }, [triggerRewardedAd]);

  const attemptLaunchRun = (overdrive = false) => {
    const cur = profileRef.current;
    const lockReason = getModeLockReason(hud.gameMode, cur);
    if (lockReason) {
      showNotice(lockReason);
      setHubTab('HANGAR');
      return;
    }
    if (cur.hullIntegrity <= HULL_CRITICAL_THRESHOLD) {
      setGroundedPromptOpen(true);
      showNotice('Aircraft grounded! Repair your hull before launching.');
      return;
    }
    if (overdrive) {
      void triggerRewardedAd(
        {
          placement: 'OVERDRIVE_HEADSTART',
          title: 'Overdrive Headstart',
          rewardSummary: '9s Full Nitro & Invulnerability',
          durationSec: 5,
        },
        () => {
          setLastSettledCredits(null);
          setLastHullDamage(null);
          setRunDoubled(false);
          setReviveAdsWatched(0);
          engineRef.current?.startRun({ mode: hud.gameMode, overdrive: true });
        }
      );
      return;
    }
    setLastSettledCredits(null);
    setLastHullDamage(null);
    setRunDoubled(false);
    setReviveAdsWatched(0);
    engineRef.current?.startRun({ mode: hud.gameMode });
  };

  const handleStartOverdrive = () => {
    attemptLaunchRun(true);
  };

  const handleReviveWithAd = () => {
    const isTimeOut = hud.endReason === 'TIME';
    const nextStep = reviveAdsWatched + 1;
    void triggerRewardedAd(
      {
        placement: 'REVIVE_SHIELD',
        title: isTimeOut
          ? `Time Extension Reboot (${nextStep}/${REVIVE_AD_COUNT})`
          : `Emergency Shield Reboot (${nextStep}/${REVIVE_AD_COUNT})`,
        rewardSummary:
          nextStep >= REVIVE_AD_COUNT
            ? isTimeOut
              ? '+25s Clock & Hazard Clear'
              : '+2 Shields & Hazard Clear'
            : `Watch ${REVIVE_AD_COUNT - nextStep} more ad to complete reboot`,
        durationSec: 5,
      },
      () => {
        if (nextStep >= REVIVE_AD_COUNT) {
          setReviveAdsWatched(0);
          engineRef.current?.reviveRun();
        } else {
          setReviveAdsWatched(nextStep);
          showNotice(
            `Reboot charge ${nextStep}/${REVIVE_AD_COUNT}. Watch 1 more ad to relaunch!`
          );
        }
      }
    );
  };

  const handleDoubleRunCredits = () => {
    if (runDoubled || lastSettledCredits !== null) return;
    const baseProjected = Math.round(
      (hud.creditsEarnedRun + projectedDistBonus) * GAME_MODE_SPECS[hud.gameMode].creditMultiplier
    );
    const boostedTotal = baseProjected * RUN_AD_MULTIPLIER;
    void triggerRewardedAd(
      {
        placement: 'DOUBLE_RUN_CREDITS',
        title: `${RUN_AD_MULTIPLIER}× Run Payout Boost`,
        rewardSummary: `Bank +${boostedTotal.toLocaleString()} SC`,
        durationSec: 5,
      },
      () => {
        setRunDoubled(true);
        engineRef.current?.flushRunReport(RUN_AD_MULTIPLIER);
        engineRef.current?.audio.playShieldRepair();
        showNotice(`Run payout boosted ${RUN_AD_MULTIPLIER}× to +${boostedTotal.toLocaleString()} SC!`);
      }
    );
  };

  const handleReviveWithPassOrCredits = () => {
    if (hud.freeRevivesRemaining > 0) {
      setReviveAdsWatched(0);
      engineRef.current?.reviveRun(true);
      return;
    }
    if (profile.credits < REVIVE_COST_CREDITS) return;
    persistProfile({
      ...profileRef.current,
      credits: profileRef.current.credits - REVIVE_COST_CREDITS,
    });
    setReviveAdsWatched(0);
    engineRef.current?.reviveRun(false);
  };

  const handleFinishAndRestart = () => {
    engineRef.current?.flushRunReport();
    setLastSettledCredits(null);
    setRunDoubled(false);
    setReviveAdsWatched(0);
    // Check freshly settled hull integrity before relaunching
    if (profileRef.current.hullIntegrity <= HULL_CRITICAL_THRESHOLD) {
      engineRef.current?.returnToTitle();
      setGroundedPromptOpen(true);
      showNotice('Aircraft hull reached critical! Repair before launching again.');
      return;
    }
    setLastHullDamage(null);
    engineRef.current?.startRun({ mode: hud.gameMode });
  };

  const handleFinishToMenu = (openTab?: HubTab) => {
    engineRef.current?.flushRunReport();
    setLastSettledCredits(null);
    setLastHullDamage(null);
    setRunDoubled(false);
    setReviveAdsWatched(0);
    engineRef.current?.returnToTitle();
    if (openTab) setHubTab(openTab);
  };

  const toggleSfx = () => {
    const next = !sfxMuted;
    setSfxMuted(next);
    engineRef.current?.audio.setSfxMuted(next);
  };

  const toggleMusic = () => {
    const next = !musicMuted;
    setMusicMuted(next);
    engineRef.current?.audio.setMusicMuted(next);
  };

  const selectBiome = (id: BiomeId) => {
    engineRef.current?.setBiome(id, true);
  };

  const selectCamera = (mode: CameraMode) => {
    engineRef.current?.setCameraMode(mode);
  };

  const isPlaying = hud.gameState === 'PLAYING';
  const isTitle = hud.gameState === 'TITLE';
  const isPaused = hud.gameState === 'PAUSED';
  const isGameOver = hud.gameState === 'GAME_OVER';
  const biomePreset = BIOME_PRESETS[hud.biome];

  const todayKey = getUtcDateKey();
  const canFreeWheelSpin = lastWheelDate !== todayKey;
  const claimableCount =
    buildMissionsForDate(todayKey).filter(
      (m) => !profile.claimedMissions.includes(m.id) && m.getProgress(profile) >= m.target
    ).length + (profile.lastDailyClaimDate !== todayKey ? 1 : 0);

  const projectedDistBonus = Math.floor(hud.distance / 150) * hud.creditMult;
  const modeSpec = GAME_MODE_SPECS[hud.gameMode];
  const modePayoutMult = modeSpec.creditMultiplier;
  const projectedRunCredits = Math.round(
    (hud.creditsEarnedRun + projectedDistBonus) * modePayoutMult
  );
  const displayedRunCredits =
    lastSettledCredits !== null ? lastSettledCredits : projectedRunCredits;
  const hudTheme = HUD_THEME_PRESETS[profile.selectedHudTheme] || HUD_THEME_PRESETS.HUD_AMBER;
  const activeTopo =
    TOPOGRAPHY_PRESETS[profile.selectedTopography] || TOPOGRAPHY_PRESETS.RED_MESA;
  const hullCond = getHullCondition(profile.hullIntegrity);
  const repairCosts = getEffectiveRepairCosts(profile);
  const isGrounded = profile.hullIntegrity <= HULL_CRITICAL_THRESHOLD;
  const activeModeLock = getModeLockReason(hud.gameMode, profile);
  const instantRepairPack = STORE_CATALOG.find((p) => p.id === 'repair_kit_instant');

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[#140e12] text-slate-100"
      onPointerMove={(e) => {
        if (!isPlaying || hubTab !== null || activeAd !== null) return;
        if (e.pointerType === 'mouse' || e.buttons > 0) {
          engineRef.current?.setPointerSteer(e.clientX);
        }
      }}
      onPointerDown={(e) => {
        if (!isPlaying || hubTab !== null || activeAd !== null) return;
        const target = e.target as HTMLElement;
        if (target.closest('button')) return;
        if (e.pointerType === 'mouse') {
          engineRef.current?.setPointerDown(true, e.clientX);
        } else {
          engineRef.current?.setPointerSteer(e.clientX);
        }
      }}
      onPointerUp={() => {
        engineRef.current?.setPointerDown(false);
      }}
      onPointerCancel={() => {
        engineRef.current?.setPointerDown(false);
      }}
    >
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Impact screen-edge vignette flash */}
      {hud.hitFlash > 0.02 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 border-[10px] border-rose-500/80"
          style={{
            opacity: hud.hitFlash * 0.7,
            boxShadow: 'inset 0 0 90px rgba(244, 63, 94, 0.55)',
          }}
        />
      )}

      {/* WebGL unavailable fallback */}
      {hud.webglError && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#140e12] p-6">
          <div className="max-w-sm overflow-hidden rounded-xl border border-white/15 bg-[#1c161d] text-center shadow-2xl">
            <img
              src="/assets/aistudio/file_00000000536482108fe85c7bf6dd613d_bd27cb43.png"
              alt="Solar Drift cover art"
              referrerPolicy="no-referrer"
              className="h-56 w-full object-cover"
            />
            <div className="p-6">
              <h1 className="font-display text-2xl font-bold text-white">Solar Drift</h1>
              <p className="mt-2 text-sm text-slate-300">
                WebGL 3D graphics are currently unavailable in this browser session.
              </p>
              <p className="mt-2 font-mono text-xs text-slate-400">{hud.webglError}</p>
            </div>
          </div>
        </div>
      )}

      {/* === TITLE SCREEN OVERLAY (Unobstructed Center Viewport) === */}
      {isTitle && !hud.webglError && (
        <>
          <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-6 p-5 sm:p-9">
            <div className="pointer-events-auto flex max-w-lg items-start gap-4">
              <img
                src="/assets/aistudio/file_00000000536482108fe85c7bf6dd613d_bd27cb43.png"
                alt="Solar Drift app icon"
                referrerPolicy="no-referrer"
                className="hidden h-28 w-20 shrink-0 rounded-lg border border-white/25 object-cover shadow-xl sm:block"
              />
              <div>
                <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-amber-200/90">
                  <span>Canyon Hover Racer</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {profile.selectedTopography !== 'RED_MESA'
                      ? activeTopo.label
                      : biomePreset.label}
                  </span>
                </div>
                <h1 className="mt-1 font-display text-4xl font-bold text-white drop-shadow-[0_3px_16px_rgba(0,0,0,0.65)] text-balance sm:text-6xl">
                  SOLAR DRIFT
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-100/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
                  Carve through sandstone monoliths, explore exotic 3D topographies, maintain your airframe, and upgrade your hovercraft fleet.
                </p>

                {/* Compact Game Mode Segmented Selector w/ Tiered Access Gates */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-white/15 bg-[#12151f]/88 p-1 shadow-lg">
                  {GAME_MODE_ORDER.map((modeId) => {
                    const spec = GAME_MODE_SPECS[modeId];
                    const active = hud.gameMode === modeId;
                    const locked = Boolean(getModeLockReason(modeId, profile));
                    return (
                      <button
                        key={modeId}
                        type="button"
                        onClick={() => engineRef.current?.setGameMode(modeId)}
                        title={locked ? spec.requirementLabel : spec.description}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? locked
                              ? 'bg-slate-700 text-amber-200'
                              : 'bg-amber-400 text-slate-950'
                            : locked
                              ? 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
                              : 'text-slate-200 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {locked && <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />}
                        <span>{spec.shortLabel}</span>
                        {modeId !== 'ENDLESS' && (
                          <span
                            className={`font-mono text-[10px] ${
                              active && !locked ? 'text-slate-900' : 'text-amber-300'
                            }`}
                          >
                            {spec.payoutLabel.replace(' SC', '')}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  </div>
                  <span className="font-mono text-[11px] font-bold text-amber-300/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] whitespace-nowrap">
                    PWR {hud.powerRating} · {hud.creditMult}× SC
                  </span>
                </div>

                {activeModeLock && (
                  <p className="mt-2 max-w-md text-xs font-medium text-amber-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                    {activeModeLock}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => attemptLaunchRun(false)}
                    className={`inline-flex items-center gap-2.5 rounded-lg px-6 py-3 text-sm font-bold shadow-lg transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0 cursor-pointer ${
                      isGrounded
                        ? 'bg-rose-500 text-white hover:bg-rose-400'
                        : activeModeLock
                          ? 'bg-slate-700 text-amber-200 hover:bg-slate-600'
                          : hudTheme.ctaClass
                    }`}
                  >
                    {isGrounded ? (
                      <>
                        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                        <span>Repair to Fly</span>
                      </>
                    ) : activeModeLock ? (
                      <>
                        <Lock className="h-4 w-4" aria-hidden="true" />
                        <span>Upgrade to Unlock</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-slate-950" aria-hidden="true" />
                        <span>Start Run</span>
                      </>
                    )}
                  </button>

                  {!isGrounded && !activeModeLock && (
                    <button
                      type="button"
                      onClick={handleStartOverdrive}
                      title="Watch a rewarded ad to launch with 9s full Nitro & invulnerability"
                      className="inline-flex items-center gap-2 rounded-lg border border-teal-400/50 bg-[#12151f]/90 px-4 py-3 text-xs font-bold text-teal-200 shadow-lg transition-colors hover:bg-teal-500/20 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Zap className="h-3.5 w-3.5 fill-teal-300 text-teal-300" aria-hidden="true" />
                      <span>Overdrive (Ad)</span>
                    </button>
                  )}

                  {profile.bestScore > 0 && (
                    <div className="pl-1 text-xs text-slate-100/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                      <span className="text-slate-300">Best</span>{' '}
                      <span className="font-mono text-base font-bold text-amber-300 tabular-nums">
                        {profile.bestScore.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Clean Top-Right Wallet, Hull Integrity & Restore Purchases Strip */}
            <div className="pointer-events-auto flex flex-col items-end gap-2">
              <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#12151f]/88 px-3.5 py-2 shadow-lg">
                <button
                  type="button"
                  onClick={() => setHubTab('STORE')}
                  className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-amber-300 hover:text-amber-200 tabular-nums whitespace-nowrap cursor-pointer"
                  title="Open Solar Store"
                >
                  <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span>{profile.credits.toLocaleString()} SC</span>
                </button>
                <div className="h-4 w-px bg-white/15" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setHubTab('HANGAR')}
                  title={hullCond.penaltyText}
                  className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${hullCond.textClass}`}
                >
                  {hullCond.status === 'CRITICAL' ? (
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : hullCond.status === 'DAMAGED' ? (
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Hull {profile.hullIntegrity}%</span>
                </button>
                <div className="h-4 w-px bg-white/15" aria-hidden="true" />
                <button
                  type="button"
                  onClick={handleRestorePurchases}
                  disabled={restoreBusy}
                  title="Restore previous purchases from Google Play"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw
                    className={`h-3.5 w-3.5 text-amber-300 ${restoreBusy ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{restoreBusy ? 'Restoring...' : 'Restore Purchases'}</span>
                </button>
              </div>

              {hubNotice && hubTab === null && (
                <div className="max-w-xs rounded-lg border border-amber-400/35 bg-[#12151f]/95 px-3 py-1.5 text-right text-[11px] font-medium text-amber-200 shadow-lg">
                  {hubNotice}
                </div>
              )}

              <div className="hidden text-right font-mono text-[11px] text-slate-100/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] md:block">
                A/D · Arrows · Mouse to Steer · Hold Space/Click for Nitro
              </div>
            </div>
          </header>

          {/* Unified Collapsible Bottom Control Dock (Zero Backdrop-Blur) */}
          <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3">
            <button
              type="button"
              onClick={() => setDockOpen((prev) => !prev)}
              className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md border border-white/15 bg-[#12151f]/90 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#1a1f2e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 whitespace-nowrap cursor-pointer"
            >
              {dockOpen ? (
                <>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hide Dock</span>
                </>
              ) : (
                <>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Dock</span>
                </>
              )}
            </button>

            <div
              className={`pointer-events-auto w-full max-w-[920px] overflow-x-auto rounded-xl border border-white/15 bg-[#12151f]/92 px-4 py-2.5 shadow-2xl transition-all duration-200 ${
                dockOpen
                  ? 'translate-y-0 opacity-100'
                  : 'pointer-events-none h-0 translate-y-6 overflow-hidden border-0 py-0 opacity-0'
              }`}
            >
              <div className="flex min-w-max items-center justify-between gap-5">
                {/* Hub Actions: Hangar, Missions, Leaderboard, Store */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHubTab('HANGAR')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/18 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Wrench className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Hangar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHubTab('MISSIONS')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/18 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Target className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                    <span>
                      {claimableCount > 0 ? `Missions (${claimableCount})` : 'Missions'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHubTab('WHEEL')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/18 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>{canFreeWheelSpin ? 'Spin (1)' : 'Spin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHubTab('STORE')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-yellow-400/18 px-3 py-1.5 text-xs font-semibold text-yellow-200 ring-1 ring-yellow-400/40 transition-colors hover:bg-yellow-400/28 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-yellow-300" aria-hidden="true" />
                    <span>{profile.hasSolarPass ? 'Store' : 'Solar Pass'}</span>
                  </button>
                </div>

                <div className="h-5 w-px shrink-0 bg-white/12" aria-hidden="true" />

                {/* Atmosphere Biome Selector */}
                <div className="flex items-center gap-1">
                  {BIOME_ORDER.map((id) => {
                    const preset = BIOME_PRESETS[id];
                    const active = hud.biome === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => selectBiome(id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white/15 text-white ring-1 ring-amber-400'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: preset.swatch }}
                          aria-hidden="true"
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="h-5 w-px shrink-0 bg-white/12" aria-hidden="true" />

                {/* Camera & Audio */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      selectCamera(hud.cameraMode === 'CHASE' ? 'LOW_WING' : 'CHASE')
                    }
                    className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                    title="Switch camera angle (C)"
                  >
                    <Camera className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>{hud.cameraMode === 'CHASE' ? 'Chase' : 'Low Wing'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleSfx}
                    aria-label={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-white/10 cursor-pointer"
                  >
                    {sfxMuted ? (
                      <VolumeX className="h-4 w-4 text-slate-500" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-amber-300" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMusic}
                    aria-label={musicMuted ? 'Unmute synth groove' : 'Mute synth groove'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-white/10 cursor-pointer"
                  >
                    <Music
                      className={`h-4 w-4 ${musicMuted ? 'text-slate-500' : 'text-teal-300'}`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* === ACTIVE PLAYING HUD === */}
      {isPlaying && (
        <>
          <div className="pointer-events-none absolute top-4 left-4 z-20 sm:top-6 sm:left-7">
            <div className="flex items-baseline gap-3">
              <div
                className={`font-mono text-3xl font-bold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] tabular-nums sm:text-4xl ${hudTheme.scoreClass}`}
              >
                {hud.score.toLocaleString()}
              </div>
              {hud.combo > 1 && (
                <div className="flex flex-col">
                  <span
                    className={`font-display text-lg font-bold drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] tabular-nums ${hudTheme.comboClass}`}
                  >
                    {hud.combo}x
                  </span>
                  <div className="h-1 w-12 overflow-hidden bg-black/50">
                    <div
                      className={`h-full transition-[width] duration-75 ${hudTheme.nitroBoostClass}`}
                      style={{ width: `${Math.round(hud.comboTimer * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs font-medium text-slate-100/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] tabular-nums">
              <span>{hud.distance.toLocaleString()} m</span>
              <span aria-hidden="true">·</span>
              <span>Sector {hud.sector}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-bold text-amber-300">
                +{hud.creditsEarnedRun} SC{profile.hasSolarPass ? ' (2×)' : ''}
              </span>
            </div>
            {hud.overdriveTimer > 0 && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-teal-300/60 bg-[#0c1b22]/90 px-2.5 py-1 font-mono text-xs font-bold text-teal-200 tabular-nums">
                <Zap className="h-3.5 w-3.5 fill-teal-300 text-teal-300" aria-hidden="true" />
                <span>OVERDRIVE {hud.overdriveTimer.toFixed(1)}s</span>
              </div>
            )}
          </div>

          {hud.gameMode === 'SOLAR_RUSH' && (
            <div className="pointer-events-none absolute top-4 left-1/2 z-20 -translate-x-1/2 sm:top-6">
              <div
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 font-mono text-lg font-bold shadow-lg tabular-nums ${
                  hud.timeRemaining <= 15
                    ? 'border-rose-400/70 bg-[#2a0e18]/92 text-rose-300'
                    : 'border-white/20 bg-[#12151f]/88 text-white'
                }`}
              >
                <Clock
                  className={`h-4 w-4 ${
                    hud.timeRemaining <= 15 ? 'text-rose-400' : 'text-amber-300'
                  }`}
                  aria-hidden="true"
                />
                <span>{formatCountdown(hud.timeRemaining)}</span>
              </div>
            </div>
          )}

          <div className="absolute top-4 right-4 z-20 flex items-start gap-4 sm:top-6 sm:right-7">
            <div className="pointer-events-none flex flex-col items-end">
              <div className="flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                <div
                  className="flex items-center gap-1"
                  aria-label={`Shields: ${hud.shields} of ${hud.maxShields}`}
                >
                  {Array.from({ length: hud.maxShields }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-2.5 w-5 rounded-xs border border-black/30 transition-colors sm:w-6 ${
                        i < hud.shields ? hudTheme.shieldActiveClass : 'bg-slate-800/75'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono text-xs font-bold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] tabular-nums">
                  {hud.shields}/{hud.maxShields}
                </span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] tabular-nums">
                {hud.speedKmh}{' '}
                <span className="text-xs font-medium text-slate-200/80">km/h</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  selectCamera(hud.cameraMode === 'CHASE' ? 'LOW_WING' : 'CHASE')
                }
                aria-label="Toggle camera angle"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#12151f]/80 text-slate-100 transition-colors hover:bg-[#1e2436] cursor-pointer"
                title="Camera (C)"
              >
                <Camera className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                aria-label="Pause game"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#12151f]/80 text-slate-100 transition-colors hover:bg-[#1e2436] cursor-pointer"
                title="Pause (P)"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>

          {callout && (
            <div
              key={callout.id}
              className="pointer-events-none absolute top-[18%] left-1/2 z-20 -translate-x-1/2 text-center animate-callout"
            >
              <div
                className={`font-display text-lg font-bold tracking-wider drop-shadow-[0_3px_12px_rgba(0,0,0,0.9)] sm:text-2xl ${
                  TONE_CLASSES[callout.tone]
                }`}
              >
                {callout.label}
              </div>
              <div className="font-mono text-xs font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] tabular-nums sm:text-sm">
                {callout.points}
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 flex flex-col items-center px-4">
            <div className="w-full max-w-[280px] sm:max-w-[340px]">
              <div className="mb-1 flex items-center justify-between text-[11px] font-semibold tracking-wider drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
                <span className={hud.isBoosting ? 'text-amber-300' : 'text-slate-100/90'}>
                  {hud.isBoosting ? 'NITRO ACTIVE' : 'NITRO'}
                </span>
                <span className="font-mono text-slate-100 tabular-nums">{hud.boost}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-sm border border-white/20 bg-[#0d1018]/85">
                <div
                  className={`h-full transition-[width] duration-75 ${
                    hud.isBoosting ? hudTheme.nitroBoostClass : hudTheme.nitroBarClass
                  }`}
                  style={{ width: `${hud.boost}%` }}
                />
              </div>
              <div className="mt-1.5 hidden text-center text-[11px] text-slate-200/75 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] sm:block">
                Steer: Mouse / A·D / Arrows · Hold Space or Click for Nitro
              </div>
            </div>
          </div>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              engineRef.current?.setTouchBoost(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              engineRef.current?.setTouchBoost(false);
            }}
            onPointerLeave={() => engineRef.current?.setTouchBoost(false)}
            onPointerCancel={() => engineRef.current?.setTouchBoost(false)}
            className="fixed right-4 bottom-5 z-30 inline-flex h-14 w-14 items-center justify-center rounded-xl border border-amber-300/60 bg-amber-500/90 text-slate-950 shadow-lg active:scale-95 sm:hidden"
            aria-label="Hold for Nitro boost"
          >
            <Flame className="h-6 w-6 fill-slate-950" />
          </button>
        </>
      )}

      {/* === PAUSE OVERLAY === */}
      {isPaused && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/58 p-4">
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#12151f]/96 p-6 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
            <p className="mt-1 text-xs text-slate-400 tabular-nums">
              {hud.distance.toLocaleString()} m · Sector {hud.sector} · {biomePreset.label}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-slate-950" aria-hidden="true" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={handleFinishAndRestart}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restart Run</span>
              </button>
              <button
                type="button"
                onClick={() => handleFinishToMenu()}
                className="w-full rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition-colors hover:text-white cursor-pointer whitespace-nowrap"
              >
                Bank Credits & Menu
              </button>
            </div>

            <div className="mt-4 flex items-center justify-center gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={toggleSfx}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                {sfxMuted ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-amber-300" />
                )}
                <span>{sfxMuted ? 'SFX Off' : 'SFX On'}</span>
              </button>
              <button
                type="button"
                onClick={toggleMusic}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Music
                  className={`h-3.5 w-3.5 ${musicMuted ? 'text-slate-500' : 'text-teal-300'}`}
                />
                <span>{musicMuted ? 'Music Off' : 'Music On'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === GAME OVER & SECOND-CHANCE REVIVE OVERLAY === */}
      {isGameOver && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/66 p-4">
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#12151f]/96 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-400">
                {hud.endReason === 'TIME' ? 'Solar Rush Complete' : 'Shields Depleted'} ·{' '}
                {modeSpec.shortLabel}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-300 tabular-nums">
                <Coins className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />+
                {displayedRunCredits.toLocaleString()} SC
                {runDoubled
                  ? ` (${RUN_AD_MULTIPLIER}× Banked)`
                  : modePayoutMult > 1
                    ? ` (${modePayoutMult}×)`
                    : profile.hasSolarPass
                      ? ' (VIP)'
                      : ''}
              </span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">
              {hud.endReason === 'TIME' ? 'Time Up' : 'Run Complete'}
            </h2>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5 border-y border-white/10 py-4">
              <div>
                <dt className="text-xs text-slate-400">Final Score</dt>
                <dd className="mt-0.5 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                  {hud.score.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Best Score</dt>
                <dd className="mt-0.5 font-mono text-2xl font-bold text-white tabular-nums">
                  {Math.max(hud.highScore, profile.bestScore).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Distance · Top Speed</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                  {hud.distance.toLocaleString()} m · {hud.peakSpeedKmh} km/h
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Rings · Near Misses</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-teal-300 tabular-nums">
                  {hud.ringsPassed} · {hud.nearMisses} ({hud.maxCombo}x)
                </dd>
              </div>
            </dl>

            {/* Hull Wear Alert */}
            <div className="mt-3 flex items-center justify-between rounded-lg border border-white/10 bg-[#0d1018] px-3 py-2 text-xs">
              <span className="text-slate-300">
                Hull Integrity:{' '}
                <strong className={`font-mono ${hullCond.textClass}`}>
                  {profile.hullIntegrity}% ({hullCond.label})
                </strong>
              </span>
              {lastHullDamage !== null && (
                <span className="font-mono text-[11px] font-bold text-rose-400">
                  -{lastHullDamage}% wear
                </span>
              )}
            </div>

            {/* Emergency Revive CTA (Free VIP/Mythic Reboots first, then SC OR Watch 2 Rewarded Ads) */}
            {(hud.freeRevivesRemaining > 0 || !hud.reviveUsedThisRun) && !runDoubled && (
              <div className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-emerald-200">
                    {hud.endReason === 'TIME'
                      ? 'Time Extension Reboot (+25s)'
                      : `Emergency Shield Reboot (+${Math.min(hud.maxShields, Math.max(2, Math.ceil(hud.maxShields * 0.5)))} Shields)`}
                  </span>
                  <span className="text-[11px] text-slate-300">
                    {hud.freeRevivesRemaining > 0
                      ? `${hud.freeRevivesRemaining} free left`
                      : 'Clears nearby hazards'}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={hud.freeRevivesRemaining <= 0 && profile.credits < REVIVE_COST_CREDITS}
                    onClick={handleReviveWithPassOrCredits}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300 cursor-pointer whitespace-nowrap disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    <Zap className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>
                      {hud.freeRevivesRemaining > 0
                        ? `Free Reboot (${hud.freeRevivesRemaining} Left)`
                        : `Reboot · ${REVIVE_COST_CREDITS.toLocaleString()} SC`}
                    </span>
                  </button>
                  {hud.freeRevivesRemaining <= 0 && (
                    <button
                      type="button"
                      onClick={handleReviveWithAd}
                      className="rounded-lg border border-teal-400/40 bg-teal-500/15 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Watch {REVIVE_AD_COUNT} Ads ({reviveAdsWatched}/{REVIVE_AD_COUNT})
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Once-per-run 3x Credits Rewarded Ad Boost */}
            {!runDoubled && lastSettledCredits === null && projectedRunCredits > 0 && (
              <button
                type="button"
                onClick={handleDoubleRunCredits}
                className="mt-3 flex w-full items-center justify-between rounded-xl border border-amber-400/40 bg-amber-400/12 px-3.5 py-2.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-400/20 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <Coins className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>Triple Run Payout ({RUN_AD_MULTIPLIER}× · Watch Ad)</span>
                </span>
                <span className="font-mono text-amber-300 tabular-nums whitespace-nowrap">
                  +{(projectedRunCredits * RUN_AD_MULTIPLIER).toLocaleString()} SC
                </span>
              </button>
            )}

            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleFinishAndRestart}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={() => handleFinishToMenu('HANGAR')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3.5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/15 cursor-pointer whitespace-nowrap"
              >
                <Wrench className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>Hangar</span>
              </button>
              <button
                type="button"
                onClick={() => handleFinishToMenu()}
                className="rounded-lg border border-white/12 bg-white/5 px-3.5 py-3 text-sm font-medium text-slate-300 transition-colors hover:bg-white/12 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === GROUNDED / CRITICAL HULL REPAIR PROMPT === */}
      {groundedPromptOpen && hubTab === null && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Aircraft Grounded — Repair Required"
        >
          <div className="w-full max-w-md rounded-2xl border border-rose-500/55 bg-[#141520] p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-400">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>Critical Hull · {profile.hullIntegrity}%</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Aircraft Grounded
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Canyon abrasion and shield impacts reduced your airframe below{' '}
              <span className="font-mono font-bold text-white">
                {HULL_CRITICAL_THRESHOLD + 1}%
              </span>
              . Complete a repair using Solar Credits, rewarded ads, or an instant overhaul kit to launch again.
            </p>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-900 border border-white/10">
              <div
                className="h-full bg-rose-500 transition-[width] duration-300"
                style={{ width: `${profile.hullIntegrity}%` }}
              />
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => handleWatchRepairAd('PARTIAL')}
                className="flex w-full items-center justify-between rounded-xl border border-teal-400/50 bg-teal-400/18 px-4 py-3 text-xs font-bold text-teal-200 hover:bg-teal-400/28 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Field Patch (+{REPAIR_PARTIAL_AMOUNT}% Hull)</span>
                </span>
                <span className="font-mono whitespace-nowrap">
                  Watch {REPAIR_PARTIAL_ADS} Ads ({Math.min(profile.repairAdsProgress, REPAIR_PARTIAL_ADS)}/{REPAIR_PARTIAL_ADS})
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleWatchRepairAd('FULL')}
                className="flex w-full items-center justify-between rounded-xl border border-emerald-400/50 bg-emerald-500/18 px-4 py-3 text-xs font-bold text-emerald-200 hover:bg-emerald-500/28 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Full Overhaul (100% Hull)</span>
                </span>
                <span className="font-mono whitespace-nowrap">
                  Watch {REPAIR_FULL_ADS} Ads ({profile.repairAdsProgress}/{REPAIR_FULL_ADS})
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={profile.credits < repairCosts.partialCostSc}
                  onClick={() => handleRepairWithCredits('PARTIAL')}
                  className={`rounded-lg py-2.5 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                    profile.credits >= repairCosts.partialCostSc
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Patch · {repairCosts.partialCostSc.toLocaleString()} SC
                </button>
                <button
                  type="button"
                  disabled={profile.credits < repairCosts.fullCostSc}
                  onClick={() => handleRepairWithCredits('FULL')}
                  className={`rounded-lg py-2.5 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                    profile.credits >= repairCosts.fullCostSc
                      ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Full · {repairCosts.fullCostSc.toLocaleString()} SC
                </button>
              </div>

              {instantRepairPack && (
                <button
                  type="button"
                  disabled={checkoutBusyId === instantRepairPack.id}
                  onClick={() => handlePurchaseProduct(instantRepairPack)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 py-3 font-mono text-xs font-bold text-slate-950 hover:bg-yellow-300 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Zap className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>
                    {checkoutBusyId === instantRepairPack.id
                      ? 'Opening Checkout...'
                      : `Instant 100% Repair Kit + 4,000 SC · ${instantRepairPack.priceUsd}`}
                  </span>
                </button>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  setGroundedPromptOpen(false);
                  setHubTab('HANGAR');
                }}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                Open Hangar Upgrades
              </button>
              <button
                type="button"
                onClick={() => setGroundedPromptOpen(false)}
                className="text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === TABBED PILOT HUB MODAL === */}
      {hubTab !== null && (
        <GameHubModal
          tab={hubTab}
          onTabChange={setHubTab}
          onClose={() => setHubTab(null)}
          profile={profile}
          restoreBusy={restoreBusy}
          onRestorePurchases={handleRestorePurchases}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectOrBuyLivery={handleSelectOrBuyLivery}
          onEquipOrBuyPlane={handleEquipOrBuyPlane}
          onEquipOrBuyTopography={handleEquipOrBuyTopography}
          onEquipOrBuyTrail={handleEquipOrBuyTrail}
          onEquipOrBuyHudTheme={handleEquipOrBuyHudTheme}
          onRepairWithCredits={handleRepairWithCredits}
          onWatchRepairAd={handleWatchRepairAd}
          onClaimMission={handleClaimMission}
          onClaimDailyStreak={handleClaimDailyStreak}
          checkoutBusyId={checkoutBusyId}
          onPurchaseProduct={handlePurchaseProduct}
          onRequestStoreAd={handleRequestStoreAd}
          canFreeWheelSpin={canFreeWheelSpin}
          wheelAdSpinToken={wheelAdSpinToken}
          onWheelSpinReward={handleWheelSpinReward}
          onRequestWheelAdSpin={handleRequestWheelAdSpin}
          notice={hubNotice}
        />
      )}

      {/* === GOOGLE ADMOB REWARDED AD FALLBACK MODAL (WEB PREVIEW) === */}
      {activeAd && (
        <RewardedAdModal
          request={activeAd.request}
          onComplete={() => {
            const rewardFn = activeAd.onReward;
            setActiveAd(null);
            rewardFn();
          }}
          onCancel={() => {
            setActiveAd(null);
            showNotice('Rewarded video skipped. Complete the timer to claim your reward.');
          }}
        />
      )}
    </div>
  );
}
