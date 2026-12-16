import { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Eye,
  Flame,
  Gauge,
  Mountain,
  Package,
  Plane,
} from 'lucide-react';
import { extractUpgrades, PlayerProfile } from '../solar/economy';
import {
  computeLoadoutBonuses,
  HUD_THEME_ORDER,
  HUD_THEME_PRESETS,
  HudThemeId,
  PLANE_ORDER,
  PLANE_PRESETS,
  PlaneId,
  PREMIUM_BUNDLES,
  PremiumBundle,
  TIER_BADGE_CLASSES,
  TOPOGRAPHY_ORDER,
  TOPOGRAPHY_PRESETS,
  TopographyId,
  TRAIL_ORDER,
  TRAIL_PRESETS,
  TrailId,
} from '../solar/premium';
import { ItemStagePreview, StageMode } from './ItemStagePreview';

type CatalogCategory = 'PLANES' | 'TOPOGRAPHY' | 'TRAILS' | 'HUD' | 'BUNDLES';

interface PremiumCatalogPanelProps {
  mode: 'HANGAR' | 'STORE';
  profile: PlayerProfile;
  onEquipOrBuyPlane: (id: PlaneId) => void;
  onEquipOrBuyTopography: (id: TopographyId) => void;
  onEquipOrBuyTrail: (id: TrailId) => void;
  onEquipOrBuyHudTheme: (id: HudThemeId) => void;
  onBuyBundle?: (bundle: PremiumBundle) => void;
  onOpenStore?: () => void;
}

const ELITE_TIERS = new Set(['Epic', 'Legendary', 'Mythic']);

export function PremiumCatalogPanel({
  mode,
  profile,
  onEquipOrBuyPlane,
  onEquipOrBuyTopography,
  onEquipOrBuyTrail,
  onEquipOrBuyHudTheme,
  onBuyBundle,
  onOpenStore,
}: PremiumCatalogPanelProps) {
  const isHangarMode = mode === 'HANGAR';
  const [category, setCategory] = useState<CatalogCategory>('PLANES');

  const visiblePlanes = useMemo(
    () =>
      isHangarMode
        ? PLANE_ORDER
        : PLANE_ORDER.filter((id) => ELITE_TIERS.has(PLANE_PRESETS[id].tier)),
    [isHangarMode]
  );

  const visibleTopographies = useMemo(
    () =>
      isHangarMode
        ? TOPOGRAPHY_ORDER
        : TOPOGRAPHY_ORDER.filter((id) => ELITE_TIERS.has(TOPOGRAPHY_PRESETS[id].tier)),
    [isHangarMode]
  );

  const visibleTrails = useMemo(
    () =>
      isHangarMode
        ? TRAIL_ORDER
        : TRAIL_ORDER.filter((id) => ELITE_TIERS.has(TRAIL_PRESETS[id].tier)),
    [isHangarMode]
  );

  const visibleHudThemes = useMemo(
    () =>
      isHangarMode
        ? HUD_THEME_ORDER
        : HUD_THEME_ORDER.filter((id) => ELITE_TIERS.has(HUD_THEME_PRESETS[id].tier)),
    [isHangarMode]
  );

  // Live 3D stage selection state
  const [previewPlane, setPreviewPlane] = useState<PlaneId>(
    isHangarMode ? profile.selectedPlane : visiblePlanes[0] ?? 'NEEDLE_X9'
  );
  const [previewTopo, setPreviewTopo] = useState<TopographyId>(
    isHangarMode ? profile.selectedTopography : visibleTopographies[0] ?? 'GLACIAL_FJORD'
  );
  const [previewTrail, setPreviewTrail] = useState<TrailId>(
    isHangarMode ? profile.selectedTrail : visibleTrails[0] ?? 'PLASMA_CRIMSON'
  );
  const [previewHud, setPreviewHud] = useState<HudThemeId>(
    isHangarMode ? profile.selectedHudTheme : visibleHudThemes[0] ?? 'HUD_CYBER'
  );
  const [previewBundleId, setPreviewBundleId] = useState<string>(PREMIUM_BUNDLES[0].id);

  const tabs: Array<{ id: CatalogCategory; label: string; icon: typeof Plane }> = isHangarMode
    ? [
        { id: 'PLANES', label: '3D Planes', icon: Plane },
        { id: 'TOPOGRAPHY', label: 'Topography', icon: Mountain },
        { id: 'TRAILS', label: 'Plasma Trails', icon: Flame },
        { id: 'HUD', label: 'HUD Themes', icon: Gauge },
      ]
    : [
        { id: 'PLANES', label: '3D Planes', icon: Plane },
        { id: 'TOPOGRAPHY', label: 'Topography', icon: Mountain },
        { id: 'TRAILS', label: 'Plasma Trails', icon: Flame },
        { id: 'HUD', label: 'HUD Themes', icon: Gauge },
        { id: 'BUNDLES', label: 'Value Bundles', icon: Package },
      ];

  // Derive 3D Stage Display configuration for active category & inspected item
  const stageConfig = useMemo(() => {
    if (category === 'TOPOGRAPHY') {
      const t = TOPOGRAPHY_PRESETS[previewTopo];
      return {
        stageMode: 'TOPOGRAPHY' as StageMode,
        planeId: profile.selectedPlane,
        trailId: profile.selectedTrail,
        topoId: previewTopo,
        hudId: profile.selectedHudTheme,
        title: t.label,
        subtitle: t.summary,
        tierLabel: t.tier,
        tierClass: TIER_BADGE_CLASSES[t.tier],
        badgeText: t.priceCredits > 0 ? `${t.priceCredits.toLocaleString()} SC` : 'Starter',
      };
    }
    if (category === 'TRAILS') {
      const tr = TRAIL_PRESETS[previewTrail];
      return {
        stageMode: 'CRAFT' as StageMode,
        planeId: profile.selectedPlane,
        trailId: previewTrail,
        topoId: profile.selectedTopography,
        hudId: profile.selectedHudTheme,
        title: tr.label,
        subtitle: tr.summary,
        tierLabel: tr.tier,
        tierClass: TIER_BADGE_CLASSES[tr.tier],
        badgeText: tr.priceCredits > 0 ? `${tr.priceCredits.toLocaleString()} SC` : 'Starter',
      };
    }
    if (category === 'HUD') {
      const h = HUD_THEME_PRESETS[previewHud];
      return {
        stageMode: 'HUD' as StageMode,
        planeId: profile.selectedPlane,
        trailId: profile.selectedTrail,
        topoId: profile.selectedTopography,
        hudId: previewHud,
        title: `${h.label} HUD`,
        subtitle: h.summary,
        tierLabel: h.tier,
        tierClass: TIER_BADGE_CLASSES[h.tier],
        badgeText: h.priceCredits > 0 ? `${h.priceCredits.toLocaleString()} SC` : 'Starter',
      };
    }
    if (category === 'BUNDLES') {
      const b = PREMIUM_BUNDLES.find((x) => x.id === previewBundleId) ?? PREMIUM_BUNDLES[0];
      if (b.topographies && b.topographies.length > 0) {
        return {
          stageMode: 'TOPOGRAPHY' as StageMode,
          planeId: profile.selectedPlane,
          trailId: profile.selectedTrail,
          topoId: b.topographies[b.topographies.length - 1],
          hudId: profile.selectedHudTheme,
          title: b.name,
          subtitle: b.tagline,
          tierLabel: b.badge,
          tierClass: 'text-emerald-300',
          badgeText: `${b.priceCredits.toLocaleString()} SC`,
        };
      }
      if (b.planes && b.planes.length > 0) {
        return {
          stageMode: 'CRAFT' as StageMode,
          planeId: b.planes[b.planes.length - 1],
          trailId: 'PLASMA_GOLD_NOVA' as TrailId,
          topoId: profile.selectedTopography,
          hudId: profile.selectedHudTheme,
          title: b.name,
          subtitle: 'Featuring Apex Valhalla + all 4 other elite flagship aircraft',
          tierLabel: b.badge,
          tierClass: 'text-emerald-300',
          badgeText: `${b.priceCredits.toLocaleString()} SC`,
        };
      }
      return {
        stageMode: b.hudThemes ? ('HUD' as StageMode) : ('CRAFT' as StageMode),
        planeId: profile.selectedPlane,
        trailId: b.trails?.[b.trails.length - 1] ?? profile.selectedTrail,
        topoId: profile.selectedTopography,
        hudId: b.hudThemes?.[b.hudThemes.length - 1] ?? profile.selectedHudTheme,
        title: b.name,
        subtitle: b.tagline,
        tierLabel: b.badge,
        tierClass: 'text-emerald-300',
        badgeText: `${b.priceCredits.toLocaleString()} SC`,
      };
    }
    const p = PLANE_PRESETS[previewPlane];
    return {
      stageMode: 'CRAFT' as StageMode,
      planeId: previewPlane,
      trailId: profile.selectedTrail,
      topoId: profile.selectedTopography,
      hudId: profile.selectedHudTheme,
      title: p.label,
      subtitle: `${p.perkLabel} — ${p.summary}`,
      tierLabel: p.tier,
      tierClass: TIER_BADGE_CLASSES[p.tier],
      badgeText: p.priceCredits > 0 ? `${p.priceCredits.toLocaleString()} SC` : 'Starter',
    };
  }, [
    category,
    previewPlane,
    previewTopo,
    previewTrail,
    previewHud,
    previewBundleId,
    profile.selectedPlane,
    profile.selectedTrail,
    profile.selectedTopography,
    profile.selectedHudTheme,
  ]);

  const upgrades = useMemo(() => extractUpgrades(profile), [profile]);
  const equippedBonuses = useMemo(
    () =>
      computeLoadoutBonuses({
        planeId: profile.selectedPlane,
        topographyId: profile.selectedTopography,
        trailId: profile.selectedTrail,
        hudThemeId: profile.selectedHudTheme,
        upgrades,
        hasSolarPass: profile.hasSolarPass,
      }),
    [
      profile.selectedPlane,
      profile.selectedTopography,
      profile.selectedTrail,
      profile.selectedHudTheme,
      upgrades,
      profile.hasSolarPass,
    ]
  );
  const previewBonuses = useMemo(
    () =>
      computeLoadoutBonuses({
        planeId: stageConfig.planeId,
        topographyId: stageConfig.topoId,
        trailId: stageConfig.trailId,
        hudThemeId: stageConfig.hudId,
        upgrades,
        hasSolarPass: profile.hasSolarPass,
      }),
    [
      stageConfig.planeId,
      stageConfig.topoId,
      stageConfig.trailId,
      stageConfig.hudId,
      upgrades,
      profile.hasSolarPass,
    ]
  );
  const pwrDelta = previewBonuses.powerRating - equippedBonuses.powerRating;
  const scDelta = Number((previewBonuses.creditMult - equippedBonuses.creditMult).toFixed(2));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-white">
            {isHangarMode ? 'Solar Credit Shop & Loadout' : 'Elite Fleet & Bundle Boutique'}
          </h3>
          <p className="text-xs text-slate-400">
            {isHangarMode
              ? 'Preview any aircraft, 3D topography landscape, plasma trail, or HUD theme live before unlocking with Solar Credits.'
              : 'Inspect elite aircraft, 3D landscapes, trails, HUDs, and discounted bundles — unlock all with Solar Credits.'}
          </p>
        </div>
        {isHangarMode && onOpenStore && (
          <button
            type="button"
            onClick={onOpenStore}
            className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-400/40 bg-yellow-400/12 px-3 py-1.5 text-xs font-semibold text-yellow-200 hover:bg-yellow-400/22 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>VIP Pass &amp; Ad Packs</span>
          </button>
        )}
      </div>

      {/* Sub-tabs (wraps cleanly on narrow portrait screens so all categories stay visible) */}
      <div className="flex flex-wrap items-center gap-1.5 pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = category === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer sm:px-3 sm:text-xs ${
                active
                  ? 'border-amber-400 bg-amber-400/18 text-amber-200'
                  : 'border-white/10 bg-[#181d2c] text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive 3D Stage Display */}
      <ItemStagePreview
        mode={stageConfig.stageMode}
        planeId={stageConfig.planeId}
        liveryId={profile.selectedLivery}
        trailId={stageConfig.trailId}
        topographyId={stageConfig.topoId}
        hudThemeId={stageConfig.hudId}
        title={stageConfig.title}
        subtitle={stageConfig.subtitle}
        tierLabel={stageConfig.tierLabel}
        tierClass={stageConfig.tierClass}
        badgeText={stageConfig.badgeText}
      />

      {/* Live Preview vs Equipped Performance Telemetry Strip */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#121622] px-3.5 py-2.5 sm:grid-cols-5">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Power Rating
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 font-mono text-sm font-bold text-white tabular-nums">
            <span>{previewBonuses.powerRating}</span>
            {pwrDelta !== 0 && (
              <span className={`text-[10px] ${pwrDelta > 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                {pwrDelta > 0 ? `+${pwrDelta}` : pwrDelta}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Stacked SC×
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 font-mono text-sm font-bold text-amber-300 tabular-nums">
            <span>{previewBonuses.creditMult}×</span>
            {scDelta !== 0 && (
              <span className={`text-[10px] ${scDelta > 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                {scDelta > 0 ? `+${scDelta}×` : `${scDelta}×`}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Max Shields
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-emerald-300 tabular-nums">
            {previewBonuses.maxShields}
            {previewBonuses.shieldRegenSec > 0 ? ' +Regen' : ''}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Hull Armor
          </div>
          <div className="mt-0.5 font-mono text-sm font-bold text-sky-300 tabular-nums">
            -{Math.round((1 - previewBonuses.hullWearMult) * 100)}% wear
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Access Tier
          </div>
          <div className="mt-0.5 truncate font-mono text-xs font-bold text-yellow-200">
            {previewBonuses.accessLabel}
          </div>
        </div>
      </div>

      {/* === 3D PLANES === */}
      {category === 'PLANES' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {visiblePlanes.map((id) => {
            const plane = PLANE_PRESETS[id];
            const owned = profile.ownedPlanes.includes(id);
            const equipped = profile.selectedPlane === id;
            const inspecting = previewPlane === id;
            const canAffordSc = profile.credits >= plane.priceCredits;

            return (
              <div
                key={id}
                onClick={() => setPreviewPlane(id)}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors cursor-pointer ${
                  inspecting
                    ? 'border-amber-400 bg-[#1e2336]'
                    : equipped
                      ? 'border-emerald-400/50 bg-[#1a2232]'
                      : 'border-white/10 bg-[#181d2c] hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={TIER_BADGE_CLASSES[plane.tier]}>{plane.tier}</span>
                      <span className="text-slate-600">·</span>
                      <span className="truncate font-mono text-slate-400">{plane.codename}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                        inspecting ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      {inspecting ? 'On Stage' : 'Preview 3D'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <div className="font-display text-base font-bold text-white">{plane.label}</div>
                    <span className="font-mono text-[11px] font-bold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                      PWR {plane.powerRating}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{plane.summary}</p>

                  {/* Compact Visual Stat Comparison Bars */}
                  <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
                    <div>
                      <div className="flex justify-between font-mono text-slate-400">
                        <span>Speed</span>
                        <span className="text-white">+{Math.round(plane.bonusCruiseSpeed * 100)}%</span>
                      </div>
                      <div className="mt-0.5 h-1.5 overflow-hidden rounded-xs bg-slate-800">
                        <div
                          className="h-full bg-amber-400"
                          style={{ width: `${Math.min(100, 26 + (plane.bonusCruiseSpeed / 0.34) * 74)}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-mono text-slate-400">
                        <span>Shields</span>
                        <span className="text-emerald-300">+{plane.bonusShields}</span>
                      </div>
                      <div className="mt-0.5 h-1.5 overflow-hidden rounded-xs bg-slate-800">
                        <div
                          className="h-full bg-emerald-400"
                          style={{ width: `${Math.min(100, 20 + (plane.bonusShields / 4) * 80)}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-mono text-slate-400">
                        <span>Armor</span>
                        <span className="text-sky-300">-{Math.round(plane.hullWearReduction * 100)}%</span>
                      </div>
                      <div className="mt-0.5 h-1.5 overflow-hidden rounded-xs bg-slate-800">
                        <div
                          className="h-full bg-sky-400"
                          style={{ width: `${Math.min(100, 14 + (plane.hullWearReduction / 0.7) * 86)}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-mono text-slate-400">
                        <span>SC Yield</span>
                        <span className="text-yellow-300">{plane.creditMultiplier}×</span>
                      </div>
                      <div className="mt-0.5 h-1.5 overflow-hidden rounded-xs bg-slate-800">
                        <div
                          className="h-full bg-yellow-300"
                          style={{ width: `${Math.min(100, 22 + ((plane.creditMultiplier - 1) / 1.6) * 78)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 font-mono text-[11px] font-semibold text-teal-300">
                    {plane.perkLabel}
                  </div>
                  {(plane.accessBadge || plane.repairDiscount > 0) && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] font-semibold text-yellow-200">
                      {plane.accessBadge && <span>★ {plane.accessBadge}</span>}
                      {plane.repairDiscount > 0 && (
                        <span className="text-slate-300">
                          · -{Math.round(plane.repairDiscount * 100)}% SC Repairs
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className="mt-4 flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {equipped ? (
                    <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-400/16 py-2 text-xs font-bold text-emerald-300 whitespace-nowrap">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Active Aircraft</span>
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipOrBuyPlane(id)}
                      className="w-full rounded-lg border border-white/15 bg-white/10 py-2 text-xs font-semibold text-white hover:bg-white/18 cursor-pointer whitespace-nowrap"
                    >
                      Equip Aircraft
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAffordSc}
                      onClick={() => onEquipOrBuyPlane(id)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                        canAffordSc
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unlock · {plane.priceCredits.toLocaleString()} SC</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* === 3D TOPOGRAPHY / LANDSCAPES === */}
      {category === 'TOPOGRAPHY' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {visibleTopographies.map((id) => {
            const topo = TOPOGRAPHY_PRESETS[id];
            const owned = profile.ownedTopographies.includes(id);
            const equipped = profile.selectedTopography === id;
            const inspecting = previewTopo === id;
            const canAffordSc = profile.credits >= topo.priceCredits;

            return (
              <div
                key={id}
                onClick={() => setPreviewTopo(id)}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors cursor-pointer ${
                  inspecting
                    ? 'border-amber-400 bg-[#1e2336]'
                    : equipped
                      ? 'border-emerald-400/50 bg-[#1a2232]'
                      : 'border-white/10 bg-[#181d2c] hover:border-white/25'
                }`}
              >
                <div>
                  <div
                    className="h-3 w-full rounded-full border border-white/15"
                    style={{ background: topo.swatch }}
                    aria-hidden="true"
                  />
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={TIER_BADGE_CLASSES[topo.tier]}>{topo.tier}</span>
                      <span className="text-slate-600">·</span>
                      <span className="truncate font-mono text-slate-400">{topo.regionTag}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                        inspecting ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      {inspecting ? 'On Stage' : 'Preview 3D'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-white">
                      {topo.label}
                    </span>
                    <span className="font-mono text-[10px] text-sky-300 whitespace-nowrap shrink-0">
                      {topo.elevationLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{topo.summary}</p>
                  <div className="mt-2 font-mono text-[11px] font-semibold text-amber-300">
                    {topo.perkLabel}
                  </div>
                </div>

                <div
                  className="mt-4 flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {equipped ? (
                    <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-400/16 py-2 text-xs font-bold text-emerald-300 whitespace-nowrap">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Active Landscape</span>
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipOrBuyTopography(id)}
                      className="w-full rounded-lg border border-white/15 bg-white/10 py-2 text-xs font-semibold text-white hover:bg-white/18 cursor-pointer whitespace-nowrap"
                    >
                      Deploy Landscape
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAffordSc}
                      onClick={() => onEquipOrBuyTopography(id)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                        canAffordSc
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unlock · {topo.priceCredits.toLocaleString()} SC</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* === PLASMA TRAILS === */}
      {category === 'TRAILS' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleTrails.map((id) => {
            const trail = TRAIL_PRESETS[id];
            const owned = profile.ownedTrails.includes(id);
            const equipped = profile.selectedTrail === id;
            const inspecting = previewTrail === id;
            const canAffordSc = profile.credits >= trail.priceCredits;

            return (
              <div
                key={id}
                onClick={() => setPreviewTrail(id)}
                className={`flex flex-col justify-between rounded-xl border p-4 cursor-pointer transition-colors ${
                  inspecting
                    ? 'border-amber-400 bg-[#1e2336]'
                    : equipped
                      ? 'border-emerald-400/50 bg-[#1a2232]'
                      : 'border-white/10 bg-[#181d2c] hover:border-white/25'
                }`}
              >
                <div>
                  <div
                    className="h-3.5 w-full rounded-full border border-white/15"
                    style={{ background: trail.swatch }}
                    aria-hidden="true"
                  />
                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold text-white">
                      {trail.label}
                    </span>
                    <span className={`text-[10px] font-semibold ${TIER_BADGE_CLASSES[trail.tier]}`}>
                      {trail.tier}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{trail.summary}</p>
                  <div className="mt-2 font-mono text-[10px] font-semibold text-teal-300">
                    {trail.perkLabel}
                  </div>
                </div>

                <div className="mt-4" onClick={(e) => e.stopPropagation()}>
                  {equipped ? (
                    <div className="rounded-lg bg-emerald-400/16 py-1.5 text-center text-xs font-bold text-emerald-300 whitespace-nowrap">
                      Equipped
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipOrBuyTrail(id)}
                      className="w-full rounded-lg border border-white/15 bg-white/10 py-1.5 text-xs font-semibold text-white hover:bg-white/18 cursor-pointer whitespace-nowrap"
                    >
                      Equip Trail
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAffordSc}
                      onClick={() => onEquipOrBuyTrail(id)}
                      className={`inline-flex w-full items-center justify-center gap-1 rounded-lg py-1.5 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                        canAffordSc
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3 w-3" aria-hidden="true" />
                      <span>{trail.priceCredits.toLocaleString()} SC</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* === HUD COCKPIT THEMES === */}
      {category === 'HUD' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleHudThemes.map((id) => {
            const theme = HUD_THEME_PRESETS[id];
            const owned = profile.ownedHudThemes.includes(id);
            const equipped = profile.selectedHudTheme === id;
            const inspecting = previewHud === id;
            const canAffordSc = profile.credits >= theme.priceCredits;

            return (
              <div
                key={id}
                onClick={() => setPreviewHud(id)}
                className={`flex flex-col justify-between rounded-xl border p-4 cursor-pointer transition-colors ${
                  inspecting
                    ? 'border-amber-400 bg-[#1e2336]'
                    : equipped
                      ? 'border-emerald-400/50 bg-[#1a2232]'
                      : 'border-white/10 bg-[#181d2c] hover:border-white/25'
                }`}
              >
                <div>
                  <div className="rounded-lg border border-white/10 bg-[#0d1018] p-2.5">
                    <div className="flex items-center justify-between">
                      <span className={`font-mono text-sm font-bold ${theme.scoreClass}`}>
                        48,920
                      </span>
                      <span className={`font-display text-xs font-bold ${theme.comboClass}`}>
                        6×
                      </span>
                    </div>
                    <div className="mt-2 flex gap-1">
                      <span className={`h-1.5 flex-1 rounded-xs ${theme.shieldActiveClass}`} />
                      <span className={`h-1.5 flex-1 rounded-xs ${theme.shieldActiveClass}`} />
                      <span className={`h-1.5 flex-1 rounded-xs ${theme.shieldActiveClass}`} />
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-xs bg-slate-800">
                      <div className={`h-full w-3/4 ${theme.nitroBarClass}`} />
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold text-white">
                      {theme.label}
                    </span>
                    <span className={`text-[10px] font-semibold ${TIER_BADGE_CLASSES[theme.tier]}`}>
                      {theme.tier}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{theme.summary}</p>
                  <div className="mt-2 font-mono text-[10px] font-semibold text-amber-300">
                    {theme.perkLabel}
                  </div>
                </div>

                <div className="mt-4" onClick={(e) => e.stopPropagation()}>
                  {equipped ? (
                    <div className="rounded-lg bg-emerald-400/16 py-1.5 text-center text-xs font-bold text-emerald-300 whitespace-nowrap">
                      Active Theme
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipOrBuyHudTheme(id)}
                      className="w-full rounded-lg border border-white/15 bg-white/10 py-1.5 text-xs font-semibold text-white hover:bg-white/18 cursor-pointer whitespace-nowrap"
                    >
                      Apply Theme
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAffordSc}
                      onClick={() => onEquipOrBuyHudTheme(id)}
                      className={`inline-flex w-full items-center justify-center gap-1 rounded-lg py-1.5 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                        canAffordSc
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3 w-3" aria-hidden="true" />
                      <span>{theme.priceCredits.toLocaleString()} SC</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* === VALUE BUNDLES (SOLAR CREDITS) === */}
      {!isHangarMode && category === 'BUNDLES' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {PREMIUM_BUNDLES.map((bundle) => {
            const inspecting = previewBundleId === bundle.id;
            const canAffordSc = profile.credits >= bundle.priceCredits;
            const allOwned =
              !bundle.restoresHull &&
              (bundle.planes?.every((p) => profile.ownedPlanes.includes(p)) ?? true) &&
              (bundle.topographies?.every((t) => profile.ownedTopographies.includes(t)) ?? true) &&
              (bundle.trails?.every((t) => profile.ownedTrails.includes(t)) ?? true) &&
              (bundle.hudThemes?.every((h) => profile.ownedHudThemes.includes(h)) ?? true);

            return (
              <div
                key={bundle.id}
                onClick={() => setPreviewBundleId(bundle.id)}
                className={`flex flex-col justify-between rounded-xl border bg-gradient-to-b from-[#232032] to-[#161a28] p-4 cursor-pointer transition-colors ${
                  inspecting ? 'border-amber-400' : 'border-amber-400/35 hover:border-amber-400/70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-emerald-300">
                      {bundle.badge}
                    </span>
                    <span className="font-mono text-base font-bold text-amber-300 tabular-nums">
                      {bundle.priceCredits.toLocaleString()} SC
                    </span>
                  </div>
                  <h4 className="mt-1 font-display text-base font-bold text-white">
                    {bundle.name}
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-300">{bundle.tagline}</p>

                  <ul className="mt-3 space-y-1.5 text-xs text-slate-200">
                    {bundle.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-1.5">
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300"
                          aria-hidden="true"
                        />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4" onClick={(e) => e.stopPropagation()}>
                  {allOwned ? (
                    <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 py-2 text-xs font-bold text-emerald-300 whitespace-nowrap">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>All Items Owned</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAffordSc}
                      onClick={() => onBuyBundle?.(bundle)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2.5 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                        canAffordSc
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unlock Bundle · {bundle.priceCredits.toLocaleString()} SC</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
