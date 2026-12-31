---
function: Agent variables
---

```json
[
  {
    "key": "agent-variables.set",
    "title": "An editor sets a variable for an agent",
    "expected": "The selected scope lists the variable name and editor without displaying its value. A viewer without edit rights cannot replace it.",
    "permission": true
  },
  {
    "key": "agent-variables.reveal",
    "title": "An editor checks the values in a scope",
    "expected": "The authorized editor can reveal the saved values for that scope. A read-only viewer cannot reveal them.",
    "permission": true
  },
  {
    "key": "agent-variables.audit",
    "title": "An editor reviews variable access",
    "expected": "The audit lists the latest change or reveal first with its actor and operation.",
    "permission": true
  },
  {
    "key": "agent-variables.delete",
    "title": "An editor removes a variable",
    "expected": "The variable disappears from the selected scope while a variable of the same name in another scope remains.",
    "permission": true
  }
]
```
