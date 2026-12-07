import { useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Flame,
  Gauge,
  Package,
  Plane,
  Type,
} from 'lucide-react';
import { PlayerProfile, StoreProduct } from '../solar/economy';
import {
  FONT_PACK_ORDER,
  FONT_PACK_PRESETS,
  FontPackId,
  HUD_THEME_ORDER,
  HUD_THEME_PRESETS,
  HudThemeId,
  PLANE_ORDER,
  PLANE_PRESETS,
  PlaneId,
  PREMIUM_BUNDLES,
  TIER_BADGE_CLASSES,
  TRAIL_ORDER,
  TRAIL_PRESETS,
  TrailId,
} from '../solar/premium';

type CatalogCategory = 'PLANES' | 'TYPOGRAPHY' | 'TRAILS' | 'HUD' | 'BUNDLES';

interface PremiumCatalogPanelProps {
  mode: 'CREDITS' | 'IAP';
  profile: PlayerProfile;
  stripeConfigured: boolean;
  checkoutBusyId: string | null;
  onPurchaseProduct: (product: StoreProduct, forceSandbox?: boolean) => void;
  onEquipOrBuyPlane: (id: PlaneId) => void;
  onEquipOrBuyFont: (id: FontPackId) => void;
  onEquipOrBuyTrail: (id: TrailId) => void;
  onEquipOrBuyHudTheme: (id: HudThemeId) => void;
  onOpenStore?: () => void;
}

function PlaneSilhouette({ id, accent }: { id: PlaneId; accent: string }) {
  return (
    <svg
      viewBox="0 0 120 72"
      className="h-14 w-24 shrink-0"
      aria-hidden="true"
    >
      {id === 'STRIKER_MK1' && (
        <g>
          <polygon points="60,6 70,28 74,56 60,62 46,56 50,28" fill="#e2e8f0" />
          <polygon points="48,34 14,50 16,58 48,52" fill="#94a3b8" />
          <polygon points="72,34 106,50 104,58 72,52" fill="#94a3b8" />
          <polygon points="56,18 64,18 65,38 55,38" fill="#0f172a" />
          <rect x="52" y="59" width="5" height="8" rx="2" fill={accent} />
          <rect x="63" y="59" width="5" height="8" rx="2" fill={accent} />
        </g>
      )}
      {id === 'VALKYRIE_DELTA' && (
        <g>
          <polygon points="60,4 70,22 112,54 104,60 72,54 68,62 52,62 48,54 16,60 8,54 50,22" fill="#e2e8f0" />
          <polygon points="60,12 65,42 55,42" fill="#0f172a" />
          <line x1="60" y1="6" x2="108" y2="54" stroke={accent} strokeWidth="2.2" />
          <line x1="60" y1="6" x2="12" y2="54" stroke={accent} strokeWidth="2.2" />
          <rect x="53" y="61" width="5" height="7" rx="2" fill={accent} />
          <rect x="62" y="61" width="5" height="7" rx="2" fill={accent} />
        </g>
      )}
      {id === 'NEEDLE_X9' && (
        <g>
          <polygon points="60,2 65,24 68,58 52,58 55,24" fill="#e2e8f0" />
          <polygon points="53,42 16,24 14,32 52,54" fill="#94a3b8" />
          <polygon points="67,42 104,24 106,32 68,54" fill="#94a3b8" />
          <rect x="13" y="18" width="4" height="20" rx="1.5" fill={accent} />
          <rect x="103" y="18" width="4" height="20" rx="1.5" fill={accent} />
          <polygon points="57,18 63,18 64,38 56,38" fill="#0f172a" />
          <rect x="51" y="58" width="4" height="9" rx="1.5" fill={accent} />
          <rect x="58" y="59" width="4" height="10" rx="1.5" fill={accent} />
          <rect x="65" y="58" width="4" height="9" rx="1.5" fill={accent} />
        </g>
      )}
      {id === 'TITAN_GUNSHIP' && (
        <g>
          <rect x="26" y="10" width="14" height="48" rx="4" fill="#e2e8f0" />
          <rect x="80" y="10" width="14" height="48" rx="4" fill="#e2e8f0" />
          <rect x="34" y="28" width="52" height="22" rx="2" fill="#64748b" />
          <rect x="12" y="34" width="16" height="16" rx="2" fill="#94a3b8" />
          <rect x="92" y="34" width="16" height="16" rx="2" fill="#94a3b8" />
          <rect x="50" y="22" width="20" height="28" rx="6" fill="#e2e8f0" />
          <rect x="54" y="26" width="12" height="14" rx="4" fill="#0f172a" />
          <rect x="24" y="52" width="72" height="4" fill={accent} />
          <rect x="27" y="58" width="4" height="8" rx="1" fill={accent} />
          <rect x="35" y="58" width="4" height="8" rx="1" fill={accent} />
          <rect x="81" y="58" width="4" height="8" rx="1" fill={accent} />
          <rect x="89" y="58" width="4" height="8" rx="1" fill={accent} />
        </g>
      )}
      {id === 'SERAPH_SOLAR' && (
        <g>
          <ellipse cx="60" cy="44" rx="34" ry="18" fill="none" stroke="#e2e8f0" strokeWidth="4" />
          <ellipse cx="60" cy="44" rx="27" ry="13" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="8 4" />
          <polygon points="60,5 67,54 53,54" fill="#e2e8f0" />
          <polygon points="48,14 52,14 50,38 45,38" fill={accent} />
          <polygon points="68,14 72,14 75,38 70,38" fill={accent} />
          <polygon points="57,18 63,18 64,34 56,34" fill="#0f172a" />
          <rect x="53" y="56" width="5" height="9" rx="2" fill={accent} />
          <rect x="62" y="56" width="5" height="9" rx="2" fill={accent} />
        </g>
      )}
    </svg>
  );
}

export function PremiumCatalogPanel({
  mode,
  profile,
  stripeConfigured,
  checkoutBusyId,
  onPurchaseProduct,
  onEquipOrBuyPlane,
  onEquipOrBuyFont,
  onEquipOrBuyTrail,
  onEquipOrBuyHudTheme,
  onOpenStore,
}: PremiumCatalogPanelProps) {
  const [category, setCategory] = useState<CatalogCategory>('PLANES');

  const isCreditsMode = mode === 'CREDITS';

  const tabs: Array<{ id: CatalogCategory; label: string; icon: typeof Plane }> = isCreditsMode
    ? [
        { id: 'PLANES', label: '3D Planes', icon: Plane },
        { id: 'TYPOGRAPHY', label: 'Typography', icon: Type },
        { id: 'TRAILS', label: 'Plasma Trails', icon: Flame },
        { id: 'HUD', label: 'HUD Themes', icon: Gauge },
      ]
    : [
        { id: 'PLANES', label: '3D Planes', icon: Plane },
        { id: 'TYPOGRAPHY', label: 'Typography', icon: Type },
        { id: 'TRAILS', label: 'Plasma Trails', icon: Flame },
        { id: 'HUD', label: 'HUD Themes', icon: Gauge },
        { id: 'BUNDLES', label: 'Value Bundles', icon: Package },
      ];

  const visiblePlanes = PLANE_ORDER.filter((id) => {
    const spec = PLANE_PRESETS[id];
    return isCreditsMode
      ? spec.purchaseType !== 'IAP' || profile.ownedPlanes.includes(id)
      : spec.purchaseType === 'IAP';
  });

  const visibleFonts = FONT_PACK_ORDER.filter((id) => {
    const spec = FONT_PACK_PRESETS[id];
    return isCreditsMode
      ? spec.purchaseType !== 'IAP' || profile.ownedFonts.includes(id)
      : spec.purchaseType === 'IAP';
  });

  const visibleTrails = TRAIL_ORDER.filter((id) => {
    const spec = TRAIL_PRESETS[id];
    return isCreditsMode
      ? spec.purchaseType !== 'IAP' || profile.ownedTrails.includes(id)
      : spec.purchaseType === 'IAP';
  });

  const visibleHudThemes = HUD_THEME_ORDER.filter((id) => {
    const spec = HUD_THEME_PRESETS[id];
    return isCreditsMode
      ? spec.purchaseType !== 'IAP' || profile.ownedHudThemes.includes(id)
      : spec.purchaseType === 'IAP';
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-white">
            {isCreditsMode ? 'Solar Credit Shop & Loadout' : 'Premium IAP Boutique'}
          </h3>
          <p className="text-xs text-slate-400">
            {isCreditsMode
              ? 'Buy with earned Solar Credits (SC) or equip any owned aircraft, font, trail, or HUD theme.'
              : 'Exclusive premium items unlocked via direct real-money IAP checkout only.'}
          </p>
        </div>
        {isCreditsMode && onOpenStore && (
          <button
            type="button"
            onClick={onOpenStore}
            className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-400/40 bg-yellow-400/12 px-3 py-1.5 text-xs font-semibold text-yellow-200 hover:bg-yellow-400/22 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browse Premium IAP</span>
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = category === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-amber-400 bg-amber-400/18 text-amber-200'
                  : 'border-white/10 bg-[#181d2c] text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* === 3D PLANES === */}
      {category === 'PLANES' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {visiblePlanes.map((id) => {
            const plane = PLANE_PRESETS[id];
            const owned = profile.ownedPlanes.includes(id);
            const equipped = profile.selectedPlane === id;
            const canAffordSc = profile.credits >= plane.priceCredits;
            const busy = checkoutBusyId === plane.productId;
            const iapProduct: StoreProduct = {
              id: plane.productId,
              name: plane.label,
              tagline: plane.summary,
              priceUsd: plane.priceUsd,
              amountCents: plane.amountCents,
              credits: 0,
              planes: [id],
            };

            return (
              <div
                key={id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  equipped
                    ? 'border-amber-400 bg-[#1e2336]'
                    : 'border-white/10 bg-[#181d2c]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span className={TIER_BADGE_CLASSES[plane.tier]}>{plane.tier}</span>
                      <span className="text-slate-600">·</span>
                      <span className="font-mono text-slate-400">{plane.codename}</span>
                      {plane.purchaseType === 'IAP' && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span className="text-yellow-300">IAP Exclusive</span>
                        </>
                      )}
                    </div>
                    <div className="mt-0.5 font-display text-base font-bold text-white">
                      {plane.label}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {plane.summary}
                    </p>
                    <div className="mt-2 font-mono text-[11px] font-semibold text-teal-300">
                      {plane.perkLabel}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/8 bg-[#101420] p-1.5">
                    <PlaneSilhouette id={id} accent={plane.accent} />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {equipped ? (
                    <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400/16 py-2 text-xs font-bold text-amber-300">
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
                  ) : isCreditsMode ? (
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
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onPurchaseProduct(iapProduct, false)}
                        className="w-full rounded-lg bg-amber-400 px-3 py-2 font-mono text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        {busy ? 'Opening Checkout...' : `Buy ${plane.priceUsd}`}
                      </button>
                      {!stripeConfigured && (
                        <button
                          type="button"
                          onClick={() => onPurchaseProduct(iapProduct, true)}
                          className="w-full rounded-lg border border-white/12 bg-white/5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/12 cursor-pointer whitespace-nowrap"
                        >
                          Test Unlock (No Charge)
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* === TYPOGRAPHY === */}
      {category === 'TYPOGRAPHY' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {visibleFonts.map((id) => {
            const pack = FONT_PACK_PRESETS[id];
            const owned = profile.ownedFonts.includes(id);
            const equipped = profile.selectedFont === id;
            const canAffordSc = profile.credits >= pack.priceCredits;
            const busy = checkoutBusyId === pack.productId;
            const iapProduct: StoreProduct = {
              id: pack.productId,
              name: `${pack.label} Typography`,
              tagline: pack.summary,
              priceUsd: pack.priceUsd,
              amountCents: pack.amountCents,
              credits: 0,
              fonts: [id],
            };

            return (
              <div
                key={id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  equipped
                    ? 'border-amber-400 bg-[#1e2336]'
                    : 'border-white/10 bg-[#181d2c]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={`font-semibold ${TIER_BADGE_CLASSES[pack.tier]}`}>
                      {pack.tier} Font Pack
                      {pack.purchaseType === 'IAP' ? ' · IAP' : ''}
                    </span>
                    <span className="font-semibold text-white">{pack.label}</span>
                  </div>

                  {/* Live font specimen rendered in the actual Google Font */}
                  <div className="mt-2.5 overflow-hidden rounded-lg border border-white/10 bg-[#0d1018] px-3.5 py-3 text-center">
                    <div
                      className={`truncate font-bold ${
                        id === 'PRESS_START_RETRO' ? 'text-xs leading-6' : 'text-lg'
                      } ${pack.gradientTitle ? 'title-royal-gold' : 'text-white'}`}
                      style={{
                        fontFamily: pack.displayStack,
                        letterSpacing: pack.letterSpacing,
                      }}
                    >
                      {pack.sample}
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">{pack.summary}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {equipped ? (
                    <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400/16 py-2 text-xs font-bold text-amber-300">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Active Typography</span>
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipOrBuyFont(id)}
                      className="w-full rounded-lg border border-white/15 bg-white/10 py-2 text-xs font-semibold text-white hover:bg-white/18 cursor-pointer whitespace-nowrap"
                    >
                      Apply Font Pack
                    </button>
                  ) : isCreditsMode ? (
                    <button
                      type="button"
                      disabled={!canAffordSc}
                      onClick={() => onEquipOrBuyFont(id)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                        canAffordSc
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unlock · {pack.priceCredits.toLocaleString()} SC</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onPurchaseProduct(iapProduct, false)}
                        className="w-full rounded-lg bg-amber-400 px-3 py-2 font-mono text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        {busy ? 'Opening Checkout...' : `Buy ${pack.priceUsd}`}
                      </button>
                      {!stripeConfigured && (
                        <button
                          type="button"
                          onClick={() => onPurchaseProduct(iapProduct, true)}
                          className="w-full rounded-lg border border-white/12 bg-white/5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/12 cursor-pointer whitespace-nowrap"
                        >
                          Test Unlock (No Charge)
                        </button>
                      )}
                    </>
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
            const canAffordSc = profile.credits >= trail.priceCredits;
            const busy = checkoutBusyId === trail.productId;
            const iapProduct: StoreProduct = {
              id: trail.productId,
              name: `${trail.label} Trail`,
              tagline: trail.summary,
              priceUsd: trail.priceUsd,
              amountCents: trail.amountCents,
              credits: 0,
              trails: [id],
            };

            return (
              <div
                key={id}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  equipped
                    ? 'border-amber-400 bg-[#1e2336]'
                    : 'border-white/10 bg-[#181d2c]'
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
                      {trail.purchaseType === 'IAP' ? ' · IAP' : ''}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{trail.summary}</p>
                </div>

                <div className="mt-4 flex flex-col gap-1.5">
                  {equipped ? (
                    <div className="rounded-lg bg-amber-400/16 py-1.5 text-center text-xs font-bold text-amber-300">
                      Equipped
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipOrBuyTrail(id)}
                      className="rounded-lg border border-white/15 bg-white/10 py-1.5 text-xs font-semibold text-white hover:bg-white/18 cursor-pointer"
                    >
                      Equip Trail
                    </button>
                  ) : isCreditsMode ? (
                    <button
                      type="button"
                      disabled={!canAffordSc}
                      onClick={() => onEquipOrBuyTrail(id)}
                      className={`inline-flex w-full items-center justify-center gap-1 rounded-lg py-1.5 font-mono text-xs font-bold tabular-nums ${
                        canAffordSc
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3 w-3" aria-hidden="true" />
                      <span>{trail.priceCredits.toLocaleString()} SC</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onPurchaseProduct(iapProduct, false)}
                        className="w-full rounded-lg bg-amber-400 py-1.5 font-mono text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer disabled:opacity-50"
                      >
                        {busy ? 'Opening...' : `Buy ${trail.priceUsd}`}
                      </button>
                      {!stripeConfigured && (
                        <button
                          type="button"
                          onClick={() => onPurchaseProduct(iapProduct, true)}
                          className="rounded-lg border border-white/12 bg-white/5 py-1 text-[10px] font-medium text-slate-300 hover:bg-white/12 cursor-pointer"
                        >
                          Test Unlock
                        </button>
                      )}
                    </>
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
            const canAffordSc = profile.credits >= theme.priceCredits;
            const busy = checkoutBusyId === theme.productId;
            const iapProduct: StoreProduct = {
              id: theme.productId,
              name: `${theme.label} HUD Theme`,
              tagline: theme.summary,
              priceUsd: theme.priceUsd,
              amountCents: theme.amountCents,
              credits: 0,
              hudThemes: [id],
            };

            return (
              <div
                key={id}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  equipped
                    ? 'border-amber-400 bg-[#1e2336]'
                    : 'border-white/10 bg-[#181d2c]'
                }`}
              >
                <div>
                  {/* Mini HUD telemetry swatch preview */}
                  <div className="rounded-lg border border-white/10 bg-[#0d1018] p-2.5">
                    <div className="flex items-center justify-between">
                      <span className={`font-mono text-sm font-bold ${theme.scoreClass}`}>
                        12,480
                      </span>
                      <span className={`font-display text-xs font-bold ${theme.comboClass}`}>
                        6x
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
                      {theme.purchaseType === 'IAP' ? ' · IAP' : ''}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{theme.summary}</p>
                </div>

                <div className="mt-4 flex flex-col gap-1.5">
                  {equipped ? (
                    <div className="rounded-lg bg-amber-400/16 py-1.5 text-center text-xs font-bold text-amber-300">
                      Active Theme
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipOrBuyHudTheme(id)}
                      className="rounded-lg border border-white/15 bg-white/10 py-1.5 text-xs font-semibold text-white hover:bg-white/18 cursor-pointer"
                    >
                      Apply Theme
                    </button>
                  ) : isCreditsMode ? (
                    <button
                      type="button"
                      disabled={!canAffordSc}
                      onClick={() => onEquipOrBuyHudTheme(id)}
                      className={`inline-flex w-full items-center justify-center gap-1 rounded-lg py-1.5 font-mono text-xs font-bold tabular-nums ${
                        canAffordSc
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="h-3 w-3" aria-hidden="true" />
                      <span>{theme.priceCredits.toLocaleString()} SC</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onPurchaseProduct(iapProduct, false)}
                        className="w-full rounded-lg bg-amber-400 py-1.5 font-mono text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer disabled:opacity-50"
                      >
                        {busy ? 'Opening...' : `Buy ${theme.priceUsd}`}
                      </button>
                      {!stripeConfigured && (
                        <button
                          type="button"
                          onClick={() => onPurchaseProduct(iapProduct, true)}
                          className="rounded-lg border border-white/12 bg-white/5 py-1 text-[10px] font-medium text-slate-300 hover:bg-white/12 cursor-pointer"
                        >
                          Test Unlock
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* === VALUE BUNDLES (IAP ONLY) === */}
      {!isCreditsMode && category === 'BUNDLES' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {PREMIUM_BUNDLES.map((bundle) => {
            const busy = checkoutBusyId === bundle.id;
            const allOwned =
              (bundle.planes?.every((p) => profile.ownedPlanes.includes(p)) ?? true) &&
              (bundle.fonts?.every((f) => profile.ownedFonts.includes(f)) ?? true) &&
              (bundle.trails?.every((t) => profile.ownedTrails.includes(t)) ?? true) &&
              (bundle.hudThemes?.every((h) => profile.ownedHudThemes.includes(h)) ?? true);
            const iapProduct: StoreProduct = {
              id: bundle.id,
              name: bundle.name,
              tagline: bundle.tagline,
              priceUsd: bundle.priceUsd,
              amountCents: bundle.amountCents,
              credits: bundle.credits,
              planes: bundle.planes,
              fonts: bundle.fonts,
              trails: bundle.trails,
              hudThemes: bundle.hudThemes,
            };

            return (
              <div
                key={bundle.id}
                className="flex flex-col justify-between rounded-xl border border-amber-400/35 bg-gradient-to-b from-[#232032] to-[#161a28] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-emerald-300">
                      {bundle.badge}
                    </span>
                    <span className="font-mono text-lg font-bold text-white tabular-nums">
                      {bundle.priceUsd}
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

                <div className="mt-4 flex flex-col gap-1.5">
                  {allOwned ? (
                    <div className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 py-2 text-xs font-bold text-emerald-300">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>All Items Owned</span>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onPurchaseProduct(iapProduct, false)}
                        className="w-full rounded-lg bg-amber-400 py-2.5 font-mono text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer disabled:opacity-50"
                      >
                        {busy ? 'Starting Checkout...' : `Buy Bundle · ${bundle.priceUsd}`}
                      </button>
                      {!stripeConfigured && (
                        <button
                          type="button"
                          onClick={() => onPurchaseProduct(iapProduct, true)}
                          className="w-full rounded-lg border border-white/15 bg-white/8 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/15 cursor-pointer"
                        >
                          Test Unlock Bundle (No Charge)
                        </button>
                      )}
                    </>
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
