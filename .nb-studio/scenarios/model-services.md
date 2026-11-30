---
function: "Agent model services"
---

```json
[
  {
    "key": "model-services.list",
    "title": "An operator opens model service settings",
    "expected": "Models shows configured service names and their model visibility.",
    "permission": true
  },
  {
    "key": "model-services.create",
    "title": "An operator registers a model service",
    "expected": "A service with the saved name appears in model settings.",
    "permission": true
  },
  {
    "key": "model-services.edit",
    "title": "An operator updates a model service",
    "expected": "The service view shows the saved configuration without exposing its stored secret.",
    "permission": true
  },
  {
    "key": "model-services.discover",
    "title": "An operator refreshes the models from a configured provider",
    "expected": "The returned model choices include models offered by that provider.",
    "permission": true
  },
  {
    "key": "model-services.check",
    "title": "An operator tests a model service connection",
    "expected": "The service shows the connection result for the selected provider.",
    "permission": true
  },
  {
    "key": "model-services.remove",
    "title": "An operator removes a configured model service",
    "expected": "The removed service is no longer available as a model source.",
    "permission": true
  }
]
```
