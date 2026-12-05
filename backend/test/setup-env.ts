// E2E tests always run against the separate test database, never the dev one.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5433/spms_test';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'e2e-secret';
