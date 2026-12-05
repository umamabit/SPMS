import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { ADMIN, CASHIER, createApp, login } from './helpers';

describe('Booking & payment flow', () => {
  let app: INestApplication;
  let admin: string;
  let cashier: string;
  const prisma = new PrismaClient();
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    app = await createApp();
    admin = await login(app, ...ADMIN);
    cashier = await login(app, ...CASHIER);
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  const freePlot = async () => prisma.plot.findFirstOrThrow({ where: { status: 'AVAILABLE', bookings: { none: {} } }, orderBy: { plotNumber: 'desc' } });
  const someCustomer = async () => prisma.customer.findFirstOrThrow();

  it('two concurrent bookings of one plot: exactly one succeeds, the other gets 409', async () => {
    const plot = await freePlot();
    const customer = await someCustomer();
    const body = { plotId: plot.id, customerId: customer.id, paymentType: 'FULL', startDate: '2026-10-01' };
    const res = await Promise.all([0, 1].map(() => request(app.getHttpServer()).post('/api/bookings').set(auth(admin)).send(body)));
    expect(res.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await prisma.booking.count({ where: { plotId: plot.id, status: { not: 'CANCELLED' } } })).toBe(1);
  });

  it('installment booking: schedule sums to net; overpay 400; full pay → PAID + SOLD; reverse → ACTIVE + BOOKED', async () => {
    const plot = await freePlot();
    const customer = await someCustomer();
    const s = request(app.getHttpServer());
    const created = await s
      .post('/api/bookings')
      .set(auth(admin))
      .send({ plotId: plot.id, customerId: customer.id, paymentType: 'INSTALLMENT', discount: 1001, downPayment: 100000, installmentCount: 7, frequency: 'MONTHLY', startDate: '2030-01-31' })
      .expect(201);
    const id = created.body.id;
    expect((await prisma.plot.findUniqueOrThrow({ where: { id: plot.id } })).status).toBe('BOOKED');

    const ledger = (await s.get(`/api/bookings/${id}`).set(auth(cashier)).expect(200)).body;
    const net = Number(plot.totalPrice) - 1001;
    expect(ledger.installments.reduce((a: number, i: { amountDue: number }) => a + i.amountDue, 0)).toBe(net);
    expect(ledger.installments[1].dueDate.slice(0, 10)).toBe('2030-02-28');
    expect(ledger.summary.remaining).toBe(net);

    await s.post('/api/payments').set(auth(cashier)).send({ bookingId: id, amount: net + 1, mode: 'CASH' }).expect(400);
    await s.post('/api/payments').set(auth(cashier)).send({ bookingId: id, amount: 500, mode: 'CHEQUE' }).expect(400); // cheque needs reference

    const partial = await s.post('/api/payments').set(auth(cashier)).send({ bookingId: id, amount: 150000, mode: 'CASH' }).expect(201);
    expect(partial.body.allocations.map((a: { amount: number }) => a.amount)).toEqual([100000, 50000]);

    const rest = net - 150000;
    const final = await s.post('/api/payments').set(auth(cashier)).send({ bookingId: id, amount: rest, mode: 'BANK_TRANSFER', reference: 'TRX-1' }).expect(201);
    expect(final.body.summary.remaining).toBe(0);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id } })).status).toBe('PAID');
    expect((await prisma.plot.findUniqueOrThrow({ where: { id: plot.id } })).status).toBe('SOLD');

    // Review #5: a reprinted receipt shows the balance as it was right after that payment.
    const reprint = (await s.get(`/api/payments/${partial.body.id}`).set(auth(cashier)).expect(200)).body;
    expect(reprint.summary.totalPaid).toBe(150000);
    expect(reprint.summary.remaining).toBe(net - 150000);

    await s.post('/api/payments').set(auth(cashier)).send({ bookingId: id, amount: 1, mode: 'CASH' }).expect(400);

    const rev = await s.post(`/api/payments/${final.body.id}/reverse`).set(auth(admin)).send({ reason: 'Bounced transfer' }).expect(201);
    expect(rev.body.amount).toBe(-rest);
    expect(rev.body.reversalOf).toBe(final.body.receiptNo);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id } })).status).toBe('ACTIVE');
    expect((await prisma.plot.findUniqueOrThrow({ where: { id: plot.id } })).status).toBe('BOOKED');
    const after = (await s.get(`/api/bookings/${id}`).set(auth(admin)).expect(200)).body;
    expect(after.summary.totalPaid).toBe(150000);
    expect(after.summary.remaining).toBe(rest);

    await s.post(`/api/payments/${final.body.id}/reverse`).set(auth(admin)).send({ reason: 'again' }).expect(409);
    await s.post(`/api/payments/${rev.body.id}/reverse`).set(auth(admin)).send({ reason: 'again' }).expect(400);

    const audit = await prisma.auditLog.findMany({ where: { OR: [{ entityId: id }, { entityId: final.body.id }] } });
    expect(audit.map((a) => a.action)).toEqual(expect.arrayContaining(['BOOKING_CREATED', 'PAYMENT_REVERSED']));
  });

  it('custom schedule must sum to net and requires a note', async () => {
    const plot = await freePlot();
    const customer = await someCustomer();
    const net = Number(plot.totalPrice);
    const s = request(app.getHttpServer());
    const base = { plotId: plot.id, customerId: customer.id, paymentType: 'INSTALLMENT', startDate: '2030-01-01' };
    await s.post('/api/bookings').set(auth(admin)).send({ ...base, customSchedule: [{ dueDate: '2030-01-01', amountDue: net }] }).expect(400); // no note
    await s.post('/api/bookings').set(auth(admin)).send({ ...base, customPlanNote: 'neg', customSchedule: [{ dueDate: '2030-01-01', amountDue: net - 1 }] }).expect(400);
    const ok = await s
      .post('/api/bookings')
      .set(auth(admin))
      .send({ ...base, customPlanNote: 'Negotiated two-part plan', customSchedule: [{ dueDate: '2030-01-01', amountDue: net - 1000 }, { dueDate: '2030-06-01', amountDue: 1000 }] })
      .expect(201);
    expect(ok.body.isCustomPlan).toBe(true);
  });

  it('cancelling a booking releases the plot', async () => {
    const plot = await freePlot();
    const customer = await someCustomer();
    const s = request(app.getHttpServer());
    const b = await s.post('/api/bookings').set(auth(admin)).send({ plotId: plot.id, customerId: customer.id, paymentType: 'FULL', startDate: '2030-01-01' }).expect(201);
    await s.post(`/api/bookings/${b.body.id}/cancel`).set(auth(admin)).send({ reason: 'Customer withdrew' }).expect(201);
    expect((await prisma.plot.findUniqueOrThrow({ where: { id: plot.id } })).status).toBe('AVAILABLE');
    await s.post('/api/bookings').set(auth(admin)).send({ plotId: plot.id, customerId: customer.id, paymentType: 'FULL', startDate: '2030-01-01' }).expect(201);
  });

  it('review #1: after a reversal the ledger marks the row locked and reschedule works', async () => {
    const plot = await freePlot();
    const customer = await someCustomer();
    const s = request(app.getHttpServer());
    const b = await s.post('/api/bookings').set(auth(admin)).send({ plotId: plot.id, customerId: customer.id, paymentType: 'INSTALLMENT', downPayment: 100000, installmentCount: 3, frequency: 'MONTHLY', startDate: '2030-01-01' }).expect(201);
    const net = Number(plot.totalPrice);
    const pay = await s.post('/api/payments').set(auth(cashier)).send({ bookingId: b.body.id, amount: 100000, mode: 'CASH' }).expect(201);
    await s.post(`/api/payments/${pay.body.id}/reverse`).set(auth(admin)).send({ reason: 'Bounced' }).expect(201);
    const ledger = (await s.get(`/api/bookings/${b.body.id}`).set(auth(admin)).expect(200)).body;
    expect(ledger.installments[0].locked).toBe(true);
    expect(ledger.installments[1].locked).toBe(false);
    await s.put(`/api/bookings/${b.body.id}/schedule`).set(auth(admin)).send({ note: 'Customer asked for one lump sum', rows: [{ dueDate: '2030-03-01', amountDue: net - 100000 }] }).expect(200);
    const after = (await s.get(`/api/bookings/${b.body.id}`).set(auth(admin)).expect(200)).body;
    expect(after.summary.remaining).toBe(net);
  });

  it('review #2: rescheduling keeps rows that carry a late fee', async () => {
    const plot = await freePlot();
    const customer = await someCustomer();
    const s = request(app.getHttpServer());
    const b = await s.post('/api/bookings').set(auth(admin)).send({ plotId: plot.id, customerId: customer.id, paymentType: 'INSTALLMENT', downPayment: 100000, installmentCount: 3, frequency: 'MONTHLY', startDate: '2026-01-01' }).expect(201);
    const ledger = (await s.get(`/api/bookings/${b.body.id}`).set(auth(admin)).expect(200)).body;
    const inst1 = ledger.installments[1];
    await s.post(`/api/installments/${inst1.id}/late-fee`).set(auth(admin)).expect(201);
    const withFee = (await s.get(`/api/bookings/${b.body.id}`).set(auth(admin)).expect(200)).body;
    const fee = withFee.summary.lateFees;
    expect(fee).toBeGreaterThan(0);
    expect(withFee.installments[1].locked).toBe(true);
    const net = Number(plot.totalPrice);
    await s.put(`/api/bookings/${b.body.id}/schedule`).set(auth(admin)).send({ note: 'Restructure', rows: [{ dueDate: '2026-11-01', amountDue: net - inst1.amountDue }] }).expect(200);
    const after = (await s.get(`/api/bookings/${b.body.id}`).set(auth(admin)).expect(200)).body;
    expect(after.summary.lateFees).toBe(fee);
    expect(after.summary.totalDue).toBe(net + fee);
  });
});
