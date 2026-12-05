/* eslint-disable no-console */
/**
 * One-time setup of a live database (e.g. Neon). Run from your computer:
 *
 *   npm run setup:production
 *
 * It asks for the database connection string, applies all migrations (creates the tables),
 * creates the society if there is none, and creates or updates an admin account.
 * It never deletes data and never loads demo data. Safe to run again.
 */
import { execSync } from 'child_process';
import * as path from 'path';
import { createInterface } from 'readline/promises';
import * as bcrypt from 'bcryptjs';

async function main() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (q: string, def?: string) => (await rl.question(def ? `${q} [${def}]: ` : `${q}: `)).trim() || def || '';

  console.log('\nRoyal Orchard: live database setup\n');
  const url = await ask('Paste the Neon connection string (starts with postgresql://)');
  if (!/^postgres(ql)?:\/\//.test(url)) throw new Error('That does not look like a PostgreSQL connection string.');
  process.env.DATABASE_URL = url;

  console.log('\n1/3 Creating tables (prisma migrate deploy)…');
  execSync('npx prisma migrate deploy', { cwd: path.join(__dirname, '..'), env: process.env, stdio: 'inherit' });

  // Import after DATABASE_URL is set so the client connects to the live database.
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();

  console.log('\n2/3 Society profile');
  let society = await prisma.society.findFirst();
  if (society) console.log(`   Found existing society "${society.name}", leaving it as it is.`);
  else {
    const name = await ask('   Society name', 'Royal Orchard');
    const city = await ask('   City', 'Lahore');
    const phone = await ask('   Sales office phone (optional)');
    society = await prisma.society.create({
      data: { name, city, phone: phone || null, tagline: 'Where modern living meets green open spaces', description: `${name} is a gated, master-planned community with parks, schools and a commercial hub.` },
    });
    console.log(`   Created "${society.name}". Edit the rest later in Admin → Settings.`);
  }

  console.log('\n3/3 Admin account');
  const adminName = await ask('   Your name', 'Administrator');
  const email = (await ask('   Admin email (used to sign in)')).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Please enter a valid email.');
  let password = '';
  while (password.length < 10) {
    password = await ask('   Admin password (at least 10 characters, will be visible as you type)');
    if (password.length < 10) console.log('   Too short, try again.');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.upsert({
    where: { email },
    create: { name: adminName, email, role: 'ADMIN', passwordHash },
    update: { name: adminName, role: 'ADMIN', passwordHash, isActive: true },
  });
  await prisma.auditLog.create({ data: { userId: user.id, action: 'ADMIN_SETUP', entity: 'User', entityId: user.id, details: { via: 'setup-production' } } });
  console.log(`   Admin ready: ${email}`);

  await prisma.$disconnect();
  rl.close();
  console.log('\nDone. Sign in on your live site with this email and password, then add cashiers under Staff accounts.\n');
}

main().catch((e) => {
  console.error(`\nSetup failed: ${e.message}`);
  process.exit(1);
});
