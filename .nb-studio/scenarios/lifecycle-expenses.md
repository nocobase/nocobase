---
function: Expense lifecycle example
---

```json
[
  {
    "key": "lifecycle-expenses.create",
    "title": "An applicant creates a draft expense",
    "expected": "The expense list contains the draft with its entered amount and applicant.",
    "permission": true
  },
  {
    "key": "lifecycle-expenses.edit",
    "title": "An applicant changes a draft expense",
    "expected": "The expense detail displays the saved amount and description.",
    "permission": true
  },
  {
    "key": "lifecycle-expenses.submit",
    "title": "An applicant submits a draft expense",
    "expected": "The detail shows the approval stage selected by the amount and configured rules.",
    "permission": true
  },
  {
    "key": "lifecycle-expenses.approve",
    "title": "An assigned reviewer approves an expense at their stage",
    "expected": "The expense moves to its configured next review stage or approved state.",
    "permission": true
  },
  {
    "key": "lifecycle-expenses.request-info",
    "title": "An assigned reviewer requests more expense information",
    "expected": "The expense status shows that more information is needed.",
    "permission": true
  },
  {
    "key": "lifecycle-expenses.add-info",
    "title": "An applicant supplies requested expense information",
    "expected": "The expense returns to the next applicable approval stage.",
    "permission": true
  },
  {
    "key": "lifecycle-expenses.reject",
    "title": "An assigned reviewer rejects an expense",
    "expected": "The expense shows Rejected in its status and history.",
    "permission": true
  },
  {
    "key": "lifecycle-expenses.return-draft",
    "title": "An authorized user returns an expense to draft",
    "expected": "The expense is editable again under its draft rules.",
    "permission": true
  },
  {
    "key": "lifecycle-expenses.phone-first-screen",
    "title": "A person opens expense reports on a phone and sees their reports without scrolling",
    "expected": "On a 375×667 screen with no saved guide preference, About this example shows only its folded title and the first reports card starts within the top 300 px."
  }
]
```
