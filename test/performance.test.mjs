// Constraint from the spec: a nightly batch of 50,000 lines decides in under 1 second.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan } from '../src/plan.mjs';

test('50,000 lines in under 1 second', () => {
  const lines = Array.from({ length: 50_000 }, (_, i) => ({
    sku: `SKU-${String(i).padStart(5, '0')}`,
    forecast: (i * 7) % 200, safetyStock: 10, onHand: (i * 3) % 90, inTransit: i % 12,
    caseSize: 6 + (i % 3) * 6, capacity: 240, countAgeHours: i % 8, lifeOnArrivalDays: 1 + (i % 6),
  }));
  const start = performance.now();
  const result = plan(lines);
  const ms = performance.now() - start;
  assert.equal(result.summary.lines, 50_000);
  assert.ok(ms < 1000, `took ${ms.toFixed(0)} ms`);
});
