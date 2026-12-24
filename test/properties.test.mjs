// Properties P1–P5 of specs/replenishment/spec.md, checked on random valid inputs.
// The examples in features/ cover cases people thought of; these cover the rest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { replenish } from '../src/replenish.mjs';

// Valid lines that pass every bad-data check, so the ordering logic is what gets tested.
const goodLine = fc.record({
  forecast: fc.integer({ min: 0, max: 500 }),
  safetyStock: fc.integer({ min: 0, max: 100 }),
  onHand: fc.integer({ min: 0, max: 300 }),
  inTransit: fc.integer({ min: 0, max: 200 }),
  caseSize: fc.integer({ min: 1, max: 48 }),
  capacity: fc.integer({ min: 0, max: 600 }),
  countAgeHours: fc.integer({ min: 0, max: 6 }),
  lifeOnArrivalDays: fc.integer({ min: 2, max: 30 }),
});

// Any valid line, including the ones that raise an alert.
const anyValidLine = fc.record({
  forecast: fc.integer({ min: 0, max: 500 }),
  safetyStock: fc.integer({ min: 0, max: 100 }),
  onHand: fc.integer({ min: -50, max: 300 }),
  inTransit: fc.integer({ min: 0, max: 200 }),
  caseSize: fc.integer({ min: 1, max: 48 }),
  capacity: fc.integer({ min: 0, max: 600 }),
  countAgeHours: fc.integer({ min: 0, max: 24 }),
  lifeOnArrivalDays: fc.integer({ min: 0, max: 30 }),
});

// fast-check 5's fc.assert returns a Promise. Without await, a failing property
// still shows the test as passed. Every property test below awaits it.
const RUNS = { numRuns: 5000 };

test('P1: the order is always a whole number of cases, and never negative', async () => {
  await fc.assert(fc.property(anyValidLine, (line) => {
    const { order } = replenish(line);
    return order >= 0 && order % line.caseSize === 0;
  }), RUNS);
});

test('P2: a positive order never takes the store over capacity', async () => {
  await fc.assert(fc.property(goodLine, (line) => {
    const { order } = replenish(line);
    return order === 0 || line.onHand + line.inTransit + order <= line.capacity;
  }), RUNS);
});

test('P3: a line with an alert orders nothing', async () => {
  await fc.assert(fc.property(anyValidLine, (line) => {
    const { order, alert } = replenish(line);
    return alert === null || order === 0;
  }), RUNS);
});

test('P4: a higher forecast never lowers the order', async () => {
  await fc.assert(fc.property(goodLine, fc.integer({ min: 1, max: 200 }), (line, extra) => {
    const before = replenish(line).order;
    const after = replenish({ ...line, forecast: line.forecast + extra }).order;
    return after >= before;
  }), RUNS);
});

test('P5: we never over-order by a full case', async () => {
  await fc.assert(fc.property(goodLine, (line) => {
    const need = line.forecast + line.safetyStock - line.onHand - line.inTransit;
    const room = line.capacity - line.onHand - line.inTransit;
    const uncapped = Math.ceil(need / line.caseSize) * line.caseSize;
    fc.pre(need > 0 && uncapped <= room); // only where R2 doesn't apply
    const { order } = replenish(line);
    return order - need < line.caseSize;
  }), RUNS);
});

test('the bad-data checks really do stop orders (sanity check for P3)', () => {
  const line = { forecast: 48, safetyStock: 12, onHand: 20, inTransit: 0, caseSize: 12, capacity: 84, countAgeHours: 9, lifeOnArrivalDays: 5 };
  assert.deepEqual(replenish(line), { order: 0, alert: 'STALE_STOCK' });
});
