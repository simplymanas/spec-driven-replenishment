// The nightly batch: rules R7 and R8 of specs/replenishment/spec.md.
import { replenish } from './replenish.mjs';

export function plan(lines) {
  // R8: find duplicate SKUs before deciding anything (design D5).
  const seen = new Map();
  for (const line of lines) {
    const sku = line?.sku;
    seen.set(sku, (seen.get(sku) ?? 0) + 1);
  }

  // R7: each line on its own; a bad line only affects itself.
  const decided = lines.map((line) => {
    const sku = line?.sku;
    if (typeof sku !== 'string' || sku.trim() === '') return { sku: String(sku ?? ''), order: 0, alert: 'INVALID_INPUT' };
    if (seen.get(sku) > 1) return { sku, order: 0, alert: 'DUPLICATE_SKU' };
    const { order, alert } = replenish(line);
    return { sku, order, alert };
  });

  // Sorted by sku; a stable sort keeps duplicates in input order.
  decided.sort((a, b) => (a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0));

  const summary = { lines: decided.length, ordered: 0, units: 0, alerts: {} };
  for (const { order, alert } of decided) {
    if (order > 0) { summary.ordered += 1; summary.units += order; }
    if (alert) summary.alerts[alert] = (summary.alerts[alert] ?? 0) + 1;
  }
  return { lines: decided, summary };
}
