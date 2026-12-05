import { execSync } from 'child_process';
import * as path from 'path';

/** Migrate and seed the test database once before the e2e run. */
export default function globalSetup() {
  const env = { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5433/spms_test' };
  const cwd = path.join(__dirname, '..');
  execSync('npx prisma migrate deploy', { cwd, env, stdio: 'ignore' });
  execSync('npx ts-node prisma/seed.ts', { cwd, env, stdio: 'ignore' });
}
