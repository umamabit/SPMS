import assert from 'node:assert/strict';
import { test } from 'node:test';
import { safeNext } from './safe-next.ts';

test('review #7: only same-site paths are accepted after login', () => {
  assert.equal(safeNext('/admin/plots?status=AVAILABLE'), '/admin/plots?status=AVAILABLE');
  assert.equal(safeNext('https://evil.example/login'), null);
  assert.equal(safeNext('//evil.example'), null);
  assert.equal(safeNext('/\\evil.example'), null); // browsers treat /\ like //
  assert.equal(safeNext('javascript:alert(1)'), null);
  assert.equal(safeNext(null), null);
});
