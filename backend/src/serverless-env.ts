// Imported first by serverless.ts: the hosted function is always production (secure cookies,
// strict JWT secret) even though Netlify doesn't set NODE_ENV for functions.
process.env.NODE_ENV ??= 'production';
