# Tasks: chilled auto-replenishment v1

From `design.md`. Each task names the spec IDs it covers and how it's checked. Done means `npm test` passes and a person has reviewed the change.

| # | Task | Covers | Checked by | Status |
|---|---|---|---|---|
| 1 | Write the feature files from the spec's rules and examples, tagged with rule IDs | R1–R8 | `npm run trace` | Done |
| 2 | Write the step definitions. Every `Then` step asserts | R1–R8 | Review | Done |
| 3 | `validate.mjs`: field presence, type and range checks | R6 | `test/validate.test.mjs`, `@R6` scenarios | Done |
| 4 | `replenish.mjs`: checks in spec order, then need, round up, cap, round down | R1–R6 | `@R1`–`@R6` scenarios | Done |
| 5 | `plan.mjs`: duplicates, decide each line, sort, summary | R7, R8 | `@R7`, `@R8` scenarios | Done |
| 6 | Property tests | P1–P5 | `test/properties.test.mjs` | Done |
| 7 | CLI `bin/plan.mjs` and an example batch | (none) | `npm run example` | Done |
| 8 | Traceability script and CI workflow | All | `npm run trace` in CI | Done |
| 9 | Performance check: 50,000 lines in under 1 s | Constraints | `test/performance.test.mjs` | Done |
