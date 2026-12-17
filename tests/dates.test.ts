import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, isValidISODate, toISODate } from '../src/lib/dates.ts';

test('toISODate uses the local day, not the UTC day', () => {
  // Just after midnight and just before it: in any timezone other than UTC, one
  // of these falls on a different UTC day.
  assert.equal(toISODate(new Date(2026, 11, 17, 0, 5)), '2026-12-17');
  assert.equal(toISODate(new Date(2026, 11, 17, 23, 55)), '2026-12-17');
});

test('addDays crosses month and year ends', () => {
  assert.equal(toISODate(addDays(new Date(2026, 11, 31), 1)), '2027-01-01');
  assert.equal(toISODate(addDays(new Date(2028, 1, 28), 1)), '2028-02-29');
});

test('isValidISODate accepts only real dates', () => {
  for (const value of ['2026-12-31', '2028-02-29']) assert.ok(isValidISODate(value), value);
  for (const value of ['2026-02-30', '2027-02-29', '2026-13-01', '2026-00-10', '0000-01-01']) {
    assert.ok(!isValidISODate(value), value);
  }
  for (const value of ['', 'tomorrow', '2026-1-5', '31-12-2026', '2026-12-31T00:00:00Z']) {
    assert.ok(!isValidISODate(value), value);
  }
});
