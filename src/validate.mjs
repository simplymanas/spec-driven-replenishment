// R6: field presence, type and range. No business rules here (design D4):
// a negative onHand is valid input and is handled by R4 in replenish.mjs.

const RULES = {
  forecast: (v) => v >= 0,
  safetyStock: (v) => v >= 0,
  onHand: () => true,
  inTransit: (v) => v >= 0,
  caseSize: (v) => Number.isInteger(v) && v >= 1,
  capacity: (v) => v >= 0,
  countAgeHours: (v) => v >= 0,
  lifeOnArrivalDays: (v) => v >= 0,
};

export const FIELDS = Object.keys(RULES);

/** Returns a list of problems; an empty list means the line is valid. */
export function validate(line) {
  if (line === null || typeof line !== 'object') return ['line is not an object'];
  const problems = [];
  for (const [field, inRange] of Object.entries(RULES)) {
    const value = line[field];
    if (value === undefined) problems.push(`${field} is missing`);
    else if (typeof value !== 'number' || !Number.isFinite(value)) problems.push(`${field} is not a number`);
    else if (!inRange(value)) problems.push(`${field} is out of range`);
  }
  return problems;
}
