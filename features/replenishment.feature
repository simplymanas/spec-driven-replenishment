Feature: Chilled auto-replenishment, one line
  Each night, decide how much of one chilled product a store orders for its next delivery.
  Goal: no empty chilled shelves, with as little waste as possible.
  Non-goals: the forecast, pricing, choosing suppliers, sending the order.
  Source of truth: specs/replenishment/spec.md. Tags name the rule each scenario checks.

  Background:
    Given the supplier case size is 12
    And the store's shelf and backroom capacity is 84

  @R1
  Rule: Order enough to cover demand until the next delivery, in whole cases

    Scenario Outline: The order covers the need, rounded up to a case
      Given the forecast until the next delivery plus one day is <forecast>
      And the safety stock is <safety>
      And <on hand> are on hand and <in transit> are in transit
      When replenishment runs
      Then the order is <order>
      And no alert is raised

      Examples:
        | forecast | safety | on hand | in transit | order |
        | 48       | 12     | 20      | 0          | 48    |
        | 30       | 6      | 30      | 0          | 12    |
        | 40       | 8      | 0       | 24         | 24    |
        | 20       | 5      | 40      | 0          | 0     |

  @R2
  Rule: Never order beyond shelf and backroom capacity

    Scenario: The capacity caps the order, rounded down to a case
      Given the forecast until the next delivery plus one day is 120
      And the safety stock is 20
      And 10 are on hand and 0 are in transit
      When replenishment runs
      Then the order is 72
      And no alert is raised

    Scenario: No room for even one case
      Given the forecast until the next delivery plus one day is 120
      And the safety stock is 20
      And 70 are on hand and 5 are in transit
      When replenishment runs
      Then no order is placed
      And no alert is raised

  @R3
  Rule: Never order on a stale stock count

    Scenario: A count older than 6 hours blocks the order
      Given the forecast until the next delivery plus one day is 48
      And the stock count was taken 9 hours ago
      When replenishment runs
      Then no order is placed
      And a "STALE_STOCK" alert is raised

    Scenario: A count exactly 6 hours old is still trusted
      Given the forecast until the next delivery plus one day is 48
      And the stock count was taken 6 hours ago
      When replenishment runs
      Then the order is 48
      And no alert is raised

  @R4
  Rule: Treat negative stock as unknown

    Scenario: Negative stock blocks the order
      Given the forecast until the next delivery plus one day is 48
      And -5 are on hand and 0 are in transit
      When replenishment runs
      Then no order is placed
      And a "NEGATIVE_STOCK" alert is raised

  @R5
  Rule: Never order food that arrives with less than 2 days of life

    Scenario: Short shelf life on arrival
      Given the forecast until the next delivery plus one day is 48
      And the food arrives with 1 day of life left
      When replenishment runs
      Then no order is placed
      And a "SHORT_LIFE" alert is raised

  @R6
  Rule: Never order on invalid input, and check in a fixed order

    Scenario: A missing forecast is invalid
      Given the forecast is missing
      When replenishment runs
      Then no order is placed
      And a "INVALID_INPUT" alert is raised

    Scenario: A case size of zero is invalid
      Given the supplier case size is 0
      And the forecast until the next delivery plus one day is 48
      When replenishment runs
      Then no order is placed
      And a "INVALID_INPUT" alert is raised

    Scenario: When several checks fail, the first in spec order wins
      Given the forecast until the next delivery plus one day is 48
      And the stock count was taken 9 hours ago
      And -5 are on hand and 0 are in transit
      And the food arrives with 1 day of life left
      When replenishment runs
      Then a "STALE_STOCK" alert is raised
