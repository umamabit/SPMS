import { pkr } from './pdf';

describe('pkr (review #3)', () => {
  it('never rounds the rupee part up', () => {
    expect(pkr(1234.75)).toBe('Rs 1,234.75');
    expect(pkr(1500.5)).toBe('Rs 1,500.5');
    expect(pkr(-1234.75)).toBe('Rs -1,234.75');
    expect(pkr(2362500)).toBe('Rs 2,362,500');
  });
});
