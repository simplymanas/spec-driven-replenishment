// R6 edge cases for each field. The rules themselves are tested in features/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, FIELDS } from '../src/validate.mjs';

const good = { forecast: 48, safetyStock: 12, onHand: 20, inTransit: 0, caseSize: 12, capacity: 84, countAgeHours: 2, lifeOnArrivalDays: 5 };

test('a complete, in-range line is valid', () => {
  assert.deepEqual(validate(good), []);
});

test('each field is required', () => {
  for (const field of FIELDS) {
    const line = { ...good };
    delete line[field];
    assert.deepEqual(validate(line), [`${field} is missing`], field);
  }
});

test('text, NaN and Infinity are not numbers', () => {
  for (const bad of ['48', NaN, Infinity, null, true]) {
    assert.deepEqual(validate({ ...good, forecast: bad }), ['forecast is not a number'], String(bad));
  }
});

test('ranges from the spec', () => {
  assert.deepEqual(validate({ ...good, caseSize: 0 }), ['caseSize is out of range']);
  assert.deepEqual(validate({ ...good, caseSize: 2.5 }), ['caseSize is out of range']);
  assert.deepEqual(validate({ ...good, inTransit: -1 }), ['inTransit is out of range']);
  assert.deepEqual(validate({ ...good, countAgeHours: -1 }), ['countAgeHours is out of range']);
});

test('negative onHand is valid input: R4 handles it, not R6 (design D4)', () => {
  assert.deepEqual(validate({ ...good, onHand: -5 }), []);
});

test('not an object', () => {
  assert.deepEqual(validate(null), ['line is not an object']);
  assert.deepEqual(validate('MLK-01'), ['line is not an object']);
});
