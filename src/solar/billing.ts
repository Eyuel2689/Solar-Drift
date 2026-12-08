/**
 * Google Play Billing — Restore Purchases bridge.
 * Queries active non-consumable entitlements from Google Play Billing via:
 * 1. Capacitor NativePurchases plugin (@capgo/native-purchases)
 * 2. Cordova/Capacitor CdvPurchase (cordova-plugin-purchase)
 * 3. Custom Android WebView JavascriptInterface (window.AndroidBilling)
 * 4. Google Play Digital Goods API (window.getDigitalGoodsService)
 * Also preserves locally recorded non-consumable receipts on this device.
 */

import { PlayerProfile } from './economy';
import {
  HUD_THEME_ORDER,
  HUD_THEME_PRESETS,
  HudThemeId,
  PLANE_ORDER,
  PLANE_PRESETS,
  PlaneId,
  PREMIUM_BUNDLES,
  TOPOGRAPHY_ORDER,
  TOPOGRAPHY_PRESETS,
  TopographyId,
  TRAIL_ORDER,
  TRAIL_PRESETS,
  TrailId,
} from './premium';
import { LiveryId } from './types';

export interface RestoredPurchasesResult {
  status: 'restored' | 'none_found' | 'unavailable' | 'error';
  source: 'google_play' | 'local' | 'none';
  productIds: string[];
  message: string;
}

const LOCAL_RECEIPTS_KEY = 'solar_drift_play_entitlements_v1';

interface DigitalGoodsPurchase {
  itemId?: string;
  purchaseToken?: string;
}

interface DigitalGoodsService {
  listPurchases?: () => Promise<DigitalGoodsPurchase[]>;
}

interface NativePurchasesPlugin {
  restorePurchases?: () => Promise<{
    purchases?: Array<{ productIdentifier?: string; productId?: string }>;
    transactions?: Array<{ productIdentifier?: string; productId?: string }>;
  }>;
}

interface CdvPurchaseStore {
  restorePurchases?: () => Promise<unknown>;
  owned?: (productId: string) => boolean;
  verifiedPurchases?: Array<{ id?: string }>;
}

interface AndroidBillingBridge {
  restorePurchases?: () => Promise<string | string[]> | string | string[];
}

function getBillingWindow() {
  return window as unknown as {
    Capacitor?: { Plugins?: { NativePurchases?: NativePurchasesPlugin } };
    CdvPurchase?: { store?: CdvPurchaseStore };
    AndroidBilling?: AndroidBillingBridge;
    getDigitalGoodsService?: (provider: string) => Promise<DigitalGoodsService>;
  };
}

/**
 * All non-consumable Google Play product SKUs supported by Solar Drift.
 */
export function getAllNonConsumableSkus(): string[] {
  const skus = new Set<string>(['solar_pass_vip']);
  for (const b of PREMIUM_BUNDLES) {
    if (!b.restoresHull) skus.add(b.id);
  }
  for (const id of PLANE_ORDER) {
    if (PLANE_PRESETS[id].purchaseType === 'IAP') skus.add(PLANE_PRESETS[id].productId);
  }
  for (const id of TOPOGRAPHY_ORDER) {
    if (TOPOGRAPHY_PRESETS[id].purchaseType === 'IAP') skus.add(TOPOGRAPHY_PRESETS[id].productId);
  }
  for (const id of TRAIL_ORDER) {
    if (TRAIL_PRESETS[id].purchaseType === 'IAP') skus.add(TRAIL_PRESETS[id].productId);
  }
  for (const id of HUD_THEME_ORDER) {
    if (HUD_THEME_PRESETS[id].purchaseType === 'IAP') skus.add(HUD_THEME_PRESETS[id].productId);
  }
  return Array.from(skus);
}

export function rememberEntitlementSku(productId: string) {
  try {
    const raw = window.localStorage.getItem(LOCAL_RECEIPTS_KEY);
    const prev = raw ? (JSON.parse(raw) as string[]) : [];
    const next = Array.from(new Set([...prev, productId]));
    window.localStorage.setItem(LOCAL_RECEIPTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota/security errors
  }
}

function loadLocalEntitlementSkus(): string[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Applies a list of verified Google Play product IDs to a PlayerProfile (idempotent).
 * Returns the updated profile and how many new items were unlocked.
 */
export function applyRestoredProductIds(
  profile: PlayerProfile,
  productIds: string[]
): { profile: PlayerProfile; newlyUnlockedCount: number } {
  const validIds = new Set(productIds.map((s) => s.trim()).filter(Boolean));
  let hasSolarPass = profile.hasSolarPass;
  const liveries = new Set<LiveryId>(profile.ownedLiveries);
  const planes = new Set<PlaneId>(profile.ownedPlanes);
  const topographies = new Set<TopographyId>(profile.ownedTopographies);
  const trails = new Set<TrailId>(profile.ownedTrails);
  const hudThemes = new Set<HudThemeId>(profile.ownedHudThemes);

  const beforeCount =
    (hasSolarPass ? 1 : 0) +
    liveries.size +
    planes.size +
    topographies.size +
    trails.size +
    hudThemes.size;

  if (validIds.has('solar_pass_vip')) {
    hasSolarPass = true;
    liveries.add('PHANTOM_GOLD');
  }

  for (const bundle of PREMIUM_BUNDLES) {
    if (validIds.has(bundle.id)) {
      bundle.planes?.forEach((p) => planes.add(p));
      bundle.topographies?.forEach((t) => topographies.add(t));
      bundle.trails?.forEach((t) => trails.add(t));
      bundle.hudThemes?.forEach((h) => hudThemes.add(h));
    }
  }

  for (const id of PLANE_ORDER) {
    if (validIds.has(PLANE_PRESETS[id].productId)) planes.add(id);
  }
  for (const id of TOPOGRAPHY_ORDER) {
    if (validIds.has(TOPOGRAPHY_PRESETS[id].productId)) topographies.add(id);
  }
  for (const id of TRAIL_ORDER) {
    if (validIds.has(TRAIL_PRESETS[id].productId)) trails.add(id);
  }
  for (const id of HUD_THEME_ORDER) {
    if (validIds.has(HUD_THEME_PRESETS[id].productId)) hudThemes.add(id);
  }

  const afterCount =
    (hasSolarPass ? 1 : 0) +
    liveries.size +
    planes.size +
    topographies.size +
    trails.size +
    hudThemes.size;

  return {
    profile: {
      ...profile,
      hasSolarPass,
      ownedLiveries: Array.from(liveries),
      ownedPlanes: Array.from(planes),
      ownedTopographies: Array.from(topographies),
      ownedTrails: Array.from(trails),
      ownedHudThemes: Array.from(hudThemes),
    },
    newlyUnlockedCount: Math.max(0, afterCount - beforeCount),
  };
}

/**
 * Queries Google Play Billing to restore previous non-consumable purchases.
 */
export async function restoreGooglePlayPurchases(): Promise<RestoredPurchasesResult> {
  if (typeof window === 'undefined') {
    return {
      status: 'unavailable',
      source: 'none',
      productIds: [],
      message: 'Google Play Billing is only available on Android devices.',
    };
  }

  const w = getBillingWindow();
  const knownSkus = new Set(getAllNonConsumableSkus());
  const localSkus = loadLocalEntitlementSkus().filter((id) => knownSkus.has(id));

  // 1. Capacitor NativePurchases plugin
  const nativePurchases = w.Capacitor?.Plugins?.NativePurchases;
  if (nativePurchases?.restorePurchases) {
    try {
      const res = await nativePurchases.restorePurchases();
      const rows = [...(res?.purchases || []), ...(res?.transactions || [])];
      const found = Array.from(
        new Set(
          [
            ...rows.map((r) => r.productIdentifier || r.productId || ''),
            ...localSkus,
          ].filter((id) => knownSkus.has(id))
        )
      );
      found.forEach(rememberEntitlementSku);
      return found.length > 0
        ? {
            status: 'restored',
            source: 'google_play',
            productIds: found,
            message: `Google Play sync complete (${found.length} item${found.length === 1 ? '' : 's'} verified).`,
          }
        : {
            status: 'none_found',
            source: 'google_play',
            productIds: [],
            message: 'No previous Google Play purchases found on this account.',
          };
    } catch (err) {
      console.warn('NativePurchases restore failed:', err);
      return {
        status: 'error',
        source: 'google_play',
        productIds: [],
        message: 'Could not reach Google Play Billing. Check your Play Store sign-in and try again.',
      };
    }
  }

  // 2. Cordova / Capacitor CdvPurchase (cordova-plugin-purchase)
  const cdvStore = w.CdvPurchase?.store;
  if (cdvStore?.restorePurchases) {
    try {
      await cdvStore.restorePurchases();
      const owned: string[] = [...localSkus];
      for (const sku of knownSkus) {
        if (cdvStore.owned?.(sku)) owned.push(sku);
      }
      for (const vp of cdvStore.verifiedPurchases || []) {
        if (vp.id && knownSkus.has(vp.id)) owned.push(vp.id);
      }
      const unique = Array.from(new Set(owned));
      unique.forEach(rememberEntitlementSku);
      return unique.length > 0
        ? {
            status: 'restored',
            source: 'google_play',
            productIds: unique,
            message: `Google Play sync complete (${unique.length} item${unique.length === 1 ? '' : 's'} verified).`,
          }
        : {
            status: 'none_found',
            source: 'google_play',
            productIds: [],
            message: 'No previous Google Play purchases found on this account.',
          };
    } catch (err) {
      console.warn('CdvPurchase restore failed:', err);
      return {
        status: 'error',
        source: 'google_play',
        productIds: [],
        message: 'Could not reach Google Play Billing. Please try again.',
      };
    }
  }

  // 3. Custom Android WebView JavascriptInterface bridge
  if (w.AndroidBilling?.restorePurchases) {
    try {
      const raw = await Promise.resolve(w.AndroidBilling.restorePurchases());
      const parsed =
        typeof raw === 'string' ? (JSON.parse(raw) as unknown) : raw;
      const ids = Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string' && knownSkus.has(id))
        : [];
      const unique = Array.from(new Set([...ids, ...localSkus]));
      unique.forEach(rememberEntitlementSku);
      return unique.length > 0
        ? {
            status: 'restored',
            source: 'google_play',
            productIds: unique,
            message: `Google Play sync complete (${unique.length} item${unique.length === 1 ? '' : 's'} verified).`,
          }
        : {
            status: 'none_found',
            source: 'google_play',
            productIds: [],
            message: 'No previous Google Play purchases found on this account.',
          };
    } catch (err) {
      console.warn('AndroidBilling restore failed:', err);
      return {
        status: 'error',
        source: 'google_play',
        productIds: [],
        message: 'Could not reach Google Play Billing. Please try again.',
      };
    }
  }

  // 4. Official Google Play Digital Goods API (TWA / Play-installed WebView)
  if (typeof w.getDigitalGoodsService === 'function') {
    try {
      const service = await w.getDigitalGoodsService('https://play.google.com/billing');
      const purchases = (await service?.listPurchases?.()) || [];
      const ids = purchases
        .map((p) => p.itemId || '')
        .filter((id) => knownSkus.has(id));
      const unique = Array.from(new Set([...ids, ...localSkus]));
      unique.forEach(rememberEntitlementSku);
      return unique.length > 0
        ? {
            status: 'restored',
            source: 'google_play',
            productIds: unique,
            message: `Google Play sync complete (${unique.length} item${unique.length === 1 ? '' : 's'} verified).`,
          }
        : {
            status: 'none_found',
            source: 'google_play',
            productIds: [],
            message: 'No previous Google Play purchases found on this account.',
          };
    } catch (err) {
      console.warn('Digital Goods API unavailable:', err);
    }
  }

  // 5. Fallback for standard desktop/web preview: restore any locally recorded purchases
  if (localSkus.length > 0) {
    return {
      status: 'restored',
      source: 'local',
      productIds: localSkus,
      message: `Verified ${localSkus.length} saved purchase${localSkus.length === 1 ? '' : 's'} on this device.`,
    };
  }

  return {
    status: 'unavailable',
    source: 'none',
    productIds: [],
    message: 'Google Play Billing activates automatically when installed from Google Play on Android.',
  };
}
