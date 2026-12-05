import Link from 'next/link';
import { ATTRIBUTE_LABEL, formatPKR, num, plotSize } from '@/lib/format';
import type { Plot } from '@/lib/types';

/** Standard launch plan used for "from Rs X / month" figures: 20% down, 36 monthly installments. */
export function monthlyFrom(total: string | number, down = 0.2, months = 36) {
  const t = num(total);
  return { down: Math.round(t * down), monthly: Math.floor((t - Math.round(t * down)) / months) };
}

export function PlotRow({ plot }: { plot: Plot }) {
  const { monthly } = monthlyFrom(plot.totalPrice);
  const booked = plot.status === 'BOOKED';
  return (
    <li>
      <Link href={`/plots/${plot.id}`} className="group -mx-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg px-3 py-4 transition-colors hover:bg-white sm:grid-cols-[auto_1fr_auto] sm:items-center">
        <span
          className="row-span-2 grid h-14 w-14 place-items-center rounded-md text-sm font-semibold text-white transition-transform group-hover:scale-105 sm:row-span-1"
          style={{ background: booked ? '#D4A03A' : '#3E8E5E' }}
          aria-hidden
        >
          {plot.plotNumber.split('-').pop()}
        </span>
        <div>
          <p className="font-medium text-pine group-hover:underline">
            {plotSize(plot.size, plot.sizeUnit)} {plot.category === 'COMMERCIAL' ? 'commercial' : 'residential'} plot {plot.plotNumber}
          </p>
          <p className="text-sm text-slate-600">
            {plot.block.phase.name}, Block {plot.block.name}
            {plot.attributes.length > 0 && <>, {plot.attributes.map((a) => ATTRIBUTE_LABEL[a]).join(', ').toLowerCase()}</>}
          </p>
        </div>
        <div className="num col-start-2 sm:col-start-3 sm:text-right">
          {booked ? (
            <p className="text-sm font-medium text-gold-600">Booked</p>
          ) : (
            <>
              <p className="font-semibold text-slate-900">{formatPKR(plot.totalPrice)}</p>
              <p className="text-xs text-slate-500">or about {formatPKR(monthly)} a month</p>
            </>
          )}
        </div>
      </Link>
    </li>
  );
}
