import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { ADMIN, CASHIER, createApp, login } from './helpers';

/** PRD §7.9 — the cashier must be refused server-side for every admin-only capability. */
describe('Roles & permissions matrix', () => {
  let app: INestApplication;
  let cashier: string;
  let admin: string;
  let plotId: string;
  let bookingId: string;
  let paymentId: string;
  let installmentId: string;
  const prisma = new PrismaClient();

  beforeAll(async () => {
    app = await createApp();
    cashier = await login(app, ...CASHIER);
    admin = await login(app, ...ADMIN);
    // Needs a booking that already has a payment; other suites may have created fresh bookings without one.
    const b = await prisma.booking.findFirstOrThrow({ where: { status: 'ACTIVE', payments: { some: {} } }, include: { payments: true, installments: true } });
    bookingId = b.id;
    paymentId = b.payments[0].id;
    installmentId = b.installments[0].id;
    plotId = (await prisma.plot.findFirstOrThrow({ where: { status: 'AVAILABLE' } })).id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  const forbidden: [string, string, () => string, object][] = [
    ['post', 'create plot', () => '/api/plots', { blockId: 'x', plotNumber: 'Z', size: 5, sizeUnit: 'MARLA', category: 'RESIDENTIAL', basePrice: 1 }],
    ['patch', 'edit plot price', () => `/api/plots/${plotId}`, { basePrice: 1 }],
    ['patch', 'change plot status', () => `/api/plots/${plotId}/status`, { status: 'RESERVED' }],
    ['delete', 'delete plot', () => `/api/plots/${plotId}`, {}],
    ['post', 'import plots', () => '/api/plots/import', {}],
    ['post', 'create phase', () => '/api/phases', { name: 'X' }],
    ['post', 'create customer', () => '/api/customers', { fullName: 'X Y', cnic: '11111-1111111-1', phone: '03001234567' }],
    ['patch', 'edit customer', () => '/api/customers/any', { phone: '03000000000' }],
    ['post', 'create booking', () => '/api/bookings', {}],
    ['post', 'preview booking', () => '/api/bookings/preview', {}],
    ['post', 'cancel booking', () => `/api/bookings/${bookingId}/cancel`, { reason: 'test' }],
    ['put', 'edit installment schedule', () => `/api/bookings/${bookingId}/schedule`, { rows: [], note: 'x' }],
    ['post', 'apply late fee', () => `/api/installments/${installmentId}/late-fee`, {}],
    ['post', 'reverse payment', () => `/api/payments/${paymentId}/reverse`, { reason: 'test' }],
    ['get', 'list all payments', () => '/api/payments', {}],
    ['get', 'collections report', () => '/api/reports/collections', {}],
    ['get', 'dues report', () => '/api/reports/dues', {}],
    ['get', 'defaulters report', () => '/api/reports/defaulters', {}],
    ['get', 'sales report', () => '/api/reports/sales', {}],
    ['get', 'dashboard', () => '/api/reports/dashboard', {}],
    ['get', 'list users', () => '/api/users', {}],
    ['post', 'create user', () => '/api/users', { name: 'X', email: 'x@x.com', password: '12345678', role: 'ADMIN' }],
    ['get', 'audit log', () => '/api/audit', {}],
    ['patch', 'settings', () => '/api/settings', { name: 'Hacked' }],
    ['get', 'leads', () => '/api/leads', {}],
  ];

  it.each(forbidden)('cashier gets 403: %s %s', async (method, _name, url, body) => {
    const r = await (request(app.getHttpServer()) as any)[method](url()).set('Authorization', `Bearer ${cashier}`).send(body);
    expect(r.status).toBe(403);
  });

  it('cashier can look up, view ledger, see own collections', async () => {
    const s = request(app.getHttpServer());
    await s.get('/api/payments/lookup?q=Ali').set('Authorization', `Bearer ${cashier}`).expect(200);
    await s.get(`/api/bookings/${bookingId}`).set('Authorization', `Bearer ${cashier}`).expect(200);
    await s.get('/api/payments/mine').set('Authorization', `Bearer ${cashier}`).expect(200);
    await s.get(`/api/payments/${paymentId}`).set('Authorization', `Bearer ${cashier}`).expect(200);
    await s.get('/api/plots').set('Authorization', `Bearer ${cashier}`).expect(200);
  });

  it('cashier can record a payment', async () => {
    const r = await request(app.getHttpServer()).post('/api/payments').set('Authorization', `Bearer ${cashier}`).send({ bookingId, amount: 100, mode: 'CASH' });
    expect(r.status).toBe(201);
    expect(r.body.receiptNo).toMatch(/^RC-\d{6}$/);
    expect(r.body.collectedBy).toBe('Front Desk Cashier');
  });

  it('admin passes the same admin endpoints', async () => {
    await request(app.getHttpServer()).get('/api/reports/dues').set('Authorization', `Bearer ${admin}`).expect(200);
    await request(app.getHttpServer()).get('/api/users').set('Authorization', `Bearer ${admin}`).expect(200);
  });

  it('no token → 401; public endpoints open', async () => {
    await request(app.getHttpServer()).get('/api/plots').expect(401);
    await request(app.getHttpServer()).post('/api/payments').send({}).expect(401);
    await request(app.getHttpServer()).get('/api/public/plots').expect(200);
  });

  it('public plot API never exposes buyer data or sold/reserved plots', async () => {
    const r = await request(app.getHttpServer()).get('/api/public/plots?pageSize=100').expect(200);
    const body = JSON.stringify(r.body);
    expect(body).not.toMatch(/cnic|customer|bookings/i);
    expect(r.body.items.every((p: { status: string }) => ['AVAILABLE', 'BOOKED'].includes(p.status))).toBe(true);
  });
});
