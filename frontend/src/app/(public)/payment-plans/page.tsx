import { PageBanner } from '@/components/public/site-chrome';
import Link from 'next/link';
import { PlanCalculator } from '@/components/public/plan-calculator';

export const metadata = { title: 'Payment plans' };

const STEPS = [
  ['Choose your plot', 'Pick a plot online or at the sales office. We check it is still available before anything else.'],
  ['Pay the down payment', 'Your plot is booked in your name the moment the down payment is recorded. You get a printed receipt and your full installment schedule.'],
  ['Pay installments on schedule', 'Pay at the counter by cash, cheque or bank transfer. Each payment is applied to your oldest due installment and receipted.'],
  ['Final installment', 'When the full price is received the plot is marked sold to you and the file is closed.'],
];

export default function PaymentPlansPage() {
  return (
    <>
    <PageBanner title="Payment plans" intro="Pay the full price at once, or book with a down payment and spread the rest over monthly or quarterly installments." />
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <div className="mt-2 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-line bg-white p-6">
          <h2 className="font-display text-2xl text-pine">Full payment</h2>
          <p className="mt-2 text-slate-700">Pay the total price in one go. Ask the sales office about the current discount for full payment.</p>
          <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
            <li>Plot is reserved for you while payment clears</li>
            <li>Marked sold to you as soon as the full amount is received</li>
            <li>One receipt, no schedule to track</li>
          </ul>
        </section>
        <section className="rounded-xl border border-line bg-white p-6">
          <h2 className="font-display text-2xl text-pine">Installments</h2>
          <p className="mt-2 text-slate-700">Pay 10 to 50 percent at booking and the balance over up to four years, monthly or every three months.</p>
          <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
            <li>Plot is booked in your name from day one</li>
            <li>Fixed amounts and due dates, printed at booking</li>
            <li>Pay early or pay more any time; extra goes to the next installment</li>
          </ul>
        </section>
      </div>

      <section className="mt-14">
        <h2 className="font-display text-3xl text-pine">What would you pay?</h2>
        <p className="mb-6 mt-2 text-slate-600">Move the sliders to see a monthly figure. Your actual schedule is set when you book.</p>
        <PlanCalculator />
      </section>

      <section className="mt-14">
        <h2 className="font-display text-3xl text-pine">From booking to possession</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-4">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="border-t-2 border-pine pt-4">
              <p className="font-display text-3xl text-plot-available">{i + 1}</p>
              <p className="mt-2 font-medium text-slate-900">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14 rounded-xl bg-pine p-8 text-white">
        <h2 className="font-display text-2xl">Late installments</h2>
        <p className="mt-2 max-w-2xl text-pine-100">
          If an installment is missed, the sales office will contact you. A late fee may apply after the grace period set by society policy. Talk to us early if your circumstances change; plans can be rescheduled.
        </p>
        <Link href="/contact" className="mt-5 inline-block rounded-md bg-white px-5 py-3 font-medium text-pine hover:bg-pine-50">
          Talk to the sales office
        </Link>
      </section>
    </div>
    </>
  );
}
