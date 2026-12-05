import type { NextConfig } from 'next';

const backend = process.env.BACKEND_URL ?? 'http://localhost:4000';

const config: NextConfig = {
  // The browser talks to /api on this origin. Locally, Next proxies it to the NestJS dev server.
  // On Netlify the backend runs as a function and netlify.toml routes /api/* to it, so no proxy here.
  // Same-origin keeps the httpOnly auth cookie visible to middleware and avoids CORS.
  async rewrites() {
    if (process.env.NETLIFY && !process.env.BACKEND_URL) return [];
    return [{ source: '/api/:path*', destination: `${backend}/api/:path*` }];
  },
};

export default config;
