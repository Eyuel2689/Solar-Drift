/**
 * AdMob Rewarded Ad configuration & cross-platform bridge.
 * Note: AdMob App IDs and Ad Unit IDs are public client identifiers.
 * Native mobile wrappers (Capacitor / Cordova / Android WebView bridge) use the
 * real Google Mobile Ads SDK; standard web browsers run the interactive fallback overlay.
 */

export const ADMOB_CONFIG = {
  appId:
    (import.meta.env.VITE_ADMOB_APP_ID as string | undefined)?.trim() ||
    'ca-app-pub-7953133690157762~2347543188',
  rewardedAdUnitId:
    (import.meta.env.VITE_ADMOB_REWARDED_UNIT_ID as string | undefined)?.trim() ||
    'ca-app-pub-7953133690157762/4143840585',
  publisherId: 'pub-7953133690157762',
} as const;

export type RewardedPlacement =
  | 'REVIVE_SHIELD'
  | 'DOUBLE_RUN_CREDITS'
  | 'LUCKY_WHEEL_SPIN'
  | 'OVERDRIVE_HEADSTART'
  | 'STORE_FUEL_DROP';

export interface RewardedAdRequest {
  placement: RewardedPlacement;
  title: string;
  rewardSummary: string;
  durationSec?: number;
}

interface NativeCapacitorAdMob {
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
      await capAdMob.prepareRewardVideoAd({ adId: adUnitId, isTesting: false });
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
