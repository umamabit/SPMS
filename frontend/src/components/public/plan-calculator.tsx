'use client';

import { useState } from 'react';
import { formatPKR } from '@/lib/format';

/** Lets a buyer see what an installment plan costs per month for a given price. */
export function PlanCalculator({ initialPrice = 4_500_000 }: { initialPrice?: number }) {
  const [price, setPrice] = useState(initialPrice);
  const [downPct, setDownPct] = useState(20);
  const [months, setMonths] = useState(36);
  const down = Math.round((price * downPct) / 100);
  const monthly = Math.floor((price - down) / months);

  return (
    <div className="grid gap-6 rounded-xl border border-line bg-white p-6 md:grid-cols-[1fr_auto]">
      <div className="space-y-5">
        <label className="block">
          <span className="flex justify-between text-sm font-medium text-slate-700">
            Plot price <span className="num text-pine">{formatPKR(price)}</span>
          </span>
          <input type="range" min={1_000_000} max={30_000_000} step={100_000} value={price} onChange={(e) => setPrice(+e.target.value)} className="mt-2 w-full accent-pine" />
        </label>
        <label className="block">
          <span className="flex justify-between text-sm font-medium text-slate-700">
            Down payment <span className="num text-pine">{downPct}%</span>
          </span>
          <input type="range" min={10} max={50} step={5} value={downPct} onChange={(e) => setDownPct(+e.target.value)} className="mt-2 w-full accent-pine" />
        </label>
        <fieldset>
          <legend className="text-sm font-medium text-slate-700">Pay the rest over</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {[12, 24, 36, 48].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMonths(m)}
                aria-pressed={months === m}
                className={`rounded-md border px-4 py-2 text-sm ${months === m ? 'border-pine bg-pine text-white' : 'border-line bg-white text-slate-700 hover:border-pine'}`}
              >
                {m / 12} {m === 12 ? 'year' : 'years'}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="num flex flex-col justify-center gap-4 border-t border-line pt-5 md:min-w-[220px] md:border-l md:border-t-0 md:pl-6 md:pt-0">
        <div>
          <p className="text-sm text-slate-500">Pay at booking</p>
          <p className="text-2xl font-semibold text-pine">{formatPKR(down)}</p>
        </div>
        <div>
          <p className="text-sm text-slate-500">Then each month</p>
          <p className="text-2xl font-semibold text-pine">{formatPKR(monthly)}</p>
          <p className="text-xs text-slate-500">for {months} months</p>
        </div>
      </div>
    </div>
  );
}
