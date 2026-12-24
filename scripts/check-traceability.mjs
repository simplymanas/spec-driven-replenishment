#!/usr/bin/env node
// Every rule (R1, R2, ...) in the spec needs a scenario tagged with it.
// Every property (P1, P2, ...) needs a test named after it.
// Also fails on tags or tests that name an ID the spec doesn't have.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const spec = readFileSync(join(root, 'specs/replenishment/spec.md'), 'utf8');
const ids = (re, text) => new Set([...text.matchAll(re)].map((m) => m[1]));

const rules = ids(/^### (R\d+)\b/gm, spec);
const properties = ids(/^### (P\d+)\b/gm, spec);

const features = readdirSync(join(root, 'features'))
  .filter((f) => f.endsWith('.feature'))
  .map((f) => readFileSync(join(root, 'features', f), 'utf8'))
  .join('\n');
const tagged = ids(/@(R\d+)\b/g, features);

const propertyTests = readFileSync(join(root, 'test/properties.test.mjs'), 'utf8');
const tested = ids(/test\('(P\d+):/g, propertyTests);

const problems = [];
for (const r of rules) if (!tagged.has(r)) problems.push(`${r} is in the spec but no scenario is tagged @${r}`);
for (const p of properties) if (!tested.has(p)) problems.push(`${p} is in the spec but has no test named '${p}: ...'`);
for (const r of tagged) if (!rules.has(r)) problems.push(`@${r} is used in features/ but the spec has no ${r}`);
for (const p of tested) if (!properties.has(p)) problems.push(`A test is named ${p} but the spec has no ${p}`);

if (problems.length) {
  console.error('Spec and checks are out of step:\n' + problems.map((p) => `  - ${p}`).join('\n'));
  console.error('\nFix the checks, or change the spec (a person approves spec changes).');
  process.exit(1);
}
console.log(`Traceability OK: ${rules.size} rules, each with a scenario; ${properties.size} properties, each with a test.`);
