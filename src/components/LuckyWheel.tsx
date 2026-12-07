import { useEffect, useRef, useState } from 'react';
import { Coins, Gift, Play, Sparkles } from 'lucide-react';
import { ADMOB_CONFIG } from '../solar/ads';

interface WheelSegment {
  amount: number;
  label: string;
  sublabel: string;
  weight: number;
  fill: string;
  textColor: string;
}

const AD_SPIN_MULTIPLIER = 3;

const SEGMENTS: WheelSegment[] = [
  { amount: 30, label: '30', sublabel: 'SC', weight: 28, fill: '#1e293b', textColor: '#e2e8f0' },
  { amount: 50, label: '50', sublabel: 'SC', weight: 25, fill: '#134e4a', textColor: '#99f6e4' },
  { amount: 80, label: '80', sublabel: 'SC', weight: 20, fill: '#312e81', textColor: '#c7d2fe' },
  { amount: 120, label: '120', sublabel: 'SC', weight: 14, fill: '#7c2d12', textColor: '#fed7aa' },
  { amount: 180, label: '180', sublabel: 'SC', weight: 9, fill: '#881337', textColor: '#fecdd3' },
  { amount: 300, label: '300', sublabel: 'JACKPOT', weight: 4, fill: '#d97706', textColor: '#0f172a' },
];

const SLICE_DEG = 360 / SEGMENTS.length;
const SPIN_DURATION_MS = 3400;

function pickWeightedIndex(): number {
  const total = SEGMENTS.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < SEGMENTS.length; i++) {
    roll -= SEGMENTS[i].weight;
    if (roll <= 0) return i;
  }
  return 0;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildSlicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

interface LuckyWheelProps {
  canFreeSpin: boolean;
  adSpinToken: number;
  onSpinReward: (amount: number, source: 'free' | 'ad') => void;
  onRequestAdSpin: () => void;
}

export function LuckyWheel({
  canFreeSpin,
  adSpinToken,
  onSpinReward,
  onRequestAdSpin,
}: LuckyWheelProps) {
  const [rotation, setRotation] = useState<number>(0);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [activeSource, setActiveSource] = useState<'free' | 'ad'>('free');
  const [lastWin, setLastWin] = useState<{
    amount: number;
    baseAmount: number;
    source: 'free' | 'ad';
  } | null>(null);

  const rotationRef = useRef<number>(0);
  const lastHandledTokenRef = useRef<number>(adSpinToken);
  const timerRef = useRef<number | null>(null);
  const onSpinRewardRef = useRef(onSpinReward);

  useEffect(() => {
    onSpinRewardRef.current = onSpinReward;
  }, [onSpinReward]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const startSpin = (source: 'free' | 'ad') => {
    if (spinning) return;
    const winIdx = pickWeightedIndex();
    const segment = SEGMENTS[winIdx];
    const payout = source === 'ad' ? segment.amount * AD_SPIN_MULTIPLIER : segment.amount;
    setActiveSource(source);
    setSpinning(true);
    setLastWin(null);

    // Pointer sits at top (0 deg). Align target slice center with top pointer.
    const sliceCenter = winIdx * SLICE_DEG + SLICE_DEG / 2;
    const jitter = (Math.random() - 0.5) * (SLICE_DEG * 0.45);
    const targetMod = (360 - ((sliceCenter + jitter) % 360) + 360) % 360;
    const currentMod = ((rotationRef.current % 360) + 360) % 360;
    const deltaMod = (targetMod - currentMod + 360) % 360;
    const extraSpins = 5 * 360;
    const nextRotation = rotationRef.current + extraSpins + deltaMod;

    rotationRef.current = nextRotation;
    setRotation(nextRotation);

    timerRef.current = window.setTimeout(() => {
      setSpinning(false);
      setLastWin({ amount: payout, baseAmount: segment.amount, source });
      onSpinRewardRef.current(payout, source);
    }, SPIN_DURATION_MS + 80);
  };

  // Trigger an ad-earned spin whenever App increments adSpinToken
  useEffect(() => {
    if (adSpinToken > lastHandledTokenRef.current) {
      lastHandledTokenRef.current = adSpinToken;
      startSpin('ad');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adSpinToken]);

  const showBoostedPreview = spinning ? activeSource === 'ad' : !canFreeSpin;

  return (
    <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[300px_1fr]">
      {/* Wheel Container */}
      <div className="relative mx-auto flex w-[270px] flex-col items-center sm:w-[290px]">
        {/* Top Pointer */}
        <div
          aria-hidden="true"
          className={`relative z-10 -mb-3 h-0 w-0 border-x-[12px] border-t-[20px] border-x-transparent drop-shadow-[0_4px_8px_rgba(0,0,0,0.7)] ${
            showBoostedPreview ? 'border-t-teal-300' : 'border-t-amber-400'
          }`}
        />

        <div
          className={`relative rounded-full border-4 bg-[#0d1018] p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.6)] ${
            showBoostedPreview ? 'border-teal-400/80' : 'border-amber-400/70'
          }`}
        >
          <svg
            viewBox="0 0 260 260"
            className="h-[244px] w-[244px] sm:h-[260px] sm:w-[260px]"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning
                ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.14, 0.85, 0.22, 1)`
                : 'none',
            }}
            aria-label="Solar Supply Prize Wheel"
          >
            {SEGMENTS.map((seg, i) => {
              const startDeg = i * SLICE_DEG;
              const endDeg = startDeg + SLICE_DEG;
              const midDeg = startDeg + SLICE_DEG / 2;
              const labelPos = polarToCartesian(130, 130, 82, midDeg);
              const subPos = polarToCartesian(130, 130, 58, midDeg);
              const displayAmount = showBoostedPreview
                ? seg.amount * AD_SPIN_MULTIPLIER
                : seg.amount;
              return (
                <g key={seg.amount}>
                  <path
                    d={buildSlicePath(130, 130, 126, startDeg, endDeg)}
                    fill={seg.fill}
                    stroke="#0d1018"
                    strokeWidth="2.5"
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    fill={seg.textColor}
                    fontSize="16"
                    fontWeight="800"
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${midDeg}, ${labelPos.x}, ${labelPos.y})`}
                    style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
                  >
                    {displayAmount}
                  </text>
                  <text
                    x={subPos.x}
                    y={subPos.y}
                    fill={seg.textColor}
                    opacity={seg.amount === 300 ? 0.95 : 0.72}
                    fontSize={seg.amount === 300 ? '8' : '9'}
                    fontWeight="700"
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${midDeg}, ${subPos.x}, ${subPos.y})`}
                  >
                    {showBoostedPreview && seg.amount !== 300 ? '3× SC' : seg.sublabel}
                  </text>
                </g>
              );
            })}
            {/* Center hub cap */}
            <circle
              cx="130"
              cy="130"
              r="24"
              fill="#12151f"
              stroke={showBoostedPreview ? '#2dd4bf' : '#fbbf24'}
              strokeWidth="3.5"
            />
            <circle cx="130" cy="130" r="7" fill={showBoostedPreview ? '#2dd4bf' : '#fbbf24'} />
          </svg>
        </div>
      </div>

      {/* Controls & Odds */}
      <div className="space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Solar Supply Wheel</span>
          </div>
          <h3 className="mt-1 font-display text-2xl font-bold text-white">
            Win up to 900 SC with 3× Ad Spins
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Claim 1 free daily spin (<span className="font-mono text-white">30–300 SC</span>, resets UTC midnight), or watch a short rewarded ad for a boosted{' '}
            <span className="font-mono font-bold text-teal-300">3× spin (90–900 SC)</span> anytime.
          </p>
        </div>

        {/* Last Win Banner */}
        {lastWin && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
              <Gift className="h-4 w-4" aria-hidden="true" />
              <span>
                {lastWin.baseAmount >= 300 ? 'JACKPOT!' : 'Supply Drop Won!'}
                {lastWin.source === 'ad' ? ' (3× Ad Bonus)' : ''}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-base font-bold text-amber-300 tabular-nums">
              <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
              +{lastWin.amount.toLocaleString()} SC
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={!canFreeSpin || spinning}
            onClick={() => startSpin('free')}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              canFreeSpin && !spinning
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Gift className="h-4 w-4" aria-hidden="true" />
            <span>
              {spinning
                ? 'Spinning...'
                : canFreeSpin
                  ? 'Free Daily Spin (1×)'
                  : 'Free Spin Used'}
            </span>
          </button>

          <button
            type="button"
            disabled={spinning}
            onClick={onRequestAdSpin}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-teal-400/55 bg-teal-400/20 px-4 py-3 text-sm font-bold text-teal-200 transition-colors hover:bg-teal-400/30 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>{spinning ? 'Spinning...' : '3× Bonus Spin (Ad)'}</span>
          </button>
        </div>

        {/* Transparent Payout Table */}
        <div className="rounded-xl border border-white/10 bg-[#181d2c] p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span>Prize Odds (Free 1× / Ad 3×)</span>
            <span className="font-mono text-teal-300">Ad Spin = 3× SC</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {SEGMENTS.map((seg) => (
              <div
                key={seg.amount}
                className="rounded-lg border border-white/8 bg-[#12151f] px-2 py-1.5 text-center"
              >
                <div
                  className={`font-mono text-xs font-bold tabular-nums ${
                    seg.amount === 300 ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  {seg.label}
                </div>
                <div className="font-mono text-[10px] font-semibold text-teal-300 tabular-nums">
                  {seg.amount * AD_SPIN_MULTIPLIER} Ad
                </div>
                <div className="font-mono text-[10px] text-slate-500 tabular-nums">
                  {seg.weight}%
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-white/8 pt-2 text-[10px] text-slate-400">
            <span>Rewarded Ad Unit</span>
            <span className="font-mono text-slate-300">{ADMOB_CONFIG.rewardedAdUnitId}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
