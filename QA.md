# Independent integration audit

{
  "generatedAt": "2026-12-09T19:25:10.397Z",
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
        "cash": 2769766.59,
        "revenue": 175374.69,
        "profit": 108620.02,
        "customers": 774,
        "employees": 3,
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
        "ledgerEntries": 5359,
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
        "cash": 4529417.67,
        "revenue": 326078,
        "profit": 203251.91,
        "customers": 2229,
        "employees": 5,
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
        "ledgerEntries": 5427,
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
        "cash": 1525899.77,
        "revenue": 142074.25,
        "profit": 44705.13,
        "customers": 414,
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
        "ledgerEntries": 5521,
        "news": 220,
        "achievements": 7
      }
    },
    {
      "test": "Identical seed and strategy reproduce the same 36-month economy",
      "passed": true,
      "detail": {
        "day": 1095,
        "cash": 2791358.96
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


## Illustrated edition browser review

The updated art was checked in the running game on 9 December 2026.

- All twelve founder portraits render; selecting portrait 12 updates the preview and selected state without resetting form fields.
- The partner profile and Deal Day both show the same contact portrait.
- A negotiation turn changes the active speaker from counterparty to founder and back. Completing the meeting updates its result and stops active speech markers.
- The boardroom layers full upper bodies behind the real tabletop, pitcher and microphone.
- HQ uses complete full-body staff sprites with shoes aligned to the floor, and department controls focus the corresponding office area.
- Talent cards, employment-offer dialogs, rival cards and rival dossiers were reviewed at a 390px viewport. The measured document width remained390px.
- Existing saved careers load with the new artwork. The save format is unchanged.
- The12-group regression suite and12-group independent integration audit passed, including three-year simulation strategies and deterministic save continuation.
- Scene lifecycle checks covered all12portrait indices,5room hit regions, full-body atlas usage, initial click/touch selection, DPRlimit2, reduced motion without continuous animation, and listener/observer cleanup.
