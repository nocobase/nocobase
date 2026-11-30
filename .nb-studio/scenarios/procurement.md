---
function: "Procurement example"
---

```json
[
  {
    "key": "procurement.list",
    "title": "A requester opens a procurement request",
    "expected": "The selected request displays its line items and current workflow state.",
    "permission": true
  },
  {
    "key": "procurement.create",
    "title": "A requester submits a new procurement draft",
    "expected": "The new request shows the entered items with the calculated amount.",
    "permission": true
  },
  {
    "key": "procurement.edit",
    "title": "A requester corrects a procurement draft",
    "expected": "The request detail shows the saved line items and recalculated total.",
    "permission": true
  },
  {
    "key": "procurement.submit",
    "title": "A requester submits a procurement draft for review",
    "expected": "The request shows Submitted and is ready for the assigned reviewer.",
    "permission": true
  },
  {
    "key": "procurement.approve",
    "title": "The assigned reviewer approves a submitted request",
    "expected": "The request displays Approved as its final state.",
    "permission": true
  },
  {
    "key": "procurement.reject",
    "title": "The assigned reviewer rejects a submitted request",
    "expected": "The request displays Rejected with the decision in its history.",
    "permission": true
  },
  {
    "key": "procurement.resubmit",
    "title": "A requester resubmits a rejected request",
    "expected": "The corrected request returns to Submitted for another review.",
    "permission": true
  }
]
```
