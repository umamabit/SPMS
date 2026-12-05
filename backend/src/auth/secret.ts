const PLACEHOLDER = 'change-me-to-a-long-random-string';

/**
 * The JWT signing secret. Refuses to fall back to a default: a guessable secret would let anyone
 * forge an admin token. Production additionally requires 32+ characters and not the example value.
 */
export function jwtSecret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_SECRET is not set. Add it to backend/.env');
  if (process.env.NODE_ENV === 'production' && (s.length < 32 || s === PLACEHOLDER)) {
    throw new Error('JWT_SECRET must be a random value of at least 32 characters in production');
  }
  return s;
}
