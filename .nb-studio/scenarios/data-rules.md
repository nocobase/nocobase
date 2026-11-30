---
function: Data rules
---

# Data rules

```json
[
  {
    "key": "data-rules.kind-visibility",
    "title": "A role sees only the kinds of data rule it may read",
    "expected": "An identity holding only Restriction rules · View opens Data rules on the Restriction rules tab; the Default access and Sharing rules tabs are absent, and their URLs move it back to a kind it may read. Without the create action no rule can be added, and a rule sent directly to the API is refused with 403. A member without any data-rule grant does not see Data rules.",
    "permission": true
  }
]
```
