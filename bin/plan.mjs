#!/usr/bin/env node
// Run a nightly batch from a JSON file: node bin/plan.mjs examples/tonight.json
import { readFileSync } from 'node:fs';
import { plan } from '../src/plan.mjs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node bin/plan.mjs <lines.json>');
  process.exit(2);
}

let lines;
try {
  lines = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(lines)) throw new Error('expected a JSON array of lines');
} catch (err) {
  console.error(`Can't read ${file}: ${err.message}`);
  process.exit(2);
}

const result = plan(lines);
const width = Math.max(3, ...result.lines.map((l) => l.sku.length));
console.log(`${'SKU'.padEnd(width)}  ${'ORDER'.padStart(5)}  ALERT`);
for (const { sku, order, alert } of result.lines) {
  console.log(`${sku.padEnd(width)}  ${String(order).padStart(5)}  ${alert ?? ''}`);
}
const { lines: n, ordered, units, alerts } = result.summary;
const alertText = Object.entries(alerts).map(([code, count]) => `${code} ${count}`).join(', ') || 'none';
console.log(`\n${n} lines, ${ordered} ordered, ${units} units. Alerts: ${alertText}`);
