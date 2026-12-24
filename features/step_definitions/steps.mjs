// Glue between the Gherkin steps and the code. Every Then step asserts.
import { Given, When, Then, Before } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { replenish } from '../../src/replenish.mjs';
import { plan } from '../../src/plan.mjs';

// A valid line with nothing to order, so each scenario states only what it's about.
Before(function () {
  this.input = {
    forecast: 0, safetyStock: 0, onHand: 0, inTransit: 0,
    caseSize: 1, capacity: 1_000_000, countAgeHours: 1, lifeOnArrivalDays: 5,
  };
});

// One line
Given('the supplier case size is {int}', function (n) { this.input.caseSize = n; });
Given("the store's shelf and backroom capacity is {int}", function (n) { this.input.capacity = n; });
Given('the forecast until the next delivery plus one day is {int}', function (n) { this.input.forecast = n; });
Given('the forecast is missing', function () { delete this.input.forecast; });
Given('the safety stock is {int}', function (n) { this.input.safetyStock = n; });
Given('{int} are on hand and {int} are in transit', function (onHand, inTransit) {
  Object.assign(this.input, { onHand, inTransit });
});
Given('the stock count was taken {int} hours ago', function (h) { this.input.countAgeHours = h; });
Given('the food arrives with {int} day(s) of life left', function (d) { this.input.lifeOnArrivalDays = d; });

When('replenishment runs', function () { this.result = replenish(this.input); });

Then('the order is {int}', function (n) { assert.equal(this.result.order, n); });
Then('no order is placed', function () { assert.equal(this.result.order, 0); });
Then('a {string} alert is raised', function (code) { assert.equal(this.result.alert, code); });
Then('no alert is raised', function () { assert.equal(this.result.alert, null); });

// The nightly batch
const COLUMNS = {
  sku: 'sku', forecast: 'forecast', safety: 'safetyStock', 'on hand': 'onHand', 'in transit': 'inTransit',
  case: 'caseSize', capacity: 'capacity', 'count age': 'countAgeHours', life: 'lifeOnArrivalDays',
};

Given("tonight's lines are:", function (table) {
  this.lines = table.hashes().map((row) => {
    const line = {};
    for (const [column, value] of Object.entries(row)) {
      const field = COLUMNS[column];
      assert.ok(field, `Unknown column "${column}" in the feature file`);
      line[field] = field === 'sku' ? value : Number(value);
    }
    return line;
  });
});

When('the nightly batch runs', function () { this.batch = plan(this.lines); });

Then('the plan is:', function (table) {
  const expected = table.hashes().map((r) => ({ sku: r.sku, order: Number(r.order), alert: r.alert || null }));
  assert.deepEqual(this.batch.lines, expected);
});

Then('the summary shows {int} lines, {int} ordered, {int} units', function (lines, ordered, units) {
  const { summary } = this.batch;
  assert.deepEqual({ lines: summary.lines, ordered: summary.ordered, units: summary.units }, { lines, ordered, units });
});

Then('the summary counts {int} {string} alert(s)', function (n, code) {
  assert.equal(this.batch.summary.alerts[code] ?? 0, n);
});
