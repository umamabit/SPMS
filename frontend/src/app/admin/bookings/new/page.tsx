'use client';

import { Trash2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CustomerForm } from '@/app/admin/customers/customer-form';
import { Button, ErrorNote, Field, Input, Modal, PageHeader, Panel, Select, Table, Td, Textarea, Th } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatPKR, isoDay, num, plotSize } from '@/lib/format';
import type { Booking, Customer, Paged, Plot } from '@/lib/types';
import { useApi } from '@/lib/use-api';

interface PreviewRow { number: number; label: string; dueDate: string; amountDue: number }
interface Preview { totalAmount: number; discount: number; netAmount: number; rows: PreviewRow[] }

function NewBookingInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const [plotQ, setPlotQ] = useState('');
  const [plot, setPlot] = useState<Plot | null>(null);
  const [custQ, setCustQ] = useState('');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [plan, setPlan] = useState({ paymentType: 'INSTALLMENT' as 'FULL' | 'INSTALLMENT', discount: '0', downPct: '20', installmentCount: '36', frequency: 'MONTHLY', startDate: isoDay() });
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [custom, setCustom] = useState<PreviewRow[] | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const plots = useApi<Paged<Plot>>(plot ? null : '/plots', { status: 'AVAILABLE', q: plotQ, pageSize: 8 });
  const customers = useApi<Paged<Customer>>(customer ? null : '/customers', { q: custQ, pageSize: 6 });

  useEffect(() => {
    const id = sp.get('plotId');
    if (id && !plot) api<Plot>(`/plots/${id}`).then((p) => p.status === 'AVAILABLE' && setPlot(p)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = plot ? num(plot.totalPrice) : 0;
  const net = total - (+plan.discount || 0);
  const downPayment = Math.round((net * (+plan.downPct || 0)) / 100);

  // Live schedule preview from the server, so what the admin sees is exactly what will be saved.
  useEffect(() => {
    if (!plot) return;
    const t = setTimeout(async () => {
      try {
        const p = await api<Preview>('/bookings/preview', {
          body: { plotId: plot.id, paymentType: plan.paymentType, discount: +plan.discount || 0, downPayment, installmentCount: +plan.installmentCount, frequency: plan.frequency, startDate: plan.startDate },
        });
        setPreview(p);
        setPreviewError(null);
      } catch (e) {
        setPreview(null);
        setPreviewError(errorMessage(e));
      }
    }, 250);
    return () => clearTimeout(t);
  }, [plot, plan, downPayment]);

  const rows = custom ?? preview?.rows ?? [];
  const customSum = useMemo(() => (custom ? custom.reduce((s, r) => s + (+r.amountDue || 0), 0) : 0), [custom]);
  const customOk = !custom || (Math.round(customSum * 100) === Math.round(net * 100) && note.trim().length >= 3);

  async function create() {
    if (!plot || !customer) return;
    setSaving(true);
    try {
      const b = await api<Booking>('/bookings', {
        body: {
          plotId: plot.id,
          customerId: customer.id,
          paymentType: plan.paymentType,
          discount: +plan.discount || 0,
          downPayment,
          installmentCount: +plan.installmentCount,
          frequency: plan.frequency,
          startDate: plan.startDate,
          customSchedule: custom?.map((r) => ({ dueDate: r.dueDate.slice(0, 10), amountDue: +r.amountDue, label: r.label })),
          customPlanNote: custom ? note : undefined,
        },
      });
      toast.success(`Booking ${b.bookingNo} created`);
      router.push(`/admin/bookings/${b.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="New booking" description="Pick an available plot and a customer, then set the payment plan." />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-4">
          <Panel title="1. Plot">
            {plot ? (
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">
                    Plot {plot.plotNumber}, {plotSize(plot.size, plot.sizeUnit)} {plot.category.toLowerCase()}
                  </p>
                  <p className="text-sm text-slate-500">
                    {plot.block.phase.name}, Block {plot.block.name}
                  </p>
                  <p className="num mt-1 font-semibold">{formatPKR(plot.totalPrice)}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => { setPlot(null); setPreview(null); setCustom(null); }}>
                  Change
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <Input placeholder="Search available plots by number" value={plotQ} onChange={(e) => setPlotQ(e.target.value)} autoFocus aria-label="Search plots" />
                <ul className="divide-y divide-slate-100 text-sm">
                  {plots.data?.items.map((p) => (
                    <li key={p.id}>
                      <button onClick={() => setPlot(p)} className="flex w-full justify-between px-1 py-2 text-left hover:bg-slate-50">
                        <span>
                          {p.plotNumber} <span className="text-slate-500">{p.block.phase.name}, {plotSize(p.size, p.sizeUnit)}</span>
                        </span>
                        <span className="num">{formatPKR(p.totalPrice)}</span>
                      </button>
                    </li>
                  ))}
                  {plots.data?.items.length === 0 && <li className="py-2 text-slate-500">No available plots match.</li>}
                </ul>
              </div>
            )}
          </Panel>

          <Panel title="2. Customer">
            {customer ? (
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{customer.fullName}</p>
                  <p className="text-sm text-slate-500">
                    CNIC {customer.cnic}, {customer.phone}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setCustomer(null)}>
                  Change
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input placeholder="Search by name, CNIC or phone" value={custQ} onChange={(e) => setCustQ(e.target.value)} aria-label="Search customers" />
                  <Button variant="secondary" onClick={() => setAddingCustomer(true)}>
                    New customer
                  </Button>
                </div>
                <ul className="divide-y divide-slate-100 text-sm">
                  {customers.data?.items.map((c) => (
                    <li key={c.id}>
                      <button onClick={() => setCustomer(c)} className="flex w-full justify-between px-1 py-2 text-left hover:bg-slate-50">
                        <span>{c.fullName}</span>
                        <span className="text-slate-500">{c.cnic}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Panel>

          <Panel title="3. Payment plan">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Plan">
                <Select value={plan.paymentType} onChange={(e) => { setPlan({ ...plan, paymentType: e.target.value as 'FULL' | 'INSTALLMENT' }); setCustom(null); }}>
                  <option value="INSTALLMENT">Installments</option>
                  <option value="FULL">Full payment</option>
                </Select>
              </Field>
              <Field label="Discount (Rs)" hint="Needs management approval">
                <Input type="number" min="0" value={plan.discount} onChange={(e) => setPlan({ ...plan, discount: e.target.value })} />
              </Field>
              <Field label={plan.paymentType === 'FULL' ? 'Payment due on' : 'Booking date (down payment due)'}>
                <Input type="date" value={plan.startDate} onChange={(e) => setPlan({ ...plan, startDate: e.target.value })} />
              </Field>
              {plan.paymentType === 'INSTALLMENT' && (
                <>
                  <Field label="Down payment (%)" hint={plot ? formatPKR(downPayment) : undefined}>
                    <Input type="number" min="0" max="99" value={plan.downPct} onChange={(e) => setPlan({ ...plan, downPct: e.target.value })} />
                  </Field>
                  <Field label="Number of installments">
                    <Input type="number" min="1" max="240" value={plan.installmentCount} onChange={(e) => setPlan({ ...plan, installmentCount: e.target.value })} />
                  </Field>
                  <Field label="Frequency">
                    <Select value={plan.frequency} onChange={(e) => setPlan({ ...plan, frequency: e.target.value })}>
                      <option value="MONTHLY">Monthly</option>
                      <option value="QUARTERLY">Quarterly</option>
                    </Select>
                  </Field>
                </>
              )}
            </div>
          </Panel>
        </div>

        <Panel
          title="Schedule"
          padded={false}
          actions={
            plan.paymentType === 'INSTALLMENT' &&
            preview &&
            (custom ? (
              <Button size="sm" variant="ghost" onClick={() => setCustom(null)}>
                Use generated schedule
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => setCustom(preview.rows.map((r) => ({ ...r, dueDate: r.dueDate.slice(0, 10) })))}>
                Customise schedule
              </Button>
            ))
          }
        >
          {!plot ? (
            <p className="p-4 text-sm text-slate-500">Choose a plot to see the schedule.</p>
          ) : previewError ? (
            <div className="p-4"><ErrorNote message={previewError} /></div>
          ) : (
            <>
              <div className="num grid grid-cols-3 gap-2 border-b border-slate-200 p-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Plot price</p>
                  <p className="font-medium">{formatPKR(total)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Discount</p>
                  <p className="font-medium">{formatPKR(+plan.discount || 0)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Net price</p>
                  <p className="font-semibold">{formatPKR(net)}</p>
                </div>
              </div>
              <div className="max-h-[460px] overflow-y-auto">
                <Table>
                  <thead>
                    <tr>
                      <Th>#</Th>
                      <Th>Due date</Th>
                      <Th className="text-right">Amount</Th>
                      {custom && <Th />}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i}>
                        <Td>{custom ? <Input value={r.label} onChange={(e) => setCustom(custom.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className="h-8" aria-label="Label" /> : r.label}</Td>
                        <Td>{custom ? <Input type="date" value={r.dueDate} onChange={(e) => setCustom(custom.map((x, j) => (j === i ? { ...x, dueDate: e.target.value } : x)))} className="h-8" aria-label="Due date" /> : formatDate(r.dueDate)}</Td>
                        <Td className="num text-right">
                          {custom ? <Input type="number" value={r.amountDue} onChange={(e) => setCustom(custom.map((x, j) => (j === i ? { ...x, amountDue: e.target.value as unknown as number } : x)))} className="h-8 text-right" aria-label="Amount" /> : formatPKR(r.amountDue)}
                        </Td>
                        {custom && (
                          <Td>
                            <button onClick={() => setCustom(custom.filter((_, j) => j !== i))} className="p-1 text-slate-400 hover:text-red-700" aria-label="Remove row">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </Td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
              {custom && (
                <div className="space-y-3 border-t border-slate-200 p-4">
                  <Button size="sm" variant="secondary" onClick={() => setCustom([...custom, { number: custom.length, label: `Installment ${custom.length}`, dueDate: custom[custom.length - 1]?.dueDate ?? plan.startDate, amountDue: 0 }])}>
                    Add row
                  </Button>
                  <p className={`num text-sm ${Math.round(customSum * 100) === Math.round(net * 100) ? 'text-emerald-700' : 'text-red-700'}`}>
                    Schedule total {formatPKR(customSum)} of {formatPKR(net)}
                    {Math.round(customSum * 100) !== Math.round(net * 100) && ` (difference ${formatPKR(net - customSum)})`}
                  </p>
                  <Field label="Reason for the custom plan" hint="Required, recorded in the audit log">
                    <Textarea value={note} onChange={(e) => setNote(e.target.value)} className="min-h-[60px]" />
                  </Field>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 border-t border-slate-200 p-4">
                <p className="text-sm text-slate-500">{customer ? `Booking for ${customer.fullName}` : 'Choose a customer to continue.'}</p>
                <Button onClick={create} disabled={!customer || !rows.length || !customOk} loading={saving}>
                  Create booking
                </Button>
              </div>
            </>
          )}
        </Panel>
      </div>
      <Modal open={addingCustomer} onClose={() => setAddingCustomer(false)} title="New customer" wide>
        {addingCustomer && (
          <CustomerForm
            onSaved={(c) => {
              setCustomer(c);
              setAddingCustomer(false);
            }}
          />
        )}
      </Modal>
    </>
  );
}

export default function NewBookingPage() {
  return (
    <Suspense>
      <NewBookingInner />
    </Suspense>
  );
}
