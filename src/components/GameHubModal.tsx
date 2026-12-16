import {
  AlertTriangle,
  Check,
  Coins,
  Crown,
  Gift,
  Lock,
  Play,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Target,
  Wrench,
  X,
} from 'lucide-react';
import {
  AdPackProgress,
  buildMissionsForDate,
  DAILY_STREAK_REWARDS,
  getEffectiveRepairCosts,
  getHullCondition,
  getUtcDateKey,
  PlayerProfile,
  REPAIR_FULL_ADS,
  REPAIR_PARTIAL_ADS,
  REPAIR_PARTIAL_AMOUNT,
  SOLAR_PASS_COST_SC,
  SPONSOR_REWARD_CREDITS,
  STORE_CATALOG,
  StoreProduct,
  UPGRADE_SPECS,
  UpgradeKey,
} from '../solar/economy';
import {
  HUD_THEME_PRESETS,
  HudThemeId,
  PLANE_PRESETS,
  PlaneId,
  PremiumBundle,
  TOPOGRAPHY_PRESETS,
  TopographyId,
  TRAIL_PRESETS,
  TrailId,
} from '../solar/premium';
import { LIVERY_ORDER, LIVERY_PRESETS, LiveryId } from '../solar/types';
import { LuckyWheel } from './LuckyWheel';
import { PremiumCatalogPanel } from './PremiumCatalogPanel';

export type HubTab = 'HANGAR' | 'MISSIONS' | 'WHEEL' | 'STORE';

interface GameHubModalProps {
  tab: HubTab;
  onTabChange: (tab: HubTab) => void;
  onClose: () => void;
  profile: PlayerProfile;
  adPackProgress: AdPackProgress;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectOrBuyLivery: (id: LiveryId) => void;
  onEquipOrBuyPlane: (id: PlaneId) => void;
  onEquipOrBuyTopography: (id: TopographyId) => void;
  onEquipOrBuyTrail: (id: TrailId) => void;
  onEquipOrBuyHudTheme: (id: HudThemeId) => void;
  onRepairWithCredits: (tier: 'PARTIAL' | 'FULL') => void;
  onWatchRepairAd: (targetTier: 'PARTIAL' | 'FULL') => void;
  onClaimMission: (missionId: string, reward: number) => void;
  onClaimDailyStreak: () => void;
  onBuySolarPass: () => void;
  onBuyBundle: (bundle: PremiumBundle) => void;
  onWatchScPackAd: (pack: StoreProduct) => void;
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
  adPackProgress,
  onBuyUpgrade,
  onSelectOrBuyLivery,
  onEquipOrBuyPlane,
  onEquipOrBuyTopography,
  onEquipOrBuyTrail,
  onEquipOrBuyHudTheme,
  onRepairWithCredits,
  onWatchRepairAd,
  onClaimMission,
  onClaimDailyStreak,
  onBuySolarPass,
  onBuyBundle,
  onWatchScPackAd,
  onRequestStoreAd,
  canFreeWheelSpin,
  wheelAdSpinToken,
  onWheelSpinReward,
  onRequestWheelAdSpin,
  notice,
}: GameHubModalProps) {
  const today = getUtcDateKey();
  const missions = buildMissionsForDate(today);
  const canClaimDaily = profile.lastDailyClaimDate !== today;
  const nextStreakDayIndex = profile.dailyStreak % DAILY_STREAK_REWARDS.length;

  const claimableMissionCount =
    missions.filter(
      (m) => !profile.claimedMissions.includes(m.id) && m.getProgress(profile) >= m.target
    ).length + (canClaimDaily ? 1 : 0);

  const hullCond = getHullCondition(profile.hullIntegrity);
  const needsRepair = profile.hullIntegrity < 100;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Solar Drift Hub"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#12151f] shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-3 sm:px-5 sm:py-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h2 className="font-display text-base font-bold tracking-tight text-white sm:text-xl">
              PILOT HUB
            </h2>
            <div className="h-4 w-px bg-white/12" aria-hidden="true" />
            <div className="flex items-center gap-1 font-mono text-xs font-bold text-amber-300 tabular-nums sm:text-sm">
              <Coins className="h-3.5 w-3.5 text-amber-400 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>{profile.credits.toLocaleString()} SC</span>
            </div>
            {profile.hasSolarPass && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-yellow-300">
                <Crown className="h-3 w-3" aria-hidden="true" />
                <span>VIP</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Pilot Hub"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 hover:bg-white/12 hover:text-white cursor-pointer sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs (2x2 grid on portrait phone so zero tabs are hidden off-screen) */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-white/10 bg-[#0d1018] px-3 py-2 sm:flex sm:items-center sm:gap-1 sm:px-5">
          {(
            [
              {
                id: 'HANGAR',
                label:
                  hullCond.status === 'CRITICAL'
                    ? 'Hangar (!)'
                    : hullCond.status === 'DAMAGED'
                      ? 'Hangar (Dmg)'
                      : 'Hangar',
                icon: Wrench,
              },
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
                label: canFreeWheelSpin ? 'Spin (Free)' : 'Lucky Spin',
                icon: Sparkles,
              },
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
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer sm:justify-start sm:px-3.5 ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white sm:bg-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Transient status notice */}
        {notice && (
          <div className="border-b border-amber-400/25 bg-amber-500/12 px-3.5 py-2 text-xs font-medium text-amber-200 sm:px-5">
            {notice}
          </div>
        )}

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6">
          {/* === HANGAR TAB === */}
          {tab === 'HANGAR' && (
            <div className="space-y-7">
              {/* Active Loadout Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#181d2c] px-4 py-3">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-400">Aircraft: </span>
                    <span className="font-semibold text-white">
                      {PLANE_PRESETS[profile.selectedPlane]?.label || 'Striker Mk.I'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Topography: </span>
                    <span className="font-semibold text-white">
                      {TOPOGRAPHY_PRESETS[profile.selectedTopography]?.label || 'Red Mesa Basin'}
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
                    <span>Earn +{SPONSOR_REWARD_CREDITS.toLocaleString()} SC (Ad)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTabChange('STORE')}
                    className="rounded-lg border border-amber-400/40 bg-amber-400/12 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/22 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    VIP Pass &amp; Ad Packs
                  </button>
                </div>
              </div>

              {/* === AIRCRAFT REPAIR BAY (SC OR Watch 2 / 3 Rewarded Ads) === */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 ${
                  hullCond.status === 'CRITICAL'
                    ? 'border-rose-500/65 bg-rose-950/35'
                    : hullCond.status === 'DAMAGED'
                      ? 'border-amber-400/50 bg-amber-950/25'
                      : 'border-white/12 bg-[#161c2a]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {hullCond.status === 'CRITICAL' ? (
                        <ShieldAlert className="h-4 w-4 text-rose-400" aria-hidden="true" />
                      ) : hullCond.status === 'DAMAGED' ? (
                        <AlertTriangle className="h-4 w-4 text-amber-300" aria-hidden="true" />
                      ) : (
                        <Wrench className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                      )}
                      <h3 className="font-display text-base font-bold text-white">
                        Airframe Repair Bay
                      </h3>
                      <span
                        className={`font-mono text-xs font-extrabold uppercase ${hullCond.textClass}`}
                      >
                        {hullCond.label} · {profile.hullIntegrity}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{hullCond.penaltyText}</p>
                  </div>
                </div>

                {/* Integrity bar */}
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-900 border border-white/10">
                  <div
                    className={`h-full transition-[width] duration-300 ${hullCond.barClass}`}
                    style={{ width: `${profile.hullIntegrity}%` }}
                  />
                </div>

                {needsRepair ? (() => {
                  const repairCosts = getEffectiveRepairCosts(profile);
                  return (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {/* Partial Repair (+45%): SC OR Watch 2 Ads */}
                    <div className="rounded-xl border border-white/10 bg-[#101420] p-3.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-sm font-bold text-white">
                          Field Patch (+{REPAIR_PARTIAL_AMOUNT}% Hull)
                        </span>
                        <span className="font-mono text-[11px] text-sky-300">
                          {repairCosts.discountPct > 0
                            ? `-${repairCosts.discountPct}% SC`
                            : `${profile.repairAdsProgress}/${REPAIR_PARTIAL_ADS} Ads`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Restores airframe enough to resume canyon flights.
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={profile.credits < repairCosts.partialCostSc}
                          onClick={() => onRepairWithCredits('PARTIAL')}
                          className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg py-2 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            profile.credits >= repairCosts.partialCostSc
                              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{repairCosts.partialCostSc.toLocaleString()} SC</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onWatchRepairAd('PARTIAL')}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-teal-400/50 bg-teal-400/18 py-2 text-xs font-bold text-teal-200 hover:bg-teal-400/28 cursor-pointer whitespace-nowrap"
                        >
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>
                            Watch {REPAIR_PARTIAL_ADS} Ads ({Math.min(profile.repairAdsProgress, REPAIR_PARTIAL_ADS)}/{REPAIR_PARTIAL_ADS})
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Full Overhaul (100%): SC OR Watch 3 Ads */}
                    <div className="rounded-xl border border-emerald-400/25 bg-[#101420] p-3.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-sm font-bold text-white">
                          Full Overhaul (100% Hull)
                        </span>
                        <span className="font-mono text-[11px] text-emerald-300">
                          {repairCosts.discountPct > 0
                            ? `-${repairCosts.discountPct}% SC`
                            : `${profile.repairAdsProgress}/${REPAIR_FULL_ADS} Ads`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Complete structural rebuild. Clears all speed &amp; shield penalties.
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={profile.credits < repairCosts.fullCostSc}
                          onClick={() => onRepairWithCredits('FULL')}
                          className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg py-2 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            profile.credits >= repairCosts.fullCostSc
                              ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{repairCosts.fullCostSc.toLocaleString()} SC</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onWatchRepairAd('FULL')}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/18 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/28 cursor-pointer whitespace-nowrap"
                        >
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>
                            Watch {REPAIR_FULL_ADS} Ads ({profile.repairAdsProgress}/{REPAIR_FULL_ADS})
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })() : (
                  <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Airframe at 100% peak integrity — cleared for flight.</span>
                  </div>
                )}
              </div>

              {/* Craft Upgrades (Hundreds of SC) */}
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-white">Craft Upgrades</h3>
                  <span className="text-xs text-slate-400">
                    Boost surge speed, max shields, shard pull &amp; reduce hull wear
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

              {/* Craft Liveries */}
              <div>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-base font-bold text-white">Craft Liveries</h3>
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
                              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 font-mono text-xs font-bold tabular-nums cursor-pointer whitespace-nowrap ${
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

              {/* Game-Currency 3D Shop: Planes, Topography Landscapes, Trails & HUD Themes */}
              <div className="border-t border-white/10 pt-5">
                <PremiumCatalogPanel
                  mode="HANGAR"
                  profile={profile}
                  onEquipOrBuyPlane={onEquipOrBuyPlane}
                  onEquipOrBuyTopography={onEquipOrBuyTopography}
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
                      ? `Claim +${DAILY_STREAK_REWARDS[nextStreakDayIndex].toLocaleString()} SC`
                      : 'Claimed Today'}
                  </button>
                </div>

                <div className="mt-3.5 grid grid-cols-7 gap-1.5">
                  {DAILY_STREAK_REWARDS.map((reward, idx) => {
                    const completed =
                      idx < nextStreakDayIndex ||
                      (!canClaimDaily &&
                        idx === (profile.dailyStreak - 1) % 7 &&
                        profile.dailyStreak > 0);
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
                                +{m.rewardCredits.toLocaleString()} SC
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

          {/* === STORE & PASS TAB (SC Unlocks + Ad-Earned SC Packs) === */}
          {tab === 'STORE' && (
            <div className="space-y-6">
              {/* Featured Solar Pass VIP */}
              {STORE_CATALOG.filter((p) => p.grantsSolarPass).map((pass) => {
                const owned = profile.hasSolarPass;
                const passPrice = pass.priceCredits ?? SOLAR_PASS_COST_SC;
                const canAfford = profile.credits >= passPrice;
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
                        <div className="flex items-center gap-1.5 font-mono text-xl font-bold text-amber-300 tabular-nums">
                          <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
                          <span>{passPrice.toLocaleString()} SC</span>
                        </div>
                        {owned ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-300 whitespace-nowrap">
                            <Check className="h-4 w-4" />
                            Active on Account
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={onBuySolarPass}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-5 py-2.5 font-mono text-xs font-bold whitespace-nowrap ${
                              canAfford
                                ? 'bg-yellow-400 text-slate-950 hover:bg-yellow-300 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Unlock · {passPrice.toLocaleString()} SC</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Elite Fleet & Value Bundles Boutique w/ Live 3D Stage Display */}
              <div className="border-t border-white/10 pt-5">
                <PremiumCatalogPanel
                  mode="STORE"
                  profile={profile}
                  onEquipOrBuyPlane={onEquipOrBuyPlane}
                  onEquipOrBuyTopography={onEquipOrBuyTopography}
                  onEquipOrBuyTrail={onEquipOrBuyTrail}
                  onEquipOrBuyHudTheme={onEquipOrBuyHudTheme}
                  onBuyBundle={onBuyBundle}
                />
              </div>

              {/* Ad-Earned Solar Credit Packs */}
              <div className="border-t border-white/10 pt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-200">
                    Ad-Earned Solar Credit Vaults
                  </h3>
                  <span className="text-xs text-slate-400">
                    Watch rewarded ads to fill each vault and claim bulk Solar Credits
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {STORE_CATALOG.filter((p) => !p.grantsSolarPass).map((pack) => {
                    const required = pack.adsRequired ?? 5;
                    const watched = Math.min(required, adPackProgress[pack.id] ?? 0);
                    const pct = Math.min(100, Math.round((watched / required) * 100));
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
                              <span className="text-[11px] font-semibold text-teal-300 whitespace-nowrap shrink-0">
                                {pack.badge}
                              </span>
                            )}
                          </div>
                          <div className="mt-2 flex items-center gap-1.5 font-mono text-xl font-bold text-amber-300 tabular-nums">
                            <Coins className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                            <span>{pack.credits.toLocaleString()} SC</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{pack.tagline}</p>

                          <div className="mt-3">
                            <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-slate-300">
                              <span>Ad Vault Progress</span>
                              <span className="font-bold text-teal-300">
                                {watched} / {required} Ads
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full border border-white/10 bg-slate-900">
                              <div
                                className="h-full bg-teal-400 transition-[width] duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="mt-4">
                          <button
                            type="button"
                            onClick={() => onWatchScPackAd(pack)}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-400 py-2 font-mono text-xs font-bold text-slate-950 hover:bg-teal-300 cursor-pointer whitespace-nowrap"
                          >
                            <Play className="h-3.5 w-3.5 fill-slate-950" aria-hidden="true" />
                            <span>
                              Watch Ad ({watched}/{required})
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rewarded Sponsor Ad Slot (AdMob IDs strictly hidden!) */}
              <div className="rounded-xl border border-teal-400/25 bg-[#15202b] p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-display text-sm font-bold text-white">
                      Sponsor Fuel Drop
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Watch a short rewarded video to earn{' '}
                      <span className="font-mono font-bold text-teal-300">
                        +{SPONSOR_REWARD_CREDITS.toLocaleString()} SC
                      </span>{' '}
                      instantly for repairs &amp; upgrades.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onRequestStoreAd}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-teal-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 fill-slate-950" aria-hidden="true" />
                    <span>Watch &amp; Earn +{SPONSOR_REWARD_CREDITS.toLocaleString()} SC</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Subtle Legal Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-[#0d1018] px-4 py-2 text-[11px] text-slate-400 sm:px-5">
          <span>Solar Drift</span>
          <a
            href="/privacy-policy.html"
            className="font-medium text-slate-300 underline decoration-white/25 underline-offset-2 hover:text-amber-300"
          >
            Privacy Policy
          </a>
        </div>
      </div>
    </div>
  );
}
