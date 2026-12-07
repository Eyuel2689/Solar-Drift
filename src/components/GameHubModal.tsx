import { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Gift,
  Lock,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Target,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import { ADMOB_CONFIG, isNativeAdMobAvailable } from '../solar/ads';
import {
  buildMissionsForDate,
  DAILY_STREAK_REWARDS,
  getUtcDateKey,
  LeaderboardEntry,
  PlayerProfile,
  SPONSOR_REWARD_CREDITS,
  STORE_CATALOG,
  StoreProduct,
  UPGRADE_SPECS,
  UpgradeKey,
} from '../solar/economy';
import {
  FontPackId,
  HudThemeId,
  PLANE_PRESETS,
  PlaneId,
  TRAIL_PRESETS,
  TrailId,
  FONT_PACK_PRESETS,
  HUD_THEME_PRESETS,
} from '../solar/premium';
import { LIVERY_ORDER, LIVERY_PRESETS, LiveryId } from '../solar/types';
import { LuckyWheel } from './LuckyWheel';
import { PremiumCatalogPanel } from './PremiumCatalogPanel';

export type HubTab = 'HANGAR' | 'MISSIONS' | 'WHEEL' | 'LEADERBOARD' | 'STORE';

interface GameHubModalProps {
  tab: HubTab;
  onTabChange: (tab: HubTab) => void;
  onClose: () => void;
  profile: PlayerProfile;
  isSignedIn: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateCallsign: (name: string) => void;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectOrBuyLivery: (id: LiveryId) => void;
  onEquipOrBuyPlane: (id: PlaneId) => void;
  onEquipOrBuyFont: (id: FontPackId) => void;
  onEquipOrBuyTrail: (id: TrailId) => void;
  onEquipOrBuyHudTheme: (id: HudThemeId) => void;
  onClaimMission: (missionId: string, reward: number) => void;
  onClaimDailyStreak: () => void;
  leaderboard: LeaderboardEntry[];
  leaderboardLoading: boolean;
  onRefreshLeaderboard: () => void;
  stripeConfigured: boolean;
  checkoutBusyId: string | null;
  onPurchaseProduct: (product: StoreProduct, forceSandbox?: boolean) => void;
  onRequestStoreAd: () => void;
  canFreeWheelSpin: boolean;
  wheelAdSpinToken: number;
  onWheelSpinReward: (amount: number, source: 'free' | 'ad') => void;
  onRequestWheelAdSpin: () => void;
  notice: string | null;
}

export function GameHubModal({
  tab,
  onTabChange,
  onClose,
  profile,
  isSignedIn,
  authBusy,
  onSignIn,
  onSignOut,
  onUpdateCallsign,
  onBuyUpgrade,
  onSelectOrBuyLivery,
  onEquipOrBuyPlane,
  onEquipOrBuyFont,
  onEquipOrBuyTrail,
  onEquipOrBuyHudTheme,
  onClaimMission,
  onClaimDailyStreak,
  leaderboard,
  leaderboardLoading,
  onRefreshLeaderboard,
  stripeConfigured,
  checkoutBusyId,
  onPurchaseProduct,
  onRequestStoreAd,
  canFreeWheelSpin,
  wheelAdSpinToken,
  onWheelSpinReward,
  onRequestWheelAdSpin,
  notice,
}: GameHubModalProps) {
  const [callsignDraft, setCallsignDraft] = useState(profile.displayName);

  useEffect(() => {
    setCallsignDraft(profile.displayName);
  }, [profile.displayName]);

  const nativeAdMob = isNativeAdMobAvailable();

  const today = getUtcDateKey();
  const missions = buildMissionsForDate(today);
  const canClaimDaily = profile.lastDailyClaimDate !== today;
  const nextStreakDayIndex = profile.dailyStreak % DAILY_STREAK_REWARDS.length;

  const claimableMissionCount =
    missions.filter(
      (m) => !profile.claimedMissions.includes(m.id) && m.getProgress(profile) >= m.target
    ).length + (canClaimDaily ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Solar Drift Hub"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#12151f] shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-xl font-bold tracking-tight text-white">
              PILOT HUB
            </h2>
            <div className="h-5 w-px bg-white/12" aria-hidden="true" />
            <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-amber-300 tabular-nums">
              <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>{profile.credits.toLocaleString()} SC</span>
            </div>
            {profile.hasSolarPass && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-yellow-300">
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Solar Pass</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isSignedIn ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-slate-200 whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{authBusy ? 'Connecting...' : 'Sign In with Google'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Pilot Hub"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 hover:bg-white/12 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-white/10 bg-[#0d1018] px-5 py-2">
          {(
            [
              { id: 'HANGAR', label: 'Hangar', icon: Wrench },
              {
                id: 'MISSIONS',
                label:
                  claimableMissionCount > 0
                    ? `Missions (${claimableMissionCount})`
                    : 'Missions',
                icon: Target,
              },
              {
                id: 'WHEEL',
                label: canFreeWheelSpin ? 'Lucky Spin (Free)' : 'Lucky Spin',
                icon: Sparkles,
              },
              { id: 'LEADERBOARD', label: 'Leaderboard', icon: Trophy },
              { id: 'STORE', label: 'Store & Pass', icon: ShoppingBag },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Transient status notice */}
        {notice && (
          <div className="border-b border-amber-400/25 bg-amber-500/12 px-5 py-2 text-xs font-medium text-amber-200">
            {notice}
          </div>
        )}

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {/* === HANGAR TAB === */}
          {tab === 'HANGAR' && (
            <div className="space-y-7">
              {/* Active Premium Loadout Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#181d2c] px-4 py-3">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-400">Aircraft: </span>
                    <span className="font-semibold text-white">
                      {PLANE_PRESETS[profile.selectedPlane]?.label || 'Striker Mk.I'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Font: </span>
                    <span className="font-semibold text-white">
                      {FONT_PACK_PRESETS[profile.selectedFont]?.label || 'Oxanium Aero'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Trail: </span>
                    <span className="font-semibold text-white">
                      {TRAIL_PRESETS[profile.selectedTrail]?.label || 'Livery Sync'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">HUD: </span>
                    <span className="font-semibold text-white">
                      {HUD_THEME_PRESETS[profile.selectedHudTheme]?.label || 'Solar Amber'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onRequestStoreAd}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-400/45 bg-teal-400/18 px-3 py-1.5 text-xs font-bold text-teal-200 hover:bg-teal-400/28 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>Earn +{SPONSOR_REWARD_CREDITS} SC (Ad)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTabChange('STORE')}
                    className="rounded-lg border border-amber-400/40 bg-amber-400/12 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/22 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Premium IAP Store
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-base font-bold text-white">
                    Craft Upgrades
                  </h3>
                  <span className="text-xs text-slate-400">
                    Permanent performance boosts active in 3D physics
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {UPGRADE_SPECS.map((spec) => {
                    const level = profile[spec.profileField];
                    const isMax = level >= spec.maxLevel;
                    const nextCost = isMax ? 0 : spec.costs[level];
                    const affordable = profile.credits >= nextCost;

                    return (
                      <div
                        key={spec.key}
                        className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#181d2c] p-4"
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-display text-sm font-bold text-white">
                              {spec.name}
                            </span>
                            <span className="font-mono text-xs text-amber-300 tabular-nums">
                              Lv {level}/{spec.maxLevel}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{spec.summary}</p>
                          <div className="mt-3 flex items-center gap-1">
                            {Array.from({ length: spec.maxLevel }).map((_, idx) => (
                              <span
                                key={idx}
                                className={`h-1.5 flex-1 rounded-xs ${
                                  idx < level ? 'bg-amber-400' : 'bg-slate-700/80'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3">
                          <span className="font-mono text-[11px] text-teal-300 tabular-nums">
                            {spec.statLabel(level)}
                          </span>
                          {isMax ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                              <Check className="h-3.5 w-3.5" />
                              Maxed
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onBuyUpgrade(spec.key)}
                              disabled={!affordable}
                              className={`rounded-lg px-3 py-1.5 font-mono text-xs font-bold tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                                affordable
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {nextCost.toLocaleString()} SC
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-base font-bold text-white">
                    Craft Liveries
                  </h3>
                  <span className="text-xs text-slate-400">
                    {profile.ownedLiveries.length} of {LIVERY_ORDER.length} unlocked
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {LIVERY_ORDER.map((id) => {
                    const preset = LIVERY_PRESETS[id];
                    const owned =
                      profile.ownedLiveries.includes(id) ||
                      (preset.passIncluded && profile.hasSolarPass);
                    const equipped = profile.selectedLivery === id;
                    const canAfford = profile.credits >= preset.priceCredits;

                    return (
                      <div
                        key={id}
                        className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                          equipped
                            ? 'border-amber-400 bg-[#1d2233]'
                            : 'border-white/10 bg-[#181d2c]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-7 w-7 shrink-0 rounded-md border border-white/25 shadow-inner"
                              style={{ backgroundColor: preset.swatch }}
                              aria-hidden="true"
                            />
                            <div>
                              <div className="font-display text-sm font-bold text-white">
                                {preset.label}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {preset.tier}
                                {preset.passIncluded ? ' · VIP Pass Exclusive' : ''}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4">
                          {equipped ? (
                            <div className="w-full rounded-lg bg-amber-400/15 py-1.5 text-center text-xs font-semibold text-amber-300">
                              Equipped
                            </div>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => onSelectOrBuyLivery(id)}
                              className="w-full rounded-lg border border-white/15 bg-white/8 py-1.5 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
                            >
                              Equip
                            </button>
                          ) : preset.passIncluded ? (
                            <button
                              type="button"
                              onClick={() => onTabChange('STORE')}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-yellow-400/40 bg-yellow-400/14 py-1.5 text-xs font-bold text-yellow-200 hover:bg-yellow-400/24 cursor-pointer whitespace-nowrap"
                            >
                              <Crown className="h-3 w-3" aria-hidden="true" />
                              <span>Solar Pass Only</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSelectOrBuyLivery(id)}
                              disabled={!canAfford}
                              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 font-mono text-xs font-bold tabular-nums cursor-pointer ${
                                canAfford
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              <span>{preset.priceCredits.toLocaleString()} SC</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Game-Currency Shop: Planes, Typography, Trails & HUD Themes */}
              <div className="border-t border-white/10 pt-5">
                <PremiumCatalogPanel
                  mode="CREDITS"
                  profile={profile}
                  stripeConfigured={stripeConfigured}
                  checkoutBusyId={checkoutBusyId}
                  onPurchaseProduct={onPurchaseProduct}
                  onEquipOrBuyPlane={onEquipOrBuyPlane}
                  onEquipOrBuyFont={onEquipOrBuyFont}
                  onEquipOrBuyTrail={onEquipOrBuyTrail}
                  onEquipOrBuyHudTheme={onEquipOrBuyHudTheme}
                  onOpenStore={() => onTabChange('STORE')}
                />
              </div>
            </div>
          )}

          {/* === MISSIONS TAB === */}
          {tab === 'MISSIONS' && (
            <div className="space-y-6">
              {/* 7-Day Streak Banner */}
              <div className="rounded-xl border border-amber-400/25 bg-[#1a1f2e] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-display text-base font-bold text-white">
                      <Gift className="h-4 w-4 text-amber-400" aria-hidden="true" />
                      <span>Daily Supply Drop</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Current streak: {profile.dailyStreak} day
                      {profile.dailyStreak === 1 ? '' : 's'} · resets UTC midnight
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClaimDailyStreak}
                    disabled={!canClaimDaily}
                    className={`rounded-lg px-4 py-2 font-mono text-xs font-bold tabular-nums whitespace-nowrap cursor-pointer ${
                      canClaimDaily
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {canClaimDaily
                      ? `Claim +${DAILY_STREAK_REWARDS[nextStreakDayIndex]} SC`
                      : 'Claimed Today'}
                  </button>
                </div>

                <div className="mt-3.5 grid grid-cols-7 gap-1.5">
                  {DAILY_STREAK_REWARDS.map((reward, idx) => {
                    const completed =
                      idx < nextStreakDayIndex ||
                      (!canClaimDaily && idx === (profile.dailyStreak - 1) % 7 && profile.dailyStreak > 0);
                    const isToday = canClaimDaily && idx === nextStreakDayIndex;
                    return (
                      <div
                        key={idx}
                        className={`rounded-lg border px-1.5 py-2 text-center ${
                          isToday
                            ? 'border-amber-400 bg-amber-400/15'
                            : completed
                              ? 'border-emerald-500/35 bg-emerald-500/10'
                              : 'border-white/8 bg-[#12151f]'
                        }`}
                      >
                        <div className="text-[10px] text-slate-400">D{idx + 1}</div>
                        <div className="mt-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                          +{reward}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Daily & Career Lists */}
              {(['DAILY', 'CAREER'] as const).map((scope) => (
                <div key={scope}>
                  <h3 className="font-display text-sm font-bold text-slate-200">
                    {scope === 'DAILY' ? 'Daily Contracts' : 'Career Milestones'}
                  </h3>
                  <div className="mt-2.5 flex flex-col gap-2.5">
                    {missions
                      .filter((m) => m.scope === scope)
                      .map((m) => {
                        const progress = Math.min(m.target, m.getProgress(profile));
                        const pct = Math.min(100, Math.round((progress / m.target) * 100));
                        const claimed = profile.claimedMissions.includes(m.id);
                        const ready = !claimed && progress >= m.target;
                        return (
                          <div
                            key={m.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#181d2c] px-4 py-3"
                          >
                            <div className="min-w-[200px] flex-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-display text-sm font-bold text-white">
                                  {m.title}
                                </span>
                                <span className="font-mono text-xs text-slate-300 tabular-nums">
                                  {progress.toLocaleString()} / {m.target.toLocaleString()}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-slate-400">{m.description}</p>
                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-xs bg-slate-800">
                                <div
                                  className={`h-full ${
                                    claimed
                                      ? 'bg-emerald-400'
                                      : ready
                                        ? 'bg-amber-400'
                                        : 'bg-teal-400'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>

                            {claimed ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 whitespace-nowrap">
                                <Check className="h-3.5 w-3.5" />
                                Claimed
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onClaimMission(m.id, m.rewardCredits)}
                                disabled={!ready}
                                className={`rounded-lg px-3.5 py-2 font-mono text-xs font-bold tabular-nums whitespace-nowrap cursor-pointer ${
                                  ready
                                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                                }`}
                              >
                                +{m.rewardCredits} SC
                              </button>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* === LUCKY SPIN WHEEL TAB === */}
          {tab === 'WHEEL' && (
            <LuckyWheel
              canFreeSpin={canFreeWheelSpin}
              adSpinToken={wheelAdSpinToken}
              onSpinReward={onWheelSpinReward}
              onRequestAdSpin={onRequestWheelAdSpin}
            />
          )}

          {/* === LEADERBOARD TAB === */}
          {tab === 'LEADERBOARD' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#181d2c] p-4">
                <div>
                  <div className="text-xs font-medium text-slate-400">Your Callsign</div>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={28}
                      value={callsignDraft}
                      onChange={(e) => setCallsignDraft(e.target.value)}
                      className="w-44 rounded-md border border-white/15 bg-[#0d1018] px-2.5 py-1.5 text-sm font-medium text-white focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateCallsign(callsignDraft)}
                      className="rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer whitespace-nowrap"
                    >
                      Save
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {!isSignedIn && (
                    <span className="text-xs text-slate-400">
                      Sign in with Google to publish scores globally.
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={onRefreshLeaderboard}
                    disabled={leaderboardLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/12 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${leaderboardLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#181d2c]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="px-4 py-3 font-medium">Rank</th>
                      <th className="px-4 py-3 font-medium">Pilot</th>
                      <th className="px-4 py-3 font-medium text-right">Score</th>
                      <th className="px-4 py-3 font-medium text-right">Distance</th>
                      <th className="px-4 py-3 font-medium text-right">Top Speed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {leaderboardLoading && leaderboard.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                          Loading global rankings...
                        </td>
                      </tr>
                    ) : leaderboard.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                          No cloud runs posted yet. Sign in and finish a run to claim #1!
                        </td>
                      </tr>
                    ) : (
                      leaderboard.map((row, idx) => {
                        const isSelf = isSignedIn && row.uid === profile.uid;
                        const swatch = LIVERY_PRESETS[row.livery]?.swatch || '#F1F5F9';
                        return (
                          <tr
                            key={row.uid}
                            className={isSelf ? 'bg-amber-400/10' : 'hover:bg-white/[0.03]'}
                          >
                            <td className="px-4 py-2.5 font-mono font-bold tabular-nums text-slate-300">
                              <span
                                className={
                                  idx === 0
                                    ? 'text-amber-300'
                                    : idx === 1
                                      ? 'text-slate-100'
                                      : idx === 2
                                        ? 'text-orange-300'
                                        : 'text-slate-400'
                                }
                              >
                                #{idx + 1}
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-xs border border-white/25"
                                  style={{ backgroundColor: swatch }}
                                  aria-hidden="true"
                                />
                                <span className="font-semibold text-white">
                                  {row.pilotName}
                                </span>
                                {row.hasSolarPass && (
                                  <Crown
                                    className="h-3.5 w-3.5 text-yellow-300"
                                    aria-label="Solar Pass VIP"
                                  />
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold text-amber-300 tabular-nums">
                              {row.score.toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                              {row.distance.toLocaleString()} m
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                              {row.peakSpeedKmh} km/h
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* === STORE & MONETIZATION TAB === */}
          {tab === 'STORE' && (
            <div className="space-y-6">
              {!stripeConfigured && (
                <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
                  <strong className="font-semibold text-amber-300">
                    Stripe Checkout Ready:
                  </strong>{' '}
                  Add <code className="font-mono text-amber-200">STRIPE_SECRET_KEY</code> in AI
                  Studio Secrets to process live card payments. In the meantime, you can test any
                  item instantly with <strong>Test Unlock</strong> (no charge).
                </div>
              )}

              {/* Featured Solar Pass VIP */}
              {STORE_CATALOG.filter((p) => p.grantsSolarPass).map((pass) => {
                const owned = profile.hasSolarPass;
                const busy = checkoutBusyId === pass.id;
                return (
                  <div
                    key={pass.id}
                    className="rounded-2xl border border-yellow-400/45 bg-gradient-to-br from-[#2a2216] via-[#1b1c29] to-[#141724] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-yellow-300">
                          <Crown className="h-4 w-4" aria-hidden="true" />
                          <span>Lifetime VIP Upgrade</span>
                        </div>
                        <h3 className="mt-1 font-display text-2xl font-bold text-white">
                          {pass.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-300">{pass.tagline}</p>
                        <ul className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-slate-200 sm:grid-cols-2">
                          {pass.perks?.map((perk) => (
                            <li key={perk} className="flex items-center gap-2">
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-yellow-300"
                                aria-hidden="true"
                              />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <div className="font-mono text-2xl font-bold text-white tabular-nums">
                          {pass.priceUsd}
                        </div>
                        {owned ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-300">
                            <Check className="h-4 w-4" />
                            Active on Account
                          </span>
                        ) : (
                          <div className="flex flex-col gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onPurchaseProduct(pass, false)}
                              className="rounded-lg bg-yellow-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-yellow-300 cursor-pointer whitespace-nowrap disabled:opacity-50"
                            >
                              {busy
                                ? 'Starting Checkout...'
                                : stripeConfigured
                                  ? `Buy ${pass.priceUsd}`
                                  : `Stripe Checkout (${pass.priceUsd})`}
                            </button>
                            {!stripeConfigured && (
                              <button
                                type="button"
                                onClick={() => onPurchaseProduct(pass, true)}
                                className="rounded-lg border border-white/15 bg-white/8 px-4 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/15 cursor-pointer whitespace-nowrap"
                              >
                                Test Unlock (No Charge)
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Premium IAP Boutique: Planes, Typography, Plasma Trails, HUD Themes & Bundles */}
              <div className="border-t border-white/10 pt-5">
                <PremiumCatalogPanel
                  mode="IAP"
                  profile={profile}
                  stripeConfigured={stripeConfigured}
                  checkoutBusyId={checkoutBusyId}
                  onPurchaseProduct={onPurchaseProduct}
                  onEquipOrBuyPlane={onEquipOrBuyPlane}
                  onEquipOrBuyFont={onEquipOrBuyFont}
                  onEquipOrBuyTrail={onEquipOrBuyTrail}
                  onEquipOrBuyHudTheme={onEquipOrBuyHudTheme}
                />
              </div>

              {/* Solar Credit Packs */}
              <div className="border-t border-white/10 pt-5">
                <h3 className="font-display text-sm font-bold text-slate-200">
                  Solar Credit Packs
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {STORE_CATALOG.filter((p) => !p.grantsSolarPass).map((pack) => {
                    const busy = checkoutBusyId === pack.id;
                    return (
                      <div
                        key={pack.id}
                        className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#181d2c] p-4"
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-display text-sm font-bold text-white">
                              {pack.name}
                            </span>
                            {pack.badge && (
                              <span className="text-[11px] font-semibold text-amber-300">
                                {pack.badge}
                              </span>
                            )}
                          </div>
                          <div className="mt-2 flex items-center gap-1.5 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                            <Coins className="h-5 w-5 text-amber-400" aria-hidden="true" />
                            <span>{pack.credits.toLocaleString()}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{pack.tagline}</p>
                        </div>

                        <div className="mt-4 flex flex-col gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onPurchaseProduct(pack, false)}
                            className="w-full rounded-lg bg-amber-400 py-2 font-mono text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer disabled:opacity-50"
                          >
                            {busy ? 'Opening...' : pack.priceUsd}
                          </button>
                          {!stripeConfigured && (
                            <button
                              type="button"
                              onClick={() => onPurchaseProduct(pack, true)}
                              className="w-full rounded-lg border border-white/12 bg-white/5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/12 cursor-pointer"
                            >
                              Test Grant (No Charge)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rewarded Sponsor Ad Slot */}
              <div className="space-y-3 rounded-xl border border-teal-400/25 bg-[#15202b] p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-display text-sm font-bold text-white">
                      Sponsor Fuel Drop (Google AdMob Rewarded)
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Watch a short rewarded video to earn{' '}
                      <span className="font-mono font-bold text-teal-300">
                        +{SPONSOR_REWARD_CREDITS} SC
                      </span>{' '}
                      instantly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onRequestStoreAd}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-teal-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 fill-slate-950" aria-hidden="true" />
                    <span>Watch &amp; Earn +{SPONSOR_REWARD_CREDITS} SC</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 border-t border-white/10 pt-3 text-[11px] sm:grid-cols-2">
                  <div className="flex flex-col">
                    <span className="text-slate-400">AdMob App ID</span>
                    <span className="font-mono text-slate-200">{ADMOB_CONFIG.appId}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-400">
                      Rewarded Ad Unit ({nativeAdMob ? 'Native SDK Active' : 'Web Preview Fallback'})
                    </span>
                    <span className="font-mono text-slate-200">{ADMOB_CONFIG.rewardedAdUnitId}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
