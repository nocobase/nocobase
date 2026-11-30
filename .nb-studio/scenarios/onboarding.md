---
function: "Employee onboarding example"
---

```json
[
  {
    "key": "onboarding.list",
    "title": "An onboarding coordinator opens an onboarding case",
    "expected": "The selected case shows its employee details and current onboarding stage.",
    "permission": true
  },
  {
    "key": "onboarding.create",
    "title": "An onboarding coordinator starts an employee onboarding",
    "expected": "A new case appears with the submitted employee and initial workflow state.",
    "permission": true
  },
  {
    "key": "onboarding.edit",
    "title": "An onboarding coordinator edits a case",
    "expected": "The case detail shows the saved onboarding information after refresh.",
    "permission": true
  },
  {
    "key": "onboarding.submit",
    "title": "The assigned onboarding coordinator submits a draft case",
    "expected": "The case detail shows Submitted with the submission in its workflow history.",
    "permission": true
  }
]
```
