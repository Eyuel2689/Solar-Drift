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
  | 'STORE_SC_PACK'
  | 'HULL_REPAIR';

export interface RewardedAdRequest {
  placement: RewardedPlacement;
  title: string;
  rewardSummary: string;
  durationSec?: number;
}

interface NativePluginListenerHandle {
  remove: () => Promise<void>;
}

interface NativeCapacitorAdMob {
  initialize?: (opts?: { initializeForTesting?: boolean }) => Promise<unknown>;
  prepareRewardVideoAd?: (opts: { adId: string; isTesting?: boolean }) => Promise<unknown>;
  showRewardVideoAd?: (opts?: Record<string, unknown>) => Promise<{ type?: string; amount?: number }>;
  addListener?: (
    eventName: string,
    listenerFunc: (...args: unknown[]) => void
  ) => NativePluginListenerHandle | Promise<NativePluginListenerHandle>;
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

export interface NativeRewardedAdOptions {
  /** Called once the rewarded ad has loaded and is presenting (or failed to show). */
  onAdReady?: () => void;
}

function isUserDismissalError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: unknown; message?: unknown };
  const code = String(record.code || '').toUpperCase();
  const msg = String(record.message || '').toLowerCase();
  return (
    code.includes('CANCELLED') ||
    code.includes('DISMISSED') ||
    msg.includes('dismissed before earning') ||
    msg.includes('closed before')
  );
}

/**
 * Attempts to show a native Google Mobile Ads Rewarded Ad when running inside an
 * Android/Capacitor/Cordova wrapper. Returns:
 * - 'rewarded' if the native ad completed and granted the reward
 * - 'dismissed' if the user closed the native ad early before earning the reward
 * - 'failed' if the native ad failed to load or present
 * - 'web_fallback' if running in a regular browser without a native AdMob bridge
 */
export async function tryShowNativeRewardedAd(
  placement: RewardedPlacement,
  options?: NativeRewardedAdOptions
): Promise<'rewarded' | 'dismissed' | 'failed' | 'web_fallback'> {
  if (typeof window === 'undefined') return 'web_fallback';
  const w = getGlobalWindow();
  const adUnitId = ADMOB_CONFIG.rewardedAdUnitId;

  let readyNotified = false;
  const notifyReady = () => {
    if (readyNotified) return;
    readyNotified = true;
    options?.onAdReady?.();
  };

  // 1. Capacitor Community AdMob plugin
  const capAdMob = w.Capacitor?.Plugins?.AdMob;
  if (capAdMob?.prepareRewardVideoAd && capAdMob?.showRewardVideoAd) {
    const handles: NativePluginListenerHandle[] = [];
    let prepared = false;
    try {
      if (typeof capAdMob.addListener === 'function') {
        const watchedEvents = [
          'onRewardedVideoAdShowed',
          'onRewardedVideoAdFailedToLoad',
          'onRewardedVideoAdFailedToShow',
          'onRewardedVideoAdDismissed',
        ];
        for (const ev of watchedEvents) {
          try {
            // Note: Capacitor's injected native bridge returns { remove } synchronously
            // while registerPlugin() proxies return a Promise<{ remove }>. Handle both safely.
            const rawHandle = capAdMob.addListener(ev, () => notifyReady());
            const resolvedHandle = await Promise.resolve(rawHandle);
            if (resolvedHandle && typeof resolvedHandle.remove === 'function') {
              handles.push(resolvedHandle);
            }
          } catch {
            // Non-fatal: continue even if event listener registration is unsupported
          }
        }
      }

      if (!capacitorAdMobInitialized && capAdMob.initialize) {
        await capAdMob.initialize({});
        capacitorAdMobInitialized = true;
      }

      await capAdMob.prepareRewardVideoAd({
        adId: adUnitId,
        isTesting: ADMOB_CONFIG.isTesting,
      });
      prepared = true;

      if (handles.length === 0) {
        notifyReady();
      }

      const reward = await capAdMob.showRewardVideoAd({});
      notifyReady();
      return reward ? 'rewarded' : 'dismissed';
    } catch (err) {
      notifyReady();
      console.warn('Native Capacitor AdMob rewarded ad unavailable:', err);
      if (prepared && isUserDismissalError(err)) {
        return 'dismissed';
      }
      return 'failed';
    } finally {
      notifyReady();
      await Promise.all(
        handles.map((h) => Promise.resolve().then(() => h.remove()).catch(() => {}))
      );
    }
  }

  // 2. Cordova admob-plus plugin
  if (w.admob?.RewardedAd) {
    try {
      const ad = new w.admob.RewardedAd({ adUnitId });
      await ad.load();
      notifyReady();
      await ad.show();
      return 'rewarded';
    } catch (err) {
      notifyReady();
      console.warn('Native Cordova AdMob rewarded ad unavailable:', err);
      return 'failed';
    }
  }

  // 3. Custom Android WebView JavascriptInterface bridge
  if (w.AndroidAdMob?.showRewardedAd) {
    try {
      const ok = await Promise.resolve(w.AndroidAdMob.showRewardedAd(adUnitId, placement));
      notifyReady();
      return ok ? 'rewarded' : 'dismissed';
    } catch (err) {
      notifyReady();
      console.warn('AndroidAdMob bridge error:', err);
      return 'failed';
    }
  }

  return 'web_fallback';
}
