# Spec: chilled auto-replenishment

Status: agreed (v1). Owner: replenishment product owner. Changes to this file need a reviewer from `.github/CODEOWNERS`.

This is the source of truth. The design (`design.md`), the feature files (`features/`) and the property tests (`test/properties.test.mjs`) all trace back to the rule and property IDs below. `npm run trace` fails if any ID has no check.

The retailer, stores and numbers are illustrative.

## Problem

Every night, each store of a grocery chain orders chilled food (milk, yoghurt, ready meals, salads) for its next delivery. Order too little and the shelf is empty tomorrow. Order too much and the food expires on the shelf. Today a buyer adjusts a spreadsheet by hand, and the spreadsheet happily orders on a stock count from yesterday morning.

## Goal

For each store and product, decide how many units to order for the next delivery, so that shelves stay stocked with as little waste as possible, and never order on data we can't trust.

## Non-goals

- The demand forecast. It's an input; another team owns the model.
- Pricing, promotions and supplier choice.
- Moving stock between depots or stores.
- Sending the order to the supplier. This component returns a decision; another system places it.

## Inputs (one line per store and product)

| Field | Meaning | Valid values |
|---|---|---|
| `sku` | Product code | Non-empty text. Required in a batch. |
| `forecast` | Expected sales until the next delivery, plus one day | Number ≥ 0 |
| `safetyStock` | Buffer for a day worse than the forecast | Number ≥ 0 |
| `onHand` | Units in store at the last count | Any number. Negative means the count is wrong (R4). |
| `inTransit` | Units already ordered and on the way | Number ≥ 0 |
| `caseSize` | Units per supplier case | Whole number ≥ 1 |
| `capacity` | Shelf plus backroom space, in units | Number ≥ 0 |
| `countAgeHours` | Hours since the stock count | Number ≥ 0 |
| `lifeOnArrivalDays` | Days of shelf life left when the delivery arrives | Number ≥ 0 |

## Output (one line per input line)

- `order`: units to order. Always a whole number of cases, possibly 0.
- `alert`: `null`, or one code from the rules below. A line with an alert orders nothing.

## Rules

### R1 Cover demand until the next delivery, in whole cases

Need = forecast + safetyStock − onHand − inTransit. If the need is 0 or less, order 0. Otherwise order the need rounded **up** to whole cases.

Example: forecast 48, safety 12, on hand 20, in transit 0 → need 40 → 4 cases of 12 → order 48.

### R2 Never order beyond capacity

Room = capacity − onHand − inTransit. If the order from R1 is larger than the room, order the room rounded **down** to whole cases (never below 0).

Example: need 130, room 74, case 12 → order 72, not 84.

### R3 Never order on a stale stock count

If the count is more than 6 hours old, order 0 and raise `STALE_STOCK`.

### R4 Treat negative stock as unknown

If onHand is negative, order 0 and raise `NEGATIVE_STOCK`.

### R5 Never order food that arrives nearly out of date

If the food arrives with less than 2 days of life, order 0 and raise `SHORT_LIFE`.

### R6 Never order on invalid input

If a field is missing, isn't a number, or is outside the valid values above, order 0 and raise `INVALID_INPUT`.

The checks run in this order and the first one that matches wins: R6, R3, R4, R5. So a line can raise only one alert, and the same input always raises the same one.

### R7 One bad line never blocks the others

In a nightly batch, each line is decided on its own. A line with an alert orders nothing; every other line is still decided. The output lists lines in `sku` order with a summary: lines, lines ordered, units ordered, and a count per alert.

### R8 A product listed twice is ambiguous

If the same `sku` appears more than once in a batch, every line for it orders 0 with `DUPLICATE_SKU`. We don't guess which line is right.

## Properties (must hold for every valid input, not just the examples)

### P1 The order is always a whole number of cases, and never negative

### P2 A positive order never takes the store over capacity

onHand + inTransit + order ≤ capacity whenever order > 0.

### P3 A line with an alert orders nothing

### P4 A higher forecast never lowers the order

With every other input the same.

### P5 We never over-order by a full case

When R2 doesn't apply and the need is positive, order − need < caseSize.

## Constraints

- Pure function: no clock, network or database in the decision. Same input, same output.
- Runs on Node.js 22.12 or later with no runtime dependencies.
- A nightly batch of 50,000 lines decides in under 1 second on a laptop.

## Change policy

- A person approves every change to this spec and to existing scenarios in `features/`.
- A coding agent may propose new scenarios, step definitions and code. It may not change or delete an existing scenario or assertion without asking.
- Every rule and property keeps its ID. Retire an ID; don't reuse it.

## Open questions (not in v1)

- Should a stale count fall back to yesterday's order instead of 0? Needs the buyers' view on lost sales against waste.
- Promotions change the forecast but not this rule. Revisit if promotion volume makes R2 bind often.
