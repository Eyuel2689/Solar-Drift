import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  createDefaultProfile,
  normalizeDailyCounters,
  PlayerProfile,
  PurchaseRecord,
  sanitizeCallsign,
} from './economy';
import {
  HUD_THEME_ORDER,
  HudThemeId,
  PLANE_ORDER,
  PlaneId,
  TOPOGRAPHY_ORDER,
  TopographyId,
  TRAIL_ORDER,
  TrailId,
} from './premium';
import { LiveryId } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity probe
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeAuth(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

const VALID_LIVERIES = new Set<LiveryId>([
  'ALPINE_WHITE',
  'SOLAR_COPPER',
  'STEALTH_OBSIDIAN',
  'CRIMSON_APEX',
  'AURORA_CHROME',
  'PHANTOM_GOLD',
]);

const VALID_PLANES = new Set<PlaneId>(PLANE_ORDER);
const VALID_TOPOGRAPHIES = new Set<TopographyId>(TOPOGRAPHY_ORDER);
const VALID_TRAILS = new Set<TrailId>(TRAIL_ORDER);
const VALID_HUD_THEMES = new Set<HudThemeId>(HUD_THEME_ORDER);

function toStrictProfileDoc(profile: PlayerProfile, uid: string): PlayerProfile {
  const normalized = normalizeDailyCounters(profile);
  const owned = Array.from(
    new Set(
      ['ALPINE_WHITE', ...(normalized.ownedLiveries || [])].filter((l) =>
        VALID_LIVERIES.has(l as LiveryId)
      )
    )
  ).slice(0, 12) as LiveryId[];

  const selected: LiveryId = owned.includes(normalized.selectedLivery)
    ? normalized.selectedLivery
    : 'ALPINE_WHITE';

  const ownedPlanes = Array.from(
    new Set(
      ['STRIKER_MK1', ...(normalized.ownedPlanes || [])].filter((p) =>
        VALID_PLANES.has(p as PlaneId)
      )
    )
  ).slice(0, 12) as PlaneId[];
  const selectedPlane: PlaneId = ownedPlanes.includes(normalized.selectedPlane)
    ? normalized.selectedPlane
    : 'STRIKER_MK1';

  const ownedTopographies = Array.from(
    new Set(
      ['RED_MESA', ...(normalized.ownedTopographies || [])].filter((t) =>
        VALID_TOPOGRAPHIES.has(t as TopographyId)
      )
    )
  ).slice(0, 12) as TopographyId[];
  const selectedTopography: TopographyId = ownedTopographies.includes(normalized.selectedTopography)
    ? normalized.selectedTopography
    : 'RED_MESA';

  const ownedTrails = Array.from(
    new Set(
      ['LIVERY_DEFAULT', ...(normalized.ownedTrails || [])].filter((t) =>
        VALID_TRAILS.has(t as TrailId)
      )
    )
  ).slice(0, 12) as TrailId[];
  const selectedTrail: TrailId = ownedTrails.includes(normalized.selectedTrail)
    ? normalized.selectedTrail
    : 'LIVERY_DEFAULT';

  const ownedHudThemes = Array.from(
    new Set(
      ['HUD_AMBER', ...(normalized.ownedHudThemes || [])].filter((h) =>
        VALID_HUD_THEMES.has(h as HudThemeId)
      )
    )
  ).slice(0, 12) as HudThemeId[];
  const selectedHudTheme: HudThemeId = ownedHudThemes.includes(normalized.selectedHudTheme)
    ? normalized.selectedHudTheme
    : 'HUD_AMBER';

  return {
    uid,
    displayName: sanitizeCallsign(normalized.displayName),
    credits: Math.max(0, Math.min(10000000, Math.round(normalized.credits))),
    totalCreditsEarned: Math.max(0, Math.min(50000000, Math.round(normalized.totalCreditsEarned))),
    bestScore: Math.max(0, Math.min(100000000, Math.round(normalized.bestScore))),
    bestDistance: Math.max(0, Math.min(10000000, Math.round(normalized.bestDistance))),
    peakSpeedKmh: Math.max(0, Math.min(2000, Math.round(normalized.peakSpeedKmh))),
    totalRuns: Math.max(0, Math.min(1000000, Math.round(normalized.totalRuns))),
    totalRings: Math.max(0, Math.min(5000000, Math.round(normalized.totalRings))),
    totalNearMisses: Math.max(0, Math.min(5000000, Math.round(normalized.totalNearMisses))),
    hasSolarPass: Boolean(normalized.hasSolarPass),
    ownedLiveries: owned,
    selectedLivery: selected,
    ownedPlanes,
    selectedPlane,
    ownedTopographies,
    selectedTopography,
    ownedTrails,
    selectedTrail,
    ownedHudThemes,
    selectedHudTheme,
    upgradeNitro: Math.max(0, Math.min(5, Math.round(normalized.upgradeNitro))),
    upgradeShield: Math.max(0, Math.min(3, Math.round(normalized.upgradeShield))),
    upgradeMagnet: Math.max(0, Math.min(5, Math.round(normalized.upgradeMagnet))),
    upgradeHandling: Math.max(0, Math.min(5, Math.round(normalized.upgradeHandling))),
    hullIntegrity: Math.max(
      0,
      Math.min(100, Math.round(typeof normalized.hullIntegrity === 'number' ? normalized.hullIntegrity : 100))
    ),
    repairAdsProgress: Math.max(
      0,
      Math.min(3, Math.round(typeof normalized.repairAdsProgress === 'number' ? normalized.repairAdsProgress : 0))
    ),
    claimedMissions: normalized.claimedMissions
      .filter((id) => typeof id === 'string' && id.length > 0)
      .slice(0, 40),
    dailyStreak: Math.max(0, Math.min(3650, Math.round(normalized.dailyStreak))),
    lastDailyClaimDate: String(normalized.lastDailyClaimDate || '').slice(0, 16),
    dailyDate: String(normalized.dailyDate || '').slice(0, 16),
    dailyRings: Math.max(0, Math.min(100000, Math.round(normalized.dailyRings))),
    dailyNearMisses: Math.max(0, Math.min(100000, Math.round(normalized.dailyNearMisses))),
    dailyDistance: Math.max(0, Math.min(10000000, Math.round(normalized.dailyDistance))),
    updatedAt: Math.round(Date.now()),
  };
}

export async function loadOrCreateCloudProfile(
  user: User,
  guestFallback: PlayerProfile
): Promise<PlayerProfile> {
  const path = `players/${user.uid}`;
  const ref = doc(db, 'players', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const cloud = snap.data() as PlayerProfile;
      // Merge highest guest records seamlessly on sign-in
      const merged = toStrictProfileDoc(
        {
          ...createDefaultProfile(user.uid, user.displayName || 'Canyon Pilot'),
          ...cloud,
          ownedLiveries: Array.from(
            new Set([...(cloud.ownedLiveries || []), ...(guestFallback.ownedLiveries || [])])
          ) as LiveryId[],
          ownedPlanes: Array.from(
            new Set([...(cloud.ownedPlanes || []), ...(guestFallback.ownedPlanes || [])])
          ) as PlaneId[],
          ownedTopographies: Array.from(
            new Set([
              ...(cloud.ownedTopographies || []),
              ...(guestFallback.ownedTopographies || []),
            ])
          ) as TopographyId[],
          ownedTrails: Array.from(
            new Set([...(cloud.ownedTrails || []), ...(guestFallback.ownedTrails || [])])
          ) as TrailId[],
          ownedHudThemes: Array.from(
            new Set([...(cloud.ownedHudThemes || []), ...(guestFallback.ownedHudThemes || [])])
          ) as HudThemeId[],
          bestScore: Math.max(cloud.bestScore || 0, guestFallback.bestScore || 0),
          bestDistance: Math.max(cloud.bestDistance || 0, guestFallback.bestDistance || 0),
          peakSpeedKmh: Math.max(cloud.peakSpeedKmh || 0, guestFallback.peakSpeedKmh || 0),
        },
        user.uid
      );
      return merged;
    }

    // First cloud sign-in: migrate guest progress into cloud profile
    const initial = toStrictProfileDoc(
      {
        ...guestFallback,
        uid: user.uid,
        displayName: sanitizeCallsign(user.displayName?.split(' ')[0] || 'Canyon Pilot'),
      },
      user.uid
    );
    await setDoc(ref, initial);
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudProfile(profile: PlayerProfile): Promise<PlayerProfile> {
  const uid = auth.currentUser?.uid;
  if (!uid) return profile;
  const path = `players/${uid}`;
  const clean = toStrictProfileDoc(profile, uid);
  try {
    await setDoc(doc(db, 'players', uid), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordCloudPurchase(
  record: Omit<PurchaseRecord, 'uid' | 'createdAt'>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const purchaseId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `players/${uid}/purchases/${purchaseId}`;
  const payload: PurchaseRecord = {
    uid,
    productId: record.productId.slice(0, 48),
    mode: record.mode,
    creditsGranted: Math.max(0, Math.min(250000, Math.round(record.creditsGranted))),
    amountCents: Math.max(0, Math.min(100000, Math.round(record.amountCents))),
    sessionId: record.sessionId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128) || purchaseId,
    createdAt: Math.round(Date.now()),
  };
  try {
    await setDoc(doc(db, 'players', uid, 'purchases', purchaseId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
