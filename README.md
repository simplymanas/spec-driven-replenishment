# spec-driven-replenishment

A small, complete example of **spec-driven development** (SDD) with **BDD**: one business rule taken from a written spec, through a design document and Gherkin scenarios, to code, property tests and a CI check that keeps the spec and the tests in step.

The rule: each night, decide how much chilled food (milk, yoghurt, salads) a grocery store orders for its next delivery. Order too little and the shelf is empty; order too much and food expires; and never order on data you can't trust. The retailer and numbers are illustrative.

```sh
npm install
npm test          # traceability check, then 15 Gherkin scenarios, then 13 unit and property tests
npm run example   # decide a sample night's batch
```

Needs Node.js 22.12 or later.

## Read it in this order

| Step | File | What it's for |
|---|---|---|
| 1. Spec | [specs/replenishment/spec.md](specs/replenishment/spec.md) | What and why: goal, non-goals, inputs, rules R1–R8, properties P1–P5, constraints, who may change what |
| 2. Design | [specs/replenishment/design.md](specs/replenishment/design.md) | How: architecture, data model, decisions with rejected alternatives, testing strategy, risks |
| 3. Tasks | [specs/replenishment/tasks.md](specs/replenishment/tasks.md) | The work, each task tied to spec IDs and a check |
| 4. Scenarios | [features/](features/) | The spec's examples in Gherkin, each tagged with its rule (`@R1` ... `@R8`) |
| 5. Code | [src/](src/) | `validate.mjs` (R6), `replenish.mjs` (R1–R6), `plan.mjs` (R7, R8) |
| 6. Properties | [test/properties.test.mjs](test/properties.test.mjs) | P1–P5 on thousands of random inputs (fast-check) |
| 7. Traceability | [scripts/check-traceability.mjs](scripts/check-traceability.mjs) | Fails if a rule has no scenario or a property has no test |

## What each layer catches

Try these yourself:

- **Delete the stale-count check** in `src/replenish.mjs` (the `STALE_STOCK` line). Three scenarios fail, including "A count older than 6 hours blocks the order".
- **Remove `Math.max(0, ...)`** from the capacity cap. All 15 scenarios still pass. Property P1 fails with a counterexample: a store already over capacity gets an order of -1.
- **Add `### R9 ...` to the spec** without a scenario. `npm run trace` fails: `R9 is in the spec but no scenario is tagged @R9`.

Examples are where people agree on behaviour. Properties cover the inputs nobody wrote an example for. The traceability check stops the spec from quietly getting ahead of the tests.

## Working with a coding agent

[AGENTS.md](AGENTS.md) holds the rules (Claude Code reads it through [CLAUDE.md](CLAUDE.md)). In short: the spec and existing scenarios are fixed unless a person agrees; make the tests pass by changing `src/`. [.github/CODEOWNERS](.github/CODEOWNERS) requires a person's review for `specs/` and `features/`.

## Already have Cucumber scenarios?

They're the examples half of a spec already. What Gherkin can't hold: properties that hold for every input, data-quality rules, constraints, non-goals and the change policy. Put those in a `spec.md` next to the features, give each rule an ID, and tag the scenarios.

## Licence

MIT. Written by Manas Dash ([@simplymanas](https://github.com/simplymanas)), with Claude Code.
