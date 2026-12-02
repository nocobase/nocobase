---
function: Deployable applications
---

```json
[
  {
    "key": "deployment-apps.list",
    "title": "An operator finds a managed application",
    "expected": "The Apps page opens the selected application with its current version and deployment state.",
    "permission": true
  },
  {
    "key": "deployment-apps.create",
    "title": "An operator registers an application in an environment",
    "expected": "The new app is listed under the chosen deployment environment.",
    "permission": true
  },
  {
    "key": "deployment-apps.edit",
    "title": "An operator changes an application's details",
    "expected": "The app detail page shows the updated settings after reload.",
    "permission": true
  },
  {
    "key": "deployment-apps.config",
    "title": "An operator changes application runtime configuration",
    "expected": "The selected application displays the revised configuration.",
    "permission": true
  },
  {
    "key": "deployment-apps.variable-set",
    "title": "An operator assigns an application variable",
    "expected": "The application shows the saved variable name in its own configuration.",
    "permission": true
  },
  {
    "key": "deployment-apps.variable-remove",
    "title": "An operator removes an application variable",
    "expected": "The selected variable no longer appears in that application's variable list.",
    "permission": true
  },
  {
    "key": "deployment-apps.dismiss-initial-admin",
    "title": "An operator dismisses the initial administrator notice",
    "expected": "The setup notice stays dismissed on the application's next visit.",
    "permission": true
  },
  {
    "key": "deployment-apps.nested-address",
    "title": "An operator publishes a managed application at a nested address",
    "expected": "The configured nested URL opens the managed application's entry page."
  },
  {
    "key": "deployment-apps.start",
    "title": "An operator starts a stopped application",
    "expected": "The application reports a running state and its entry page becomes reachable.",
    "permission": true,
    "requires": ["docker"]
  },
  {
    "key": "deployment-apps.stop",
    "title": "An operator stops a running application",
    "expected": "The application reports a stopped state.",
    "permission": true,
    "requires": ["docker"]
  },
  {
    "key": "deployment-apps.restart",
    "title": "An operator restarts a running application",
    "expected": "The operation finishes and the same application becomes reachable again.",
    "permission": true,
    "requires": ["docker"]
  },
  {
    "key": "deployment-apps.logs",
    "title": "An operator reviews an application's runtime logs",
    "expected": "The log view shows recent output for the selected application.",
    "permission": true,
    "requires": ["docker"]
  },
  {
    "key": "deployment-apps.delete",
    "title": "An operator removes a disposable application",
    "expected": "The application disappears from the selected environment's app list.",
    "permission": true
  }
]
```
