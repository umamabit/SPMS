import { toAppPath } from './serverless-path';

describe('toAppPath', () => {
  it('maps the Netlify function path back to the app routes', () => {
    expect(toAppPath('/.netlify/functions/api/plots')).toBe('/api/plots');
    expect(toAppPath('/.netlify/functions/api/payments/abc/pdf')).toBe('/api/payments/abc/pdf');
    expect(toAppPath('/.netlify/functions/api')).toBe('/api/');
  });
  it('leaves already-correct paths alone', () => {
    expect(toAppPath('/api/health')).toBe('/api/health');
  });
  it('adds the /api prefix when Netlify passes the splat only', () => {
    expect(toAppPath('/public/plots')).toBe('/api/public/plots');
  });
});
