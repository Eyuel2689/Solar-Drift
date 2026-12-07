import { useEffect, useState } from 'react';
import { CheckCircle2, Gift, Tv, X } from 'lucide-react';
import { ADMOB_CONFIG, RewardedAdRequest } from '../solar/ads';

interface RewardedAdModalProps {
  request: RewardedAdRequest;
  onComplete: () => void;
  onCancel: () => void;
}

export function RewardedAdModal({ request, onComplete, onCancel }: RewardedAdModalProps) {
  const totalSec = request.durationSec ?? 5;
  const [remaining, setRemaining] = useState<number>(totalSec);
  const completed = remaining <= 0;

  useEffect(() => {
    setRemaining(totalSec);
  }, [request, totalSec]);

  useEffect(() => {
    if (remaining <= 0) return;
    const t = window.setTimeout(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [remaining]);

  const progressPct = Math.min(100, Math.round(((totalSec - remaining) / totalSec) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Rewarded Ad Preview"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[#12151f] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0c0f17] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Tv className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rewarded Video Slot</span>
          </div>
          {completed ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Reward Ready
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-slate-300 tabular-nums">
                {remaining}s remaining
              </span>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close early without reward"
                title="Close without reward"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Visual preview banner */}
        <div className="relative h-44 w-full overflow-hidden bg-[#1a1520]">
          <img
            src="/assets/aistudio/file_00000000536482108fe85c7bf6dd613d_bd27cb43.png"
            alt="Solar Drift promotional artwork"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-[#12151f] via-[#12151f]/45 to-transparent p-5 text-center">
            <div className="font-display text-xl font-bold text-white">{request.title}</div>
            <div className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm font-bold text-amber-300">
              <Gift className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>{request.rewardSummary}</span>
            </div>
            <p className="mt-2 max-w-xs text-[11px] text-slate-300">
              Web preview mode. When wrapped in Android / Capacitor, this slot invokes live Google AdMob video ads automatically.
            </p>
          </div>
        </div>

        {/* Progress bar & Unit ID reference */}
        <div className="p-4">
          <div className="h-2 w-full overflow-hidden rounded-xs bg-slate-800">
            <div
              className={`h-full transition-[width] duration-500 ${
                completed ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
            <span>AdMob Unit</span>
            <span className="font-mono text-slate-300">{ADMOB_CONFIG.rewardedAdUnitId}</span>
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            {completed ? (
              <button
                type="button"
                onClick={onComplete}
                className="w-full rounded-lg bg-emerald-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300 cursor-pointer"
              >
                Claim Reward
              </button>
            ) : (
              <button
                type="button"
                onClick={onCancel}
                className="w-full rounded-lg border border-white/12 bg-white/5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Skip (Forfeit Reward)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
