/* eslint-disable no-console */
import '../src/env';
import { NestFactory } from '@nestjs/core';
import { PlotAttribute, PlotCategory, PrismaClient, SizeUnit } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AppModule } from '../src/app.module';
import { BookingsService } from '../src/bookings/bookings.service';
import { PaymentsService } from '../src/payments/payments.service';

const prisma = new PrismaClient();

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const monthsAgo = (n: number) => {
  const d = new Date();
  return ymd(new Date(Date.UTC(d.getFullYear(), d.getMonth() - n, 10)));
};

async function wipe() {
  // Dependency order. Seed is for development only.
  await prisma.paymentAllocation.deleteMany();
  await prisma.payment.updateMany({ data: { reversalOfId: null } });
  await prisma.payment.deleteMany();
  await prisma.installment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.plot.deleteMany();
  await prisma.block.deleteMany();
  await prisma.phase.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();
  await prisma.society.deleteMany();
  await prisma.counter.deleteMany();
}

/** Price per marla by category/phase (PKR). */
const RATE = { RESIDENTIAL: [450000, 380000, 320000], COMMERCIAL: [1400000, 1150000, 950000] };

export async function seed() {
  // The seed WIPES every table. Never let it run against a live database by accident.
  const url = process.env.DATABASE_URL ?? '';
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  if (!local && process.env.ALLOW_SEED !== 'yes-wipe-everything') {
    throw new Error('Refusing to seed: DATABASE_URL is not a local database and this would delete all data. Set ALLOW_SEED=yes-wipe-everything to override.');
  }
  await wipe();

  const society = await prisma.society.create({
    data: {
      name: 'Royal Orchard',
      tagline: 'Where modern living meets green open spaces',
      description:
        'Royal Orchard is a gated, master-planned community with wide boulevards, landscaped parks, a central mosque, schools and a commercial hub — designed for families who want a secure, peaceful neighbourhood within easy reach of the city.',
      address: 'Main GT Road, Near Motorway Interchange',
      city: 'Lahore',
      phone: '+92 300 1234567',
      email: 'info@royalorchard.example',
      lateFeeEnabled: true,
      lateFeeType: 'PERCENT',
      lateFeeValue: 2,
      graceDays: 7,
    },
  });

  const admin = await prisma.user.create({ data: { name: 'Admin User', email: 'admin@spms.local', role: 'ADMIN', passwordHash: await bcrypt.hash('Admin@123', 10) } });
  const cashier = await prisma.user.create({ data: { name: 'Front Desk Cashier', email: 'cashier@spms.local', role: 'CASHIER', passwordHash: await bcrypt.hash('Cashier@123', 10) } });

  const layout: { phase: string; description: string; blocks: string[] }[] = [
    { phase: 'Phase 1', description: 'Fully developed — possession available. Parks, mosque and school operational.', blocks: ['A', 'B', 'C'] },
    { phase: 'Phase 2', description: 'Development in progress — roads and electrification complete.', blocks: ['D', 'E', 'F'] },
    { phase: 'Phase 3', description: 'New launch — easy installment plans at launch prices.', blocks: ['G', 'H'] },
  ];
  const plotIds: string[] = [];
  for (const [pi, ph] of layout.entries()) {
    const phase = await prisma.phase.create({ data: { societyId: society.id, name: ph.phase, description: ph.description, sortOrder: pi + 1 } });
    for (const [bi, bname] of ph.blocks.entries()) {
      const block = await prisma.block.create({ data: { phaseId: phase.id, name: bname } });
      const count = bi === ph.blocks.length - 1 && pi < 2 ? 6 : 8;
      for (let n = 1; n <= count; n++) {
        const commercial = bi === ph.blocks.length - 1 && pi < 2; // last block of phases 1-2 is commercial
        const category: PlotCategory = commercial ? 'COMMERCIAL' : 'RESIDENTIAL';
        const [size, unit]: [number, SizeUnit] = commercial ? [n % 2 ? 4 : 8, 'MARLA'] : n % 4 === 0 ? [1, 'KANAL'] : [n % 2 ? 5 : 10, 'MARLA'];
        const marlas = unit === 'KANAL' ? size * 20 : size;
        const attributes: PlotAttribute[] = [];
        if (n === 1 || n === count) attributes.push('CORNER');
        if (n % 3 === 0) attributes.push('PARK_FACING');
        if (commercial) attributes.push('MAIN_ROAD');
        if (!commercial && n === 2) attributes.push('BOULEVARD');
        const base = marlas * RATE[category][pi];
        const extra = Math.round(base * 0.05 * attributes.filter((a) => a !== 'MAIN_ROAD').length);
        const p = await prisma.plot.create({
          data: {
            blockId: block.id,
            plotNumber: `${bname}-${100 + n}`,
            size,
            sizeUnit: unit,
            category,
            attributes,
            basePrice: base,
            extraCharges: extra,
            totalPrice: base + extra,
            isFeatured: n === 3 || (commercial && n === 2),
            description: `${size} ${unit.toLowerCase()} ${category.toLowerCase()} plot in ${ph.phase}, Block ${bname}.`,
          },
        });
        plotIds.push(p.id);
      }
    }
  }

  const people = [
    ['Muhammad Ali Khan', '35202-1234567-1', '0300-1111111'],
    ['Ayesha Siddiqui', '35201-2345678-2', '0301-2222222'],
    ['Usman Tariq', '35202-3456789-3', '0302-3333333'],
    ['Fatima Noor', '35203-4567890-4', '0303-4444444'],
    ['Bilal Ahmed', '35202-5678901-5', '0304-5555555'],
    ['Sana Javed', '35201-6789012-6', '0305-6666666'],
    ['Hamza Malik', '35202-7890123-7', '0306-7777777'],
    ['Zainab Hussain', '35202-8901234-8', '0307-8888888'],
  ];
  const customers = [];
  for (const [fullName, cnic, phone] of people) {
    customers.push(await prisma.customer.create({ data: { fullName, cnic, phone, address: 'House 12, Street 4, Model Town, Lahore', nomineeName: 'Spouse', nomineeRelation: 'Spouse' } }));
  }

  // Bookings and payments go through the real services so the data obeys the same rules as the app.
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const bookings = app.get(BookingsService);
  const payments = app.get(PaymentsService);

  const plan = [
    // [plotIndex, customerIndex, type, startMonthsAgo, installments, paymentsMade, cashierPays]
    { plot: 0, cust: 0, type: 'INSTALLMENT', start: 8, n: 12, paid: 8 }, // up to date
    { plot: 1, cust: 1, type: 'INSTALLMENT', start: 10, n: 24, paid: 5 }, // defaulter
    { plot: 9, cust: 2, type: 'FULL', start: 2, n: 0, paid: 1 }, // paid in full → SOLD
    { plot: 10, cust: 3, type: 'INSTALLMENT', start: 4, n: 12, paid: 2 }, // slightly behind
    { plot: 25, cust: 4, type: 'INSTALLMENT', start: 1, n: 36, paid: 1 }, // new, quarterly
    { plot: 30, cust: 5, type: 'FULL', start: 0, n: 0, paid: 0 }, // reserved, awaiting payment
    { plot: 40, cust: 6, type: 'INSTALLMENT', start: 6, n: 12, paid: 7 }, // up to date
  ] as const;

  for (const [k, b] of plan.entries()) {
    const plot = await prisma.plot.findUniqueOrThrow({ where: { id: plotIds[b.plot] } });
    const total = Number(plot.totalPrice);
    const booking = await bookings.create(
      {
        plotId: plot.id,
        customerId: customers[b.cust].id,
        paymentType: b.type,
        discount: k === 2 ? Math.round(total * 0.03) : 0,
        downPayment: b.type === 'INSTALLMENT' ? Math.round(total * 0.2) : undefined,
        installmentCount: b.type === 'INSTALLMENT' ? b.n : undefined,
        frequency: b.type === 'INSTALLMENT' ? (k === 4 ? 'QUARTERLY' : 'MONTHLY') : undefined,
        startDate: monthsAgo(b.start),
      },
      admin.id,
    );
    const detail = await bookings.get(booking.id);
    for (const inst of detail.installments.slice(0, b.paid)) {
      const paidAt = new Date(Math.min(new Date(inst.dueDate).getTime() + 2 * 86_400_000, Date.now()));
      const mode = inst.number === 0 ? 'BANK_TRANSFER' : inst.number % 3 === 0 ? 'CHEQUE' : 'CASH';
      await payments.record(
        { bookingId: booking.id, amount: inst.amountDue, mode, reference: mode === 'CASH' ? undefined : `REF-${booking.bookingNo}-${inst.number}`, paidAt: paidAt.toISOString() },
        inst.number % 2 ? cashier.id : admin.id,
      );
    }
  }
  // A partial payment on the defaulter's account.
  const defaulter = await prisma.booking.findFirstOrThrow({ where: { customerId: customers[1].id } });
  await payments.record({ bookingId: defaulter.id, amount: 25000, mode: 'CASH', notes: 'Partial payment, promised balance next week' }, cashier.id);

  const featured = await prisma.plot.findFirst({ where: { isFeatured: true, status: 'AVAILABLE' } });
  await prisma.lead.createMany({
    data: [
      { name: 'Kamran Shah', phone: '0321-1231231', email: 'kamran@example.com', message: 'Interested in a 10 marla corner plot. Please call after 5pm.', plotId: featured?.id },
      { name: 'Nadia Pervaiz', phone: '0333-4564564', message: 'What are the installment options in Phase 3?' },
      { name: 'Imran Qureshi', phone: '0345-7897897', email: 'imran@example.com', message: 'Looking for a commercial plot on the main road.', status: 'CONTACTED', notes: 'Called on Monday, visiting site this weekend.' },
    ],
  });

  await app.close();
  console.log(`Seeded: ${plotIds.length} plots, ${customers.length} customers, ${plan.length} bookings.`);
  console.log('Logins: admin@spms.local / Admin@123   cashier@spms.local / Cashier@123');
}

if (require.main === module) {
  seed()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
