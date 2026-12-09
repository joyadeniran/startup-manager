# Independent integration audit

{
  "generatedAt": "2026-12-09T20:27:33.386Z",
  "passed": 12,
  "failed": 0,
  "outcomes": [
    {
      "test": "Every management page and record modal renders",
      "passed": true,
      "detail": {
        "pages": 20,
        "financeTabs": 5,
        "modals": 10
      }
    },
    {
      "test": "Rejected spend and malformed actions preserve valid state",
      "passed": true,
      "detail": "Invalid actions neither created cash nor corrupted balances."
    },
    {
      "test": "Debt principal and equity transfer accounting",
      "passed": true,
      "detail": {
        "loanAccepted": true,
        "dealStatus": "won",
        "ownership": 78.0434900612829
      }
    },
    {
      "test": "Extreme price does not create instantaneous cash",
      "passed": true,
      "detail": {
        "accepted": false,
        "customersBefore": 72,
        "customersAfter": 105,
        "cashDelta": -7218.290000000037,
        "revenue": 8295
      }
    },
    {
      "test": "Monthly closed accounts include one-off management costs",
      "passed": true,
      "detail": {
        "reportProfit": -17087.34,
        "ledgerProfit": -17087.34
      }
    },
    {
      "test": "Failed investment pitches cannot be rerolled on the same day",
      "passed": true,
      "detail": {
        "seed": 906799682,
        "cooldownDays": 21
      }
    },
    {
      "test": "Day-zero rivals have economically grounded acquisition values",
      "passed": true,
      "detail": {
        "lowestValue": 848475.2,
        "rivals": 8
      }
    },
    {
      "test": "36-month prudent strategy, daily accounting and market invariants",
      "passed": true,
      "detail": {
        "strategy": "prudent",
        "day": 1095,
        "cash": 2893354.69,
        "revenue": 155410.09,
        "profit": 99522.09,
        "customers": 723,
        "employees": 2,
        "ownership": 100,
        "changedRivals": 8,
        "rivalStatuses": [
          "Nexa:active",
          "Kora Systems:active",
          "Flux:active",
          "Arcstone:active",
          "Swiftly:active",
          "Orbit Works:active",
          "Stratum:active",
          "Bloom:active"
        ],
        "ledgerEntries": 5418,
        "news": 220,
        "achievements": 8
      }
    },
    {
      "test": "36-month growth strategy, daily accounting and market invariants",
      "passed": true,
      "detail": {
        "strategy": "growth",
        "day": 1095,
        "cash": 4596237.81,
        "revenue": 337437.23,
        "profit": 202617.1,
        "customers": 2305,
        "employees": 7,
        "ownership": 100,
        "changedRivals": 8,
        "rivalStatuses": [
          "Nexa:active",
          "Kora Systems:active",
          "Flux:active",
          "Arcstone:active",
          "Swiftly:active",
          "Orbit Works:active",
          "Stratum:active",
          "Bloom:active"
        ],
        "ledgerEntries": 5455,
        "news": 220,
        "achievements": 10
      }
    },
    {
      "test": "36-month stress strategy, daily accounting and market invariants",
      "passed": true,
      "detail": {
        "strategy": "stress",
        "day": 1095,
        "cash": 1479918.51,
        "revenue": 119827.67,
        "profit": 34111.02,
        "customers": 415,
        "employees": 2,
        "ownership": 100,
        "changedRivals": 8,
        "rivalStatuses": [
          "Nexa:active",
          "Kora Systems:active",
          "Flux:active",
          "Arcstone:active",
          "Swiftly:bankrupt",
          "Orbit Works:active",
          "Stratum:active",
          "Bloom:active"
        ],
        "ledgerEntries": 5489,
        "news": 220,
        "achievements": 7
      }
    },
    {
      "test": "Identical seed and strategy reproduce the same 36-month economy",
      "passed": true,
      "detail": {
        "day": 1095,
        "cash": 2561611.67
      }
    },
    {
      "test": "JSON save round trip preserves deterministic continuation",
      "passed": true,
      "detail": {
        "day": 92
      }
    }
  ],
  "failures": [],
  "notes": []
}
