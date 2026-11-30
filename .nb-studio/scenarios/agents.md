---
function: "Agent configuration and runs"
---

```json
[
  {
    "key": "agents.list",
    "title": "An administrator opens the Agents list",
    "expected": "The list shows configured agents and opens the selected agent's details.",
    "permission": true
  },
  {
    "key": "agents.create",
    "title": "An administrator creates an agent configuration",
    "expected": "The new agent appears with the selected tool and model in Agents.",
    "permission": true
  },
  {
    "key": "agents.edit",
    "title": "An administrator updates an agent configuration",
    "expected": "The detail page shows the saved instructions and model selection.",
    "permission": true
  },
  {
    "key": "agents.cancel-run",
    "title": "An authorized operator cancels an agent run",
    "expected": "The run's history shows the canceled outcome.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agents.retry-run",
    "title": "An authorized operator retries a failed agent run",
    "expected": "The task shows a new run attempt for the same requested work.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agents.reset-workspace",
    "title": "An operator resets a disposable agent workspace",
    "expected": "The next run starts from a fresh workspace for the selected subject.",
    "permission": true,
    "requires": [
      "runner"
    ]
  },
  {
    "key": "agents.usage",
    "title": "An administrator checks agent usage",
    "expected": "The usage page shows the available per-agent totals for the selected period.",
    "permission": true
  },
  {
    "key": "agents.prices",
    "title": "An administrator updates model usage prices",
    "expected": "The pricing view shows the saved rate for the model.",
    "permission": true
  }
]
```
