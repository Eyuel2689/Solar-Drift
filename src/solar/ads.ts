/**
 * AdMob Rewarded Ad configuration & cross-platform bridge.
 * - APK test builds set VITE_ADMOB_TEST_MODE="true" and use Google's official test ad unit ID.
 * - Google Play AAB production builds set VITE_ADMOB_TEST_MODE="false" and use Solar Drift's live ad unit ID.
 * Keep AdMob identifiers internal — never display them in the game UI.
 */

export const GOOGLE_TEST_ADMOB_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
export const GOOGLE_TEST_REWARDED_AD_UNIT_ID = 'ca-app-pub-3940256099942544/5224354917';
export const PROD_ADMOB_APP_ID = 'ca-app-pub-7953133690157762~2347543188';
export const PROD_ADMOB_REWARDED_AD_UNIT_ID = 'ca-app-pub-7953133690157762/4143840585';

const isTestMode =
  String(import.meta.env.VITE_ADMOB_TEST_MODE || '').trim().toLowerCase() === 'true';

export const ADMOB_CONFIG = {
  isTesting: isTestMode,
  appId: isTestMode
    ? GOOGLE_TEST_ADMOB_APP_ID
    : (import.meta.env.VITE_ADMOB_APP_ID as string | undefined)?.trim() || PROD_ADMOB_APP_ID,
  rewardedAdUnitId: isTestMode
    ? GOOGLE_TEST_REWARDED_AD_UNIT_ID
    : (import.meta.env.VITE_ADMOB_REWARDED_UNIT_ID as string | undefined)?.trim() ||
      PROD_ADMOB_REWARDED_AD_UNIT_ID,
  publisherId: 'pub-7953133690157762',
} as const;

export type RewardedPlacement =
  | 'REVIVE_SHIELD'
  | 'DOUBLE_RUN_CREDITS'
  | 'LUCKY_WHEEL_SPIN'
  | 'OVERDRIVE_HEADSTART'
  | 'STORE_FUEL_DROP'
  | 'HULL_REPAIR';

export interface RewardedAdRequest {
  placement: RewardedPlacement;
  title: string;
  rewardSummary: string;
  durationSec?: number;
}

interface NativeCapacitorAdMob {
  initialize?: (opts?: { initializeForTesting?: boolean }) => Promise<unknown>;
  prepareRewardVideoAd?: (opts: { adId: string; isTesting?: boolean }) => Promise<unknown>;
  showRewardVideoAd?: () => Promise<{ type?: string; amount?: number }>;
}

interface NativeCordovaAdMob {
  RewardedAd?: new (opts: { adUnitId: string }) => {
    load: () => Promise<void>;
    show: () => Promise<void>;
  };
}

interface NativeAndroidBridge {
  showRewardedAd?: (adUnitId: string, placement: string) => Promise<boolean> | boolean;
}

function getGlobalWindow() {
  return window as unknown as {
    Capacitor?: { Plugins?: { AdMob?: NativeCapacitorAdMob } };
    admob?: NativeCordovaAdMob;
    AndroidAdMob?: NativeAndroidBridge;
  };
}

let capacitorAdMobInitialized = false;

export function isNativeAdMobAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const w = getGlobalWindow();
  return Boolean(
    w.Capacitor?.Plugins?.AdMob?.showRewardVideoAd ||
      w.admob?.RewardedAd ||
      w.AndroidAdMob?.showRewardedAd
  );
}

/**
 * Attempts to show a native Google Mobile Ads Rewarded Ad when running inside an
 * Android/Capacitor/Cordova wrapper. Returns:
 * - 'rewarded' if the native ad completed and granted the reward
 * - 'dismissed' if the user closed the native ad early or it failed to fill
 * - 'web_fallback' if running in a regular browser without a native AdMob bridge
 */
export async function tryShowNativeRewardedAd(
  placement: RewardedPlacement
): Promise<'rewarded' | 'dismissed' | 'web_fallback'> {
  if (typeof window === 'undefined') return 'web_fallback';
  const w = getGlobalWindow();
  const adUnitId = ADMOB_CONFIG.rewardedAdUnitId;

  // 1. Capacitor Community AdMob plugin
  const capAdMob = w.Capacitor?.Plugins?.AdMob;
  if (capAdMob?.prepareRewardVideoAd && capAdMob?.showRewardVideoAd) {
    try {
      if (!capacitorAdMobInitialized && capAdMob.initialize) {
        await capAdMob.initialize({ initializeForTesting: ADMOB_CONFIG.isTesting });
        capacitorAdMobInitialized = true;
      }
      await capAdMob.prepareRewardVideoAd({
        adId: adUnitId,
        isTesting: ADMOB_CONFIG.isTesting,
      });
      const reward = await capAdMob.showRewardVideoAd();
      return reward ? 'rewarded' : 'dismissed';
    } catch (err) {
      console.warn('Native Capacitor AdMob rewarded ad unavailable:', err);
      return 'dismissed';
    }
  }

  // 2. Cordova admob-plus plugin
  if (w.admob?.RewardedAd) {
    try {
      const ad = new w.admob.RewardedAd({ adUnitId });
      await ad.load();
      await ad.show();
      return 'rewarded';
    } catch (err) {
      console.warn('Native Cordova AdMob rewarded ad unavailable:', err);
      return 'dismissed';
    }
  }

  // 3. Custom Android WebView JavascriptInterface bridge
  if (w.AndroidAdMob?.showRewardedAd) {
    try {
      const ok = await Promise.resolve(w.AndroidAdMob.showRewardedAd(adUnitId, placement));
      return ok ? 'rewarded' : 'dismissed';
    } catch (err) {
      console.warn('AndroidAdMob bridge error:', err);
      return 'dismissed';
    }
  }

  return 'web_fallback';
}
