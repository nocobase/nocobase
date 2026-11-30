---
function: "Deployment environments and registries"
---

```json
[
  {
    "key": "deployment-environments.environment-list",
    "title": "An operator opens a deployment environment",
    "expected": "The environment details show its configured driver and assigned applications.",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-create",
    "title": "An operator registers a deployment environment",
    "expected": "The registered environment appears with the configured name and driver.",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-edit",
    "title": "An operator changes an environment",
    "expected": "The environment details display the saved configuration after refresh.",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-check",
    "title": "An operator checks a deployment environment connection",
    "expected": "The check shows the driver connectivity result for the intended environment.",
    "permission": true,
    "requires": [
      "docker"
    ]
  },
  {
    "key": "deployment-environments.environment-variable-set",
    "title": "An operator sets an environment variable",
    "expected": "The environment's variable list shows the saved variable name without disclosing a protected value.",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-variable-remove",
    "title": "An operator removes an environment variable",
    "expected": "The variable is no longer listed for that environment.",
    "permission": true
  },
  {
    "key": "deployment-environments.environment-delete",
    "title": "An operator removes an unused deployment environment",
    "expected": "The deleted environment no longer appears in the environment list.",
    "permission": true
  },
  {
    "key": "deployment-environments.registry-create",
    "title": "An operator registers a package registry",
    "expected": "The registry list shows the saved registry name and address.",
    "permission": true
  },
  {
    "key": "deployment-environments.registry-edit",
    "title": "An operator changes a package registry",
    "expected": "The registry configuration shows the updated address after reload.",
    "permission": true
  },
  {
    "key": "deployment-environments.registry-check",
    "title": "An operator checks a registered package registry",
    "expected": "The result shows whether the selected test registry could be reached.",
    "permission": true
  },
  {
    "key": "deployment-environments.registry-delete",
    "title": "An operator removes a disposable package registry",
    "expected": "The registry is absent from the registry list.",
    "permission": true
  }
]
```
