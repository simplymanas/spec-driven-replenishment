// The decision for one line: rules R1–R6 of specs/replenishment/spec.md,
// checked in the order the spec gives (design section 5).
import { validate } from './validate.mjs';

export const MAX_COUNT_AGE_HOURS = 6;      // R3
export const MIN_LIFE_ON_ARRIVAL_DAYS = 2; // R5

export function replenish(line) {
  // Bad data first: never order on input we can't trust.
  if (validate(line).length > 0) return { order: 0, alert: 'INVALID_INPUT' };   // R6
  const { forecast, safetyStock, onHand, inTransit, caseSize, capacity, countAgeHours, lifeOnArrivalDays } = line;
  if (countAgeHours > MAX_COUNT_AGE_HOURS) return { order: 0, alert: 'STALE_STOCK' };       // R3
  if (onHand < 0) return { order: 0, alert: 'NEGATIVE_STOCK' };                            // R4
  if (lifeOnArrivalDays < MIN_LIFE_ON_ARRIVAL_DAYS) return { order: 0, alert: 'SHORT_LIFE' }; // R5

  const need = forecast + safetyStock - onHand - inTransit;                               // R1
  if (need <= 0) return { order: 0, alert: null };
  let order = Math.ceil(need / caseSize) * caseSize;                                      // R1: round up

  const room = capacity - onHand - inTransit;                                             // R2
  if (order > room) order = Math.max(0, Math.floor(room / caseSize) * caseSize);          // R2: round down
  return { order, alert: null };
}
