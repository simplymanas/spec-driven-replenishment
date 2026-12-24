# Design: chilled auto-replenishment

Status: approved (v1). Implements `spec.md` v1. Where this document and the spec disagree, the spec wins, and this document gets fixed.

## 1. Context

The spec says *what* the nightly order decision must do. This document says *how* we'll build it, what we considered and rejected, and how we'll know it works. It's written before the code, so a reviewer (or a coding agent) can challenge the approach while changes are still cheap.

## 2. Scope

In scope: the decision for one line (`replenish`), input validation, the nightly batch (`plan`), and a command-line tool for running a batch from a JSON file.

Out of scope (from the spec's non-goals): the forecast, sending orders to suppliers, and anything with prices.

## 3. Architecture

```
                 ┌──────────────────────────────────────────┐
 tonight.json ──▶│ bin/plan.mjs   (CLI: read file, print)   │──▶ table + summary
                 └───────────────────┬──────────────────────┘
                                     │ lines[]
                 ┌───────────────────▼──────────────────────┐
                 │ src/plan.mjs   (batch: R7, R8)           │
                 │   find duplicate SKUs, decide each line, │
                 │   sort by sku, build the summary         │
                 └───────────────────┬──────────────────────┘
                                     │ one line
                 ┌───────────────────▼──────────────────────┐
                 │ src/replenish.mjs  (decision: R1–R6)     │
                 │   validate → stale → negative → life →   │
                 │   need → round up → cap → round down     │
                 └───────────────────┬──────────────────────┘
                                     │
                 ┌───────────────────▼──────────────────────┐
                 │ src/validate.mjs   (R6: field checks)    │
                 └──────────────────────────────────────────┘
```

Three layers, and only the outer one does I/O. `replenish` and `plan` are pure functions. That's what makes the spec testable: a scenario is an input and an expected output, with nothing to mock.

## 4. Data model

Input line (all numbers are plain JavaScript numbers):

```js
{ sku, forecast, safetyStock, onHand, inTransit, caseSize, capacity, countAgeHours, lifeOnArrivalDays }
```

Decision:

```js
{ order: number, alert: null | 'INVALID_INPUT' | 'STALE_STOCK' | 'NEGATIVE_STOCK' | 'SHORT_LIFE' | 'DUPLICATE_SKU' }
```

Batch result:

```js
{
  lines: [{ sku, order, alert }],          // sorted by sku
  summary: { lines, ordered, units, alerts: { STALE_STOCK: 2, ... } }
}
```

Alert codes are strings, not numbers or exceptions, so they read the same in the spec, the feature files, the logs and the output.

## 5. The decision, step by step

```
1. validate(line)               → INVALID_INPUT            (R6)
2. countAgeHours > 6            → STALE_STOCK              (R3)
3. onHand < 0                   → NEGATIVE_STOCK           (R4)
4. lifeOnArrivalDays < 2        → SHORT_LIFE               (R5)
5. need = forecast + safetyStock − onHand − inTransit
   need ≤ 0                     → order 0, no alert        (R1)
6. order = ceil(need / caseSize) × caseSize                (R1)
7. room = capacity − onHand − inTransit
   order > room                 → order = max(0, floor(room / caseSize) × caseSize)   (R2)
```

The thresholds (6 hours, 2 days) are exported constants, named after the spec's wording, so a reviewer can find them.

## 6. Decisions

### D1 A pure function, not a service

- **Chosen:** a library function, called by whatever runs the nightly job.
- **Rejected:** an HTTP service. It adds deployment, auth and retries, and none of the rules need them.
- **Consequence:** the scenarios run in milliseconds with no setup, and any scheduler can call the function.

### D2 Bad data returns an alert, not an exception

- **Chosen:** `{ order: 0, alert: 'STALE_STOCK' }`.
- **Rejected:** throwing. One stale line would stop the batch, which breaks R7, and every caller would need a try/catch to get the same result.
- **Consequence:** bad data is a normal, countable outcome, and it shows up in the summary.

### D3 Round up for demand, round down for capacity

- **Chosen:** R1 rounds up, so we never under-order by a part case. R2 rounds down, so the cap always fits.
- **Rejected:** round to the nearest case. It can under-order (an empty shelf) or overflow the backroom.
- **Consequence:** property P5 bounds the overshoot to less than one case.

### D4 Validation is a separate module with no business rules

- **Chosen:** `validate.mjs` checks types and ranges only. Business rules stay in `replenish.mjs`.
- **Rejected:** checking inside `replenish`. Mixing "is this a number?" with "is this count stale?" made the order of checks hard to read.
- **Consequence:** `NEGATIVE_STOCK` is a business rule (R4), so `validate` accepts a negative `onHand`.

### D5 Duplicates are decided in the batch, not the line

- **Chosen:** `plan` finds duplicate SKUs before deciding any line.
- **Rejected:** "last one wins". It silently drops data, and the spec says not to guess (R8).

## 7. Testing strategy

| Layer | Tool | What it proves | Where |
|---|---|---|---|
| Acceptance examples | Cucumber (Gherkin) | Each rule R1–R8 with real numbers a buyer can read | `features/*.feature` |
| Properties | fast-check | P1–P5 hold for thousands of random valid inputs | `test/properties.test.mjs` |
| Validation | node:test | Each field's edge cases for R6 | `test/validate.test.mjs` |
| Traceability | script | Every R has a tagged scenario; every P has a property test | `scripts/check-traceability.mjs` |
| Performance | node:test | 50,000 lines in under 1 s | `test/performance.test.mjs` |

Why both examples and properties: the examples are where people agree on behaviour, because "on hand 20, order 48" is something a buyer can check by eye. But examples only cover the inputs someone thought of. The properties cover the rest: a random input that orders 13 units when the case is 12 fails P1 even though no scenario asked about it.

Every scenario is tagged with its rule ID (`@R1`). `npm run trace` reads the IDs from `spec.md` and fails if a rule has no scenario or a property has no test. So adding a rule to the spec without a check breaks the build.

## 8. Working with a coding agent

The agent works from this folder, in this order: `spec.md`, then `design.md`, then `tasks.md`. `AGENTS.md` holds the rules it follows:

- Make `npm test` pass by changing `src/`, never by changing an existing scenario or assertion.
- New behaviour starts with a spec change that a person approves.
- Step definitions must assert something. Reviewers check every new step.

`.github/CODEOWNERS` requires a person's review for `specs/` and `features/`, so the agent can propose spec changes but can't merge them.

## 9. Risks

| Risk | Mitigation |
|---|---|
| A hollow step definition makes scenarios pass without checking anything | Review every new step; the property tests check the same code independently |
| The spec and the code drift apart | Traceability check in CI; spec changes need a code owner |
| The forecast is wrong | Out of scope, but safety stock absorbs normal error, and R2 caps the damage |
| Thresholds change (e.g. 8 hours instead of 6) | One constant, one scenario, one spec line; the PR shows all three |

## 10. Rollout (illustrative)

1. Shadow mode: run nightly next to the spreadsheet for two weeks and compare orders line by line.
2. Investigate every difference. Each one is either a spreadsheet bug or a missing rule in the spec.
3. Switch on for one region's chilled range, then all stores.

## 11. Open questions

Carried from the spec: what to order on a stale count, and promotions. Neither blocks v1.
