Feature: Chilled auto-replenishment, the nightly batch
  A store sends one line per product each night. Each line is decided on its own.
  Source of truth: specs/replenishment/spec.md.

  @R7
  Rule: One bad line never blocks the others

    Scenario: A stale line orders nothing, the rest are still decided
      Given tonight's lines are:
        | sku    | forecast | safety | on hand | in transit | case | capacity | count age | life |
        | YOG-02 | 30       | 6      | 30      | 0          | 12   | 84       | 2         | 5    |
        | MLK-01 | 48       | 12     | 20      | 0          | 12   | 84       | 9         | 5    |
        | SAL-07 | 20       | 4      | 0       | 0          | 6    | 60       | 1         | 3    |
      When the nightly batch runs
      Then the plan is:
        | sku    | order | alert       |
        | MLK-01 | 0     | STALE_STOCK |
        | SAL-07 | 24    |             |
        | YOG-02 | 12    |             |
      And the summary shows 3 lines, 2 ordered, 36 units
      And the summary counts 1 "STALE_STOCK" alert

  @R8
  Rule: A product listed twice is ambiguous

    Scenario: Both lines for a duplicate SKU order nothing
      Given tonight's lines are:
        | sku    | forecast | safety | on hand | in transit | case | capacity | count age | life |
        | MLK-01 | 48       | 12     | 20      | 0          | 12   | 84       | 2         | 5    |
        | MLK-01 | 60       | 12     | 10      | 0          | 12   | 84       | 2         | 5    |
        | YOG-02 | 30       | 6      | 30      | 0          | 12   | 84       | 2         | 5    |
      When the nightly batch runs
      Then the plan is:
        | sku    | order | alert         |
        | MLK-01 | 0     | DUPLICATE_SKU |
        | MLK-01 | 0     | DUPLICATE_SKU |
        | YOG-02 | 12    |               |
      And the summary counts 2 "DUPLICATE_SKU" alerts
