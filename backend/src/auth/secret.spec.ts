import { jwtSecret } from './secret';

describe('jwtSecret (review #6)', () => {
  const env = { ...process.env };
  afterEach(() => (process.env = { ...env }));
  it('refuses to start without a secret', () => {
    delete process.env.JWT_SECRET;
    expect(() => jwtSecret()).toThrow(/JWT_SECRET/);
  });
  it('refuses a short or placeholder secret in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'short';
    expect(() => jwtSecret()).toThrow(/32/);
    process.env.JWT_SECRET = 'change-me-to-a-long-random-string';
    expect(() => jwtSecret()).toThrow();
  });
  it('returns a configured secret', () => {
    process.env.NODE_ENV = 'development';
    process.env.JWT_SECRET = 'x'.repeat(40);
    expect(jwtSecret()).toBe('x'.repeat(40));
  });
});
